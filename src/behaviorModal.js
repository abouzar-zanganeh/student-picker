// @ts-nocheck
/* ==========================================================================
   behaviorModal.js
   --------------------------------------------------------------------------
   Reusable modal and helpers for adding, editing, and deleting positive /
   negative behavior entries from Selector, Attendance, and Student Profile.
   ========================================================================== */

import * as state from './state.js';
import { currentClassroom, selectedSession, saveData, getSessionDisplayMap } from './state.js';
import {
    parseBehaviorPoints,
    buildBehaviorPresetValues,
    formatBehaviorTooltip
} from './classroomUtils.js';
import { formatDecimalNumber, roundToDecimals } from './models.js';
import { detectTextDirection, setAutoDirectionOnInput } from './otherUtils.js';
import * as logManager from './logManager.js';
import { openModal, closeActiveModal } from './ui.js';
import { showCustomConfirm, showBottomUpNotification } from './notifyingMessaging.js';

let activeModalCleanup = null;

/**
 * Safely renders multi-line user text with per-line RTL/LTR detection.
 */
export function appendSafeMultiLineText(container, text) {
    if (!container || !text || !String(text).trim()) return;
    const lines = String(text).split('\n');
    lines.forEach(line => {
        const div = document.createElement('div');
        div.dir = detectTextDirection(line);
        div.textContent = line || '\u00A0';
        container.appendChild(div);
    });
}

/**
 * Counts decimal places in a normalized numeric string (e.g. "1.25" -> 2).
 */
function countDecimalPlaces(rawStr) {
    const normalized = String(rawStr || '')
        .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0))
        .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
        .replace(/[٫,]/g, '.')
        .trim();
    const parts = normalized.split('.');
    return parts.length === 2 ? parts[1].length : 0;
}

/**
 * Formats a session + date label for a behavior entry.
 */
export function formatBehaviorEntryMeta(entry, classroom) {
    const dateStr = new Date(entry.timestamp).toLocaleDateString('fa-IR');
    let text = dateStr;
    if (entry.sessionNumber !== null && entry.sessionNumber !== undefined && classroom) {
        const displayMap = getSessionDisplayMap(classroom);
        const displayNum = displayMap.get(entry.sessionNumber) || entry.sessionNumber;
        text = `جلسه ${displayNum} - ${dateStr}`;
    }
    if (entry.updatedAt) {
        text += ' (ویرایش‌شده)';
    }
    return text;
}

/**
 * Builds compact positive/negative count chips with a detailed tooltip showing point sums.
 */
export function createBehaviorBadgesElement(summary, {
    targetLabel = 'میانگین',
    alwaysShow = true,
    compact = false,
    onClick = null
} = {}) {
    const wrapper = document.createElement(onClick ? 'button' : 'span');
    if (onClick) {
        wrapper.type = 'button';
    }
    wrapper.className = `behavior-badges${compact ? ' compact' : ''}${onClick ? ' clickable' : ''}`;
    wrapper.title = formatBehaviorTooltip(summary, targetLabel);

    const hasPos = summary.positiveCount > 0;
    const hasNeg = summary.negativeCount > 0;
    if (!alwaysShow && !hasPos && !hasNeg) {
        return null;
    }

    if (alwaysShow || hasPos) {
        const posSpan = document.createElement('span');
        posSpan.className = `behavior-badge positive${!hasPos ? ' is-zero' : ''}`;
        posSpan.textContent = `+${summary.positiveCount}`;
        wrapper.appendChild(posSpan);
    }

    if (alwaysShow || hasNeg) {
        const negSpan = document.createElement('span');
        negSpan.className = `behavior-badge negative${!hasNeg ? ' is-zero' : ''}`;
        negSpan.textContent = `−${summary.negativeCount}`;
        wrapper.appendChild(negSpan);
    }

    if (onClick) {
        wrapper.addEventListener('click', (e) => {
            e.stopPropagation();
            onClick(e);
        });
    }

    return wrapper;
}

