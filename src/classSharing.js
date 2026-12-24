// @ts-nocheck
/* ==========================================================================
   classSharing.js
   --------------------------------------------------------------------------
   Manages exporting and importing privacy-safe class share files.
   A class share file contains ONLY the class name and the list of active
   students — zero scores, comments, notes, contacts, attendance, or sessions.
   ========================================================================== */

import JSZip from 'jszip';
import { blobToBase64 } from './backup.js';
import { Classroom, Student } from './models.js';
import * as state from './state.js';
import { classrooms, getActiveItems, saveData } from './state.js';
import { closeSideNav } from './main.js';
import * as ui from './ui.js';
import { showBottomUpNotification, showCustomConfirm } from './notifyingMessaging.js';
import { detectTextDirection, sortStudents } from './otherUtils.js';

export const CLASS_SHARE_TYPE = 'class-share';
export const CLASS_SHARE_VERSION = '2.0-b64-share';
export const CLASS_SHARE_ZIP_ENTRY = 'class-share.json';

let pendingImportClassrooms = null;

/**
 * Formats a clean timestamp matching the backup filename convention.
 */
function formatShareTimestamp(date = new Date()) {
    const parts = new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    }).formatToParts(date).reduce((acc, part) => {
        acc[part.type] = part.value;
        return acc;
    }, {});

    const shortYear = String(parts.year || '').slice(-2);
    return `${shortYear}-${parts.month}-${parts.day}_${parts.hour}-${parts.minute}`;
}

/**
 * Generates a descriptive filename similar to backup files.
 */