/**
 * Prompts confirmation, moves a behavior entry to the Trash Bin (soft delete),
 * logs the action, and invokes callbacks.
 */
export function deleteBehaviorEntryWithConfirm({
    student,
    entry,
    classroom = currentClassroom,
    onDeleted = null,
    onCancel = null
}) {
    if (!student || !entry || !classroom) return;
    const typeLabel = entry.type === 'positive' ? 'مثبت' : 'منفی';
    const settings = classroom.getBehaviorSettings();
    const formattedPts = formatDecimalNumber(entry.points, settings.decimalPlaces);
    const sign = entry.type === 'positive' ? '+' : '−';

    closeActiveModal(() => {
        showCustomConfirm(
            `آیا از انتقال امتیاز ${typeLabel} (${sign}${formattedPts}) برای «${student.identity.name}» به سطل زباله مطمئن هستید؟`,
            () => {
                const trashEntry = {
                    id: `trash_${Date.now()}_${Math.random()}`,
                    timestamp: new Date().toISOString(),
                    type: 'discipline',
                    description: `امتیاز ${typeLabel} (${sign}${formattedPts}) برای «${student.identity.name}»${entry.comment ? ` - ${entry.comment.slice(0, 40)}` : ''}`,
                    restoreData: {
                        entryId: entry.id,
                        studentId: student.identity.studentId,
                        classId: classroom.info.scheduleCode
                    }
                };

                entry.isDeleted = true;
                state.addToTrashBin(trashEntry);
                saveData();

                logManager.addLog(
                    classroom.info.name,
                    `امتیاز ${typeLabel} (${sign}${formattedPts}) دانش‌آموز «${student.identity.name}» به سطل زباله منتقل شد.`,
                    { type: 'VIEW_TRASH' }
                );

                showBottomUpNotification(`✅ امتیاز ${typeLabel} به سطل زباله منتقل شد.`);
                if (typeof onDeleted === 'function') onDeleted();
            },
            {
                confirmText: 'تایید انتقال',
                confirmClass: 'btn-warning',
                onCancel: () => {
                    if (typeof onCancel === 'function') onCancel();
                }
            }
        );
    });
}

/**
 * Opens the reusable behavior modal to add, edit, or remove positive/negative entries.
 */
export function showBehaviorModal({
    student,
    classroom = currentClassroom,
    session = selectedSession,
    initialType = 'positive',
    editEntry = null,
    source = 'profile',
    onChange = null,
    onClose = null
} = {}) {
    if (!student || !classroom) return;

    const modal = document.getElementById('behavior-modal');
    if (!modal) {
        console.error('behavior-modal not found in DOM');
        return;
    }

    if (typeof activeModalCleanup === 'function') {
        activeModalCleanup();
        activeModalCleanup = null;
    }

    const titleEl = document.getElementById('behavior-modal-title');
    const closeBtn = document.getElementById('behavior-modal-close-btn');
    const studentLabelEl = document.getElementById('behavior-modal-student-label');
    const posBtn = document.getElementById('behavior-type-positive-btn');
    const negBtn = document.getElementById('behavior-type-negative-btn');
    const pointsInput = document.getElementById('behavior-points-input');
    const presetsContainer = document.getElementById('behavior-presets-container');
    const errorEl = document.getElementById('behavior-error-msg');
    const commentInput = document.getElementById('behavior-comment-input');
    const cancelEditBtn = document.getElementById('behavior-cancel-edit-btn');
    const submitBtn = document.getElementById('behavior-submit-btn');
    const summaryEl = document.getElementById('behavior-modal-summary');
    const recentListEl = document.getElementById('behavior-recent-list');

    const settings = classroom.getBehaviorSettings();
    const targetLabel = classroom.getBehaviorTargetLabel();

    let currentType = editEntry ? editEntry.type : (initialType === 'negative' ? 'negative' : 'positive');
    let editingEntryId = editEntry ? editEntry.id : null;

    const setError = (msg) => {
        if (!errorEl) return;
        if (msg) {
            errorEl.textContent = msg;
            errorEl.hidden = false;
        } else {
            errorEl.textContent = '';
            errorEl.hidden = true;
        }
    };

    const getDefaultForType = (type) => (
        type === 'negative' ? settings.defaultNegative : settings.defaultPositive
    );

    const updatePresetActiveHighlight = () => {
        const parsed = parseBehaviorPoints(pointsInput.value);
        presetsContainer.querySelectorAll('.behavior-preset-btn').forEach(btn => {
            const btnVal = Number(btn.dataset.value);
            btn.classList.toggle('active', parsed !== null && Math.abs(btnVal - parsed) < 1e-9);
        });
    };

    const renderPresets = () => {
        presetsContainer.innerHTML = '';
        const defaultVal = getDefaultForType(currentType);
        const presets = buildBehaviorPresetValues(defaultVal, settings.decimalPlaces);

        presets.forEach(val => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'behavior-preset-btn';
            btn.dataset.value = String(val);
            const isDefault = Math.abs(val - defaultVal) < 1e-9;
            if (isDefault) btn.classList.add('is-default');
            const sign = currentType === 'negative' ? '−' : '+';
            btn.textContent = isDefault ? `${sign}${formatDecimalNumber(val, settings.decimalPlaces)} ★` : `${sign}${formatDecimalNumber(val, settings.decimalPlaces)}`;
            btn.title = isDefault ? 'مقدار پیش‌فرض کلاس' : 'انتخاب سریع';
            btn.addEventListener('click', () => {
                pointsInput.value = formatDecimalNumber(val, settings.decimalPlaces);
                setError('');
                updatePresetActiveHighlight();
            });
            presetsContainer.appendChild(btn);
        });

        updatePresetActiveHighlight();
    };

    const syncFormUI = () => {
        const isEdit = Boolean(editingEntryId);
        const isPos = currentType === 'positive';

        titleEl.textContent = isEdit ? 'ویرایش امتیاز رفتاری' : 'ثبت مثبت / منفی';
        posBtn.classList.toggle('active', isPos);
        negBtn.classList.toggle('active', !isPos);

        cancelEditBtn.hidden = !isEdit;
        submitBtn.className = isPos ? 'btn-success' : 'btn-danger';
        submitBtn.textContent = isEdit
            ? 'ذخیره تغییرات'
            : (isPos ? 'ثبت مثبت' : 'ثبت منفی');

        renderPresets();
    };

    const populateForAdd = (type) => {
        editingEntryId = null;
        currentType = type === 'negative' ? 'negative' : 'positive';
        pointsInput.value = formatDecimalNumber(getDefaultForType(currentType), settings.decimalPlaces);
        commentInput.value = '';
        commentInput.dispatchEvent(new Event('input', { bubbles: true }));
        setError('');
        syncFormUI();
    };

    const populateForEdit = (entry) => {
        editingEntryId = entry.id;
        currentType = entry.type;
        pointsInput.value = formatDecimalNumber(entry.points, settings.decimalPlaces);
        commentInput.value = entry.comment || '';
        commentInput.dispatchEvent(new Event('input', { bubbles: true }));
        setError('');
        syncFormUI();
        pointsInput.focus();
        pointsInput.select?.();
    };

    const renderRecentEntries = () => {
        const summary = student.getBehaviorSummary(settings.decimalPlaces);
        const netSign = summary.netPoints > 0 ? '+' : '';
        summaryEl.innerHTML = '';

        const posSummary = document.createElement('span');
        posSummary.className = 'behavior-badge positive';
        posSummary.textContent = `+${summary.positiveCount} (${formatDecimalNumber(summary.positiveSum, settings.decimalPlaces)})`;

        const negSummary = document.createElement('span');
        negSummary.className = 'behavior-badge negative';
        negSummary.textContent = `−${summary.negativeCount} (${formatDecimalNumber(summary.negativeSum, settings.decimalPlaces)})`;

        const netSummary = document.createElement('span');
        netSummary.className = 'behavior-net-pill';
        netSummary.textContent = `خالص: ${netSign}${formatDecimalNumber(summary.netPoints, settings.decimalPlaces)}`;

        summaryEl.appendChild(posSummary);
        summaryEl.appendChild(negSummary);
        summaryEl.appendChild(netSummary);

        recentListEl.innerHTML = '';
        const entries = student.getActiveBehaviorEntries();

        if (entries.length === 0) {
            const emptyLi = document.createElement('li');
            emptyLi.className = 'behavior-recent-empty';
            emptyLi.textContent = 'هنوز موردی ثبت نشده است.';
            recentListEl.appendChild(emptyLi);
            return;
        }

        entries.forEach(entry => {
            const li = document.createElement('li');
            li.className = `behavior-recent-item ${entry.type}`;
            if (editingEntryId === entry.id) {
                li.classList.add('is-editing');
            }

            const infoDiv = document.createElement('div');
            infoDiv.className = 'behavior-recent-info';

            const topRow = document.createElement('div');
            topRow.className = 'behavior-recent-top';

            const ptsBadge = document.createElement('span');
            ptsBadge.className = `behavior-entry-points ${entry.type}`;
            const sign = entry.type === 'positive' ? '+' : '−';
            ptsBadge.textContent = `${sign}${formatDecimalNumber(entry.points, settings.decimalPlaces)}`;

            const metaSpan = document.createElement('span');
            metaSpan.className = 'behavior-entry-meta';
            metaSpan.textContent = formatBehaviorEntryMeta(entry, classroom);

            topRow.appendChild(ptsBadge);
            topRow.appendChild(metaSpan);
            infoDiv.appendChild(topRow);

            if (entry.comment) {
                const commentDiv = document.createElement('div');
                commentDiv.className = 'behavior-entry-comment';
                appendSafeMultiLineText(commentDiv, entry.comment);
                infoDiv.appendChild(commentDiv);
            }

            const actionsDiv = document.createElement('div');
            actionsDiv.className = 'behavior-recent-actions';

            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.className = 'btn-icon';
            editBtn.textContent = '✏️';
            editBtn.title = 'ویرایش';
            editBtn.addEventListener('click', () => {
                populateForEdit(entry);
                renderRecentEntries();
            });

            const deleteBtn = document.createElement('button');
            deleteBtn.type = 'button';
            deleteBtn.className = 'btn-icon delete-item-btn';
            deleteBtn.textContent = '🗑️';
            deleteBtn.title = 'حذف';
            deleteBtn.addEventListener('click', () => {
                deleteBehaviorEntryWithConfirm({
                    student,
                    entry,
                    classroom,
                    onDeleted: () => {
                        if (typeof onChange === 'function') onChange();
                        showBehaviorModal({
                            student,
                            classroom,
                            session,
                            initialType: currentType,
                            source,
                            onChange,
                            onClose
                        });
                    },
                    onCancel: () => {
                        showBehaviorModal({
                            student,
                            classroom,
                            session,
                            initialType: currentType,
                            editEntry: editingEntryId === entry.id ? entry : null,
                            source,
                            onChange,
                            onClose
                        });
                    }
                });
            });

            actionsDiv.appendChild(editBtn);
            actionsDiv.appendChild(deleteBtn);

            li.appendChild(infoDiv);
            li.appendChild(actionsDiv);
            recentListEl.appendChild(li);
        });
    };

    const handleTypeSwitch = (nextType) => {
        if (currentType === nextType) return;
        currentType = nextType;
        if (!editingEntryId) {
            pointsInput.value = formatDecimalNumber(getDefaultForType(currentType), settings.decimalPlaces);
        }
        setError('');
        syncFormUI();
    };

    const handleSubmit = () => {
        const rawPoints = pointsInput.value;
        const parsed = parseBehaviorPoints(rawPoints);
        if (parsed === null) {
            setError('لطفاً یک عدد مثبت معتبر وارد کنید.');
            pointsInput.focus();
            return;
        }

        const decimalsUsed = countDecimalPlaces(rawPoints);
        if (decimalsUsed > settings.decimalPlaces) {
            setError(
                settings.decimalPlaces === 0
                    ? 'در تنظیمات این کلاس فقط اعداد صحیح مجاز هستند.'
                    : `حداکثر ${settings.decimalPlaces} رقم اعشار در تنظیمات این کلاس مجاز است.`
            );
            pointsInput.focus();
            return;
        }

        const cleanPoints = roundToDecimals(parsed, settings.decimalPlaces);
        const comment = commentInput.value.trim();
        const typeLabel = currentType === 'positive' ? 'مثبت' : 'منفی';
        const sign = currentType === 'positive' ? '+' : '−';

        if (editingEntryId) {
            const updated = student.updateBehaviorEntry(editingEntryId, {
                type: currentType,
                points: cleanPoints,
                comment
            });
            if (updated) {
                saveData();
                logManager.addLog(
                    classroom.info.name,
                    `امتیاز ${typeLabel} (${sign}${formatDecimalNumber(cleanPoints, settings.decimalPlaces)}) برای «${student.identity.name}» ویرایش شد.`,
                    { type: 'VIEW_STUDENT_PROFILE', studentId: student.identity.studentId }
                );
                showBottomUpNotification(`✅ امتیاز ${typeLabel} ویرایش شد.`);
                if (typeof onChange === 'function') onChange();
                handleClose();
            }
            return;
        }

        const sessionNumber = session ? session.sessionNumber : null;
        student.addBehaviorEntry({
            type: currentType,
            points: cleanPoints,
            comment,
            sessionNumber,
            source
        });
        saveData();

        logManager.addLog(
            classroom.info.name,
            `امتیاز ${typeLabel} (${sign}${formatDecimalNumber(cleanPoints, settings.decimalPlaces)}) برای «${student.identity.name}» ثبت شد.`,
            { type: 'VIEW_STUDENT_PROFILE', studentId: student.identity.studentId }
        );
        showBottomUpNotification(`✅ امتیاز ${typeLabel} (${sign}${formatDecimalNumber(cleanPoints, settings.decimalPlaces)}) برای ${student.identity.name} ثبت شد.`);

        if (typeof onChange === 'function') onChange();
        handleClose();
    };

    const handleClose = () => {
        if (typeof onClose === 'function') {
            closeActiveModal(() => onClose());
        } else {
            closeActiveModal();
        }
    };

    const handlePointsInput = () => {
        setError('');
        updatePresetActiveHighlight();
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit();
        }
    };

    const onPosClick = () => handleTypeSwitch('positive');
    const onNegClick = () => handleTypeSwitch('negative');
    const onCancelEdit = () => {
        populateForAdd(currentType);
        renderRecentEntries();
    };

    posBtn.addEventListener('click', onPosClick);
    negBtn.addEventListener('click', onNegClick);
    cancelEditBtn.addEventListener('click', onCancelEdit);
    submitBtn.addEventListener('click', handleSubmit);
    closeBtn.addEventListener('click', handleClose);
    pointsInput.addEventListener('input', handlePointsInput);
    pointsInput.addEventListener('keydown', handleKeyDown);
    setAutoDirectionOnInput(commentInput);

    activeModalCleanup = () => {
        posBtn.removeEventListener('click', onPosClick);
        negBtn.removeEventListener('click', onNegClick);
        cancelEditBtn.removeEventListener('click', onCancelEdit);
        submitBtn.removeEventListener('click', handleSubmit);
        closeBtn.removeEventListener('click', handleClose);
        pointsInput.removeEventListener('input', handlePointsInput);
        pointsInput.removeEventListener('keydown', handleKeyDown);
    };

    // Header label with current target info
    studentLabelEl.textContent = `${student.identity.name} • اعمال روی: ${targetLabel}`;

    if (editEntry) {
        populateForEdit(editEntry);
    } else {
        populateForAdd(initialType);
    }
    renderRecentEntries();

    openModal('behavior-modal');
    setTimeout(() => {
        pointsInput.focus();
        pointsInput.select?.();
    }, 50);
}