export function generateClassShareFileName(classNames = [], date = new Date()) {
    const timeStamp = formatShareTimestamp(date);

    if (classNames.length === 1) {
        const safeName = String(classNames[0])
            .replace(/[<>:"/\\|?*]/g, '')
            .replace(/\s+/g, '_')
            .trim() || 'Class';
        return `SP_Share_${safeName}_${timeStamp}.txt`;
    }

    return `SP_Share_Selected-${classNames.length}_${timeStamp}.txt`;
}

/**
 * Builds a minimal, privacy-safe student identity object containing only name parts.
 */
function sanitizeStudentForShare(student) {
    const rawIdentity = student?.identity;
    const name = typeof rawIdentity?.name === 'string' ? rawIdentity.name.trim() : '';
    if (!name) return null;

    const identity = { name };
    if (typeof rawIdentity.firstName === 'string' && rawIdentity.firstName.trim()) {
        identity.firstName = rawIdentity.firstName.trim();
    }
    if (typeof rawIdentity.lastName === 'string' && rawIdentity.lastName.trim()) {
        identity.lastName = rawIdentity.lastName.trim();
    }

    return { identity };
}

/**
 * Constructs the class-share payload matching the backup envelope shape
 * while strictly containing ONLY class names and student lists.
 */
export function buildSharedClassPayload(classNames = [], sourceClassrooms = classrooms) {
    const sharedClassrooms = {};

    classNames.forEach(classKey => {
        const cls = sourceClassrooms?.[classKey];
        if (!cls || cls.isDeleted) return;

        const className = typeof cls.info?.name === 'string' && cls.info.name.trim()
            ? cls.info.name.trim()
            : String(classKey).trim();
        if (!className) return;

        const activeStudents = getActiveItems(cls.students);
        const sanitizedStudents = activeStudents
            .map(sanitizeStudentForShare)
            .filter(Boolean);

        sharedClassrooms[className] = {
            info: {
                name: className
            },
            students: sanitizedStudents
        };
    });

    return {
        metadata: {
            type: CLASS_SHARE_TYPE,
            version: CLASS_SHARE_VERSION,
            createdAt: new Date().toISOString()
        },
        data: {
            classrooms: sharedClassrooms
        }
    };
}

/**
 * Creates a Base64-compressed JSZip text file containing class-share.json.
 */
export async function prepareClassShareFile(classNames = []) {
    const payload = buildSharedClassPayload(classNames, classrooms);
    const exportedNames = Object.keys(payload.data.classrooms);
    if (exportedNames.length === 0) return null;

    const dataStr = JSON.stringify(payload);
    const fileName = generateClassShareFileName(exportedNames);

    try {
        const zip = new JSZip();
        zip.file(CLASS_SHARE_ZIP_ENTRY, dataStr);

        const compressedBlob = await zip.generateAsync({
            type: 'blob',
            compression: 'DEFLATE',
            compressionOptions: {
                level: 9
            }
        });

        const base64String = await blobToBase64(compressedBlob);
        return new File([base64String], fileName, {
            type: 'text/plain'
        });
    } catch (error) {
        console.error('Error creating class share file:', error);
        return null;
    }
}

/**
 * Checks if a parsed object looks like a regular backup instead of a class share file.
 */
function isRegularBackupObject(obj) {
    if (!obj || typeof obj !== 'object') return false;
    if (obj.metadata?.type === CLASS_SHARE_TYPE) return false;
    if (obj.metadata && obj.data && obj.data.classrooms) return true;
    if (obj.classrooms && obj.trashBin !== undefined) return true;
    return false;
}

/**
 * Sanitizes parsed classrooms from an imported class-share file so only
 * class names and student names are ever accepted.
 */
function sanitizeImportedShareClassrooms(rawClassrooms) {
    const sanitized = {};
    if (!rawClassrooms || typeof rawClassrooms !== 'object' || Array.isArray(rawClassrooms)) {
        return sanitized;
    }

    for (const [key, rawCls] of Object.entries(rawClassrooms)) {
        if (!rawCls || typeof rawCls !== 'object') continue;

        const rawName = typeof rawCls.info?.name === 'string' ? rawCls.info.name.trim() : String(key).trim();
        if (!rawName) continue;

        const rawStudents = Array.isArray(rawCls.students) ? rawCls.students : [];
        const cleanStudents = rawStudents
            .map(sanitizeStudentForShare)
            .filter(Boolean);

        // Guard against duplicate keys after trimming
        let mapKey = rawName;
        let suffix = 2;
        while (sanitized[mapKey]) {
            mapKey = `${rawName} (${suffix})`;
            suffix++;
        }

        sanitized[mapKey] = {
            info: { name: mapKey },
            students: cleanStudents
        };
    }

    return sanitized;
}

/**
 * Parses and validates raw file text (supports plain JSON and Base64 JSZip).
 */
export async function parseClassShareFileContent(fileContent) {
    if (typeof fileContent !== 'string' || !fileContent.trim()) {
        return {
            ok: false,
            reason: 'invalid',
            message: '❌ فایل انتخاب‌شده خالی یا نامعتبر است.'
        };
    }

    let plainData = null;

    // 1. Try plain JSON first
    try {
        plainData = JSON.parse(fileContent);
    } catch {
        // 2. Otherwise try Base64-compressed JSZip
        try {
            const zip = new JSZip();
            const unzipped = await zip.loadAsync(fileContent.trim(), { base64: true });

            const shareEntry = unzipped.file(CLASS_SHARE_ZIP_ENTRY);
            if (!shareEntry) {
                if (unzipped.file('backup.json')) {
                    return {
                        ok: false,
                        reason: 'is-backup',
                        message: '⚠️ این یک فایل پشتیبان کامل است. برای بازیابی آن از گزینه «بازیابی» در منو استفاده کنید.'
                    };
                }
                return {
                    ok: false,
                    reason: 'invalid',
                    message: '❌ فایل اشتراکی معتبر نیست. لطفاً فایل خروجی گرفته شده از بخش «اشتراک کلاس‌ها» را انتخاب کنید.'
                };
            }

            const jsonString = await shareEntry.async('string');
            plainData = JSON.parse(jsonString);
        } catch (zipError) {
            console.error('Class share parse error:', zipError);
            return {
                ok: false,
                reason: 'invalid',
                message: '❌ خطا در خواندن فایل. لطفاً یک فایل اشتراک کلاس معتبر انتخاب کنید.'
            };
        }
    }

    if (isRegularBackupObject(plainData)) {
        return {
            ok: false,
            reason: 'is-backup',
            message: '⚠️ این یک فایل پشتیبان کامل است. برای بازیابی آن از گزینه «بازیابی» در منو استفاده کنید.'
        };
    }

    if (
        !plainData ||
        plainData.metadata?.type !== CLASS_SHARE_TYPE ||
        !plainData.data ||
        typeof plainData.data.classrooms !== 'object'
    ) {
        return {
            ok: false,
            reason: 'invalid',
            message: '❌ ساختار فایل اشتراک کلاس معتبر نیست.'
        };
    }

    const sanitizedClassrooms = sanitizeImportedShareClassrooms(plainData.data.classrooms);
    if (Object.keys(sanitizedClassrooms).length === 0) {
        return {
            ok: false,
            reason: 'empty',
            message: '⚠️ هیچ کلاسی در این فایل اشتراکی یافت نشد.'
        };
    }

    return {
        ok: true,
        metadata: plainData.metadata,
        classrooms: sanitizedClassrooms
    };
}

/**
 * Generates a non-colliding class name so imported classes never overwrite existing ones.
 */
export function getUniqueClassName(baseName, existingClassrooms = classrooms) {
    const trimmed = String(baseName || '').trim() || 'کلاس اشتراکی';
    if (!existingClassrooms?.[trimmed]) {
        return trimmed;
    }

    let candidate = `${trimmed} (اشتراکی)`;
    let counter = 2;
    while (existingClassrooms[candidate]) {
        candidate = `${trimmed} (اشتراکی ${counter.toLocaleString('fa-IR')})`;
        counter++;
    }
    return candidate;
}

/**
 * Adds selected sanitized shared classes into app state as brand-new classes
 * with fresh IDs and zero historical records or sessions.
 */
export function importSharedClasses(sanitizedClassrooms, selectedKeys = [], targetClassrooms = classrooms) {
    let importedCount = 0;
    let importedStudentCount = 0;
    const importedNames = [];

    selectedKeys.forEach(key => {
        const sharedCls = sanitizedClassrooms?.[key];
        if (!sharedCls) return;

        const finalName = getUniqueClassName(sharedCls.info?.name || key, targetClassrooms);
        const uniqueScheduleCode = `code_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

        const newClassroom = new Classroom({
            name: finalName,
            scheduleCode: uniqueScheduleCode
        });

        const studentsToAdd = Array.isArray(sharedCls.students) ? sharedCls.students : [];
        studentsToAdd.forEach((studentData, idx) => {
            const clean = sanitizeStudentForShare(studentData);
            if (!clean) return;

            const freshStudentId = `id_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 8)}`;
            const newStudent = new Student({
                name: clean.identity.name,
                firstName: clean.identity.firstName || null,
                lastName: clean.identity.lastName || null,
                studentId: freshStudentId
            });

            newClassroom.addStudent(newStudent);
            importedStudentCount++;
        });

        targetClassrooms[finalName] = newClassroom;
        importedNames.push(finalName);
        importedCount++;
    });

    if (importedCount > 0 && targetClassrooms === classrooms) {
        saveData();
    }

    return {
        importedCount,
        importedStudentCount,
        importedNames
    };
}

/**
 * Downloads a File object directly without affecting backup timestamps or snapshots.
 */
function downloadShareFile(fileObject) {
    const url = URL.createObjectURL(fileObject);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileObject.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

/**
 * Shares (on mobile/touch when supported) or downloads the generated class-share file.
 */
async function deliverShareFile(fileToShare) {
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (isTouchDevice && navigator.share && navigator.canShare && navigator.canShare({ files: [fileToShare] })) {
        showCustomConfirm(
            'فایل اشتراکی آماده است. آیا مایل به ارسال/اشتراک‌گذاری آن هستید؟',
            () => {
                navigator.share({
                    title: fileToShare.name,
                    text: 'فایل اشتراک کلاس‌ها (بدون سوابق و نمرات)',
                    files: [fileToShare]
                })
                    .then(() => {
                        showBottomUpNotification('✅ فایل اشتراکی آماده و ارسال شد.');
                    })
                    .catch(error => {
                        if (error?.name === 'AbortError') return;
                        console.error('Error sharing class file:', error);
                        downloadShareFile(fileToShare);
                        showBottomUpNotification('⚠️ خطا در اشتراک‌گذاری. فایل دانلود شد.');
                    });
            },
            {
                confirmText: 'بله، ارسال کن',
                cancelText: 'لغو',
                confirmClass: 'btn-success'
            }
        );
        return;
    }

    downloadShareFile(fileToShare);
    showBottomUpNotification('✅ فایل اشتراکی با موفقیت دانلود شد.');
}

function getActiveClassroomEntries() {
    return Object.entries(classrooms)
        .filter(([, cls]) => cls && !cls.isDeleted)
        .sort((a, b) => {
            const nameA = a[1].info?.name || a[0];
            const nameB = b[1].info?.name || b[0];
            return nameA.localeCompare(nameB, 'fa');
        });
}

function showShareMainView() {
    const mainView = document.getElementById('class-share-main-view');
    const previewView = document.getElementById('class-share-preview-view');
    const titleEl = document.getElementById('class-share-modal-title');
    if (mainView) mainView.hidden = false;
    if (previewView) previewView.hidden = true;
    if (titleEl) titleEl.textContent = 'اشتراک کلاس‌ها';
    pendingImportClassrooms = null;
}

function showSharePreviewView() {
    const mainView = document.getElementById('class-share-main-view');
    const previewView = document.getElementById('class-share-preview-view');
    const titleEl = document.getElementById('class-share-modal-title');
    if (mainView) mainView.hidden = true;
    if (previewView) previewView.hidden = false;
    if (titleEl) titleEl.textContent = 'پیش‌نمایش ورود کلاس‌های اشتراکی';
}

function updateExportControls() {
    const listEl = document.getElementById('class-share-export-list');
    const exportBtn = document.getElementById('class-share-export-btn');
    const selectAllBtn = document.getElementById('class-share-select-all-btn');
    if (!listEl || !exportBtn) return;

    const checkboxes = Array.from(listEl.querySelectorAll('input[type="checkbox"]'));
    const checkedCount = checkboxes.filter(cb => cb.checked).length;

    exportBtn.disabled = checkedCount === 0;
    exportBtn.textContent = checkedCount > 0
        ? `ایجاد فایل اشتراکی (${checkedCount.toLocaleString('fa-IR')})`
        : 'ایجاد فایل اشتراکی';

    if (selectAllBtn) {
        const allSelected = checkboxes.length > 0 && checkedCount === checkboxes.length;
        selectAllBtn.textContent = allSelected ? 'لغو انتخاب همه' : 'انتخاب همه';
        selectAllBtn.hidden = checkboxes.length <= 1;
    }
}

function renderExportClassList() {
    const listEl = document.getElementById('class-share-export-list');
    const selectAllBtn = document.getElementById('class-share-select-all-btn');
    const exportBtn = document.getElementById('class-share-export-btn');
    if (!listEl || !exportBtn) return;

    listEl.innerHTML = '';
    const entries = getActiveClassroomEntries();

    if (entries.length === 0) {
        const emptyLi = document.createElement('li');
        emptyLi.className = 'class-share-empty';
        emptyLi.textContent = 'هنوز کلاسی برای اشتراک‌گذاری وجود ندارد.';
        listEl.appendChild(emptyLi);
        if (selectAllBtn) selectAllBtn.hidden = true;
        exportBtn.disabled = true;
        exportBtn.textContent = 'ایجاد فایل اشتراکی';
        return;
    }

    entries.forEach(([key, cls]) => {
        const li = document.createElement('li');
        li.className = 'class-share-item';

        const label = document.createElement('label');
        label.className = 'class-share-item-label';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = key;
        checkbox.checked = entries.length === 1;
        checkbox.addEventListener('change', updateExportControls);

        const infoWrap = document.createElement('div');
        infoWrap.className = 'class-share-item-info';

        const nameSpan = document.createElement('span');
        nameSpan.className = 'class-share-item-name';
        const displayName = cls.info?.name || key;
        nameSpan.dir = detectTextDirection(displayName);
        nameSpan.textContent = displayName;

        const studentCount = getActiveItems(cls.students).length;
        const countSpan = document.createElement('span');
        countSpan.className = 'class-share-item-meta';
        countSpan.textContent = `${studentCount.toLocaleString('fa-IR')} دانش‌آموز`;

        infoWrap.appendChild(nameSpan);
        infoWrap.appendChild(countSpan);

        label.appendChild(checkbox);
        label.appendChild(infoWrap);
        li.appendChild(label);
        listEl.appendChild(li);
    });

    updateExportControls();
}

function updateImportConfirmButton() {
    const previewListEl = document.getElementById('class-share-preview-list');
    const confirmBtn = document.getElementById('class-share-import-confirm-btn');
    if (!previewListEl || !confirmBtn) return;

    const checkedCount = previewListEl.querySelectorAll('input[type="checkbox"]:checked').length;
    confirmBtn.disabled = checkedCount === 0;
    confirmBtn.textContent = checkedCount > 0
        ? `افزودن کلاس‌ها (${checkedCount.toLocaleString('fa-IR')})`
        : 'افزودن کلاس‌ها';
}

function renderImportPreview(parsedResult, fileName) {
    const summaryEl = document.getElementById('class-share-preview-summary');
    const previewListEl = document.getElementById('class-share-preview-list');
    if (!summaryEl || !previewListEl) return;

    pendingImportClassrooms = parsedResult.classrooms;
    const entries = Object.entries(parsedResult.classrooms);
    const totalStudents = entries.reduce((sum, [, cls]) => sum + cls.students.length, 0);

    summaryEl.textContent = '';
    const line1 = document.createElement('div');
    line1.textContent = `این فایل شامل ${entries.length.toLocaleString('fa-IR')} کلاس و مجموعاً ${totalStudents.toLocaleString('fa-IR')} دانش‌آموز است (بدون هیچ‌گونه نمره یا سابقه).`;
    summaryEl.appendChild(line1);

    if (fileName) {
        const fileLine = document.createElement('div');
        fileLine.className = 'class-share-preview-filename';
        fileLine.dir = 'ltr';
        fileLine.textContent = fileName;
        summaryEl.appendChild(fileLine);
    }

    previewListEl.innerHTML = '';

    entries.forEach(([key, sharedCls]) => {
        const li = document.createElement('li');
        li.className = 'class-share-preview-card';

        const headerLabel = document.createElement('label');
        headerLabel.className = 'class-share-item-label';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = key;
        checkbox.checked = true;
        checkbox.addEventListener('change', updateImportConfirmButton);

        const infoWrap = document.createElement('div');
        infoWrap.className = 'class-share-item-info';

        const nameSpan = document.createElement('span');
        nameSpan.className = 'class-share-item-name';
        nameSpan.dir = detectTextDirection(sharedCls.info.name);
        nameSpan.textContent = sharedCls.info.name;

        const countSpan = document.createElement('span');
        countSpan.className = 'class-share-item-meta';
        countSpan.textContent = `${sharedCls.students.length.toLocaleString('fa-IR')} دانش‌آموز`;

        infoWrap.appendChild(nameSpan);
        infoWrap.appendChild(countSpan);

        headerLabel.appendChild(checkbox);
        headerLabel.appendChild(infoWrap);
        li.appendChild(headerLabel);

        // Warn gently if a class with the same name already exists
        if (classrooms[sharedCls.info.name]) {
            const uniqueName = getUniqueClassName(sharedCls.info.name, classrooms);
            const conflictNote = document.createElement('div');
            conflictNote.className = 'class-share-conflict-note';
            conflictNote.textContent = `کلاسی با این نام وجود دارد؛ با نام «${uniqueName}» اضافه خواهد شد.`;
            li.appendChild(conflictNote);
        }

        // Student names preview (collapsible)
        if (sharedCls.students.length > 0) {
            const details = document.createElement('details');
            details.className = 'class-share-students-details';
            if (entries.length === 1) {
                details.open = true;
            }

            const summary = document.createElement('summary');
            summary.textContent = 'مشاهده لیست دانش‌آموزان';
            details.appendChild(summary);

            const studentsUl = document.createElement('ul');
            studentsUl.className = 'class-share-students-preview';

            const sortedPreview = sortStudents([...sharedCls.students]);
            sortedPreview.forEach(st => {
                const stLi = document.createElement('li');
                stLi.dir = detectTextDirection(st.identity.name);
                stLi.textContent = st.identity.name;
                studentsUl.appendChild(stLi);
            });

            details.appendChild(studentsUl);
            li.appendChild(details);
        }

        previewListEl.appendChild(li);
    });

    updateImportConfirmButton();
    showSharePreviewView();
}

export function openClassShareModal() {
    showShareMainView();
    renderExportClassList();
    ui.openModal('class-share-modal');
}

export function initClassSharingUI() {
    const navBtn = document.getElementById('share-classes-nav-btn');
    const fileInput = document.getElementById('share-classes-file-input');
    const modal = document.getElementById('class-share-modal');
    const closeBtn = document.getElementById('class-share-close-btn');
    const selectAllBtn = document.getElementById('class-share-select-all-btn');
    const exportBtn = document.getElementById('class-share-export-btn');
    const importTriggerBtn = document.getElementById('class-share-import-trigger-btn');
    const importBackBtn = document.getElementById('class-share-import-back-btn');
    const importConfirmBtn = document.getElementById('class-share-import-confirm-btn');

    if (!navBtn || !modal) return;

    navBtn.addEventListener('click', () => {
        closeSideNav();
        if (state.isDemoMode) {
            showBottomUpNotification('⚠️ اشتراک کلاس‌ها در حالت نمایش (Demo) غیرفعال است.');
            return;
        }
        openClassShareModal();
    });

    const handleCloseModal = () => {
        pendingImportClassrooms = null;
        ui.closeActiveModal();
    };

    if (closeBtn) {
        closeBtn.addEventListener('click', handleCloseModal);
    }

    modal.addEventListener('click', (event) => {
        if (event.target === modal) {
            handleCloseModal();
        }
    });

    if (selectAllBtn) {
        selectAllBtn.addEventListener('click', () => {
            const listEl = document.getElementById('class-share-export-list');
            if (!listEl) return;
            const checkboxes = Array.from(listEl.querySelectorAll('input[type="checkbox"]'));
            const shouldSelectAll = checkboxes.some(cb => !cb.checked);
            checkboxes.forEach(cb => {
                cb.checked = shouldSelectAll;
            });
            updateExportControls();
        });
    }

    if (exportBtn) {
        exportBtn.addEventListener('click', async () => {
            if (state.isDemoMode) {
                showBottomUpNotification('⚠️ اشتراک کلاس‌ها در حالت نمایش (Demo) غیرفعال است.');
                return;
            }

            const listEl = document.getElementById('class-share-export-list');
            if (!listEl) return;

            const selectedKeys = Array.from(listEl.querySelectorAll('input[type="checkbox"]:checked'))
                .map(cb => cb.value);

            if (selectedKeys.length === 0) {
                showBottomUpNotification('⚠️ لطفاً حداقل یک کلاس را انتخاب کنید.');
                return;
            }

            exportBtn.disabled = true;
            exportBtn.textContent = 'در حال آماده‌سازی...';

            const fileToShare = await prepareClassShareFile(selectedKeys);

            updateExportControls();

            if (!fileToShare) {
                showBottomUpNotification('❌ خطا در ایجاد فایل اشتراک کلاس.');
                return;
            }

            ui.closeActiveModal();
            await deliverShareFile(fileToShare);
        });
    }

    if (importTriggerBtn && fileInput) {
        importTriggerBtn.addEventListener('click', () => {
            if (state.isDemoMode) {
                showBottomUpNotification('⚠️ ورود کلاس اشتراکی در حالت نمایش (Demo) غیرفعال است.');
                return;
            }
            fileInput.click();
        });
    }

    if (fileInput) {
        fileInput.addEventListener('change', (event) => {
            const file = event.target.files?.[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = async (e) => {
                const fileContent = e.target?.result;
                const parsedResult = await parseClassShareFileContent(fileContent);

                if (!parsedResult.ok) {
                    showBottomUpNotification(parsedResult.message, 4500);
                    return;
                }

                renderImportPreview(parsedResult, file.name);
            };
            reader.onerror = () => {
                showBottomUpNotification('❌ خطا در خواندن فایل انتخاب‌شده.');
            };
            reader.readAsText(file);
            event.target.value = '';
        });
    }

    if (importBackBtn) {
        importBackBtn.addEventListener('click', () => {
            showShareMainView();
            renderExportClassList();
        });
    }

    if (importConfirmBtn) {
        importConfirmBtn.addEventListener('click', () => {
            if (state.isDemoMode) {
                showBottomUpNotification('⚠️ ورود کلاس اشتراکی در حالت نمایش (Demo) غیرفعال است.');
                return;
            }
            if (!pendingImportClassrooms) return;

            const previewListEl = document.getElementById('class-share-preview-list');
            if (!previewListEl) return;

            const selectedKeys = Array.from(previewListEl.querySelectorAll('input[type="checkbox"]:checked'))
                .map(cb => cb.value);

            if (selectedKeys.length === 0) {
                showBottomUpNotification('⚠️ لطفاً حداقل یک کلاس را برای ورود انتخاب کنید.');
                return;
            }

            const result = importSharedClasses(pendingImportClassrooms, selectedKeys, classrooms);
            pendingImportClassrooms = null;

            ui.closeActiveModal();
            ui.renderClassList();
            ui.showPage('class-management-page');

            showBottomUpNotification(
                `✅ ${result.importedCount.toLocaleString('fa-IR')} کلاس با ${result.importedStudentCount.toLocaleString('fa-IR')} دانش‌آموز اضافه شد.`,
                4000
            );
        });
    }
}
