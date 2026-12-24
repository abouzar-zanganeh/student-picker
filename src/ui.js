// @ts-nocheck
/* ==========================================================================
   ui.js introduction
   --------------------------------------------------------------------------
   This JS file handles all direct DOM manipulation, UI rendering, and 
   specific user interface event interactions.
   ========================================================================== */

import * as state from './state.js';
import { getBackupSnapshots, deleteBackupSnapshot } from './db.js';

import { initiateBackupProcess, processRestore } from './backup.js';

import {
    getActiveItems, getSessionDisplayMap, permanentlyDeleteStudent,
    permanentlyDeleteSession, permanentlyDeleteCategory,
    permanentlyDeleteScore, permanentlyDeleteNote, permanentlyDeleteBehaviorEntry,
    setDisplayedWinnerID, displayedWinnerID, currentClassroom, selectedSession, saveData
} from './state.js';

import {
    detectTextDirection, renderMultiLineText,
    parseStudentName, sortStudents, setupDoubleAction,
    setupAutoSelectOnFocus, flashElement, scrollToElement, attachUniversalContextMenu,
    getCurrentView,
    setupLongPress,
    setAutoDirectionOnInput,
    focusAndPrepareInput,
    formatPersianDate
} from './otherUtils.js';
import { hideKeyboard } from './keyboard.js';

import { setupKeyboardShortcutOnElement } from './keyboard.js';
import { getLogsForClass, renameClassroomLog } from './logManager.js';
import * as logManager from './logManager.js';
import { Category, EDUCATIONAL_SYSTEMS, formatDecimalNumber } from './models.js';
import { handleUndoLastSelection, toggleSelectionModes, syncAssessmentModeUI } from './main.js';
import JSZip from 'jszip';

import { toJalaali, toGregorian } from 'jalaali-js';
import { showReportConfigModal } from './reports.js';
import { showCustomConfirm, showBottomUpNotification, showLatenessModal } from './notifyingMessaging.js';
import { getAbsentStudents, getPresentStudents, getUnknownAttendanceStudents, countHomeworkStatus, getStudentWarnings, getStudentLatenessSummary, formatBehaviorTooltip } from './classroomUtils.js';
import { showReportToAdminModal, showClassReportToAdminModal } from './adminReporting.js';
import {
    showBehaviorModal,
    deleteBehaviorEntryWithConfirm,
    appendSafeMultiLineText,
    formatBehaviorEntryMeta,
    createBehaviorBadgesElement
} from './behaviorModal.js';

// --- HTML Elements ---
export const classManagementPage = document.getElementById('class-management-page');

// Elements for the add-class modal
export const openAddClassModalBtn = document.getElementById('open-add-class-modal-btn');
export const addClassModal = document.getElementById('add-class-modal');
export const modalNewClassNameInput = document.getElementById('modal-new-class-name');
export const modalAddClassSystemSelect = document.getElementById('modal-add-class-system');
export const modalAddClassLevelSelect = document.getElementById('modal-add-class-level');
export const confirmAddClassBtn = document.getElementById('confirm-add-class-btn');
export const cancelAddClassBtn = document.getElementById('cancel-add-class-btn');

export const classListUl = document.getElementById('class-list');
export const undoToast = document.getElementById('undo-toast');
export const undoMessage = document.getElementById('undo-message');
export const undoBtn = document.getElementById('undo-btn');
export const settingsPage = document.getElementById('settings-page');
export const settingsClassNameHeader = document.getElementById('settings-class-name-header');
export const settingsStudentListUl = document.getElementById('settings-student-list');
export const categoryListUl = document.getElementById('category-list');
export const backToSessionsBtn = document.getElementById('back-to-sessions-btn');
export const newStudentNameInput = document.getElementById('new-student-name');
export const addStudentBtn = document.getElementById('add-student-btn');
export const pasteArea = document.getElementById('paste-area');
export const processPasteBtn = document.getElementById('process-paste-btn');
export const csvPreviewPage = document.getElementById('csv-preview-page');
export const csvPreviewList = document.getElementById('csv-preview-list');
export const csvConfirmBtn = document.getElementById('csv-confirm-btn');
export const csvCancelBtn = document.getElementById('csv-cancel-btn');
export const importCsvBtn = document.getElementById('import-csv-btn');
export const csvFileInput = document.getElementById('csv-file-input');
export const columnMappingPage = document.getElementById('column-mapping-page');
export const columnSelectDropdown = document.getElementById('column-select-dropdown');
export const confirmColumnBtn = document.getElementById('confirm-column-btn');
export const cancelImportBtn = document.getElementById('cancel-import-btn');


export const appHeader = document.querySelector('.app-header');
export const selectStudentBtn = document.getElementById('select-student-btn');

export const newSessionBtn = document.getElementById('new-session-btn');

export const selectStudentBtnWrapper = document.getElementById('select-student-btn-wrapper');

export const assessmentModeLabel = document.getElementById('assessment-mode-label');
export const categoryWeightLabel = document.getElementById('category-weight-label');

export const attendancePage = document.getElementById('attendance-page');
export const attendanceListUl = document.getElementById('attendance-list');
export const finishAttendanceBtn = document.getElementById('finish-attendance-btn');
export const classListHeader = document.querySelector('#class-management-page h2');
export const studentStatsHeader = document.getElementById('student-stats-header');
export const hamburgerMenuBtn = document.getElementById('hamburger-menu-btn');
export const sideNavMenu = document.getElementById('side-nav-menu');
export const closeNavBtn = document.getElementById('close-nav-btn');
export const overlay = document.getElementById('overlay');
export const backupDataBtn = document.getElementById('backup-data-btn');
export const restoreDataBtn = document.getElementById('restore-data-btn');
export const restoreFileInput = document.getElementById('restore-file-input');
export const customConfirmModal = document.getElementById('custom-confirm-modal');
export const confirmModalMessage = document.getElementById('confirm-modal-message');
export const confirmModalCancelBtn = document.getElementById('confirm-modal-cancel-btn');
export const confirmModalConfirmBtn = document.getElementById('confirm-modal-confirm-btn');
export const secureConfirmModal = document.getElementById('secure-confirm-modal');
export const secureConfirmMessage = document.getElementById('secure-confirm-message');
export const secureConfirmCode = document.getElementById('secure-confirm-code');
export const secureConfirmInput = document.getElementById('secure-confirm-input');
export const secureConfirmCancelBtn = document.getElementById('secure-confirm-cancel-btn');
export const secureConfirmConfirmBtn = document.getElementById('secure-confirm-confirm-btn');
export const addNoteModal = document.getElementById('add-note-modal');
export const newNoteContent = document.getElementById('new-note-content');
export const classSaveNoteBtn = document.getElementById('class-save-note-btn');
export const cancelNoteBtn = document.getElementById('cancel-note-btn');
export const studentSearchInput = document.getElementById('student-search-input');
export const studentSearchResultsDiv = document.getElementById('student-search-results');
export const backToStudentPageBtn = document.getElementById('back-to-student-page-btn');
export const gradedCategoryPillsContainer = document.getElementById('graded-category-pills-container');
export const newScoreValueInput = document.getElementById('new-score-value');
export const newScoreCommentTextarea = document.getElementById('new-score-comment');
export const addScoreBtn = document.getElementById('add-score-btn');
export const profileStatsSummaryDiv = document.getElementById('profile-stats-summary');
export const profileScoresListUl = document.getElementById('profile-scores-list');
export const globalStudentSearchInput = document.getElementById('global-student-search-input');
export const globalStudentSearchResultsDiv = document.getElementById('global-student-search-results');

export const trashedClassesList = document.getElementById('trashed-classes-list');
export const trashedStudentsList = document.getElementById('trashed-students-list');
export const trashedSessionsList = document.getElementById('trashed-sessions-list');
export const trashedCategoriesList = document.getElementById('trashed-categories-list');
export const trashedNotesList = document.getElementById('trashed-notes-list');
export const trashedScoresList = document.getElementById('trashed-scores-list');
export const quickGradeFormWrapper = document.getElementById('quick-grade-form-wrapper');
export const quickScoreInput = document.getElementById('quick-score-input');
export const quickNoteTextarea = document.getElementById('quick-note-textarea');
export const quickGradeSubmitBtn = document.getElementById('quick-grade-submit-btn');
const categoryPillsContainer = document.getElementById('category-selection-container');
export const resultDiv = document.getElementById('selected-student-result');
export const contextMenu = document.getElementById('custom-context-menu');
export const breadcrumbContainer = document.getElementById('breadcrumb-container');

// ... modal for reporting on the context menu of main page ...
export const reportConfigModal = document.getElementById('report-config-modal');
export const reportColumnsContainer = document.getElementById('report-columns-container');
export const reportPrintBtn = document.getElementById('report-print-btn');
export const reportCancelBtn = document.getElementById('report-cancel-btn');

let winnerRemovalLongPressTimer = null;

let contextMenuTarget = null; // Tracks the LI element that was right-clicked

// for category modal on student page (when adding categories)
export const categoryModal = document.getElementById('category-modal');
export const categoryModalTitle = document.getElementById('category-modal-title');
export const newCategoryModalNameInput = document.getElementById('new-category-modal-name');
export const newCategoryModalIsGradedCheckbox = document.getElementById('new-category-modal-is-graded');
export const categoryModalCancelBtn = document.getElementById('category-modal-cancel-btn');
export const categoryModalSaveBtn = document.getElementById('category-modal-save-btn');

// for mass comment modal
export const massCommentModal = document.getElementById('mass-comment-modal');
export const massCommentModalTitle = document.getElementById('mass-comment-modal-title');
export const massCommentStudentCountMessage = document.getElementById('mass-comment-student-count-message');
export const massCommentContent = document.getElementById('mass-comment-content');
export const massCommentAppendCheckbox = document.getElementById('mass-comment-append-checkbox');
export const massCommentCancelBtn = document.getElementById('mass-comment-cancel-btn');
export const massCommentSaveBtn = document.getElementById('mass-comment-save-btn');
export const massCommentBtn = document.getElementById('mass-comment-btn');
export const attendanceMassActionsContainer = document.getElementById('attendance-mass-actions-container');

export const attendanceSearchInput = document.createElement('input');

export const sessionDashboardPage = document.getElementById('session-dashboard-page');

export const attendancePane = document.getElementById('attendance-pane');

// for educational system and level selects in settings page
export const settingsEduSystemSelect = document.getElementById('settings-edu-system');
export const settingsLevelSelect = document.getElementById('settings-level');

// Elements for schedule section in add-class modal
export const modalScheduleTextInput = document.getElementById('modal-schedule-text');
export const modalScheduleDaysContainer = document.getElementById('modal-schedule-days');
export const modalScheduleStartTimeInput = document.getElementById('modal-schedule-start-time');
export const modalScheduleEndTimeInput = document.getElementById('modal-schedule-end-time');
export const modalScheduleToggle = document.getElementById('modal-schedule-toggle');
export const modalScheduleContent = document.getElementById('modal-schedule-content');


export const newCategoryModalWeightInput = document.getElementById('new-category-modal-weight');

export const newCategoryModal = document.getElementById('category-modal');
export const newCategoryModalWeightGroup = document.getElementById('new-category-modal-weight-group');
export const openAddCategoryBtn = document.getElementById('open-add-category-btn');

export let fromAssessmentToNormalSelection = false;
export function setFromAssessmentToNormalSelection(value) {
    fromAssessmentToNormalSelection = value;
}

// Renders the session dashboard page with the specified initial tab
export function renderSessionDashboard(initialTab = 'selector') {
    if (!currentClassroom || !selectedSession) {
        showPage('class-management-page');
        return;
    }

    // This block sets up the content for the "Selector" pane
    initializeStudentPageUI();
    renderCategoryPills();
    renderStudentStatsList();

    renderAttendancePage();

    showPage('session-dashboard-page', { tab: initialTab });

    setupDashboardTabs();

    switchDashboardTab(initialTab);

    restoreSessionState();
}

// Switches the active tab in the session dashboard
export function switchDashboardTab(tabName) {
    const selectorTabBtn = document.getElementById('selector-tab-btn');
    const attendanceTabBtn = document.getElementById('attendance-tab-btn');
    const selectorPane = document.getElementById('selector-pane');


    const isSelector = tabName === 'selector';

    selectorTabBtn.classList.toggle('active', isSelector);
    attendanceTabBtn.classList.toggle('active', !isSelector);
    selectorPane.classList.toggle('active', isSelector);
    attendancePane.classList.toggle('active', !isSelector);
}

// Sets up event listeners for tab buttons in the session dashboard
export function setupDashboardTabs() {
    const selectorTabBtn = document.getElementById('selector-tab-btn');
    const attendanceTabBtn = document.getElementById('attendance-tab-btn');
    const selectorPane = document.getElementById('selector-pane');


    selectorTabBtn.addEventListener('click', () => {
        renderStudentStatsList();
        displayWinner();
        selectorTabBtn.classList.add('active');
        attendanceTabBtn.classList.remove('active');
        selectorPane.classList.add('active');
        attendancePane.classList.remove('active');
        showPage('session-dashboard-page', { tab: 'selector' });
    });

    attendanceTabBtn.addEventListener('click', () => {
        renderAttendancePage();
        attendanceTabBtn.classList.add('active');
        selectorTabBtn.classList.remove('active');
        attendancePane.classList.add('active');
        selectorPane.classList.remove('active');
        showPage('session-dashboard-page', { tab: 'attendance' });
    });

    setupDoubleAction(attendanceTabBtn, (e) => {
        // Standard switch
        switchDashboardTab('attendance');
        renderAttendancePage();

        // The double-action happens after the first click has already 
        // fired, so we just need to target the newly rendered input.
        setTimeout(() => {
            const searchInput = document.getElementById('attendance-search-input');
            if (searchInput) {
                searchInput.focus();
            }
        }, 100);
    });
}

export function handleUndo() {
    if (state.previousState) {
        const currentClassName = currentClassroom ? currentClassroom.info.name : null;

        const plainData = JSON.parse(state.previousState);
        state.rehydrateData(plainData);

        if (currentClassName && state.classrooms[currentClassName]) {
            state.setCurrentClassroom(state.classrooms[currentClassName]);
        } else {
            state.setCurrentClassroom(null);
        }

        if (currentClassroom) {
            renderSettingsStudentList();
            renderSettingsCategories();
            renderSessions();
        } else {
            renderClassList();
        }

        undoToast.classList.remove('show');
        clearTimeout(state.undoTimeout);
        state.setPreviousState(null);
    }
}

export function showRestoreConfirmModal(plainData, restoredFileName = null) {
    // --- Get references to the new modal's elements ---
    const modal = document.getElementById('restore-confirm-modal');
    const messageEl = document.getElementById('restore-modal-message');
    const appendCheckbox = document.getElementById('restore-append-checkbox');
    const appendLabel = document.querySelector('label[for="restore-append-checkbox"]'); // Get label to update text
    const cancelBtn = document.getElementById('restore-confirm-cancel-btn');
    const confirmBtn = document.getElementById('restore-confirm-confirm-btn');
    const warningEl = document.getElementById('restore-modal-warning');

    // Reset warning visibility
    warningEl.style.display = 'none';

    // Check if the backup is older than the last restore
    const backupTimestamp = plainData.metadata?.createdAt || 0; // Safe access
    if (state.userSettings.lastRestoreTimestamp && backupTimestamp < state.userSettings.lastRestoreTimestamp) {
        const backupDate = new Date(backupTimestamp).toLocaleDateString('fa-IR');
        const restoreDate = new Date(state.userSettings.lastRestoreTimestamp).toLocaleDateString('fa-IR');
        warningEl.textContent = `⚠️ هشدار: این فایل پشتیبان (${backupDate}) قدیمی‌تر از آخرین بازیابی شما (${restoreDate}) است.`;
        warningEl.style.display = 'block';
    }

    // --- Prepare the modal content ---
    const classroomsObj = plainData.data.classrooms || {};
    const classNames = Object.values(classroomsObj).map(c => c.info.name);
    const classCount = classNames.length;
    const classWord = classCount === 1 ? 'کلاس' : 'کلاس';

    // Build list of classes
    const classesListHtml = classNames.map(name =>
        `<li style="margin-bottom: 4px;">🔹 ${name}</li>`
    ).join('');

    messageEl.innerHTML = `
        <div style="margin-bottom: 10px;">
            فایل پشتیبان شامل <strong>${classCount} ${classWord}</strong> زیر است:
        </div>
        <ul style="
            margin: 0; 
            padding: 10px; 
            background-color: #f8f9fa; 
            border-radius: 5px; 
            border: 1px solid #e9ecef;
            list-style: none; 
            max-height: 150px; 
            overflow-y: auto;
            text-align: right;
        ">
            ${classesListHtml}
        </ul>
        <div style="margin-top: 15px;">
            لطفاً نحوه بازیابی را مشخص کنید.
        </div>
    `;

    // Update Checkbox Logic


    appendCheckbox.checked = false; // Default: Smart Sync (Unchecked)
    if (appendLabel) {
        appendLabel.textContent = "جایگزینی کامل (حذف داده‌های فعلی)";
    }

    // --- Define button actions ---
    const confirmHandler = () => {


        const isCleanRestore = appendCheckbox.checked;
        processRestore(plainData, isCleanRestore, restoredFileName); // Pass the new flag

        // Clean up and provide feedback
        confirmBtn.onclick = null; // Clean listener
        cancelBtn.onclick = null;
        modal.removeEventListener('click', confirmHandler);

        closeActiveModal();
        renderClassList();
        showPage('class-management-page');

        const modeText = isCleanRestore ? "پاک‌سازی و بازیابی" : "همگام‌سازی هوشمند";
        showBottomUpNotification(`✅ اطلاعات با موفقیت بازیابی شد (${modeText}).`);
    };

    const cancelHandler = () => {
        confirmBtn.onclick = null;
        cancelBtn.onclick = null;
        closeActiveModal();
    };

    confirmBtn.onclick = confirmHandler;
    cancelBtn.onclick = cancelHandler;

    openModal('restore-confirm-modal');
}

export function showCategoryModal(onSave, options = {}) {
    const {
        title = 'ایجاد دسته‌بندی جدید',
        initialName = '',
        initialIsGraded = false,
        initialWeight = 1,
        saveButtonText = 'ذخیره'
    } = options;

    // 1. Configure the modal's appearance
    categoryModalTitle.textContent = title;


    newCategoryModalNameInput.value = initialName;


    newCategoryModalIsGradedCheckbox.checked = initialIsGraded;

    syncWeightGroupVisibility();


    newCategoryModalWeightInput.value = initialWeight;

    categoryModalSaveBtn.textContent = saveButtonText;

    // 2. Set the callback function that will run on save
    state.setSaveCategoryCallback((categoryName, isGraded) => {


        const weight = parseFloat(newCategoryModalWeightInput.value) || 1;
        // Basic validation before executing the main callback
        if (!categoryName) {
            showBottomUpNotification('⚠️ لطفاً نام دسته‌بندی را وارد کنید.');
            return;
        }
        onSave(categoryName, isGraded, weight);
        closeActiveModal(); // Close the modal on successful save
    });



    // 3. Open the modal and focus the input
    openModal('category-modal');
    newCategoryModalNameInput.focus();
    if (initialName) {


        newCategoryModalNameInput.select();
    }


}

export function showMoveStudentModal(student, sourceClass) {
    // Find all other active classes to serve as possible destinations
    const destinationClasses = Object.values(state.classrooms)
        .filter(c => !c.isDeleted && c.info.name !== sourceClass.info.name);

    const modalTitle = document.getElementById('move-student-modal-title');
    const classSelect = document.getElementById('move-student-class-select');
    const confirmBtn = document.getElementById('move-student-confirm-btn');

    modalTitle.textContent = `انتقال دانش‌آموز: ${student.identity.name}`;
    classSelect.innerHTML = ''; // Clear previous options

    if (destinationClasses.length === 0) {
        classSelect.innerHTML = '<option value="">کلاس دیگری برای انتقال وجود ندارد</option>';


        confirmBtn.disabled = true;
    } else {
        destinationClasses.forEach(classroom => {
            const option = document.createElement('option');
            option.value = classroom.info.name;
            option.textContent = classroom.info.name;
            classSelect.appendChild(option);
        });


        confirmBtn.disabled = false;
    }


    state.setStudentToMove(student);
    state.setSourceClassForMove(sourceClass);

    openModal('move-student-modal');
}

export function showRenameStudentModal(student, classroom) {
    if (!student || !classroom) return;

    const oldName = student.identity.name;

    // Save the old structural parts for comparison
    const oldFirstName = student.identity.firstName || "";
    const oldLastName = student.identity.lastName || "";

    const modalTitle = document.getElementById('add-note-modal-title');
    modalTitle.textContent = 'تغییر نام دانش‌ آموز';

    const initialValue = (student.identity.firstName && student.identity.lastName)
        ? `${student.identity.firstName} . ${student.identity.lastName}`
        : oldName;


    newNoteContent.value = initialValue;


    newNoteContent.rows = 1;
    newNoteContent.dispatchEvent(new Event('input', { bubbles: true }));

    state.setSaveNoteCallback((newName) => {

        const dotIndex = newName.indexOf('.');
        if (dotIndex <= 0 || dotIndex >= newName.length - 1) {
            showBottomUpNotification("لطفا نام و نام خانوادگی شخص را با یک نقطه از هم جدا کنید. مثال: علی . احمدی");
            return false; // This prevents the modal from closing
        }

        const parsedIdentity = parseStudentName(newName);
        const cleanNewName = parsedIdentity.name;

        // Treat undefined/null as empty strings for safe comparison
        const newFirstName = parsedIdentity.firstName || "";

        // Guard: Dotted student missing dot
        if (student.identity.firstName && student.identity.lastName && !parsedIdentity.firstName) {
            showBottomUpNotification('⚠️ این دانش‌آموز دارای نام و نام‌خانوادگی تفکیک شده است. لطفاً حتماً از نقطه (.) بین نام و نام‌خانوادگی استفاده کنید.');
            return false;
        }

        // --- FIX: ROBUST CHANGE DETECTION ---
        // 1. Did the characters actually change? (e.g. spelling)
        const textChanged = cleanNewName !== oldName;

        // 2. Did the structure split change? (e.g. moving the dot)
        // We compare the NEW first name against the OLD first name.
        const structureChanged = newFirstName !== oldFirstName;

        // The Condition: Save if text changed OR if structure changed
        if (cleanNewName && (textChanged || structureChanged)) {

            const isDuplicate = getActiveItems(classroom.students).some(
                s => s.identity.studentId !== student.identity.studentId &&
                    s.identity.name.toLowerCase() === cleanNewName.toLowerCase()
            );

            if (isDuplicate) {
                showBottomUpNotification('دانش‌آموزی با این نام از قبل در این کلاس وجود دارد.');
                return false;
            } else {
                student.identity.name = cleanNewName;
                student.identity.firstName = parsedIdentity.firstName;
                student.identity.lastName = parsedIdentity.lastName;

                logManager.addLog(classroom.info.name, `نام دانش‌آموز «${oldName}» به «${cleanNewName}» تغییر یافت.`, { type: 'VIEW_STUDENT_PROFILE', studentId: student.identity.studentId });

                saveData();

                renderSettingsStudentList();
                renderStudentStatsList();
                renderAttendancePage();
                displayWinner();
                if (state.selectedStudentForProfile && state.selectedStudentForProfile.identity.studentId === student.identity.studentId) {
                    showStudentProfile(student);
                }

                const updatedRow = document.querySelector(`#settings-student-list li[data-student-id="${student.identity.studentId}"]`);
                if (updatedRow) {
                    updatedRow.classList.add('recently-updated');
                    setTimeout(() => {
                        if (updatedRow) updatedRow.classList.remove('recently-updated');
                    }, 10000);
                    updatedRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }

                showBottomUpNotification(`✅ نام دانش‌آموز به «${cleanNewName}» تغییر یافت.`);
            }
        } else if (!cleanNewName) {
            showBottomUpNotification('⚠️ نام نمی‌تواند خالی باشد.');
            return false;
        }

        // Reset modal title
        const modalTitle = document.getElementById('add-note-modal-title');
        modalTitle.textContent = 'ثبت یادداشت جدید';


        newNoteContent.rows = 4;
    });

    openModal('add-note-modal');
    newNoteContent.focus();


    newNoteContent.select();
}

export function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        // Prevents opening a new modal if one is already active
        if (state.activeModal) return;
        modal.classList.add('modal-visible');
        state.setActiveModal(modalId);

        document.body.style.overflow = 'hidden';

        // Adds a dummy state to the history to "trap" the back button
        history.pushState(null, '', location.href);
    }
}

export function closeActiveModal(onClosed, isHistoryPop = false) {

    document.body.style.overflow = 'auto';

    if (!state.activeModal) return;

    // Add this line to signal to main.js that we are in a "modal-close" transition
    state.setIsModalTransitioning(true);

    const modal = document.getElementById(state.activeModal);
    const activeModalId = state.activeModal;

    // IMPORTANT: We clear the activeModal state *before* navigating back.
    // This lets our 'popstate' listener (in the next step) know that we are closing the modal
    // intentionally and that it should not spring the "trap".
    state.setActiveModal(null);

    if (activeModalId === 'student-profile-modal') {
        state.setSelectedStudentForProfile(null);
    }


    if (!isHistoryPop) {
        history.back();
    }

    if (modal) {
        modal.classList.add('modal-closing');

        setTimeout(() => {
            modal.classList.remove('modal-visible');
            modal.classList.remove('modal-closing');

            if (activeModalId === 'custom-confirm-modal') {
                state.setConfirmCallback(null);
                state.setCancelCallback(null);
            }
            if (activeModalId === 'secure-confirm-modal') {
                state.setSecureConfirmCallback(null);
            }

            if (activeModalId === 'category-modal') {
                state.setSaveCategoryCallback(null);
            }

            if (activeModalId === 'mass-comment-modal') {
                // NEW: Clear the content on close for the mass comment modal


                massCommentContent.value = '';
            }

            if (activeModalId === 'add-note-modal') {
                state.setSaveNoteCallback(null);
            }



            // Run the callback function after everything is done
            if (typeof onClosed === 'function') {
                onClosed();
            }

        }, 300); // This must match the animation duration
    }
}

export function renderMassCommentControls() {
    // Show the button container only on the attendance page

    if (!attendancePane || !attendancePane.classList.contains('active')) {
        attendanceMassActionsContainer.style.display = 'none';
        return;
    }

    const selectedCount = state.selectedStudentsForMassComment.length;

    //1. Hide the entire container if no students are selected.
    if (selectedCount < 1) {
        attendanceMassActionsContainer.style.display = 'none';
    } else {
        attendanceMassActionsContainer.style.display = 'block';
    }

    // 2. Toggle disabled state (requires at least 2 students, or 1 for comment clearing)


    massCommentBtn.disabled = selectedCount < 1;

    // 3. Update button text
    massCommentBtn.textContent = `📝 ثبت یادداشت گروهی (${selectedCount} نفر)`;
}


export function showMassCommentModal() {
    const studentIds = state.selectedStudentsForMassComment;
    const selectedCount = studentIds.length;

    // 1. Check if *any* selected student has an existing comment.
    // We only need this flag to decide whether to show the 'Append' checkbox.
    let hasExistingComments = false;

    if (selectedCount > 0) {
        hasExistingComments = studentIds.some(id =>
            selectedSession.studentRecords[id]?.homework.comment
        );
    }

    // 2. Configure modal appearance
    massCommentStudentCountMessage.textContent =
        `یادداشت برای ${selectedCount} دانش‌آموز ثبت خواهد شد.`;

    // The key change: ensure content is always blank for a clean slate.


    massCommentContent.value = '';
    massCommentContent.dispatchEvent(new Event('input', { bubbles: true }));

    // Reset the append checkbox and control its visibility based on the flag.




    massCommentAppendCheckbox.checked = true;
    const modalOptions = document.querySelector('#mass-comment-modal .modal-options');


    modalOptions.style.display = hasExistingComments ? 'flex' : 'none';

    // 3. Set callback and open modal
    openModal('mass-comment-modal');
    massCommentContent.focus();
}

/**
 * Core logic to update homework comments for all selected students.
 * @param {string} commentText The text to be saved.
 * @param {boolean} append If true, append to existing comment; otherwise, replace.
 */
export function processMassHomeworkComment(commentText, append) {
    if (!currentClassroom || !selectedSession) return;

    let studentsUpdatedCount = 0;
    const studentIds = state.selectedStudentsForMassComment;
    const session = selectedSession;

    studentIds.forEach(studentId => {
        const record = session.studentRecords[studentId];
        if (record && record.homework) {
            const currentComment = record.homework.comment || '';
            let newComment = commentText;

            if (append && currentComment.length > 0) {
                // Append the new text after a separator, if current is not empty
                newComment = currentComment + '\n---' + '\n' + commentText;
            } else {
                // Replace or set the new text
                newComment = commentText;
            }

            // Update the homework comment
            record.homework.comment = newComment.trim();

            // Find the student object to handle the accompanying profile note
            const student = currentClassroom.students.find(s => s.identity.studentId === studentId);
            if (student) {
                updateStudentProfileNoteForHomework(student, session, newComment.trim());
            }

            studentsUpdatedCount++;
        }
    });

    // Clear the selection after the action is done
    state.setSelectedStudentsForMassComment([]);

    // Save data and re-render
    saveData();
    renderAttendancePage(); // Re-render to clear checkboxes and update counts

    logManager.addLog(currentClassroom.info.name,
        `${studentsUpdatedCount} دانش‌آموز به صورت گروهی یادداشت تکلیف گرفتند.`,
        { type: 'VIEW_SESSIONS' });

    showBottomUpNotification(`✅ یادداشت برای ${studentsUpdatedCount} دانش‌آموز ثبت شد.`);
}


/**
 * Logic extracted from attendance page setup to manage the profile note corresponding to a homework comment.
 * This ensures consistency with the original single-student note behavior.
 */
function updateStudentProfileNoteForHomework(student, session, content) {
    const sessionDisplayNumberMap = getSessionDisplayMap(currentClassroom);
    const displayNumber = sessionDisplayNumberMap.get(session.sessionNumber);
    const noteSource = { type: 'fromSession', sessionNumber: session.sessionNumber };
    const notePrefix = `یادداشت جلسه ${displayNumber}:\n`;
    const existingNote = student.profile.notes.find(n =>
        !n.isDeleted &&
        n.source &&
        n.source.type === 'fromSession' &&
        n.source.sessionNumber === noteSource.sessionNumber
    );

    if (existingNote) {
        if (content) {
            existingNote.content = notePrefix + content;
            existingNote.isDeleted = false; // Restore if it was previously soft-deleted
        } else {
            existingNote.isDeleted = true;
        }
    } else if (content) {
        student.addNote(notePrefix + content, noteSource);
    }
}

export function showClassNoteModal(classroom) {


    newNoteContent.value = classroom.note || '';
    state.setSaveNoteCallback((content) => {
        classroom.note = content;
        saveData();
        // We've moved the log call here as well
        logManager.addLog(classroom.info.name, `یادداشت کلاس ذخیره شد.`, { type: 'VIEW_CLASS_NOTE' });
        renderClassList();
        showBottomUpNotification('✅ یادداشت کلاس ذخیره شد.');
    });
    openModal('add-note-modal');
    newNoteContent.focus();
}

export function showSessionNoteModal(session, displaySessionNumber) {
    // 1. Pre-fill the modal with existing note (or empty)


    newNoteContent.value = session.note || '';
    newNoteContent.dispatchEvent(new Event('input', { bubbles: true })); // Trigger auto-direction

    // 2. Define what happens on "Save"
    state.setSaveNoteCallback((content) => {
        session.note = content;
        saveData();

        logManager.addLog(currentClassroom.info.name,
            `یادداشت جلسه ${displaySessionNumber} ذخیره شد.`,
            { type: 'VIEW_SESSIONS' });

        renderSessions();
        showBottomUpNotification("✅یادداشت جلسه ذخیره شد.");
    });

    // 3. Open the modal
    openModal('add-note-modal');
    newNoteContent.focus();
}

export function showSettingsPage(classroom) {
    state.setCurrentClassroom(classroom);
    settingsClassNameHeader.textContent = `تنظیمات کلاس: ${classroom.info.name}`;
    renderSettingsStudentList();
    renderSettingsCategories();
    renderSettingsOther();
    showPage('settings-page');
}

export function renderLogModal(classroomName) {
    const logModalTitle = document.getElementById('log-modal-title');
    const logListUl = document.getElementById('log-list');

    logModalTitle.textContent = `گزارش فعالیت‌های کلاس: ${classroomName}`;
    logListUl.innerHTML = ''; // Clear previous entries

    const logs = getLogsForClass(classroomName);

    if (logs.length === 0) {
        logListUl.innerHTML = `<li class="no-content-message">هنوز فعالیتی برای این کلاس ثبت نشده است.</li>`;
    } else {
        logs.forEach(log => {
            const li = document.createElement('li');
            li.className = 'log-entry';

            const timestamp = new Date(log.timestamp);
            // Format for readability: YYYY/MM/DD HH:MM
            const formattedTime = `${timestamp.toLocaleDateString('fa-IR')} - ${timestamp.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}`;

            const timeSpan = document.createElement('span');
            timeSpan.className = 'log-timestamp';
            timeSpan.textContent = formattedTime;

            const messageSpan = document.createElement('span');
            messageSpan.className = 'log-message';
            messageSpan.textContent = log.message;

            // If the log entry has a clickable action, add the necessary data and class
            if (log.action) {
                messageSpan.classList.add('log-action-link');
                // Store the action object as a string in a data attribute

                messageSpan.dataset.action = JSON.stringify({ ...log.action, classroomName: log.classroomName });
            }

            li.appendChild(timeSpan);
            li.appendChild(messageSpan);
            logListUl.appendChild(li);
        });
    }
    openModal('log-modal');
}

document.getElementById('log-modal-close-btn').addEventListener('click', () => {
    closeActiveModal();
});

// opens and populates the context menu.
export function openContextMenu(event, menuItems) {
    event.preventDefault();

    // Start by closing any existing menu and clearing any old target
    closeContextMenu();

    // NEW: Find and highlight the target LI
    contextMenuTarget = event.target.closest('li');
    if (contextMenuTarget) {
        contextMenuTarget.classList.add('context-menu-target');
    }

    // Use a timeout to allow the close transition to begin
    setTimeout(() => {
        const menu = contextMenu;
        const ul = menu.querySelector('ul');
        ul.innerHTML = ''; // Clear out items

        // Dynamically create and add the new menu items
        menuItems.forEach(item => {
            const li = document.createElement('li');

            if (item.isSeparator) {
                li.className = 'separator';
            } else {
                li.innerHTML = `
                    <span class="icon">${item.icon || ''}</span>
                    <span class="label">${item.label}</span>
                `;
                if (item.className) {
                    li.classList.add(item.className);
                }
                li.addEventListener('click', () => {
                    item.action();
                    closeContextMenu(); // This will now also remove the highlight.
                });
            }
            ul.appendChild(li);
        });

        // --- NEW: Positioning Logic ---
        // 1. Make the menu visible so we can measure it
        menu.classList.add('visible');

        // 2. Get dimensions of menu, window, and body
        const { offsetWidth: menuWidth, offsetHeight: menuHeight } = menu;
        const { innerHeight: windowHeight } = window;
        const bodyRect = document.body.getBoundingClientRect();

        // 3. Calculate and apply centered coordinates
        // Center vertically relative to the viewport
        menu.style.top = `${(windowHeight - menuHeight) / 2}px`;

        // Center horizontally relative to the BODY's actual position
        const bodyCenter = bodyRect.left + (bodyRect.width / 2);
        menu.style.left = `${bodyCenter - (menuWidth / 2)}px`;

    }, 50); // A small delay for a smooth effect
}

export function closeContextMenu() {
    if (contextMenu.classList.contains('visible')) {
        contextMenu.classList.remove('visible');
    }

    // NEW: Remove highlight from the target item
    if (contextMenuTarget) {
        contextMenuTarget.classList.remove('context-menu-target');
        contextMenuTarget = null; // Reset the tracker
    }
}

export function renderBreadcrumbs() {
    breadcrumbContainer.innerHTML = ''; // Clear previous breadcrumbs

    // Get the new settings button
    const headerSettingsBtn = document.getElementById('header-settings-btn');
    if (!headerSettingsBtn) return; // Safety check

    const path = []; // This array will hold the parts of our breadcrumb trail

    // --- Home Link (Always the first part) ---
    path.push({
        label: 'کلاس‌ها',
        handler: () => {
            state.setCurrentClassroom(null);
            state.setSelectedSession(null);
            state.setSelectedStudentForProfile(null);
            showPage('class-management-page');
        }
    });

    // --- Build path based on current state ---
    if (currentClassroom) {
        path.push({
            label: currentClassroom.info.name,
            handler: () => {
                state.setSelectedSession(null);
                state.setSelectedStudentForProfile(null);
                renderSessions();
                showPage('session-page');
            }
        });

        const activePage = document.querySelector('.page.active')?.id;

        // --- NEW LOGIC: Control settings button visibility ---
        if (activePage === 'session-page') {
            headerSettingsBtn.style.visibility = 'visible';
        } else {
            headerSettingsBtn.style.visibility = 'hidden';
        }
        // --- END NEW LOGIC ---

        if (activePage === 'settings-page') {
            path.push({ label: 'تنظیمات' });
        } else if (selectedSession) {
            const sessionMap = getSessionDisplayMap(currentClassroom);
            const displayNumber = sessionMap.get(selectedSession.sessionNumber) || ` (#${selectedSession.sessionNumber})`;
            path.push({
                label: `جلسه ${displayNumber}`,
                handler: () => {
                    state.setSelectedStudentForProfile(null);
                    renderSessionDashboard('selector');
                }
            });

            if (state.selectedStudentForProfile) {
                path.push({ label: `پروفایل: ${state.selectedStudentForProfile.identity.name}` });
            }
        }
    } else {
        // We're on the main class list page
        headerSettingsBtn.style.visibility = 'hidden';
    }

    // --- Render the path to HTML ---
    if (path.length <= 1) {
        breadcrumbContainer.style.display = 'none'; // Hide on main page
        return;
    }

    breadcrumbContainer.style.display = 'flex'; // Show on other pages

    path.forEach((part, index) => {
        const item = document.createElement('a');
        item.textContent = part.label;
        item.className = 'breadcrumb-item';

        if (index === path.length - 1 || !part.handler) {
            item.classList.add('active');
        } else {
            item.addEventListener('click', part.handler);
        }

        breadcrumbContainer.appendChild(item);

        if (index < path.length - 1) {
            const separator = document.createElement('span');
            separator.className = 'breadcrumb-separator';
            separator.textContent = '/';
            breadcrumbContainer.appendChild(separator);
        }
    });
}


function renderStudentAbsenceInfo(student, sessionDisplayNumberMap, absenceSpan, absenceDetailsEl, noAbsenceStarEl = null) {
    absenceSpan.innerHTML = '';

    const detailsEl = absenceDetailsEl || absenceSpan.parentElement?.querySelector('.absence-details');
    const wasOpen = Boolean(detailsEl && !detailsEl.hidden);
    const prevLatenessList = detailsEl?.querySelector('.lateness-sessions-list');
    const wasLatenessOpen = Boolean(prevLatenessList && !prevLatenessList.hidden);

    if (detailsEl) {
        detailsEl.innerHTML = '';
        detailsEl.hidden = true;
    }

    // Get full info for each absent session, including makeup status
    const absentSessions = currentClassroom.sessions
        .filter(session => !session.isDeleted && !session.isCancelled && session
            .studentRecords[student.identity.studentId]?.attendance === 'absent')
        .map(session => ({
            // Use the map to get the correct display number
            number: sessionDisplayNumberMap.get(session.sessionNumber),
            isMakeup: session.isMakeup
        }))
        // This safely filters out any sessions that might be absent but are now cancelled
        .filter(sessionInfo => sessionInfo.number !== undefined);

    const latenessSummary = getStudentLatenessSummary(student, currentClassroom, sessionDisplayNumberMap);

    // Update separate "no absence" star badge next to homework star
    if (noAbsenceStarEl) {
        if (absentSessions.length === 0) {
            noAbsenceStarEl.textContent = 'بدون غیبت ⭐';
            noAbsenceStarEl.hidden = false;
        } else {
            noAbsenceStarEl.textContent = '';
            noAbsenceStarEl.hidden = true;
        }
    }

    const absentCountText = absentSessions.length.toLocaleString('fa-IR');
    const lateCountText = latenessSummary.count.toLocaleString('fa-IR');
    const summaryText = `غیبت: ${absentCountText} | تاخیر: ${lateCountText}`;
    const hasDetails = absentSessions.length > 0 || latenessSummary.count > 0;

    if (!hasDetails) {
        const staticSummary = document.createElement('span');
        staticSummary.className = 'absence-static-summary';
        staticSummary.textContent = summaryText;
        absenceSpan.appendChild(staticSummary);
        return;
    }

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'absence-toggle-btn';
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.setAttribute('aria-label', `${summaryText}. برای مشاهده جزئیات کلیک کنید`);

    const labelSpan = document.createElement('span');
    labelSpan.textContent = summaryText;

    const caretSpan = document.createElement('span');
    caretSpan.className = 'absence-caret';
    caretSpan.setAttribute('aria-hidden', 'true');
    caretSpan.textContent = '▾';

    toggleBtn.appendChild(labelSpan);
    toggleBtn.appendChild(caretSpan);
    absenceSpan.appendChild(toggleBtn);

    if (!detailsEl) return;

    // 1. Absent sessions row
    if (absentSessions.length > 0) {
        const absentRow = document.createElement('div');
        absentRow.className = 'absence-detail-row';

        const detailsLabel = document.createElement('span');
        detailsLabel.className = 'absence-details-label';
        detailsLabel.textContent = 'جلسات غایب:';
        absentRow.appendChild(detailsLabel);

        const chipsWrap = document.createElement('div');
        chipsWrap.className = 'absence-sessions-list';

        absentSessions.forEach(sessionInfo => {
            const chip = document.createElement('span');
            chip.className = 'absence-session-chip';
            chip.textContent = sessionInfo.number;

            if (sessionInfo.isMakeup) {
                chip.classList.add('makeup-absence');
                chip.title = 'جلسه جبرانی';
            }
            chipsWrap.appendChild(chip);
        });
        absentRow.appendChild(chipsWrap);
        detailsEl.appendChild(absentRow);
    }

    // 2. Lateness section (cumulative summary expandable to per-session minutes)
    if (latenessSummary.count > 0) {
        const latenessSection = document.createElement('div');
        latenessSection.className = 'lateness-detail-section';

        const totalMinutesText = latenessSummary.totalMinutes.toLocaleString('fa-IR');
        const latenessToggleBtn = document.createElement('button');
        latenessToggleBtn.type = 'button';
        latenessToggleBtn.className = 'lateness-toggle-btn';
        latenessToggleBtn.setAttribute('aria-expanded', 'false');

        const lateLabelSpan = document.createElement('span');
        lateLabelSpan.textContent = `تاخیرها: ${lateCountText} بار (${totalMinutesText} دقیقه)`;

        const lateCaretSpan = document.createElement('span');
        lateCaretSpan.className = 'absence-caret';
        lateCaretSpan.setAttribute('aria-hidden', 'true');
        lateCaretSpan.textContent = '▾';

        latenessToggleBtn.appendChild(lateLabelSpan);
        latenessToggleBtn.appendChild(lateCaretSpan);

        const latenessList = document.createElement('div');
        latenessList.className = 'lateness-sessions-list';
        latenessList.hidden = true;

        latenessSummary.entries.forEach(entry => {
            const chip = document.createElement('span');
            chip.className = 'absence-session-chip lateness-chip';
            const displayNumFa = entry.displayNumber.toLocaleString('fa-IR');
            const minsFa = entry.minutes.toLocaleString('fa-IR');
            chip.textContent = `جلسه ${displayNumFa} (${minsFa} د)`;
            chip.title = `جلسه ${displayNumFa}: ${minsFa} دقیقه تأخیر`;
            latenessList.appendChild(chip);
        });

        if (wasLatenessOpen) {
            latenessList.hidden = false;
            latenessToggleBtn.classList.add('open');
            latenessToggleBtn.setAttribute('aria-expanded', 'true');
        }

        latenessToggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isNowOpen = latenessList.hidden;
            latenessList.hidden = !isNowOpen;
            latenessToggleBtn.classList.toggle('open', isNowOpen);
            latenessToggleBtn.setAttribute('aria-expanded', String(isNowOpen));
        });

        latenessSection.appendChild(latenessToggleBtn);
        latenessSection.appendChild(latenessList);
        detailsEl.appendChild(latenessSection);
    }

    if (wasOpen) {
        detailsEl.hidden = false;
        toggleBtn.classList.add('open');
        toggleBtn.setAttribute('aria-expanded', 'true');
    }

    toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isNowOpen = detailsEl.hidden;
        detailsEl.hidden = !isNowOpen;
        toggleBtn.classList.toggle('open', isNowOpen);
        toggleBtn.setAttribute('aria-expanded', String(isNowOpen));
    });
}

function renderStudentHomeworkInfo(student, sessionDisplayNumberMap, homeworkSpan, options = {}) {
    const { includePrefix = true, detailsEl = null } = options;
    homeworkSpan.innerHTML = ''; // Clear previous content

    const wasOpen = Boolean(detailsEl && !detailsEl.hidden);
    if (detailsEl) {
        detailsEl.innerHTML = '';
        detailsEl.hidden = true;
    }

    // Find all sessions where homework was 'incomplete' or 'none'
    const incompleteSessions = currentClassroom.sessions
        .filter(session => {
            if (session.isDeleted || session.isCancelled) return false;
            const record = session.studentRecords[student.identity.studentId];
            return record && record.homework && (record.homework.status === 'incomplete' || record.homework.status === 'none');
        })
        .map(session => ({
            number: sessionDisplayNumberMap.get(session.sessionNumber),
            status: session.studentRecords[student.identity.studentId].homework.status
        }))
        .filter(sessionInfo => sessionInfo.number !== undefined); // Ensure cancelled sessions are out

    // Attendance card mode: concise clickable count + expandable session chips
    if (detailsEl) {
        if (incompleteSessions.length === 0) {
            homeworkSpan.textContent = 'بدون نقص تکلیف ⭐';
            return;
        }

        const countText = incompleteSessions.length.toLocaleString('fa-IR');
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'absence-toggle-btn';
        toggleBtn.setAttribute('aria-expanded', 'false');
        toggleBtn.setAttribute('aria-label', `تعداد تکالیف ناقص: ${countText}. برای مشاهده شماره جلسات کلیک کنید`);

        const labelSpan = document.createElement('span');
        labelSpan.textContent = `تکالیف ناقص: ${countText}`;

        const caretSpan = document.createElement('span');
        caretSpan.className = 'absence-caret';
        caretSpan.setAttribute('aria-hidden', 'true');
        caretSpan.textContent = '▾';

        toggleBtn.appendChild(labelSpan);
        toggleBtn.appendChild(caretSpan);
        homeworkSpan.appendChild(toggleBtn);

        const detailsLabel = document.createElement('span');
        detailsLabel.className = 'absence-details-label';
        detailsLabel.textContent = 'تکالیف ناقص:';
        detailsEl.appendChild(detailsLabel);

        const chipsWrap = document.createElement('div');
        chipsWrap.className = 'absence-sessions-list';

        incompleteSessions.forEach(sessionInfo => {
            const chip = document.createElement('span');
            chip.className = 'absence-session-chip';
            chip.textContent = sessionInfo.number;

            if (sessionInfo.status === 'incomplete') {
                chip.classList.add('incomplete-homework');
                chip.title = 'تکلیف ناقص';
            } else if (sessionInfo.status === 'none') {
                chip.classList.add('none-homework');
                chip.title = 'بدون تکلیف';
            }
            chipsWrap.appendChild(chip);
        });
        detailsEl.appendChild(chipsWrap);

        if (wasOpen) {
            detailsEl.hidden = false;
            toggleBtn.classList.add('open');
            toggleBtn.setAttribute('aria-expanded', 'true');
        }

        toggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isNowOpen = detailsEl.hidden;
            detailsEl.hidden = !isNowOpen;
            toggleBtn.classList.toggle('open', isNowOpen);
            toggleBtn.setAttribute('aria-expanded', String(isNowOpen));
        });
        return;
    }

    // Inline fallback (used in student profile stats box)
    if (incompleteSessions.length > 0) {
        if (includePrefix) {
            homeworkSpan.appendChild(document.createTextNode('تکالیف ناقص: '));
        }
        incompleteSessions.forEach((sessionInfo, index) => {
            const numberSpan = document.createElement('span');
            numberSpan.textContent = sessionInfo.number;
            if (sessionInfo.status === 'incomplete') {
                numberSpan.classList.add('incomplete-homework');
            } else if (sessionInfo.status === 'none') {
                numberSpan.classList.add('none-homework');
            }
            homeworkSpan.appendChild(numberSpan);

            if (index < incompleteSessions.length - 1) {
                homeworkSpan.appendChild(document.createTextNode('،'));
            }
        });
    } else {
        if (includePrefix) {
            homeworkSpan.textContent = 'تکالیف ناقص: ندارد ⭐';
        } else {
            homeworkSpan.textContent = 'ندارد';
        }
    }
}

function createAttendanceListItem(student, sessionDisplayNumberMap) {
    const li = document.createElement('li');
    li.className = 'attendance-list-item';
    li.dataset.studentId = student.identity.studentId;

    // --- PREPARE ELEMENTS FOR ROW 3 (Required for Row 2 listeners) ---
    const absenceSpan = document.createElement('span');
    absenceSpan.className = 'absence-info';

    const noAbsenceStarSpan = document.createElement('span');
    noAbsenceStarSpan.className = 'no-absence-star';
    noAbsenceStarSpan.hidden = true;

    const absenceDetailsDiv = document.createElement('div');
    absenceDetailsDiv.className = 'absence-details';
    absenceDetailsDiv.hidden = true;

    const homeworkInfoSpan = document.createElement('span');
    homeworkInfoSpan.className = 'homework-info';

    const homeworkDetailsDiv = document.createElement('div');
    homeworkDetailsDiv.className = 'absence-details homework-details';
    homeworkDetailsDiv.hidden = true;


    // --- ROW 1: Checkbox + Student Name ---
    const row1 = document.createElement('div');
    row1.className = 'att-row-1';

    // FLAG: Tracks if the interaction was a long press
    let longPressOccurred = false;

    // Reset flag on any new interaction start
    row1.addEventListener('mousedown', () => longPressOccurred = false);
    row1.addEventListener('touchstart', () => longPressOccurred = false, { passive: true });

    // 1. Define Checkbox
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'mass-comment-checkbox';
    checkbox.checked = state.selectedStudentsForMassComment.includes(student.identity.studentId);

    checkbox.addEventListener('change', () => {
        const studentId = student.identity.studentId;
        const currentSelection = state.selectedStudentsForMassComment;
        if (checkbox.checked) {
            if (!currentSelection.includes(studentId)) currentSelection.push(studentId);
        } else {
            const index = currentSelection.indexOf(studentId);
            if (index > -1) currentSelection.splice(index, 1);
        }
        renderMassCommentControls();

        // Optional: Exit selection mode if last item unchecked
        const list = document.getElementById('attendance-list');
        if (currentSelection.length === 0 && list.classList.contains('selection-mode-active')) {
            list.classList.remove('selection-mode-active');
        }
    });

    // 2. Define Name
    const nameSpan = document.createElement('span');
    nameSpan.className = 'student-name';
    nameSpan.textContent = student.identity.firstName && student.identity.lastName
        ? `${student.identity.lastName}، ${student.identity.firstName}`
        : student.identity.name;

    // Normal Click: Profile (Blocked if long press occurred)

    // --- Warning Icon for active warnings ---
    const warnings = getStudentWarnings(student, currentClassroom, selectedSession);
    const hasWarnings = warnings.length > 0;

    const warningIcon = document.createElement('span');
    warningIcon.className = 'warning-icon';
    warningIcon.id = `warning-icon-${student.identity.studentId}`;
    warningIcon.textContent = '⚠️';
    warningIcon.title = hasWarnings ? `${warnings.length} هشدار فعال` : '';
    warningIcon.style.display = hasWarnings ? 'inline' : 'none';
    warningIcon.style.cursor = hasWarnings ? 'pointer' : 'default';


    // Click handler to open settlement modal
    warningIcon.addEventListener('click', (e) => {
        e.stopPropagation();
        if (warnings.length === 0) return;

        // Import the settlement modal function and show it
        import('./notifyingMessaging.js').then(module => {
            module.showWarningHandlerModal(
                student,
                warnings,
                selectedSession.sessionNumber,
                () => {
                    // Callback after settlement: re-render attendance page
                    renderAttendancePage();
                }
            );
        }).catch(err => {
            console.error('Failed to load settlement modal:', err);
            showBottomUpNotification('❌ خطا در باز کردن پنجره تسویه هشدار.');
        });
    });

    nameSpan.addEventListener('click', (e) => {
        if (longPressOccurred) {
            // It was a long press, so consume this click and do nothing
            e.stopPropagation();
            e.preventDefault();
            longPressOccurred = false; // Reset
            return;
        }
        showStudentProfile(student);
    });

    // 3. Attach Long Press to the ROW
    setupLongPress(row1, (e) => {
        // Set the flag!
        longPressOccurred = true;

        const list = document.getElementById('attendance-list');

        // Activate Selection Mode
        if (!list.classList.contains('selection-mode-active')) {
            list.classList.add('selection-mode-active');
        }

        // Automatically check THIS student
        if (!checkbox.checked) {
            checkbox.checked = true;
            checkbox.dispatchEvent(new Event('change'));
        }
    });

    row1.appendChild(checkbox);
    row1.appendChild(warningIcon);
    row1.appendChild(nameSpan);


    // --- ROW 2: Action Buttons (Centered Group) ---
    const row2 = document.createElement('div');
    row2.className = 'att-row-2';

    // 1. Attendance Toggle (Rightmost)
    const attendanceToggleBtn = document.createElement('button');
    let attLongPress = false; // Flag to prevent click after long press

    // Reset flag on touch/mouse down
    attendanceToggleBtn.addEventListener('mousedown', () => attLongPress = false);
    attendanceToggleBtn.addEventListener('touchstart', () => attLongPress = false, { passive: true });

    const currentStatus = selectedSession.studentRecords[student.identity.studentId]?.attendance || 'unknown';

    const updateButtonUI = (status) => {
        if (status === 'present') {
            attendanceToggleBtn.textContent = 'حاضر';
            attendanceToggleBtn.className = 'attendance-status-btn present active';
        } else if (status === 'absent') {
            attendanceToggleBtn.textContent = 'غایب';
            attendanceToggleBtn.className = 'attendance-status-btn absent active';
        } else if (status === 'late') {
            attendanceToggleBtn.textContent = 'تاخیر';
            attendanceToggleBtn.className = 'attendance-status-btn late active';
        } else {
            // AI_COMMENT: Default/unknown state — neutral appearance
            attendanceToggleBtn.textContent = 'حضور؟';
            attendanceToggleBtn.className = 'attendance-status-btn unknown active';
        }
    };
    updateButtonUI(currentStatus);

    // Normal Click
    attendanceToggleBtn.addEventListener('click', (e) => {
        if (attLongPress) { e.stopPropagation(); return; } // Block if long press occurred

        const studentId = student.identity.studentId;
        const oldStatus = selectedSession.studentRecords[studentId]?.attendance || 'unknown';

        // Changing away from 'late' prompts confirmation and clears lateness data -> switches to 'present'
        if (oldStatus === 'late') {
            const lateInfo = selectedSession.studentRecords[studentId]?.lateness;
            const displayNumber = sessionDisplayNumberMap.get(selectedSession.sessionNumber);
            const sessionText = displayNumber !== undefined
                ? `جلسه ${displayNumber.toLocaleString('fa-IR')}`
                : 'این جلسه';
            const minutesText = lateInfo?.minutes
                ? `${lateInfo.minutes.toLocaleString('fa-IR')} دقیقه تأخیر`
                : 'تأخیر ثبت‌شده';
            const sourceText = lateInfo?.source === 'auto' ? 'ثبت خودکار' : 'ثبت دستی';

            showCustomConfirm(
                `با تغییر وضعیت «${student.identity.name}» از «تاخیر» به «حاضر»، اطلاعات تأخیر زیر حذف می‌شود:\n• ${sessionText}: ${minutesText} (${sourceText})\n\nآیا مطمئن هستید؟`,
                () => {
                    selectedSession.clearLateness(studentId, 'present');
                    saveData();
                    updateButtonUI('present');
                    renderStudentAbsenceInfo(student, sessionDisplayNumberMap, absenceSpan, absenceDetailsDiv, noAbsenceStarSpan);
                    renderStudentStatsList();
                    renderAbsenteesSummary();
                    showBottomUpNotification('✅ تأخیر حذف شد و وضعیت به «حاضر» تغییر یافت.');
                },
                { confirmText: 'بله، حذف کن', cancelText: 'انصراف', confirmClass: 'btn-warning' }
            );
            return;
        }

        // Cycle through 3 states only: unknown → present → absent → unknown ('late' is never entered via cycling)
        const cycleMap = { 'unknown': 'present', 'present': 'absent', 'absent': 'unknown' };
        const newStatus = cycleMap[oldStatus] ?? 'unknown';

        selectedSession.setAttendance(studentId, newStatus);
        if (newStatus === 'absent') {
            selectedSession.studentRecords[studentId].hadIssue = false;
        }
        saveData();

        updateButtonUI(newStatus);
        renderStudentAbsenceInfo(student, sessionDisplayNumberMap, absenceSpan, absenceDetailsDiv, noAbsenceStarSpan);
        renderStudentStatsList();
        renderAbsenteesSummary();
    });

    // Long Press (Mass Action)
    setupLongPress(attendanceToggleBtn, () => {
        attLongPress = true;

        // Cycle bulk action through 3 states: unknown → present → absent → unknown (skips 'late')
        const cycleMap = { 'unknown': 'present', 'present': 'absent', 'absent': 'unknown' };
        const liveStatus = selectedSession.studentRecords[student.identity.studentId]?.attendance || 'unknown';
        const targetStatus = cycleMap[liveStatus] ?? 'unknown';
        const targetLabel = targetStatus === 'present' ? 'حاضر' : targetStatus === 'absent' ? 'غایب' : '؟ (نامشخص)';

        showCustomConfirm(
            `آیا مطمئن هستید که می‌خواهید وضعیت حضور تمام دانش‌آموزان را به «${targetLabel}» تغییر دهید؟`,
            () => {
                getActiveItems(currentClassroom.students).forEach(s => {
                    const sId = s.identity.studentId;
                    if (selectedSession.studentRecords[sId]?.attendance === 'late') {
                        selectedSession.clearLateness(sId, targetStatus);
                    } else {
                        selectedSession.setAttendance(sId, targetStatus);
                    }
                    if (targetStatus === 'absent') {
                        selectedSession.studentRecords[sId].hadIssue = false;
                    }
                });
                saveData();
                renderAttendancePage(); // Re-render whole list
                showBottomUpNotification(`✅ وضعیت تمام دانش‌آموزان به «${targetLabel}» تغییر یافت.`);
            },
            { confirmText: 'بله، اعمال کن', confirmClass: 'btn-warning' }
        );
    });

    // 2. Homework Controls Wrapper
    const homeworkControls = document.createElement('div');
    homeworkControls.className = 'homework-controls';

    const homeworkTooltipMap = {
        notChecked: 'تکلیف بررسی نشده',
        complete: 'تکلیف کامل',
        incomplete: 'تکلیف ناقص',
        none: 'بدون تکلیف'
    };

    // HW Status Button
    const homeworkBtn = document.createElement('button');
    let hwStatusLongPress = false;

    homeworkBtn.addEventListener('mousedown', () => hwStatusLongPress = false);
    homeworkBtn.addEventListener('touchstart', () => hwStatusLongPress = false, { passive: true });

    const homeworkStatus = selectedSession.studentRecords[student.identity.studentId]?.homework.status || 'none';
    homeworkBtn.className = `homework-status-btn ${homeworkStatus}`;

    // Set button text content for 'notChecked' state (otherwise use CSS pseudo-element)
    // Set initial button display based on status
    if (homeworkStatus === 'notChecked') {
        homeworkBtn.textContent = 'تکلیف؟';
        homeworkBtn.style.fontSize = '12px';
        homeworkBtn.style.padding = '4px 8px';
    } else {
        homeworkBtn.textContent = '';
        homeworkBtn.style.fontSize = '';
        homeworkBtn.style.padding = '';
    }

    homeworkBtn.title = homeworkTooltipMap[homeworkStatus];

    // Normal Click
    homeworkBtn.addEventListener('click', (e) => {
        if (hwStatusLongPress) { e.stopPropagation(); return; }

        const homework = selectedSession.studentRecords[student.identity.studentId].homework;
        const statusCycle = {
            'notChecked': 'complete',
            'complete': 'incomplete',
            'incomplete': 'none',
            'none': 'notChecked'
        };
        const nextStatus = statusCycle[homework.status];



        selectedSession.setHomeworkStatus(student.identity.studentId, nextStatus);
        saveData();

        // --- Update warning icon visibility ---
        const updatedWarnings = getStudentWarnings(student, currentClassroom, selectedSession);
        const icon = document.getElementById(`warning-icon-${student.identity.studentId}`);
        if (icon) {
            if (updatedWarnings.length > 0) {
                icon.style.display = 'inline';
                icon.title = `${updatedWarnings.length} هشدار فعال`;
            } else {
                icon.style.display = 'none';
                icon.title = '';
            }
        }

        renderAbsenteesSummary();

        // Clear text content and reset styles for all cases
        homeworkBtn.textContent = '';
        homeworkBtn.style.fontSize = '';
        homeworkBtn.style.padding = '';

        // Handle 'notChecked' state specifically
        if (nextStatus === 'notChecked') {
            homeworkBtn.textContent = 'تکلیف؟';
            homeworkBtn.style.fontSize = '12px';
            homeworkBtn.style.padding = '4px 8px';
        }

        homeworkBtn.className = `homework-status-btn ${nextStatus}`;
        homeworkBtn.title = homeworkTooltipMap[nextStatus];
        renderStudentHomeworkInfo(student, sessionDisplayNumberMap, homeworkInfoSpan, { detailsEl: homeworkDetailsDiv });
        renderAbsenteesSummary();
    });

    // Long Press (Mass Action)
    setupLongPress(homeworkBtn, () => {
        hwStatusLongPress = true;
        const statusCycle = { 'none': 'incomplete', 'incomplete': 'complete', 'complete': 'none' };
        const targetStatus = statusCycle[homeworkStatus];
        const targetLabel = homeworkTooltipMap[targetStatus];

        showCustomConfirm(
            `آیا از تغییر وضعیت تکلیف تمام دانش‌آموزان به «${targetLabel}» مطمئن هستید؟`,
            () => {
                getActiveItems(currentClassroom.students).forEach(s => {
                    selectedSession.setHomeworkStatus(s.identity.studentId, targetStatus);
                });
                saveData();
                renderAttendancePage();
                showBottomUpNotification(`✅ وضعیت تکلیف همه به «${targetLabel}» تغییر یافت.`);
            },
            { confirmText: 'بله', confirmClass: 'btn-warning' }
        );
    });

    // HW Note Button
    const homeworkNoteBtn = document.createElement('button');
    let hwNoteLongPress = false;

    homeworkNoteBtn.addEventListener('mousedown', () => hwNoteLongPress = false);
    homeworkNoteBtn.addEventListener('touchstart', () => hwNoteLongPress = false, { passive: true });

    homeworkNoteBtn.className = 'btn-icon';
    homeworkNoteBtn.innerHTML = '✍️';
    homeworkNoteBtn.title = 'افزودن یادداشت برای تکلیف';

    const homeworkComment = selectedSession.studentRecords[student.identity.studentId]?.homework.comment;
    if (!homeworkComment) homeworkNoteBtn.innerHTML = '🧾';

    // Normal Click
    homeworkNoteBtn.addEventListener('click', (e) => {
        if (hwNoteLongPress) { e.stopPropagation(); return; }

        // ... (Existing logic for single note) ...
        const homework = selectedSession.studentRecords[student.identity.studentId].homework;


        newNoteContent.value = homework.comment || '';
        newNoteContent.dispatchEvent(new Event('input', { bubbles: true }));

        state.setSaveNoteCallback((content) => {
            homework.comment = content;

            // Logic to sync with profile note
            const sessionDisplayNumberMap = getSessionDisplayMap(currentClassroom);
            const displayNumber = sessionDisplayNumberMap.get(selectedSession.sessionNumber);
            const noteSource = { type: 'fromSession', sessionNumber: selectedSession.sessionNumber };
            const notePrefix = `یادداشت جلسه ${displayNumber}:\n`;

            const existingNote = student.profile.notes.find(n => !n.isDeleted && n.source && n.source.type === 'fromSession' && n.source.sessionNumber === noteSource.sessionNumber);

            if (existingNote) {
                if (content) existingNote.content = notePrefix + content;
                else existingNote.isDeleted = true;
            } else if (content) {
                student.addNote(notePrefix + content, noteSource);
            }

            saveData();
            showBottomUpNotification("✅یادداشت تکلیف ذخیره شد.");
            homeworkNoteBtn.innerHTML = content ? '✍️' : '🧾';
            renderStudentHomeworkInfo(student, sessionDisplayNumberMap, homeworkInfoSpan, { detailsEl: homeworkDetailsDiv });
        });

        openModal('add-note-modal');
        newNoteContent.focus();
    });

    // Long Press (Mass Note)
    setupLongPress(homeworkNoteBtn, () => {
        hwNoteLongPress = true;
        showCustomConfirm(
            "آیا می‌خواهید برای **تمام** دانش‌آموزان کلاس یادداشت تکلیف ثبت کنید؟",
            () => {
                const allStudentIds = getActiveItems(currentClassroom.students).map(s => s.identity.studentId);
                state.setSelectedStudentsForMassComment(allStudentIds);
                showMassCommentModal();
            },
            { confirmText: 'بله', confirmClass: 'btn-primary' }
        );
    });

    // Append Buttons to Row 2
    row2.appendChild(attendanceToggleBtn);
    homeworkControls.appendChild(homeworkNoteBtn);
    homeworkControls.appendChild(homeworkBtn);
    row2.appendChild(homeworkControls);


    // --- ROW 3: Info Stats (Absence & Lateness + Behavior + Stars/Homework) ---
    const row3 = document.createElement('div');
    row3.className = 'att-row-3';

    const row3Right = document.createElement('div');
    row3Right.className = 'att-row-3-right';

    const row3Left = document.createElement('div');
    row3Left.className = 'att-row-3-left';

    const behaviorInfoSpan = document.createElement('span');
    behaviorInfoSpan.className = 'behavior-info';

    const behaviorDetailsDiv = document.createElement('div');
    behaviorDetailsDiv.className = 'absence-details behavior-details';
    behaviorDetailsDiv.hidden = true;

    const renderAttendanceBehaviorInfo = () => {
        const wasOpen = !behaviorDetailsDiv.hidden;
        behaviorInfoSpan.innerHTML = '';
        behaviorDetailsDiv.innerHTML = '';
        behaviorDetailsDiv.hidden = true;

        const behaviorSettings = currentClassroom.getBehaviorSettings();
        const targetLabel = currentClassroom.getBehaviorTargetLabel();
        const summary = student.getBehaviorSummary(behaviorSettings.decimalPlaces);
        const entries = student.getActiveBehaviorEntries();

        if (summary.positiveCount === 0 && summary.negativeCount === 0) {
            behaviorInfoSpan.hidden = true;
            return;
        }

        behaviorInfoSpan.hidden = false;

        const posCountFa = summary.positiveCount.toLocaleString('fa-IR');
        const negCountFa = summary.negativeCount.toLocaleString('fa-IR');
        const summaryText = `مثبت: ${posCountFa} | منفی: ${negCountFa}`;

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'absence-toggle-btn';
        toggleBtn.setAttribute('aria-expanded', 'false');
        toggleBtn.title = formatBehaviorTooltip(summary, targetLabel);
        toggleBtn.setAttribute('aria-label', `${summaryText}. برای مشاهده جزئیات کلیک کنید`);

        const labelSpan = document.createElement('span');
        labelSpan.textContent = summaryText;

        const caretSpan = document.createElement('span');
        caretSpan.className = 'absence-caret';
        caretSpan.setAttribute('aria-hidden', 'true');
        caretSpan.textContent = '▾';

        toggleBtn.appendChild(labelSpan);
        toggleBtn.appendChild(caretSpan);
        behaviorInfoSpan.appendChild(toggleBtn);

        const netSign = summary.netPoints > 0 ? '+' : '';
        const summaryLabel = document.createElement('span');
        summaryLabel.className = 'absence-details-label';
        summaryLabel.textContent = `خالص: ${netSign}${formatDecimalNumber(summary.netPoints, behaviorSettings.decimalPlaces)}`;
        behaviorDetailsDiv.appendChild(summaryLabel);

        const chipsWrap = document.createElement('div');
        chipsWrap.className = 'absence-sessions-list';

        entries.forEach(entry => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = `absence-session-chip behavior-detail-chip ${entry.type}`;
            const sign = entry.type === 'positive' ? '+' : '−';
            const ptsText = `${sign}${formatDecimalNumber(entry.points, behaviorSettings.decimalPlaces)}`;
            if (entry.sessionNumber !== null && entry.sessionNumber !== undefined) {
                const dispNum = sessionDisplayNumberMap.get(entry.sessionNumber) || entry.sessionNumber;
                chip.textContent = `جلسه ${dispNum.toLocaleString('fa-IR')} (${ptsText})`;
            } else {
                chip.textContent = ptsText;
            }
            if (entry.comment) {
                chip.title = entry.comment;
            }
            chip.addEventListener('click', (e) => {
                e.stopPropagation();
                showBehaviorModal({
                    student,
                    classroom: currentClassroom,
                    session: selectedSession,
                    editEntry: entry,
                    source: 'attendance',
                    onChange: () => {
                        renderAttendanceBehaviorInfo();
                        renderStudentStatsList();
                    }
                });
            });
            chipsWrap.appendChild(chip);
        });

        behaviorDetailsDiv.appendChild(chipsWrap);

        if (wasOpen) {
            behaviorDetailsDiv.hidden = false;
            toggleBtn.classList.add('open');
            toggleBtn.setAttribute('aria-expanded', 'true');
        }

        toggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isNowOpen = behaviorDetailsDiv.hidden;
            behaviorDetailsDiv.hidden = !isNowOpen;
            toggleBtn.classList.toggle('open', isNowOpen);
            toggleBtn.setAttribute('aria-expanded', String(isNowOpen));
        });
    };

    // Populate initial text
    renderStudentAbsenceInfo(student, sessionDisplayNumberMap, absenceSpan, absenceDetailsDiv, noAbsenceStarSpan);
    renderStudentHomeworkInfo(student, sessionDisplayNumberMap, homeworkInfoSpan, { detailsEl: homeworkDetailsDiv });
    renderAttendanceBehaviorInfo();

    row3Right.appendChild(absenceSpan);
    row3Right.appendChild(behaviorInfoSpan);

    row3Left.appendChild(noAbsenceStarSpan);
    row3Left.appendChild(homeworkInfoSpan);

    row3.appendChild(row3Right); // Right side (absence/lateness + behavior pill)
    row3.appendChild(row3Left); // Left side (no-absence star + homework info)
    row3.appendChild(absenceDetailsDiv); // Full-width expandable row below stats
    row3.appendChild(behaviorDetailsDiv); // Full-width expandable row below stats
    row3.appendChild(homeworkDetailsDiv); // Full-width expandable row below stats

    // --- Slim left-aligned +/- action buttons bar above Row 3 ---
    const behaviorActionRow = document.createElement('div');
    behaviorActionRow.className = 'attendance-behavior-row';

    const actionsWrap = document.createElement('div');
    actionsWrap.className = 'attendance-behavior-actions';

    const addPosBtn = document.createElement('button');
    addPosBtn.type = 'button';
    addPosBtn.className = 'attendance-beh-btn positive';
    addPosBtn.textContent = '+';
    addPosBtn.title = 'ثبت مثبت';
    addPosBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        showBehaviorModal({
            student,
            classroom: currentClassroom,
            session: selectedSession,
            initialType: 'positive',
            source: 'attendance',
            onChange: () => {
                renderAttendanceBehaviorInfo();
                renderStudentStatsList();
            }
        });
    });

    const addNegBtn = document.createElement('button');
    addNegBtn.type = 'button';
    addNegBtn.className = 'attendance-beh-btn negative';
    addNegBtn.textContent = '−';
    addNegBtn.title = 'ثبت منفی';
    addNegBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        showBehaviorModal({
            student,
            classroom: currentClassroom,
            session: selectedSession,
            initialType: 'negative',
            source: 'attendance',
            onChange: () => {
                renderAttendanceBehaviorInfo();
                renderStudentStatsList();
            }
        });
    });

    actionsWrap.appendChild(addPosBtn);
    actionsWrap.appendChild(addNegBtn);
    behaviorActionRow.appendChild(actionsWrap);

    // --- ASSEMBLE CARD ---
    li.appendChild(row1);
    li.appendChild(row2);
    li.appendChild(behaviorActionRow);
    li.appendChild(row3);

    // --- Attach context menu for reporting and lateness ---
    attachUniversalContextMenu(li, () => {
        const displayNumber = sessionDisplayNumberMap.get(selectedSession.sessionNumber);
        return [
            {
                label: 'گزارش به مدیریت',
                icon: '📨',
                action: () => {
                    // AI_COMMENT: MVP - placeholder report action
                    showReportToAdminModal(student, selectedSession, 'homework_none');
                }
            },
            {
                label: 'ثبت تأخیر',
                icon: '⏱️',
                action: () => {
                    showLatenessModal({
                        student,
                        session: selectedSession,
                        classroom: currentClassroom,
                        source: 'manual',
                        displaySessionNumber: displayNumber,
                        onRecordLate: (minutes, effectiveSource) => {
                            selectedSession.setLateness(student.identity.studentId, minutes, effectiveSource);
                            saveData();
                            renderAttendancePage();
                            showBottomUpNotification(`✅ تأخیر ${minutes.toLocaleString('fa-IR')} دقیقه‌ای برای «${student.identity.name}» ثبت شد.`);
                        },
                        onClearLate: () => {
                            selectedSession.clearLateness(student.identity.studentId, 'present');
                            saveData();
                            renderAttendancePage();
                            showBottomUpNotification('✅ تأخیر حذف شد و وضعیت به «حاضر» تغییر یافت.');
                        }
                    });
                }
            }
        ];
    });

    return li;
}

function getRealSessionNumber() {
    // Use this function to get the active session number. This function filters out cancelled and deleted sessions
    const sessionDisplayNumberMap = getSessionDisplayMap(currentClassroom);
    const displayNumber = sessionDisplayNumberMap.get(selectedSession.sessionNumber);
    return displayNumber;

}

export function renderAttendancePage() {

    const allStudents = getActiveItems(currentClassroom.students);
    const sortedStudents = sortStudents(allStudents);

    if (!currentClassroom || !selectedSession) return;

    sortedStudents.forEach(student => {
        selectedSession.initializeStudentRecord(student.identity.studentId);
    });

    state.setSelectedStudentsForMassComment([]);

    const sessionDisplayNumberMap = getSessionDisplayMap(currentClassroom);

    createAbsenteesSummaryBox();

    attendanceListUl.innerHTML = '';

    // Creates and adds the header row
    const headerLi = document.createElement('li');
    headerLi.className = 'attendance-list-header';

    // Three-dots menu button (Right side in RTL)
    const menuWrapper = document.createElement('div');
    menuWrapper.className = 'attendance-header-menu-wrapper';

    const menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.className = 'btn-icon attendance-header-menu-btn';
    menuBtn.setAttribute('aria-label', 'منوی عملیات حضور و غیاب');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.title = 'عملیات گروهی و گزارش کلاس';
    menuBtn.textContent = '⋮';

    const dropdownMenu = document.createElement('div');
    dropdownMenu.className = 'attendance-header-dropdown';
    dropdownMenu.hidden = true;

    const closeDropdown = () => {
        dropdownMenu.hidden = true;
        menuBtn.setAttribute('aria-expanded', 'false');
        document.removeEventListener('click', handleOutsideClick, true);
        document.removeEventListener('keydown', handleEscKey);
    };

    const handleOutsideClick = (e) => {
        if (!menuWrapper.contains(e.target)) {
            closeDropdown();
        }
    };

    const handleEscKey = (e) => {
        if (e.key === 'Escape') {
            closeDropdown();
        }
    };

    const applyBulkAttendance = (targetStatus, label) => {
        closeDropdown();
        showCustomConfirm(
            `آیا مطمئن هستید که می‌خواهید وضعیت حضور تمام دانش‌آموزان را به «${label}» تغییر دهید؟`,
            () => {
                getActiveItems(currentClassroom.students).forEach(s => {
                    const sId = s.identity.studentId;
                    if (selectedSession.studentRecords[sId]?.attendance === 'late') {
                        selectedSession.clearLateness(sId, targetStatus);
                    } else {
                        selectedSession.setAttendance(sId, targetStatus);
                    }
                    if (targetStatus === 'absent') {
                        selectedSession.studentRecords[sId].hadIssue = false;
                    }
                });
                saveData();
                renderAttendancePage();
                showBottomUpNotification(`✅ وضعیت حضور تمام دانش‌آموزان به «${label}» تغییر یافت.`);
            },
            { confirmText: 'بله، اعمال کن', confirmClass: 'btn-warning' }
        );
    };

    const applyBulkHomework = (targetStatus, label) => {
        closeDropdown();
        showCustomConfirm(
            `آیا مطمئن هستید که می‌خواهید وضعیت تکلیف تمام دانش‌آموزان را به «${label}» تغییر دهید؟`,
            () => {
                getActiveItems(currentClassroom.students).forEach(s => {
                    selectedSession.setHomeworkStatus(s.identity.studentId, targetStatus);
                });
                saveData();
                renderAttendancePage();
                showBottomUpNotification(`✅ وضعیت تکلیف تمام دانش‌آموزان به «${label}» تغییر یافت.`);
            },
            { confirmText: 'بله، اعمال کن', confirmClass: 'btn-warning' }
        );
    };

    const createSubmenuSection = (title, items) => {
        const group = document.createElement('div');
        group.className = 'attendance-menu-group';

        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'attendance-menu-item attendance-menu-group-toggle';
        toggle.setAttribute('aria-expanded', 'false');

        const titleSpan = document.createElement('span');
        titleSpan.textContent = title;

        const caretSpan = document.createElement('span');
        caretSpan.className = 'attendance-menu-caret';
        caretSpan.textContent = '‹';

        toggle.appendChild(titleSpan);
        toggle.appendChild(caretSpan);

        const submenu = document.createElement('div');
        submenu.className = 'attendance-menu-submenu';
        submenu.hidden = true;

        items.forEach(({ label, onClick }) => {
            const subBtn = document.createElement('button');
            subBtn.type = 'button';
            subBtn.className = 'attendance-menu-item attendance-menu-subitem';
            subBtn.textContent = label;
            subBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                onClick();
            });
            submenu.appendChild(subBtn);
        });

        toggle.addEventListener('click', (e) => {
            e.stopPropagation();
            const isNowOpen = submenu.hidden;
            // Close sibling submenus cleanly
            dropdownMenu.querySelectorAll('.attendance-menu-submenu').forEach(el => { el.hidden = true; });
            dropdownMenu.querySelectorAll('.attendance-menu-group-toggle').forEach(el => {
                el.classList.remove('open');
                el.setAttribute('aria-expanded', 'false');
            });
            submenu.hidden = !isNowOpen;
            toggle.classList.toggle('open', isNowOpen);
            toggle.setAttribute('aria-expanded', String(isNowOpen));
        });

        group.appendChild(toggle);
        group.appendChild(submenu);
        return group;
    };

    dropdownMenu.appendChild(createSubmenuSection('وضعیت حضور', [
        { label: 'حاضر برای همه', onClick: () => applyBulkAttendance('present', 'حاضر') },
        { label: 'غایب برای همه', onClick: () => applyBulkAttendance('absent', 'غایب') },
        { label: 'نامشخص برای همه', onClick: () => applyBulkAttendance('unknown', 'نامشخص') }
    ]));

    dropdownMenu.appendChild(createSubmenuSection('وضعیت تکلیف', [
        { label: 'کامل برای همه', onClick: () => applyBulkHomework('complete', 'کامل') },
        { label: 'ناقص برای همه', onClick: () => applyBulkHomework('incomplete', 'ناقص') },
        { label: 'نامشخص برای همه', onClick: () => applyBulkHomework('notChecked', 'نامشخص') }
    ]));

    const divider = document.createElement('div');
    divider.className = 'attendance-menu-divider';
    dropdownMenu.appendChild(divider);

    const reportBtn = document.createElement('button');
    reportBtn.type = 'button';
    reportBtn.className = 'attendance-menu-item';
    reportBtn.textContent = 'گزارش به مدیریت';
    reportBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeDropdown();
        showClassReportToAdminModal(currentClassroom, selectedSession);
    });
    dropdownMenu.appendChild(reportBtn);

    menuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = !dropdownMenu.hidden;
        if (isOpen) {
            closeDropdown();
        } else {
            dropdownMenu.hidden = false;
            menuBtn.setAttribute('aria-expanded', 'true');
            document.addEventListener('click', handleOutsideClick, true);
            document.addEventListener('keydown', handleEscKey);
        }
    });

    menuWrapper.appendChild(menuBtn);
    menuWrapper.appendChild(dropdownMenu);

    // Configure the search input we created earlier (Left side in RTL)
    attendanceSearchInput.id = 'attendance-search-input';
    attendanceSearchInput.type = 'text';
    attendanceSearchInput.className = 'inline-search-input';
    attendanceSearchInput.placeholder = 'جستجو...';
    attendanceSearchInput.value = ''; // Ensure it's clear on re-render

    // Create a container for the search bar to help with alignment
    const searchContainer = document.createElement('div');
    searchContainer.className = 'student-search-container';
    searchContainer.appendChild(attendanceSearchInput);

    // Add menu on the right and search on the left
    headerLi.appendChild(menuWrapper);
    headerLi.appendChild(searchContainer);

    attendanceListUl.appendChild(headerLi);

    sortedStudents.forEach(student => {
        const li = createAttendanceListItem(student, sessionDisplayNumberMap);
        attendanceListUl.appendChild(li);
    });

    // --- NEW: Render controls and reset selection on page load ---
    state.setSelectedStudentsForMassComment([]); // Clear selection when re-rendering the list
    renderMassCommentControls(); // Initialize the button state
    // --- END NEW ---


    setupAbsenteesCopyButton();
    renderAbsenteesSummary();
}

export function renderStudentStatsList() {
    const tableContainer = document.getElementById('student-stats-table-container');
    if (!tableContainer) return;
    tableContainer.innerHTML = '';

    if (!currentClassroom) return;

    const totalStudents = getActiveItems(currentClassroom.students).length;
    studentStatsHeader.textContent = `آمار عملکرد`;


    // --- DYNAMIC HEADER GENERATION ---
    // 1. Isolate the 'Name' header, which always comes first.
    const nameHeader = ['نام'];

    // 2. Define the static counter headers that will now go at the end.
    const counterHeaders = ['کل انتخاب ها', 'غیبت', 'خروج', 'فرصت ازدست‌رفته', 'مشکل', 'میانگین', 'نمره نهایی'];

    // 3. Get the dynamic part by filtering for gradable categories.
    const gradedCategoryHeaders = currentClassroom.categories
        .filter(cat => cat.isGradedCategory && !cat.isDeleted)
        .map(cat => cat.name);

    // 4. Combine them in the new desired order: Name, Graded Categories, Counters.
    const allHeaders = [...nameHeader, ...gradedCategoryHeaders, ...counterHeaders];
    // --- END DYNAMIC HEADER GENERATION ---

    const table = document.createElement('table');
    table.className = 'student-stats-table';

    // Create the header row using our combined list
    const thead = table.createTHead();
    const headerRow = thead.insertRow();
    allHeaders.forEach((headerText, index) => {
        const th = document.createElement('th');

        // Check if it's the first header (the 'Name' column) and add the cue.
        if (index === 0) {
            th.innerHTML = `${headerText} <span style="opacity: 0.6;">🔗</span>`;
            th.title = 'ردیف‌های این ستون قابل کلیک هستند';
        } else {
            th.textContent = headerText;
        }

        headerRow.appendChild(th);
    });

    const tbody = table.createTBody();

    const activeStudents = sortStudents(getActiveItems(currentClassroom.students));

    const calculateAbsences = (student) => {
        let absenceCount = 0;
        currentClassroom.sessions.forEach(session => {
            if (session.isDeleted || session.isCancelled) return;
            const record = session.studentRecords[student.identity.studentId];
            if (record && record.attendance === 'absent') {
                absenceCount++;
            }
        });
        return absenceCount;
    };

    activeStudents.forEach(student => {
        const row = tbody.insertRow();
        row.dataset.studentId = student.identity.studentId;

        // Highlight absent students' rows
        if (selectedSession) {
            const studentRecord = selectedSession.studentRecords[student.identity.studentId];
            if (studentRecord && studentRecord.attendance === 'absent') {
                row.classList.add('absent-row-highlight');
            }
        }

        // --- DYNAMIC DATA POPULATION ---
        // 1. Add data for the static columns
        const nameCell = row.insertCell();
        const nameLink = document.createElement('span');
        nameLink.textContent = `${student.identity.lastName}، ${student.identity.firstName}`;
        nameLink.className = 'student-name-link';
        nameLink.addEventListener('click', () => {
            showStudentProfile(student);
        });
        nameCell.appendChild(nameLink);
        // 2. Loops through our dynamic list of gradable categories to add the rest of the data
        gradedCategoryHeaders.forEach(categoryName => {
            const cell = row.insertCell();
            cell.style.direction = 'ltr';
            // The key in categoryCounts is the exact category name (e.g., "Listening")
            const skillKey = categoryName.toLowerCase();
            const scoresForSkill = student.logs.scores[skillKey]?.filter(s => !s.isDeleted) || [];

            if (scoresForSkill.length > 0) {
                scoresForSkill.forEach((score, index) => {
                    const scoreSpan = document.createElement('span');
                    scoreSpan.textContent = score.value + (score.comment ? '\'' : '');
                    scoreSpan.style.position = 'relative'; // This provides the context for the tooltip.

                    if (score.comment) {
                        scoreSpan.dataset.tooltip = score.comment;
                    }

                    cell.appendChild(scoreSpan);

                    // Add a comma if it's not the last score, without a space.
                    if (index < scoresForSkill.length - 1) {
                        cell.appendChild(document.createTextNode(','));
                    }
                });
            } else {
                cell.textContent = ''; // Leave the cell empty if there are no scores.
            }

            // --- NEW: Make the entire cell clickable ---
            cell.style.cursor = 'pointer';
            cell.addEventListener('click', () => {
                displayWinner(student, categoryName);
                const categoryContainer = document.getElementById('category-selection-container');
                if (categoryContainer) {
                    categoryContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            });
        });
        row.insertCell().textContent = student.statusCounters.totalSelections || 0;


        row.insertCell().textContent = calculateAbsences(student);
        row.insertCell().textContent = student.statusCounters.outOfClassCount || 0;
        row.insertCell().textContent = student.statusCounters.missedChances || 0;


        const totalIssues = Object.values(student.categoryIssues || {}).reduce((sum, count) => sum + count, 0);
        row.insertCell().textContent = totalIssues;

        const behaviorSettings = currentClassroom.getBehaviorSettings();
        const behaviorTargetLabel = currentClassroom.getBehaviorTargetLabel();
        const behaviorSummary = student.getBehaviorSummary(behaviorSettings.decimalPlaces);
        const behaviorTooltip = formatBehaviorTooltip(behaviorSummary, behaviorTargetLabel);

        const overallAverage = student.getOverallAverageScore(currentClassroom?.categories || [], behaviorSettings);
        const avgCell = row.insertCell();
        avgCell.className = 'avg-score-cell';
        avgCell.title = behaviorTooltip;

        const avgWrapper = document.createElement('div');
        avgWrapper.className = 'avg-score-wrapper';

        const avgValueSpan = document.createElement('span');
        avgValueSpan.className = 'avg-score-value';
        avgValueSpan.textContent = overallAverage !== null ? overallAverage : '-';
        avgWrapper.appendChild(avgValueSpan);

        const avgBadges = createBehaviorBadgesElement(behaviorSummary, {
            targetLabel: behaviorTargetLabel,
            alwaysShow: false,
            compact: true,
            onClick: () => {
                showBehaviorModal({
                    student,
                    classroom: currentClassroom,
                    session: selectedSession,
                    initialType: 'positive',
                    source: 'selector',
                    onChange: () => {
                        renderStudentStatsList();
                        displayWinner();
                    }
                });
            }
        });
        if (avgBadges) {
            avgWrapper.appendChild(avgBadges);
        }
        avgCell.appendChild(avgWrapper);

        avgCell.addEventListener('click', () => {
            showBehaviorModal({
                student,
                classroom: currentClassroom,
                session: selectedSession,
                initialType: 'positive',
                source: 'selector',
                onChange: () => {
                    renderStudentStatsList();
                    displayWinner();
                }
            });
        });

        const finalScore = currentClassroom.calculateFinalStudentScore(student);
        row.insertCell().textContent = finalScore !== null ? finalScore : '-';

        // --- END DYNAMIC DATA POPULATION ---
    });

    getActiveItems(currentClassroom.students);
    studentStatsHeader.setAttribute('data-student-count', activeStudents.length.toString());

    tableContainer.appendChild(table);
    // --- Adds event listener for the name header toggle ---
    const tableElement = tableContainer.querySelector('.student-stats-table');
    const nameHeaderCell = tableElement?.querySelector('thead th:first-child');

    if (nameHeaderCell) {
        nameHeaderCell.addEventListener('click', () => {
            tableElement.classList.toggle('name-column-expanded');
        });
    }
}


export function clearWinnerDisplay() {
    const resultDiv = document.getElementById('selected-student-result');
    if (!resultDiv) return;

    resultDiv.innerHTML = '';
    resultDiv.classList.remove('absent');
    setDisplayedWinnerID(null);
}


export function displayWinner(manualWinner = null, manualCategoryName = null) {
    clearWinnerDisplay();
    // 1. Resolve State: Determine who the winner is (Manual or History)
    const selectionState = resolveWinnerState(manualWinner, manualCategoryName);

    // If no winner can be resolved (e.g., empty history), stop here.
    if (!selectionState) return;

    const { winner, categoryName } = selectionState;

    // 2. Update Side Effects: Handle Table highlighting, Pills, and Form updates
    // (This also clears the resultDiv.innerHTML)
    updateWinnerHighlights(winner, categoryName);

    const resultDiv = document.getElementById('selected-student-result');
    const isHistoryMode = !manualWinner;
    const studentRecord = selectedSession.studentRecords[winner.identity.studentId];

    // 3. Render Header (Arrows, Name, New Student Badge, Undo)
    const { nameContainer } = renderWinnerHeader(winner, categoryName, isHistoryMode);
    resultDiv.appendChild(nameContainer);

    // 4. Render Status Controls (Absent, Issue, Exit, Profile)
    const controls = renderWinnerStatusControls(winner, studentRecord, categoryName);
    resultDiv.appendChild(controls);

    // 5. Render Qualitative Assessment (Existing helper)
    // We check if the function exists just to be safe, though it should be in your file.
    if (categoryName && typeof createQualitativeButtons === 'function') {
        const qualitativeRow = createQualitativeButtons(winner, categoryName);
        if (qualitativeRow) {
            resultDiv.appendChild(qualitativeRow);
        }
    }

    // 6. Render Details (Last Scores, Notes)
    const details = renderWinnerDetails(winner, categoryName);
    resultDiv.appendChild(details);
}

function initializeStudentPageUI() {
    syncAssessmentModeUI();
    updateSelectButtonText(null);

    // Set header and clear containers
    categoryPillsContainer.innerHTML = '';
    clearWinnerDisplay();

    // Reset the quick grade form
    quickGradeFormWrapper.classList.add('tooltip-container');


    quickScoreInput.disabled = true;


    quickNoteTextarea.disabled = true;


    quickGradeSubmitBtn.disabled = true;


    quickScoreInput.value = '';


    quickNoteTextarea.value = '';

    // Reset the main action button
    selectStudentBtnWrapper.classList.add('disabled-wrapper');


    selectStudentBtn.disabled = true;
}

function renderCategoryPills() {
    categoryPillsContainer.innerHTML = '';
    const activeCategories = currentClassroom.categories.filter(cat => !cat.isDeleted);
    activeCategories.forEach(category => {
        const pill = document.createElement('span');
        pill.className = 'pill';
        pill.textContent = category.name;
        pill.dataset.categoryId = category.id;
        if (category.description) {
            pill.dataset.tooltip = category.description;
        }
        // --- REGULAR CLICK EVENT ---
        if (selectedSession.isFinished) {
            pill.classList.add('disabled');
        } else {
            pill.addEventListener('click', () => {
                state.setIsAssessmentModeActive(false); // Disable assessment mode on category change
                syncAssessmentModeUI();
                document.querySelectorAll('#category-selection-container .pill').forEach(p => p.classList.remove('active'));
                pill.classList.add('active');

                if (!category.isGradedCategory && state.isAssessmentModeActive) {
                    fromAssessmentToNormalSelection = true;
                    toggleSelectionModes(); //Because a non-gradable category shouldn't have the assessment mode active
                    clearWinnerDisplay();
                    return;
                }

                setStyleForGradedCategoryPill(category, pill);
                state.setSelectedCategory(category);
                updateSelectButtonText(category);
                updateCategoryWeightLabel(category);
                updateQuickGradeUIForCategory(category);
                updateCategoryColumnHighlight(category.name);
                selectStudentBtnWrapper.classList.remove('disabled-wrapper');


                selectStudentBtn.disabled = selectedSession.isFinished;
                const lastWinnerId = selectedSession.lastWinnerByCategory[category.name];
                if (lastWinnerId) {
                    const lastWinner = currentClassroom.students.find(s => s.identity.studentId === lastWinnerId);
                    if (lastWinner) {
                        displayWinner(lastWinner, category.name);
                    }
                } else {
                    clearWinnerDisplay();
                    state.setManualSelection(null);
                    state.setWinnerHistoryIndex(-1);


                    selectStudentBtn.disabled = false;
                    const previousWinnerRow = document.querySelector('.current-winner-highlight');
                    if (previousWinnerRow) {
                        previousWinnerRow.classList.remove('current-winner-highlight');
                    }
                }
            });
        }

        // --- CONTEXT MENU (RIGHT-CLICK) EVENT ---
        if (!selectedSession.isFinished) {
            attachUniversalContextMenu(pill, () => {
                return [
                    {
                        label: 'ویرایش',
                        icon: '✏️',
                        action: () => {
                            syncWeightGroupVisibility();
                            showCategoryModal((newName, newIsGraded, newWeight) => {
                                const result = state.renameCategory(currentClassroom, category, newName);

                                if (result.success) {
                                    category.isGradedCategory = newIsGraded;
                                    category.weight = newWeight;
                                    saveData();
                                    logManager.addLog(
                                        currentClassroom.info.name,
                                        `نام دسته‌بندی «${category.name}» به «${newName}» تغییر یافت.`
                                    );
                                    renderCategoryPills();
                                    renderStudentStatsList();
                                    updateCategoryWeightLabel(category);
                                    showBottomUpNotification(`✅ نام دسته‌بندی به «${newName}» تغییر یافت.`);
                                } else {
                                    showBottomUpNotification(`⚠️ ${result.message}`);
                                }
                            }, {
                                title: 'ویرایش دسته‌بندی',
                                initialName: category.name,
                                initialIsGraded: category.isGradedCategory,
                                initialWeight: category.weight || 1,
                                saveButtonText: 'ذخیره تغییرات'
                            });
                        }
                    },
                    {
                        label: 'حذف دسته‌بندی',
                        icon: '🗑️',
                        className: 'danger',
                        action: () => {
                            showCustomConfirm(
                                `آیا از انتقال دسته‌بندی «${category.name}» به سطل زباله مطمئن هستید؟`,
                                () => {
                                    const trashEntry = {
                                        id: `trash_${Date.now()}_${Math.random()}`,
                                        timestamp: new Date().toISOString(),
                                        type: 'category',
                                        description: `دسته‌بندی «${category.name}» از کلاس «${currentClassroom.info.name}»`,
                                        restoreData: {
                                            categoryId: category.id,
                                            classId: currentClassroom.info.scheduleCode
                                        }
                                    };

                                    state.addToTrashBin(trashEntry);

                                    // Mark all associated scores deleted
                                    const skillKey = category.name.toLowerCase();
                                    currentClassroom.students.forEach(student => {
                                        if (student.logs.scores?.[skillKey]) {
                                            student.logs.scores[skillKey].forEach(score => score.isDeleted = true);
                                        }
                                    });

                                    // Handle if this category is currently selected
                                    if (state.selectedCategory?.id === category.id) {
                                        state.setSelectedCategory(null);
                                        clearWinnerDisplay();
                                        updateQuickGradeUIForCategory(null);
                                        updateCategoryColumnHighlight(null);
                                        selectStudentBtnWrapper.classList.add('disabled-wrapper');


                                        selectStudentBtn.disabled = true;

                                        const previousWinnerRow = document.querySelector('.current-winner-highlight');
                                        if (previousWinnerRow) previousWinnerRow.classList.remove('current-winner-highlight');
                                    }

                                    category.isDeleted = true;
                                    logManager.addLog(
                                        currentClassroom.info.name,
                                        `دسته‌بندی «${category.name}» به سطل زباله منتقل شد.`,
                                        { type: 'VIEW_TRASH' }
                                    );

                                    saveData();
                                    renderCategoryPills();
                                    renderStudentStatsList();
                                    showBottomUpNotification(`✅ دسته‌بندی «${category.name}» به سطل زباله منتقل شد.`);
                                },
                                { confirmText: 'بله', confirmClass: 'btn-warning' }
                            );
                        }
                    }
                ];
            });

        }

        categoryPillsContainer.appendChild(pill);
    });

    // --- "ADD CATEGORY" PILL ---
    const addPill = document.createElement('span');
    addPill.className = 'pill add-category-pill';
    addPill.textContent = '+';
    addPill.title = 'افزودن دسته‌بندی جدید';

    if (!selectedSession.isFinished) {
        addPill.addEventListener('click', () => {

            syncWeightGroupVisibility();
            showCategoryModal((categoryName, isGraded, weight) => {

                const existingCategory = currentClassroom.categories.find(

                    cat => cat.name.toLowerCase() === categoryName.toLowerCase() && !cat.isDeleted
                );
                if (existingCategory) {
                    showBottomUpNotification("⚠️ این دسته‌بندی از قبل وجود دارد.");
                    return;
                }

                const newCategory = new Category(categoryName, '', isGraded, weight);
                currentClassroom.categories.push(newCategory);

                saveData();
                logManager.addLog(currentClassroom.info.name,
                    `دسته‌بندی جدید «${categoryName}» اضافه شد.`, {
                    type: 'VIEW_CLASS_SETTINGS'
                });
                renderCategoryPills();
                showBottomUpNotification(`✅ دسته‌بندی «${categoryName}» اضافه شد.`);
            }, { initialWeight: 1 }); // Passing default weight to the modal options
        });
    } else {
        addPill.classList.add('disabled');
    }

    categoryPillsContainer.appendChild(addPill);
}



function setStyleForGradedCategoryPill(category, pill) {
    if (category.isGradedCategory) {
        pill.classList.add('graded-category-pill');
    }
}

function restoreSessionState() {
    if (selectedSession.lastUsedCategoryId) {

        if (selectedSession.isFinished) return;

        const lastCategoryPill = categoryPillsContainer.querySelector(`.pill[data-category-id="${selectedSession.lastUsedCategoryId}"]`);
        if (lastCategoryPill) {


            lastCategoryPill.click();
        }
    }
    // Checks the winner history to restore the last displayed winner
    if (selectedSession.winnerHistory && selectedSession.winnerHistory.length > 0) {
        // Point the index to the last winner in the history
        state.setWinnerHistoryIndex(selectedSession.winnerHistory.length - 1);
        // Call displayWinner to show them
        displayWinner();
    }
}

// Updates the main "Select Student" button text based on the selected category
function updateSelectButtonText(category) {
    if (category) {
        selectStudentBtn.textContent = `نفر بعدی در ${category.name}`;

    } else {
        selectStudentBtn.textContent = 'نفر بعدی';
    }
}


function updateCategoryWeightLabel(category) {
    if (category && category.isGradedCategory) {
        categoryWeightLabel.textContent = `ضریب: ${category.weight || 1}`;
        categoryWeightLabel.style.display = 'inline-block';
        categoryWeightLabel.style.visibility = 'visible';
    } else {
        categoryWeightLabel.style.display = 'none';
    }
}

export function updateQualitativeStatsLabel(student, currentCategory) {
    const label = document.getElementById('qualitative-stats-label');
    if (!label) return;

    if (!student) {
        label.textContent = '...';
        return;
    }

    // 1. Calculate stats for the current selected category
    const catStats = student.qualitativeStats[currentCategory.name] || { excellent: 0, good: 0, effort: 0 };

    // 2. Calculate total stats across all categories
    const totalStats = Object.values(student.qualitativeStats).reduce((acc, curr) => {
        acc.excellent += (curr.excellent || 0);
        acc.good += (curr.good || 0);
        acc.effort += (curr.effort || 0);
        return acc;
    }, { excellent: 0, good: 0, effort: 0 });

    // 3. Helper to format the numbers with spans
    const format = (stats) => `
        <span class="stat-excellent">${stats.excellent}</span>، 
        <span class="stat-good">${stats.good}</span>، 
        <span class="stat-effort">${stats.effort}</span>
    `;

    label.innerHTML = `این دسته‌بندی: ${format(catStats)} | کل: ${format(totalStats)}`;
}

export function updateQuickGradeUIForCategory(category) {

    if (selectedSession.isFinished) {


        quickScoreInput.disabled = true;


        quickNoteTextarea.disabled = true;


        quickGradeSubmitBtn.disabled = true;
        quickGradeFormWrapper.setAttribute('title', 'جلسه خاتمه یافته است');
        return;
    }

    if (category && category.isGradedCategory) {


        quickScoreInput.disabled = false;


        quickNoteTextarea.disabled = false;


        quickGradeSubmitBtn.disabled = false;
        quickGradeFormWrapper.removeAttribute('title');
    } else {
        // This block now handles both non-gradable and null/undefined categories.


        quickScoreInput.disabled = true;


        quickNoteTextarea.disabled = true;


        quickGradeSubmitBtn.disabled = true;

        // Set the correct tooltip based on the reason for disabling.
        if (category) { // It's a non-gradable category
            quickGradeFormWrapper.setAttribute('title', 'برای این دسته‌بندی قابلیت نمره دهی تعریف نشده است');
        } else { // No category is selected
            quickGradeFormWrapper.setAttribute('title', 'ابتدا یک دسته‌بندی را انتخاب کنید');
        }
    }
}

export function updateCategoryColumnHighlight(categoryName) {
    const table = document.querySelector('.student-stats-table');
    if (!table) return;

    // --- 1. Clear all previous highlights ---
    const highlightedCells = table.querySelectorAll('.current-category-highlight');
    highlightedCells.forEach(cell => {
        cell.classList.remove('current-category-highlight');
    });

    if (!categoryName) return; // Stop here if we're just clearing

    // --- 2. Find the header index for the new category ---
    let categoryIndex = -1;
    const headers = table.querySelectorAll('thead th');
    headers.forEach((th, index) => {
        // We check .textContent.trim() to find the matching header name
        if (th.textContent.trim() === categoryName) {
            categoryIndex = index;
        }
    });

    if (categoryIndex === -1) return; // Category not found in table (e.g., "Grammar")

    // --- 3. Highlight the header ---
    headers[categoryIndex].classList.add('current-category-highlight');

    // --- 4. Highlight all cells in that column ---
    const rows = table.querySelectorAll('tbody tr');
    rows.forEach(row => {


        const cell = row.cells[categoryIndex];
        if (cell) {
            cell.classList.add('current-category-highlight');
        }
    });
}



export function showStudentProfile(student) {
    state.setSelectedStudentForProfile(student); // Set the student globally

    // --- Always open the MODAL ---
    const profileModal = document.getElementById('student-profile-modal');
    const modalHeader = document.getElementById('modal-profile-student-name');
    const modalContentContainer = document.getElementById('modal-profile-content-container');
    const modalCloseBtn = document.getElementById('modal-profile-close-btn');

    if (!profileModal || !modalHeader || !modalContentContainer || !modalCloseBtn) return;

    // Set the student's name in the modal header
    modalHeader.textContent = `پروفایل: ${student.identity.name}`;

    modalHeader.style.cursor = 'pointer';
    modalHeader.onclick = () => {
        const currentStudent = state.selectedStudentForProfile;
        const currentClassroom = state.currentClassroom;

        closeActiveModal(() => {
            showRenameStudentModal(currentStudent, currentClassroom);
        });
    };

    // Clear previous content before rendering
    modalContentContainer.innerHTML = '';



    // Create a container for all action buttons
    const actionButtonsContainer = document.createElement('div');
    actionButtonsContainer.className = 'profile-header-actions'; // New CSS class

    // --- Move Student Button ---
    const moveStudentBtn = document.createElement('button');
    moveStudentBtn.className = 'btn-icon btn-icon-label';
    moveStudentBtn.title = 'انتقال دانش‌آموز';
    moveStudentBtn.innerHTML = '<span>➡️</span><span>انتقال</span>';
    moveStudentBtn.addEventListener('click', () => {
        const studentToMove = state.selectedStudentForProfile;
        const sourceClass = currentClassroom;

        // Close the profile modal first, then open the move modal
        closeActiveModal(() => {
            showMoveStudentModal(studentToMove, sourceClass);
        });
    });

    // --- Delete Student Button ---
    const deleteStudentBtn = document.createElement('button');
    deleteStudentBtn.className = 'btn-icon btn-icon-label';
    deleteStudentBtn.title = 'حذف دانش‌آموز';
    deleteStudentBtn.innerHTML = '<span>🗑️</span><span>حذف</span>';
    deleteStudentBtn.style.color = 'var(--color-strong-warning)'; // Make it red
    deleteStudentBtn.addEventListener('click', () => {
        const studentToDelete = state.selectedStudentForProfile;
        const currentClass = currentClassroom;

        // Close the profile modal first, then show the confirm modal
        closeActiveModal(() => {
            showCustomConfirm(
                `آیا از انتقال دانش‌آموز «${studentToDelete.identity.name}» به سطل زباله مطمئن هستید؟`,
                () => {
                    // This is the same logic from the settings page
                    const trashEntry = {
                        id: `trash_${Date.now()}_${Math.random()}`,
                        timestamp: new Date().toISOString(),
                        type: 'student',
                        description: `دانش‌آموز «${studentToDelete.identity.name}» از کلاس «${currentClass.info.name}»`,
                        restoreData: { studentId: studentToDelete.identity.studentId, classId: currentClass.info.scheduleCode }
                    };

                    state.addToTrashBin(trashEntry);

                    studentToDelete.isDeleted = true;
                    logManager.addLog(currentClass.info.name, `دانش‌آموز «${studentToDelete.identity.name}» به سطل زباله منتقل شد.`, { type: 'VIEW_TRASH' });
                    saveData();

                    // Refresh the UI in the background
                    renderSettingsStudentList();
                    renderStudentStatsList();
                    renderAttendancePage();

                    showBottomUpNotification(`✅ دانش‌آموز «${studentToDelete.identity.name}» به سطل زباله منتقل شد.`);
                },
                {
                    confirmText: 'بله',
                    confirmClass: 'btn-warning',
                    isDelete: true,
                    // If they cancel, re-open the profile
                    onCancel: () => {
                        showStudentProfile(studentToDelete);
                    }
                }
            );
        });
    });

    // --- Status Report Button ---
    const statusReportBtn = document.createElement('button');
    statusReportBtn.className = 'btn-icon btn-icon-label';
    statusReportBtn.title = 'گزارش وضعیت دانش‌آموز';
    statusReportBtn.innerHTML = '<span>📊</span><span>گزارش</span>';
    statusReportBtn.addEventListener('click', () => {
        showBottomUpNotification('🏗️ این قابلیت در نسخه‌های آینده فعال خواهد شد.');
    });
    actionButtonsContainer.appendChild(statusReportBtn);

    // Create the "Add Note" button and its listener
    const addNoteBtn = document.createElement('button');
    addNoteBtn.className = 'btn-icon btn-icon-label';
    addNoteBtn.title = 'افزودن یادداشت جدید';
    addNoteBtn.innerHTML = '<span>📝</span><span>یادداشت</span>';

    //Disable button if no session is selected (profile opened from settings/class list)
    if (!selectedSession) {
        addNoteBtn.disabled = true;
        addNoteBtn.title = 'یادداشت فقط در هنگام برگزاری جلسه قابل ثبت است';
        addNoteBtn.style.opacity = '0.5';
        addNoteBtn.style.cursor = 'not-allowed';
    }

    addNoteBtn.addEventListener('click', () => {
        const studentForNote = state.selectedStudentForProfile;
        //Capture the current session context before modal closes
        const currentSession = selectedSession;
        const sessionNumber = currentSession ? currentSession.sessionNumber : null;

        newNoteContent.value = '';
        newNoteContent.dispatchEvent(new Event('input', { bubbles: true }));

        state.setSaveNoteCallback((content) => {
            if (content) {
                //Create source object if we're in a session context
                const source = sessionNumber ? { type: 'fromSession', sessionNumber } : null;
                studentForNote.addNote(content, source);
                saveData();

                logManager.addLog(currentClassroom.info.name, `یادداشت جدیدی برای دانش‌آموز «${studentForNote.identity.name}» ثبت شد.`, { type: 'VIEW_STUDENT_PROFILE', studentId: studentForNote.identity.studentId });

                displayWinner();
                showBottomUpNotification('✅ یادداشت با موفقیت ثبت شد.');

                // Return a function to be run AFTER the note modal closes
                return () => showStudentProfile(studentForNote);
            }
        });

        // Close the current profile modal, and THEN open the note modal.
        closeActiveModal(() => {
            openModal('add-note-modal');
            newNoteContent.focus();
        });
    });

    // Add all buttons to the new container
    actionButtonsContainer.appendChild(moveStudentBtn);
    actionButtonsContainer.appendChild(deleteStudentBtn);
    actionButtonsContainer.appendChild(addNoteBtn); // Add note button last

    modalContentContainer.appendChild(actionButtonsContainer);


    // Render all profile sections into the modal
    renderProfileScoringSection(modalContentContainer);
    renderHistorySection(modalContentContainer);

    // Set up the close button listener
    modalCloseBtn.onclick = () => closeActiveModal();

    // Finally, open the modal
    openModal('student-profile-modal');
}

function renderProfileScoringSection(container) {
    if (!state.selectedStudentForProfile || !currentClassroom) return;

    // 1. Create the main wrapper for the scoring section
    const scoringSection = document.createElement('div');
    scoringSection.className = 'scoring-section';

    // 2. Create and append the HTML content for the section
    scoringSection.innerHTML = `
    <h3>ثبت نمره جدید</h3>
    <div id="modal-graded-pills" class="category-pills"></div>
    <div class="input-group" style="margin-top: 15px; display: flex; gap: 10px;">
        <input type="number" id="modal-new-score-value" placeholder="نمره" style="width: 70px; text-align: center;">
        <input type="text" id="modal-new-score-comment" placeholder="توضیحات (اختیاری)..." style="flex-grow: 1;">
    </div>
    <button id="modal-add-score-btn" class="btn-success" style="width: 100%; margin-top: 10px;">ثبت نمره</button>
`;

    // Enable auto-direction for the new comment input
    setAutoDirectionOnInput(scoringSection.querySelector('#modal-new-score-comment'));
    setupAutoSelectOnFocus(scoringSection.querySelector('#modal-new-score-comment'));

    // 3. Populate the graded category pills
    const pillsContainer = scoringSection.querySelector('#modal-graded-pills');
    const gradedCategories = getActiveItems(currentClassroom.categories).filter(c => c.isGradedCategory);


    const scoreInput = scoringSection.querySelector('#modal-new-score-value');
    gradedCategories.forEach(category => {
        const pill = document.createElement('span');
        pill.className = 'pill';
        pill.textContent = category.name;
        pill.dataset.skillName = category.name;
        pill.addEventListener('click', () => {
            pillsContainer.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            setStyleForGradedCategoryPill(category, pill);

            // Automatically focus and prepare the score input for the user
            focusAndPrepareInput(scoreInput);
        });
        pillsContainer.appendChild(pill);
    });

    // 4. Attach the "Add Score" button's event listener directly
    const addScoreBtn = scoringSection.querySelector('#modal-add-score-btn');

    const commentTextarea = scoringSection.querySelector('#modal-new-score-comment');

    setupKeyboardShortcutOnElement(scoreInput, 'Enter', () => {


        addScoreBtn.click();
        hideKeyboard(scoreInput);
    });

    setupAutoSelectOnFocus(scoreInput);

    setupKeyboardShortcutOnElement(commentTextarea, 'Enter', () => {


        addScoreBtn.click();
        hideKeyboard(commentTextarea);
    });

    addScoreBtn.addEventListener('click', () => {
        const activeSkillPill = pillsContainer.querySelector('.pill.active');
        if (!activeSkillPill) {
            showBottomUpNotification("⚠️لطفاً یک مهارت را برای نمره‌دهی انتخاب کنید.");
            return;
        }


        const skill = activeSkillPill.dataset.skillName;


        const value = scoreInput.value;


        const comment = commentTextarea.value.trim();

        if (!value) {
            showBottomUpNotification("لطفاً مقدار نمره را وارد کنید.");
            return;
        }

        state.selectedStudentForProfile.addScore(skill, parseFloat(value), comment);
        saveData();

        logManager.addLog(currentClassroom.info.name, `نمره ${value} در ${skill} برای «${state.selectedStudentForProfile.identity.name}» ثبت شد.`, {
            type: 'VIEW_STUDENT_PROFILE',
            studentId: state.selectedStudentForProfile.identity.studentId
        });

        // --- NEW LOGIC ---
        // 1. Refresh the background page
        renderStudentStatsList();
        displayWinner();

        // 2. Clear inputs for the next entry


        scoreInput.value = '';


        commentTextarea.value = '';

        // 3. Refresh the history section within the modal
        const modalContentContainer = document.getElementById('modal-profile-content-container');
        const oldHistorySection = modalContentContainer.querySelector('.history-section');
        if (oldHistorySection) {
            oldHistorySection.remove();
        }
        renderHistorySection(modalContentContainer);

        showBottomUpNotification(`✅ نمره برای مهارت ${skill} برای دانش آموز ${state.selectedStudentForProfile.identity.name} با موفقیت ثبت شد.`);
    });

    // 5. Finally, append the entire new section to the provided container
    container.appendChild(scoringSection);
}

function renderHistorySection(container) {
    if (!state.selectedStudentForProfile) return;

    // 1. Create the main wrapper and its header
    const historySection = document.createElement('div');
    historySection.className = 'history-section';

    const historyHeader = document.createElement('div');
    historyHeader.className = 'history-section-header';

    const title = document.createElement('h3');
    title.textContent = 'سوابق دانش‌آموز';



    // Add the title and the button container to the header
    historyHeader.appendChild(title);

    historySection.appendChild(historyHeader);

    // 3. Call the other functions to populate the content
    renderProfileContent(historySection);
    renderScoresHistory(historySection);
    renderBehaviorHistory(historySection);
    renderStudentNotes(historySection);

    // 4. Append the complete history section to the main container
    container.appendChild(historySection);
}

function renderProfileContent(container) {
    if (!state.selectedStudentForProfile) return;
    const student = state.selectedStudentForProfile;

    const absenceCount = currentClassroom.sessions.reduce((count, session) => {
        const record = session.studentRecords[student.identity.studentId];
        return count + (record && record.attendance === 'absent' ? 1 : 0);
    }, 0);

    const totalIssues = Object.values(student.categoryIssues || {}).reduce((sum, count) => sum + count, 0);

    // --- NEW: Calculate Qualitative Totals ---
    let totalEffort = 0, totalGood = 0, totalExcellent = 0;
    const qStats = student.qualitativeStats || {};
    Object.values(qStats).forEach(s => {
        totalEffort += s.effort || 0;
        totalGood += s.good || 0;
        totalExcellent += s.excellent || 0;
    });
    const totalRated = totalEffort + totalGood + totalExcellent;
    // -----------------------------------------

    // --- Behavior Totals ---
    const behaviorSettings = currentClassroom.getBehaviorSettings();
    const behSummary = student.getBehaviorSummary(behaviorSettings.decimalPlaces);
    const behNetSign = behSummary.netPoints > 0 ? '+' : '';
    const behNetText = `${behNetSign}${formatDecimalNumber(behSummary.netPoints, behaviorSettings.decimalPlaces)}`;

    // Create a new stats summary div
    const statsSummaryDiv = document.createElement('div');
    statsSummaryDiv.className = 'stats-summary-box';
    statsSummaryDiv.innerHTML = `
        <p><strong>کل انتخاب:</strong> ${student.statusCounters.totalSelections}</p>
        <p><strong>غیبت:</strong> ${absenceCount}</p>
        <p><strong>فرصت از دست رفته:</strong> ${student.statusCounters.missedChances || 0}</p>
        <p><strong>مشکل:</strong> ${totalIssues}</p>
        <p><strong>عملکرد کیفی:</strong> ${totalRated}</p>
        <p><strong>مثبت / منفی:</strong> <span class="behavior-badge positive">+${behSummary.positiveCount}</span> <span class="behavior-badge negative">−${behSummary.negativeCount}</span> (خالص: <span dir="ltr">${behNetText}</span>)</p>
    `;
    container.appendChild(statsSummaryDiv);

    const totalSelectionsP = statsSummaryDiv.querySelector('p:nth-child(1)'); // کل انتخاب
    const totalIssuesP = statsSummaryDiv.querySelector('p:nth-child(4)');     // مشکل
    const totalQualityP = statsSummaryDiv.querySelector('p:nth-child(5)');    // عملکرد کیفی (New)

    container.appendChild(statsSummaryDiv);


    const activeCategories = getActiveItems(currentClassroom.categories);
    const selectionsBreakdownContainer = document.createElement('div');
    selectionsBreakdownContainer.className = 'stats-breakdown';

    if (activeCategories.length > 0) {



        activeCategories.forEach(category => {
            const categoryName = category.name;
            const count = student.categoryCounts?.[categoryName] || 0;
            const p = document.createElement('p');
            p.className = 'stats-breakdown-item';
            p.innerHTML = `<strong>${categoryName}:</strong> ${count}`;
            selectionsBreakdownContainer.appendChild(p);
        });

        const totalSelectionsP = statsSummaryDiv.querySelector('p:first-child');

        if (totalSelectionsP) {
            totalSelectionsP.classList.add('collapsible-toggle');


            totalSelectionsP.onclick = () => {
                selectionsBreakdownContainer.classList.toggle('open');
                totalSelectionsP.classList.toggle('open'); // Toggles the triangle
            };
            totalSelectionsP.after(selectionsBreakdownContainer);
        }
    }

    const issuesBreakdownContainer = document.createElement('div');
    issuesBreakdownContainer.className = 'stats-breakdown';
    if (activeCategories.length > 0) {



        activeCategories.forEach(category => {
            const categoryName = category.name;
            const count = student.categoryIssues?.[categoryName] || 0;
            const p = document.createElement('p');
            p.className = 'stats-breakdown-item';
            p.innerHTML = `<strong>${categoryName}:</strong> ${count}`;
            issuesBreakdownContainer.appendChild(p);
        });

        if (totalIssuesP && totalIssues > 0) {
            totalIssuesP.classList.add('collapsible-toggle');


            totalIssuesP.onclick = () => {
                issuesBreakdownContainer.classList.toggle('open');
                totalIssuesP.classList.toggle('open');
            };
            totalIssuesP.after(issuesBreakdownContainer);
        }
    }

    // --- NEW: Qualitative Breakdown ---
    const qualityBreakdownContainer = document.createElement('div');
    qualityBreakdownContainer.className = 'stats-breakdown';

    if (totalRated > 0) {
        // Iterate over categories to show specific stats
        for (const cat in qStats) {
            const s = qStats[cat];
            const catTotal = (s.effort || 0) + (s.good || 0) + (s.excellent || 0);

            if (catTotal > 0) {
                const p = document.createElement('p');
                p.className = 'stats-breakdown-item';
                // Inline styles used to match the button colors
                p.innerHTML = `<strong>${cat}:</strong> <span style="color:var(--color-primary)">عالی:${s.excellent}</span> | <span style="color:var(--color-success)">خوب:${s.good}</span> | <span style="color:#fd7e14">تلاش:${s.effort}</span>`;
                qualityBreakdownContainer.appendChild(p);
            }
        }

        if (totalQualityP && totalRated > 0) {
            totalQualityP.classList.add('collapsible-toggle');


            totalQualityP.onclick = () => {
                qualityBreakdownContainer.classList.toggle('open');
                totalQualityP.classList.toggle('open');
            };
            totalQualityP.after(qualityBreakdownContainer); // Insert after the <p>, not inside statsSummaryDiv
        }
    }
    // ----------------------------------

    const homeworkInfoP = document.createElement('p');
    const homeworkLabel = document.createElement('strong');
    homeworkLabel.textContent = 'تکالیف ناقص:';
    const homeworkValuesSpan = document.createElement('span');
    homeworkValuesSpan.style.marginRight = '5px';
    const sessionDisplayNumberMap = getSessionDisplayMap(currentClassroom);
    renderStudentHomeworkInfo(student, sessionDisplayNumberMap, homeworkValuesSpan, { includePrefix: false });
    homeworkInfoP.appendChild(homeworkLabel);
    homeworkInfoP.appendChild(homeworkValuesSpan);
    statsSummaryDiv.appendChild(homeworkInfoP);
}



export function renderScoresHistory(scoresContainer) {
    if (!state.selectedStudentForProfile) return;
    const student = state.selectedStudentForProfile;

    // Create the header and list elements
    const scoresHeader = document.createElement('h4');
    scoresHeader.textContent = 'تاریخچه نمرات:';
    scoresHeader.style.marginTop = '20px';

    const behaviorSettings = currentClassroom.getBehaviorSettings();
    const behaviorTarget = currentClassroom.getEffectiveBehaviorTarget();
    const behaviorTargetLabel = currentClassroom.getBehaviorTargetLabel();
    const behSummary = student.getBehaviorSummary(behaviorSettings.decimalPlaces);
    const netSign = behSummary.netPoints > 0 ? '+' : '';
    const netFormatted = `${netSign}${formatDecimalNumber(behSummary.netPoints, behaviorSettings.decimalPlaces)}`;

    const rawAvgValue = student.getRawOverallAverageScore(currentClassroom?.categories || [], behaviorSettings.decimalPlaces);
    const avgValue = student.getOverallAverageScore(currentClassroom?.categories || [], behaviorSettings);
    const avgSpan = document.createElement('span');
    avgSpan.className = 'profile-avg-badge';
    avgSpan.textContent = ` (میانگین: ${avgValue !== null ? avgValue : '-'})`;
    scoresHeader.appendChild(avgSpan);

    const finalScore = currentClassroom.calculateFinalStudentScore(student);
    const finalScoreSpan = document.createElement('span');
    finalScoreSpan.className = 'profile-avg-badge';
    finalScoreSpan.textContent = ` (نمره نهایی: ${finalScore !== null ? finalScore : '-'})`;
    scoresHeader.appendChild(finalScoreSpan);

    if (behSummary.totalCount > 0 && behaviorTarget !== 'none') {
        const behNoteSpan = document.createElement('span');
        behNoteSpan.className = 'profile-behavior-note';
        if (behaviorTarget === 'average' && rawAvgValue !== null) {
            behNoteSpan.textContent = ` [پایه میانگین: ${rawAvgValue} | تأثیر انضباط: ${netFormatted}]`;
        } else if (behaviorTarget === 'final') {
            const rawFinal = currentClassroom.calculateFinalStudentScore(student, { applyBehavior: false });
            behNoteSpan.textContent = rawFinal !== null
                ? ` [پایه نمره نهایی: ${rawFinal} | تأثیر انضباط: ${netFormatted}]`
                : ` [تأثیر انضباط روی نمره نهایی: ${netFormatted}]`;
        } else if (behaviorTarget.startsWith('category:')) {
            behNoteSpan.textContent = ` [تأثیر انضباط (${netFormatted}) روی ${behaviorTargetLabel}]`;
        }
        scoresHeader.appendChild(behNoteSpan);
    }

    const profileScoresListUl = document.createElement('ul');
    profileScoresListUl.className = 'list-container';

    // Flatten all scores from all skills into a single array and sort by date
    const allScores = Object.values(student.logs.scores || {})
        .flat()
        .filter(score => !score.isDeleted)


        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    if (allScores.length === 0) {
        profileScoresListUl.innerHTML = '<div class="no-content-message">هنوز نمره‌ای ثبت نشده است.</div>';
    } else {
        allScores.forEach(score => {
            const li = document.createElement('li');
            li.className = 'score-history-item';

            const itemContentDiv = document.createElement('div');
            itemContentDiv.className = 'item-content';

            const scoreInfoDiv = document.createElement('div');
            scoreInfoDiv.className = 'score-info';

            const skillBadge = document.createElement('span');
            skillBadge.className = 'score-skill-badge';
            skillBadge.textContent = score.skill;

            const scoreValueSpan = document.createElement('span');
            scoreValueSpan.className = 'score-value';
            scoreValueSpan.textContent = `نمره: ${score.value}`;

            const scoreDateSpan = document.createElement('span');
            scoreDateSpan.className = 'score-date';
            scoreDateSpan.textContent = new Date(score.timestamp).toLocaleDateString('fa-IR');

            scoreInfoDiv.appendChild(skillBadge);
            scoreInfoDiv.appendChild(scoreValueSpan);
            scoreInfoDiv.appendChild(scoreDateSpan);

            itemContentDiv.appendChild(scoreInfoDiv);

            if (score.comment) {
                const scoreCommentP = document.createElement('p');
                scoreCommentP.className = 'score-comment';
                scoreCommentP.innerHTML = renderMultiLineText(score.comment);

                scoreCommentP.addEventListener('click', () => {
                    // 1. Set up the note modal with the score's comment


                    newNoteContent.value = score.comment;
                    newNoteContent.dispatchEvent(new Event('input', { bubbles: true }));

                    // 2. Define what "Save" does
                    state.setSaveNoteCallback((newText) => {
                        score.comment = newText;
                        saveData();

                        logManager.addLog(currentClassroom.info.name,
                            `توضیحات نمره ${score.value} (${score.skill}) برای دانش‌آموز «${student.identity.name}» به‌روزرسانی شد.`, {
                            type: 'VIEW_STUDENT_PROFILE',
                            studentId: student.identity.studentId
                        });

                        showStudentProfile(student); // Re-open profile modal
                        showBottomUpNotification("✅ توضیحات نمره با موفقیت ویرایش شد.");
                    });

                    // 3. Close the profile modal, THEN open the note modal
                    closeActiveModal(() => {
                        openModal('add-note-modal');
                        newNoteContent.focus();
                    });
                });

                itemContentDiv.appendChild(scoreCommentP);
            }

            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'btn-icon delete-item-btn';
            deleteBtn.innerHTML = '🗑️';
            deleteBtn.title = 'حذف این نمره';
            deleteBtn.addEventListener('click', () => {
                closeActiveModal(() => {
                    showCustomConfirm(
                        `آیا از انتقال نمره ${score.value} در مهارت «${score.skill}» برای دانش آموز «${student.identity.name}» به سطل زباله مطمئن هستید؟`,
                        () => {
                            // NEW: This logic now sends the item to the trash bin
                            const trashEntry = {
                                id: `trash_${Date.now()}_${Math.random()}`,
                                timestamp: new Date().toISOString(),
                                type: 'score',
                                description: `نمره ${score.value} (${score.skill}) برای «${student.identity.name}»`,
                                restoreData: { scoreId: score.id, skill: score.skill, studentId: student.identity.studentId, classId: currentClassroom.info.scheduleCode }
                            };

                            state.addToTrashBin(trashEntry);

                            score.isDeleted = true; // Mark as deleted
                            saveData();

                            logManager.addLog(currentClassroom.info.name, `نمره ${score.value} (${score.skill}) دانش‌آموز «${student.identity.name}» به سطل زباله منتقل شد.`, { type: 'VIEW_TRASH' });

                            // Re-open the profile modal to see the change
                            showStudentProfile(student);
                            showBottomUpNotification(`✅ نمره دانش آموز ${student.identity.name} به سطل زباله منتقل شد.`);
                        },
                        {
                            confirmText: 'تایید انتقال',
                            confirmClass: 'btn-warning',
                            // NEW: If user cancels, re-open the profile modal
                            onCancel: () => {
                                showStudentProfile(student);
                            }
                        }
                    );
                });
            });

            li.appendChild(itemContentDiv);
            li.appendChild(deleteBtn);
            profileScoresListUl.appendChild(li);
        });
    }

    // Append the new elements to the container
    scoresContainer.appendChild(scoresHeader);
    scoresContainer.appendChild(profileScoresListUl);
}

export function renderBehaviorHistory(behaviorContainer) {
    if (!state.selectedStudentForProfile || !currentClassroom) return;
    const student = state.selectedStudentForProfile;
    const classroom = currentClassroom;
    const settings = classroom.getBehaviorSettings();
    const targetLabel = classroom.getBehaviorTargetLabel();
    const summary = student.getBehaviorSummary(settings.decimalPlaces);
    const netSign = summary.netPoints > 0 ? '+' : '';

    const headerRow = document.createElement('div');
    headerRow.className = 'behavior-history-header';

    const titleEl = document.createElement('h4');
    titleEl.textContent = 'تاریخچه مثبت و منفی:';

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn-success behavior-add-inline-btn';
    addBtn.textContent = '+ ثبت جدید';
    addBtn.addEventListener('click', () => {
        closeActiveModal(() => {
            showBehaviorModal({
                student,
                classroom,
                session: selectedSession,
                initialType: 'positive',
                source: 'profile',
                onChange: () => {
                    renderStudentStatsList();
                    displayWinner();
                },
                onClose: () => {
                    showStudentProfile(student);
                }
            });
        });
    });

    headerRow.appendChild(titleEl);
    headerRow.appendChild(addBtn);

    const summaryRow = document.createElement('div');
    summaryRow.className = 'behavior-history-summary-row';

    const posBadge = document.createElement('span');
    posBadge.className = 'behavior-badge positive';
    posBadge.textContent = `مثبت: ${summary.positiveCount} (+${formatDecimalNumber(summary.positiveSum, settings.decimalPlaces)})`;

    const negBadge = document.createElement('span');
    negBadge.className = 'behavior-badge negative';
    negBadge.textContent = `منفی: ${summary.negativeCount} (−${formatDecimalNumber(summary.negativeSum, settings.decimalPlaces)})`;

    const netPill = document.createElement('span');
    netPill.className = 'behavior-net-pill';
    netPill.textContent = `خالص: ${netSign}${formatDecimalNumber(summary.netPoints, settings.decimalPlaces)}`;

    const targetNote = document.createElement('span');
    targetNote.className = 'behavior-entry-meta';
    targetNote.textContent = `اعمال روی: ${targetLabel}`;

    summaryRow.appendChild(posBadge);
    summaryRow.appendChild(negBadge);
    summaryRow.appendChild(netPill);
    summaryRow.appendChild(targetNote);

    const listUl = document.createElement('ul');
    listUl.className = 'list-container';

    const entries = student.getActiveBehaviorEntries();
    if (entries.length === 0) {
        const emptyDiv = document.createElement('div');
        emptyDiv.className = 'no-content-message';
        emptyDiv.textContent = 'هنوز امتیاز مثبت یا منفی ثبت نشده است.';
        listUl.appendChild(emptyDiv);
    } else {
        entries.forEach(entry => {
            const li = document.createElement('li');
            li.className = `behavior-history-item ${entry.type}`;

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
                closeActiveModal(() => {
                    showBehaviorModal({
                        student,
                        classroom,
                        session: selectedSession,
                        editEntry: entry,
                        source: 'profile',
                        onChange: () => {
                            renderStudentStatsList();
                            displayWinner();
                        },
                        onClose: () => {
                            showStudentProfile(student);
                        }
                    });
                });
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
                        renderStudentStatsList();
                        displayWinner();
                        showStudentProfile(student);
                    },
                    onCancel: () => {
                        showStudentProfile(student);
                    }
                });
            });

            actionsDiv.appendChild(editBtn);
            actionsDiv.appendChild(deleteBtn);

            li.appendChild(infoDiv);
            li.appendChild(actionsDiv);
            listUl.appendChild(li);
        });
    }

    behaviorContainer.appendChild(headerRow);
    behaviorContainer.appendChild(summaryRow);
    behaviorContainer.appendChild(listUl);
}

export function renderStudentNotes(notesContainer) {
    // Don't clear the container! Instead, create and append our own elements.
    if (!state.selectedStudentForProfile) return;

    const notesHeader = document.createElement('h4');
    notesHeader.textContent = 'تاریخچه یادداشت‌ها:';
    notesHeader.style.marginTop = '20px';

    const profileNotesListUl = document.createElement('ul');
    profileNotesListUl.className = 'list-container';

    if (!state.selectedStudentForProfile.profile.notes || state.selectedStudentForProfile.profile.notes.length === 0) {
        profileNotesListUl.innerHTML = '<div class="no-content-message">هنوز یادداشتی ثبت نشده است.</div>';
    } else {
        const sortedNotes = [...state.selectedStudentForProfile.profile.notes]
            .filter(note => !note.isDeleted)


            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        sortedNotes.forEach(note => {
            const li = document.createElement('li');
            li.className = 'note-history-item';

            const itemContentDiv = document.createElement('div');
            itemContentDiv.className = 'item-content';

            const noteInfoDiv = document.createElement('div');
            noteInfoDiv.className = 'note-info';

            //Build date display with optional session number
            const dateSpan = document.createElement('span');
            dateSpan.className = 'note-date';

            let dateText = new Date(note.timestamp).toLocaleDateString('fa-IR');

            // Check if this note is linked to a session (supports both old and new type names)
            const isSessionNote = note.source?.type === 'fromSession' || note.source?.type === 'fromAttendance';
            if (isSessionNote && note.source?.sessionNumber) {
                const sessionDisplayMap = getSessionDisplayMap(currentClassroom);
                const displayNumber = sessionDisplayMap.get(note.source.sessionNumber);
                if (displayNumber) {
                    dateText = `جلسه ${displayNumber} - ${dateText}`;
                } else {
                    dateText = `جلسه ${note.source.sessionNumber} - ${dateText}`;
                }
            }

            dateSpan.textContent = dateText;

            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'btn-icon delete-item-btn';
            deleteBtn.innerHTML = '🗑️';
            deleteBtn.title = 'حذف این یادداشت';
            deleteBtn.addEventListener('click', () => {
                // Keep the existing delete logic exactly as is
                const studentForNote = state.selectedStudentForProfile;

                closeActiveModal(() => {
                    showCustomConfirm(
                        `آیا از انتقال این یادداشت به سطل زباله مطمئن هستید؟`,
                        () => {
                            const trashEntry = {
                                id: `trash_${Date.now()}_${Math.random()}`,
                                timestamp: new Date().toISOString(),
                                type: 'note',
                                description: `یادداشت برای دانش‌آموز «${studentForNote.identity.name}»`,
                                restoreData: { noteId: note.id, studentId: studentForNote.identity.studentId, classId: currentClassroom.info.scheduleCode }
                            };

                            state.addToTrashBin(trashEntry);

                            note.isDeleted = true;
                            logManager.addLog(currentClassroom.info.name, `یادداشت دانش‌آموز «${studentForNote.identity.name}» به سطل زباله منتقل شد.`, { type: 'VIEW_TRASH' });
                            saveData();

                            showStudentProfile(studentForNote);
                            showBottomUpNotification('✅ یادداشت به سطل زباله منتقل شد.');
                        },
                        {
                            confirmText: 'تایید انتقال',
                            confirmClass: 'btn-warning',
                            onCancel: () => {
                                showStudentProfile(studentForNote);
                            }
                        }
                    );
                });
            });

            noteInfoDiv.appendChild(dateSpan);
            noteInfoDiv.appendChild(deleteBtn);

            const noteContentP = document.createElement('p');
            noteContentP.className = 'note-content';
            noteContentP.innerHTML = renderMultiLineText(note.content);

            noteContentP.addEventListener('click', () => {
                const studentForNote = state.selectedStudentForProfile;
                newNoteContent.value = note.content;
                newNoteContent.dispatchEvent(new Event('input', { bubbles: true }));

                state.setSaveNoteCallback((newText) => {
                    note.content = newText;
                    saveData();

                    logManager.addLog(currentClassroom.info.name,
                        `یادداشت دانش‌آموز «${studentForNote.identity.name}» به‌روزرسانی شد.`,
                        {
                            type: 'VIEW_STUDENT_PROFILE',
                            studentId: studentForNote.identity.studentId
                        });

                    showStudentProfile(studentForNote);
                    showBottomUpNotification("✅یادداشت با موفقیت ویرایش شد.");
                });

                closeActiveModal(() => {
                    openModal('add-note-modal');
                    newNoteContent.focus();
                });
            });

            itemContentDiv.appendChild(noteInfoDiv);
            itemContentDiv.appendChild(noteContentP);
            li.appendChild(itemContentDiv);
            profileNotesListUl.appendChild(li);
        });
    }

    // Append the new elements to the container passed into the function.
    notesContainer.appendChild(notesHeader);
    notesContainer.appendChild(profileNotesListUl);
}

export function renderColumnSelector(headers) {
    columnSelectDropdown.innerHTML = '';
    headers.forEach((header, index) => {
        const option = document.createElement('option');
        option.value = index;
        option.textContent = header.trim();
        columnSelectDropdown.appendChild(option);
    });
}

export function renderImportPreview() {
    csvPreviewList.innerHTML = '';
    state.namesToImport.forEach(name => {
        const li = document.createElement('li');
        li.className = 'preview-item';
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = true;
        checkbox.dataset.name = name;
        const label = document.createElement('label');
        label.textContent = name;
        li.appendChild(checkbox);
        li.appendChild(label);
        csvPreviewList.appendChild(li);
    });
}


function createClassActionButtons(classroom) {
    const buttonsContainer = document.createElement('div');
    buttonsContainer.className = 'list-item-buttons';

    // --- Note Button ---
    const noteBtn = document.createElement('button');
    noteBtn.className = 'btn-icon';
    noteBtn.innerHTML = '📝';
    noteBtn.title = 'ویرایش یادداشت کلاس';

    // Logic: Only show the button if a note exists
    if (!classroom.note) {
        noteBtn.style.display = 'none';
    }

    noteBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        showClassNoteModal(classroom);
    });

    buttonsContainer.appendChild(noteBtn);

    return buttonsContainer;
}

function createClassInfoContainer(classroom) {
    const nameContainer = document.createElement('div');
    nameContainer.style.flexGrow = '1';
    nameContainer.style.display = 'flex';
    nameContainer.style.flexDirection = 'column';
    nameContainer.style.alignItems = 'flex-start';

    // Class Name
    const classNameSpan = document.createElement('span');
    classNameSpan.textContent = classroom.info.name;
    classNameSpan.classList.add('class-name-display');
    nameContainer.appendChild(classNameSpan);

    // Stats Row (Student and Session Counts + Days)
    const studentCount = getActiveItems(classroom.students).length;
    const sessionCount = getActiveItems(classroom.sessions).filter(session => session.isFinished).length;
    const scheduleDaysText = formatClassDays(classroom.info.scheduleDays);

    const statsRowDiv = document.createElement('div');
    statsRowDiv.classList.add('class-stats-row');

    const studentCountSpan = document.createElement('span');
    studentCountSpan.textContent = `${studentCount} نفر`;
    studentCountSpan.classList.add('student-count-badge');
    statsRowDiv.appendChild(studentCountSpan);

    const sessionCountSpan = document.createElement('span');
    sessionCountSpan.textContent = `${sessionCount} جلسه`;
    sessionCountSpan.classList.add('session-count-badge');
    statsRowDiv.appendChild(sessionCountSpan);

    //Add Days Badge if schedule exists
    if (scheduleDaysText) {
        const daysSpan = document.createElement('span');
        daysSpan.textContent = scheduleDaysText;
        daysSpan.classList.add('schedule-days-badge'); // New class for potential styling
        statsRowDiv.appendChild(daysSpan);
    }

    nameContainer.appendChild(statsRowDiv);

    // Add navigation event listener
    nameContainer.addEventListener('click', () => {
        state.setCurrentClassroom(classroom);
        state.setSelectedSession(null);
        state.setLiveSession(currentClassroom.liveSession);
        renderSessions();
        showPage('session-page');
    });

    return nameContainer;
}

function createClassListItem(classroom) {
    const li = document.createElement('li');

    // Check status and apply highlight for the ongoing class (class that's inside its schedule time)
    const status = getClassScheduleStatus(classroom);
    if (status.type === 'active') {
        li.classList.add('active-class-card');
        li.title = 'این کلاس هم‌اکنون در حال برگزاری است'; // Tooltip hint
    }

    // --- Checkbox for selection ---
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'mass-selection-checkbox';
    checkbox.checked = state.selectedClassIds.includes(classroom.info.name);

    checkbox.addEventListener('click', (event) => {
        event.stopPropagation(); // Prevents the main list item's click event
    });

    checkbox.addEventListener('change', () => {
        const className = classroom.info.name;
        if (checkbox.checked) {
            if (!state.selectedClassIds.includes(className)) {
                state.selectedClassIds.push(className);
            }
        } else {
            const index = state.selectedClassIds.indexOf(className);
            if (index > -1) {
                state.selectedClassIds.splice(index, 1);
            }
        }
    });

    li.appendChild(checkbox);

    // --- 1. Info Container (Name and Counts) ---
    const infoContainer = createClassInfoContainer(classroom);
    li.appendChild(infoContainer);

    // --- 3. Left Column Wrapper (Holds Badges & Buttons Vertically) ---
    const leftColumnWrapper = document.createElement('div');
    leftColumnWrapper.style.display = 'flex';
    leftColumnWrapper.style.flexDirection = 'column';
    leftColumnWrapper.style.gap = '5px';
    leftColumnWrapper.style.alignItems = 'flex-end'; // Aligns contents to the left (in RTL)
    leftColumnWrapper.style.marginLeft = '10px'; // Adds some breathing room from the text

    // A. Badges Container
    const badgesContainer = document.createElement('div');
    badgesContainer.className = 'list-item-badges';

    // 1. Unfinished Session Badge
    if (classroom.liveSession && !classroom.liveSession.isCancelled && !classroom.liveSession.isDeleted) {
        const warningBadge = document.createElement('span');
        warningBadge.className = 'warning-badge';
        warningBadge.textContent = 'جلسه باز';
        badgesContainer.appendChild(warningBadge);
        li.classList.add('has-unfinished-session');
    }

    // 2. Class Type Badge
    const typeBadge = document.createElement('span');
    typeBadge.className = `type-badge ${classroom.info.type}`;
    typeBadge.textContent = classroom.info.type === 'online' ? 'آنلاین' : 'حضوری';
    typeBadge.title = 'نوع کلاس';
    badgesContainer.appendChild(typeBadge);

    // 3. Schedule Status Badge
    const scheduleStatus = getClassScheduleStatus(classroom);

    if (scheduleStatus.type === 'incomplete') {
        const incompleteBadge = document.createElement('span');
        incompleteBadge.className = 'type-badge cancelled-badge';
        incompleteBadge.textContent = 'زمان‌بندی ناقص';
        incompleteBadge.style.cursor = 'pointer';
        incompleteBadge.title = 'برای تکمیل زمان‌بندی کلیک کنید';
        incompleteBadge.addEventListener('click', (e) => {
            e.stopPropagation();
            showCustomConfirm(
                "زمان‌بندی این کلاس کامل نیست. برای نمایش صحیح در لیست، لطفاً روزها و ساعت برگزاری را مشخص کنید.",
                () => { showSettingsPage(classroom); },
                { confirmText: 'تنظیمات', confirmClass: 'btn-primary' }
            );
        });
        badgesContainer.appendChild(incompleteBadge);
    } else {
        const conflictName = findScheduleConflict(classroom, state.classrooms);
        if (conflictName) {
            const conflictBadge = document.createElement('span');
            conflictBadge.className = 'type-badge conflict-badge';
            conflictBadge.textContent = 'تداخل زمانی';
            conflictBadge.style.cursor = 'pointer';
            conflictBadge.title = `تداخل با کلاس: ${conflictName}`;
            conflictBadge.addEventListener('click', (e) => {
                e.stopPropagation();
                showCustomConfirm(
                    `زمان برگزاری این کلاس با کلاس «${conflictName}» تداخل دارد. لطفاً زمان‌بندی را بررسی کنید.`,
                    () => { showSettingsPage(classroom); },
                    { confirmText: 'تنظیمات', confirmClass: 'btn-primary' }
                );
            });
            badgesContainer.appendChild(conflictBadge);
        }
    }

    // Add Badges to Wrapper
    leftColumnWrapper.appendChild(badgesContainer);

    // B. Action Buttons (Note Button) - Appended UNDER badges
    const buttonsContainer = createClassActionButtons(classroom);
    leftColumnWrapper.appendChild(buttonsContainer);

    // Add the entire wrapper to the list item
    li.appendChild(leftColumnWrapper);

    // --- 4. Add the right-click context menu ---
    attachUniversalContextMenu(li, () => {

        // ---------- Backup item (single vs multi) ----------
        const backupItem = {
            label: 'پشتیبان‌گیری از این کلاس',
            icon: '📤',
            action: () => {
                initiateBackupProcess([classroom.info.name]);
            }
        };

        const selectedCount = state.selectedClassIds.length;

        if (selectedCount > 1 && state.selectedClassIds.includes(classroom.info.name)) {
            backupItem.label = `پشتیبان‌گیری از ${selectedCount} کلاس`;
            backupItem.action = () => {
                initiateBackupProcess(state.selectedClassIds);
                state.setSelectedClassIds([]);
                renderClassList();
            };
        }

        // ---------- Delete item (single vs multi) ----------
        const deleteItem = {
            label: 'حذف کلاس',
            icon: '🗑️',
            className: 'danger',
            action: () => {
                showCustomConfirm(
                    `آیا از انتقال کلاس «${classroom.info.name}» به سطل زباله مطمئن هستید؟`,
                    () => {
                        const trashEntry = {
                            id: `trash_${Date.now()}_${Math.random()}`,
                            timestamp: new Date().toISOString(),
                            type: 'classroom',
                            description: `کلاس «${classroom.info.name}»`,
                            restoreData: { name: classroom.info.name }
                        };

                        state.addToTrashBin(trashEntry);
                        classroom.isDeleted = true;

                        logManager.addLog(
                            classroom.info.name,
                            `کلاس «${classroom.info.name}» به سطل زباله منتقل شد.`,
                            { type: 'VIEW_TRASH' }
                        );

                        saveData();
                        renderClassList();
                        showBottomUpNotification(`✅ کلاس «${classroom.info.name}» به سطل زباله منتقل شد.`);
                    },
                    { confirmText: 'بله', confirmClass: 'btn-warning', isDelete: true }
                );
            }
        };

        if (selectedCount > 1 && state.selectedClassIds.includes(classroom.info.name)) {
            deleteItem.label = `حذف ${selectedCount} کلاس`;
            deleteItem.action = () => {
                showCustomConfirm(
                    `آیا از انتقال ${selectedCount} کلاس انتخاب شده به سطل زباله مطمئن هستید؟`,
                    () => {
                        state.selectedClassIds.forEach(clsName => {
                            const cls = state.classrooms[clsName];
                            if (cls && !cls.isDeleted) {
                                const trashEntry = {
                                    id: `trash_${Date.now()}_${Math.random()}`,
                                    timestamp: new Date().toISOString(),
                                    type: 'classroom',
                                    description: `کلاس «${cls.info.name}»`,
                                    restoreData: { name: cls.info.name }
                                };

                                state.addToTrashBin(trashEntry);
                                cls.isDeleted = true;

                                logManager.addLog(
                                    cls.info.name,
                                    `کلاس «${cls.info.name}» به سطل زباله منتقل شد.`,
                                    { type: 'VIEW_TRASH' }
                                );
                            }
                        });

                        state.setSelectedClassIds([]);
                        saveData();
                        renderClassList();
                        showBottomUpNotification(`✅ ${selectedCount} کلاس به سطل زباله منتقل شدند.`);
                    },
                    { confirmText: 'بله', confirmClass: 'btn-warning', isDelete: true }
                );
            };
        }

        // ---------- Full menu ----------
        return [
            {
                label: 'چاپ گزارش کلاس',
                icon: '🖨️',
                action: () => showReportConfigModal(classroom)
            },
            {
                label: classListUl.classList.contains('selection-mode-active')
                    ? 'لغو انتخاب'
                    : 'انتخاب چند کلاس',
                icon: '✔️',
                action: () => {
                    const wasSelectionMode =
                        classListUl.classList.contains('selection-mode-active');

                    classListUl.classList.toggle('selection-mode-active');

                    if (wasSelectionMode) {
                        state.setSelectedClassIds([]);
                        renderClassList();
                    }
                }
            },
            backupItem,
            {
                label: 'یادداشت کلاس',
                icon: '📝',
                action: () => showClassNoteModal(classroom)
            },
            {
                label: 'تنظیمات کلاس',
                icon: '⚙️',
                action: () => showSettingsPage(classroom)
            },
            {
                label: 'گزارش فعالیت‌ها',
                icon: '📋',
                action: () => renderLogModal(classroom.info.name)
            },
            {
                label: 'تغییر نام',
                icon: '✏️',
                action: () => {
                    const oldName = classroom.info.name;
                    const modalTitle = document.getElementById('add-note-modal-title');
                    modalTitle.textContent = 'تغییر نام کلاس';


                    newNoteContent.value = oldName;


                    newNoteContent.rows = 1;

                    state.setSaveNoteCallback((newName) => {
                        const trimmedNewName = newName.trim();
                        if (trimmedNewName && trimmedNewName !== oldName) {
                            const result = state.renameClassroom(oldName, trimmedNewName);
                            if (result.success) {
                                logManager.renameClassroomLog(oldName, trimmedNewName);
                                logManager.addLog(
                                    trimmedNewName,
                                    `نام کلاس از «${oldName}» به «${trimmedNewName}» تغییر یافت.`,
                                    { type: 'VIEW_SESSIONS' }
                                );
                                saveData();
                                renderClassList();
                                showBottomUpNotification(`✅نام کلاس به «${trimmedNewName}» تغییر یافت.`);
                            } else {
                                showBottomUpNotification(result.message);
                            }
                        }

                        modalTitle.textContent = 'ثبت یادداشت جدید';


                        newNoteContent.rows = 4;
                    });

                    openModal('add-note-modal');
                    newNoteContent.focus();


                    newNoteContent.select();
                }
            },
            deleteItem
        ];
    });


    return li;
}

export function renderClassManagementStats() {
    const statsContainer = document.getElementById('class-management-stats');
    if (!statsContainer) return;

    const activeClasses = Object.values(state.classrooms).filter(c => !c.isDeleted);
    const totalClasses = activeClasses.length;
    const totalStudents = activeClasses.reduce((sum, classroom) => {
        return sum + getActiveItems(classroom.students).length;
    }, 0);

    let backupDateHtml = '';
    if (state.userSettings.lastBackupTimestamp) {
        // Updated formatting to include weekday and time
        const backupDate = new Date(state.userSettings.lastBackupTimestamp).toLocaleString('fa-IR', {
            year: 'numeric',
            month: 'numeric',
            day: 'numeric',
            weekday: 'long',
            hour: '2-digit',
            minute: '2-digit'
        });

        backupDateHtml = `
            <div class="stats-row backup-stat">
                <span>آخرین پشتیبان: <strong>${backupDate}</strong></span>
            </div>
        `;
    }

    let latestSessionEntry = null;
    activeClasses.forEach(classroom => {
        getActiveItems(classroom.sessions).forEach(session => {
            const rawDate = session.createdAt || session.startTime;
            const createdTimestamp = rawDate ? new Date(rawDate).getTime() : NaN;
            if (Number.isNaN(createdTimestamp)) return;

            if (!latestSessionEntry || createdTimestamp > latestSessionEntry.createdTimestamp) {
                latestSessionEntry = { classroom, session, createdTimestamp };
            }
        });
    });

    let lastSessionHtml = '';
    if (latestSessionEntry) {
        const { classroom, session, createdTimestamp } = latestSessionEntry;
        const safeClassName = escapeHtmlForModal(classroom.info?.name || '');
        const sessionDate = new Date(createdTimestamp).toLocaleDateString('fa-IR', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });

        let sessionLabel;
        if (session.isCancelled) {
            sessionLabel = 'جلسه لغو شده';
        } else {
            const displayNumber = getSessionDisplayMap(classroom).get(session.sessionNumber);
            const numericLabel = displayNumber !== undefined ? displayNumber : session.sessionNumber;
            sessionLabel = `جلسه ${numericLabel.toLocaleString('fa-IR')}`;
        }

        lastSessionHtml = `
            <div class="stats-row last-session-stat">
                <span>آخرین جلسه ایجاد شده: <strong>کلاس <bdi>${safeClassName}</bdi> ${sessionLabel}</strong> تاریخ: <strong>${sessionDate}</strong></span>
            </div>
        `;
    }

    let lastRestoredFileHtml = '';
    if (state.userSettings.lastRestoredFileName) {
        const safeFileName = escapeHtmlForModal(state.userSettings.lastRestoredFileName);
        lastRestoredFileHtml = `
            <div class="stats-row restored-file-stat">
                <span>نام آخرین فایل بازیابی شده: <strong><bdi>${safeFileName}</bdi></strong></span>
            </div>
        `;
    }

    const hasDetails = Boolean(backupDateHtml || lastRestoredFileHtml || lastSessionHtml);
    const prevToggle = statsContainer.querySelector('.stats-details-toggle');
    const isExpanded = hasDetails && prevToggle?.getAttribute('aria-expanded') === 'true';

    const toggleButtonHtml = hasDetails
        ? `
            <button
                type="button"
                class="stats-details-toggle${isExpanded ? ' open' : ''}"
                aria-expanded="${isExpanded ? 'true' : 'false'}"
                aria-controls="class-management-stats-details"
            >
                <span>جزئیات</span>
                <span class="stats-details-caret" aria-hidden="true">▾</span>
            </button>
        `
        : '';

    const detailsPanelHtml = hasDetails
        ? `
            <div
                id="class-management-stats-details"
                class="stats-details-panel${isExpanded ? ' open' : ''}"
                ${isExpanded ? '' : 'hidden'}
            >
                ${backupDateHtml}
                ${lastRestoredFileHtml}
                ${lastSessionHtml}
            </div>
        `
        : '';

    statsContainer.innerHTML = `
        <div class="stats-row top-stats-row">
            <div class="stats-row main-stats">
                <span>کل کلاس‌ها: <strong>${totalClasses}</strong></span>
                <span>|</span>
                <span>کل دانش‌آموزان: <strong>${totalStudents}</strong></span>
            </div>
            ${toggleButtonHtml}
        </div>
        ${detailsPanelHtml}
    `;

    if (hasDetails) {
        const toggleBtn = statsContainer.querySelector('.stats-details-toggle');
        const detailsPanel = statsContainer.querySelector('#class-management-stats-details');
        if (toggleBtn && detailsPanel) {
            toggleBtn.addEventListener('click', () => {
                const nextOpen = toggleBtn.getAttribute('aria-expanded') !== 'true';
                toggleBtn.setAttribute('aria-expanded', String(nextOpen));
                toggleBtn.classList.toggle('open', nextOpen);
                detailsPanel.classList.toggle('open', nextOpen);
                detailsPanel.hidden = !nextOpen;
            });
        }
    }
}

export function renderClassList() {

    renderClassManagementStats();

    classListUl.innerHTML = '';

    const activeClasses = Object.values(state.classrooms).filter(c => !c.isDeleted);

    // --- Select elements ---
    const fabContainer = document.querySelector('.fab-container');
    const globalSearchContainer = document.querySelector('.global-search-container');

    // --- Handle Empty State ---
    if (activeClasses.length === 0) {
        // 1. Center the FAB
        if (fabContainer) fabContainer.classList.add('center-empty-state');

        // 2. Hide the search container completely


        if (globalSearchContainer) globalSearchContainer.style.display = 'none';

        classListUl.innerHTML = '<li class="no-content-message" style="text-align:center; margin-top:20px;">هنوز کلاسی ایجاد نشده است.</li>';
        return;
    } else {
        // Restore standard view
        if (fabContainer) fabContainer.classList.remove('center-empty-state');


        if (globalSearchContainer) globalSearchContainer.style.display = ''; // Clears the inline style to revert to CSS default
    }
    // ---------------------------------------

    const sortedClasses = activeClasses.sort((a, b) => {
        const statusA = getClassScheduleStatus(a);
        const statusB = getClassScheduleStatus(b);

        // 1. Primary Sort: By Status Rank (Active < Upcoming < Incomplete < Unscheduled)
        if (statusA.sortIndex !== statusB.sortIndex) {
            return statusA.sortIndex - statusB.sortIndex;
        }

        // 2. Secondary Sort for "Upcoming": Who starts sooner?
        if (statusA.type === 'upcoming') {
            return statusA.nextTimestamp - statusB.nextTimestamp;
        }

        // 3. Fallback Sort: Creation Date (for Incomplete/Unscheduled/Active ties)


        return new Date(a.info.creationDate) - new Date(b.info.creationDate);
    });

    sortedClasses.forEach(classroom => {
        const li = createClassListItem(classroom);
        classListUl.appendChild(li);
    });
}

// End of functions needed for rendering the classroom page

export function renderSettingsStudentList() {
    if (!currentClassroom) return;

    settingsStudentListUl.innerHTML = '';

    // 1. Get all active students
    const allStudents = getActiveItems(currentClassroom.students);

    //2. sort students into structured and unstructured
    const sortedStudents = sortStudents(allStudents);



    // 3. Render the list
    sortedStudents.forEach(student => {
        const li = document.createElement('li');

        // Critical for the highlight feature we added earlier
        li.dataset.studentId = student.identity.studentId;

        const nameSpan = document.createElement('span');
        nameSpan.className = 'student-name-link'; // Restore styling
        nameSpan.style.flexGrow = '1'; // Ensure it fills the space for easier clicking

        // --- VISUAL GUIDE LOGIC ---
        // If separated, show "First ، Last". If not, show normal "Name"
        if (student.identity.firstName && student.identity.lastName) {
            nameSpan.textContent = `${student.identity.lastName}، ${student.identity.firstName}`;
        } else {
            nameSpan.textContent = student.identity.name;
        }

        // Restore Click Listener to Open Profile
        nameSpan.addEventListener('click', () => {
            showStudentProfile(student);
        });


        // Context Menu
        attachUniversalContextMenu(li, () => {
            return [
                {
                    label: 'تغییر نام',
                    icon: '✏️',
                    action: () => {
                        showRenameStudentModal(student, currentClassroom);
                    }
                },
                {
                    label: 'انتقال دانش‌آموز',
                    icon: '➡️',
                    action: () => {
                        showMoveStudentModal(student, currentClassroom);
                    }
                },
                {
                    label: 'حذف دانش‌آموز',
                    icon: '🗑️',
                    className: 'danger',
                    action: () => {
                        showCustomConfirm(
                            `آیا از انتقال دانش‌آموز «${student.identity.name}» به سطل زباله مطمئن هستید؟`,
                            () => {
                                const trashEntry = {
                                    id: `trash_${Date.now()}_${Math.random()}`,
                                    timestamp: new Date().toISOString(),
                                    type: 'student',
                                    description: `دانش‌آموز «${student.identity.name}» از کلاس «${currentClassroom.info.name}»`,
                                    restoreData: {
                                        studentId: student.identity.studentId,
                                        classId: currentClassroom.info.scheduleCode
                                    }
                                };

                                state.addToTrashBin(trashEntry);

                                student.isDeleted = true;

                                logManager.addLog(
                                    currentClassroom.info.name,
                                    `دانش‌آموز «${student.identity.name}» به سطل زباله منتقل شد.`,
                                    { type: 'VIEW_TRASH' }
                                );

                                saveData();

                                // Refresh UI
                                renderSettingsStudentList();
                                renderStudentStatsList();
                                renderAttendancePage();

                                showBottomUpNotification(`✅ دانش‌آموز «${student.identity.name}» به سطل زباله منتقل شد.`);
                            },
                            { confirmText: 'بله', confirmClass: 'btn-warning' }
                        );
                    }
                }
            ];
        });


        li.appendChild(nameSpan);
        // Note: deleteBtn is gone
        settingsStudentListUl.appendChild(li);
    });
}

export function renderSettingsCategories() {
    categoryListUl.innerHTML = '';
    if (!currentClassroom) return;

    const activeCategories = currentClassroom.categories.filter(cat => !cat.isDeleted);

    activeCategories.forEach(category => {
        const li = document.createElement('li');
        const nameAndBadgeContainer = document.createElement('div');
        nameAndBadgeContainer.className = 'name-and-badge-container';

        const nameSpan = document.createElement('span');
        nameSpan.textContent = category.name;
        nameAndBadgeContainer.appendChild(nameSpan);

        // If the category is graded, add the badge
        if (category.isGradedCategory) {
            const gradedBadge = document.createElement('span');
            gradedBadge.className = 'category-badge';
            gradedBadge.textContent = 'نمره‌دار';
            nameAndBadgeContainer.appendChild(gradedBadge);
        }

        if (category.isGradedCategory) {
            const weightBadge = document.createElement('span');
            weightBadge.className = 'category-badge weight-badge';
            weightBadge.textContent = `ضریب: ${category.weight || 1}`;
            nameAndBadgeContainer.appendChild(weightBadge);
        }

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn-icon';
        deleteBtn.innerHTML = '🗑️';
        deleteBtn.style.color = 'var(--color-warning)';
        deleteBtn.addEventListener('click', () => {
            showCustomConfirm(
                `آیا از انتقال دسته‌بندی «${category.name}» به سطل زباله مطمئن هستید؟`,
                () => {
                    const trashEntry = {
                        id: `trash_${Date.now()}_${Math.random()}`,
                        timestamp: new Date().toISOString(),
                        type: 'category',
                        description: `دسته‌بندی «${category.name}» از کلاس «${currentClassroom.info.name}»`,
                        restoreData: { categoryId: category.id, classId: currentClassroom.info.scheduleCode }
                    };

                    // NEW LOGIC
                    state.addToTrashBin(trashEntry);

                    category.isDeleted = true;
                    logManager.addLog(currentClassroom.info.name, `دسته‌بندی «${category.name}» به سطل زباله منتقل شد.`, { type: 'VIEW_TRASH' });
                    saveData();
                    renderSettingsCategories();
                    showBottomUpNotification(`✅ دسته‌بندی «${category.name}» به سطل زباله منتقل شد.`);
                },
                { confirmText: 'بله', confirmClass: 'btn-warning' }
            );
        });
        li.appendChild(nameAndBadgeContainer);
        li.appendChild(deleteBtn);
        categoryListUl.appendChild(li);
    });

    if (typeof renderSettingsBehavior === 'function') {
        renderSettingsBehavior();
    }
}

export function renderSettingsBehavior() {
    if (!currentClassroom) return;
    const classroom = currentClassroom;
    const settings = classroom.getBehaviorSettings();

    const posInput = document.getElementById('settings-behavior-positive');
    const negInput = document.getElementById('settings-behavior-negative');
    const decimalsInput = document.getElementById('settings-behavior-decimals');
    const targetSelect = document.getElementById('settings-behavior-target');

    if (posInput) posInput.value = formatDecimalNumber(settings.defaultPositive, settings.decimalPlaces);
    if (negInput) negInput.value = formatDecimalNumber(settings.defaultNegative, settings.decimalPlaces);
    if (decimalsInput) decimalsInput.value = String(settings.decimalPlaces);

    if (targetSelect) {
        const previousTarget = classroom.getEffectiveBehaviorTarget();
        targetSelect.innerHTML = '';

        const avgOpt = document.createElement('option');
        avgOpt.value = 'average';
        avgOpt.textContent = 'میانگین (پیش‌فرض)';
        targetSelect.appendChild(avgOpt);

        const finalOpt = document.createElement('option');
        finalOpt.value = 'final';
        finalOpt.textContent = 'نمره نهایی';
        targetSelect.appendChild(finalOpt);

        const gradedCats = getActiveItems(classroom.categories).filter(c => c.isGradedCategory);
        gradedCats.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = `category:${cat.id}`;
            opt.textContent = `دسته‌بندی: ${cat.name}`;
            targetSelect.appendChild(opt);
        });

        const noneOpt = document.createElement('option');
        noneOpt.value = 'none';
        noneOpt.textContent = 'هیچکدام (فقط ثبت و نمایش)';
        targetSelect.appendChild(noneOpt);

        targetSelect.value = previousTarget;
    }
}

export function renderSettingsOther() {
    if (!currentClassroom) return;
    const classroom = currentClassroom;

    // --- 1. Educational System Setup (Refactored) ---
    populateSystemLevelSelects(
        settingsEduSystemSelect,
        settingsLevelSelect,
        classroom.info.educationalSystem,
        classroom.info.level
    );

    // Add specific listeners for the Settings page to save data immediately
    settingsEduSystemSelect.addEventListener('change', () => {


        classroom.info.educationalSystem = settingsEduSystemSelect.value;
        // We need to grab the new level value because the helper resets it


        classroom.info.level = settingsLevelSelect.value;
        saveData();
    });

    settingsLevelSelect.addEventListener('change', () => {


        classroom.info.level = settingsLevelSelect.value;
        saveData();
    });

    // --- 3. Class Type Logic  ---
    const classType = classroom.info.type || 'in-person';
    const radioToSelect = document.querySelector(`#settings-page input[name="class-type-setting"][value="${classType}"]`);
    if (radioToSelect) {


        radioToSelect.checked = true;
    }

    // --- 4.  Schedule Logic ---
    const scheduleDays = classroom.info.scheduleDays || [];
    document.querySelectorAll('input[name="schedule-day"]').forEach(checkbox => {


        checkbox.checked = scheduleDays.includes(parseInt(checkbox.value));
    });



    document.getElementById('settings-schedule-start').value = classroom.info.scheduleStartTime || '';


    document.getElementById('settings-schedule-end').value = classroom.info.scheduleEndTime || '';

    // --- 5. Behavior (Positive / Negative) Settings ---
    renderSettingsBehavior();
}

/**
 * Renders the list of admin contacts in the app settings modal.
 */
/**
 * Renders the list of admin contacts in the app settings modal.
 */
export function renderAdminContacts() {
    const list = document.getElementById('admin-contact-list');
    if (!list) return;

    list.innerHTML = '';

    const contacts = state.userSettings.adminContacts || [];

    if (contacts.length === 0) {
        list.innerHTML = '<li class="admin-contact-empty">هیچ تماسی ثبت نشده است.</li>';
        return;
    }

    contacts.forEach(contact => {
        const li = document.createElement('li');

        const infoSpan = document.createElement('span');
        infoSpan.className = 'admin-contact-info';

        const nameSpan = document.createElement('div');
        nameSpan.className = 'contact-name';
        nameSpan.textContent = contact.name || 'بدون نام';

        infoSpan.appendChild(nameSpan);

        if (contact.phone) {
            const phoneSpan = document.createElement('div');
            phoneSpan.className = 'contact-phone';
            phoneSpan.textContent = `📱 ${contact.phone}`;
            infoSpan.appendChild(phoneSpan);
        }

        if (contact.email) {
            const emailSpan = document.createElement('div');
            emailSpan.className = 'contact-email';
            emailSpan.textContent = `✉️ ${contact.email}`;
            infoSpan.appendChild(emailSpan);
        }

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn-icon admin-contact-delete-btn';
        deleteBtn.innerHTML = '🗑️';
        deleteBtn.style.color = 'var(--color-strong-warning)';
        deleteBtn.addEventListener('click', () => {
            state.userSettings.adminContacts = state.userSettings.adminContacts.filter(c => c.id !== contact.id);
            state.saveData();
            renderAdminContacts();
            showBottomUpNotification('✅ تماس حذف شد.');
        });

        li.appendChild(infoSpan);
        li.appendChild(deleteBtn);
        list.appendChild(li);
    });
}

export function _internalShowPage(pageId) {
    setDisplayedWinnerID(null);
    // 1. Visual Toggle: Hide all pages and show the target
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    const pageToShow = document.getElementById(pageId);
    if (pageToShow) {
        pageToShow.classList.add('active');
    }

    // 2. Header Toggle: Only show main app header on the root page
    if (pageId === 'class-management-page') {
        renderClassList();


        appHeader.style.display = 'flex';
    } else {


        appHeader.style.display = 'none';
    }

    // 3. Update Breadcrumbs
    renderBreadcrumbs();
}

export function showPage(pageId, options = {}) {
    const { tab } = options;

    // 1. Prepare the new Hash and Parameters
    let hash = `#${pageId}`;
    const params = new URLSearchParams();

    if (currentClassroom) {
        params.set('class', currentClassroom.info.name);
    }
    if (selectedSession) {
        params.set('session', selectedSession.sessionNumber);
    }
    if (state.selectedStudentForProfile) {
        params.set('student', state.selectedStudentForProfile.identity.studentId);
    }
    if (pageId === 'session-dashboard-page' && tab) {
        params.set('tab', tab);
    }

    const paramsString = params.toString();
    if (paramsString) {
        hash += `?${paramsString}`;
    }

    // 2. ONLY push to history if the hash is actually different.
    // This prevents "looping" when navigateUpHierarchy calls showPage.
    if (window.location.hash !== hash) {
        history.pushState({ pageId }, '', hash);
    }

    // 3. Perform the actual UI transition
    _internalShowPage(pageId);
}

// Reactored rendersessions sub functions

function createSessionActionButtons(session, displaySessionNumber) {
    const buttonsContainer = document.createElement('div');
    buttonsContainer.className = 'list-item-buttons';
    // Add gap to separate the button from the note icon
    buttonsContainer.style.gap = '10px';

    // --- 1. Define Note Button ---
    const noteBtn = document.createElement('button');
    noteBtn.className = 'btn-icon';
    noteBtn.innerHTML = '📝';
    noteBtn.title = 'ویرایش یادداشت جلسه';

    // Logic: Hide if empty
    if (!session.note) {
        noteBtn.style.display = 'none';
    }

    noteBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        showSessionNoteModal(session, displaySessionNumber);
    });

    // --- 2. Define & Append End Session Button (Priority 1: Rightmost) ---
    if (!session.isFinished && !session.isCancelled) {
        const endSessionBtn = document.createElement('button');
        // Use btn-success for green background, text content instead of icon
        endSessionBtn.className = 'btn-success';
        endSessionBtn.textContent = 'پایان جلسه';

        // Inline styles to make it fit nicely in the list row
        endSessionBtn.style.fontSize = '12px';
        endSessionBtn.style.padding = '4px 10px';
        endSessionBtn.style.whiteSpace = 'nowrap';

        endSessionBtn.addEventListener('click', (event) => {
            event.stopPropagation();

            const performEndSession = () => {
                currentClassroom.endSpecificSession(session.sessionNumber);
                saveData();

                logManager.addLog(currentClassroom.info.name,
                    `جلسه ${displaySessionNumber} خاتمه یافت.`, { type: 'VIEW_SESSIONS' });

                renderSessions();

                showCustomConfirm(
                    "جلسه با موفقیت خاتمه یافت. آیا مایل به ایجاد فایل پشتیبان هستید؟",
                    () => {
                        if (state.isDemoMode) {
                            showBottomUpNotification("⚠️ پشتیبان‌گیری در حالت نمایش (Demo) غیرفعال است.");
                            return;
                        }
                        initiateBackupProcess();
                        showBottomUpNotification("✅فایل پشتیبان با موفقیت ایجاد شد.");
                    },
                    {
                        confirmText: 'بله',
                        cancelText: 'خیر',
                        confirmClass: 'btn-success'
                    }
                );
            };

            const unmarkedStudents = getUnknownAttendanceStudents(session, currentClassroom);

            if (unmarkedStudents.length === 0) {
                showCustomConfirm(
                    `جلسه شماره ${displaySessionNumber} خاتمه پیدا خواهد کرد!`,
                    performEndSession
                );
                return;
            }

            const warningMessage = buildUnmarkedStudentsWarningHtml(
                unmarkedStudents,
                displaySessionNumber,
                'آیا مطمئن هستید که می‌خواهید جلسه را خاتمه دهید؟'
            );

            showCustomConfirm(
                warningMessage,
                performEndSession,
                {
                    confirmText: 'بله',
                    cancelText: 'انصراف',
                    confirmClass: 'btn-warning'
                }
            );
        });
        // Append End Button FIRST so it sits on the RIGHT edge
        buttonsContainer.appendChild(endSessionBtn);
    }

    // --- 3. Append Note Button (Priority 2: Left of End Button) ---
    buttonsContainer.appendChild(noteBtn);

    return buttonsContainer;
}

function createSessionInfoContainer(session, displaySessionNumber) {
    const infoContainer = document.createElement('div');
    infoContainer.style.display = 'flex';
    infoContainer.style.flexDirection = 'column';
    infoContainer.style.alignItems = 'flex-start';
    infoContainer.style.flexGrow = '1';

    const sessionDate = new Date(session.startTime).toLocaleDateString('fa-IR');
    const sessionText = document.createElement('span');
    sessionText.className = 'session-list-title';

    const badgesContainer = document.createElement('div');
    badgesContainer.style.display = 'flex';
    badgesContainer.style.gap = '5px';
    badgesContainer.style.marginTop = '5px';

    // Days of the week badge
    const dayOfWeek = new Date(session.startTime).toLocaleDateString('fa-IR', { weekday: 'long' });
    const dayBadge = document.createElement('span');
    dayBadge.className = 'type-badge day-badge';
    dayBadge.textContent = dayOfWeek;
    badgesContainer.appendChild(dayBadge);

    if (session.isCancelled) {
        sessionText.textContent = `لغو شده - تاریخ: ${sessionDate}`;
        infoContainer.style.cursor = 'default';
        const cancelledBadge = document.createElement('span');
        cancelledBadge.className = 'type-badge cancelled-badge';
        cancelledBadge.textContent = 'لغو شده';
        badgesContainer.appendChild(cancelledBadge);
    } else {
        // Dynamically find the session's display number
        sessionText.textContent = `جلسه ${displaySessionNumber} - تاریخ: ${sessionDate}`;
        infoContainer.style.cursor = 'pointer';
        infoContainer.addEventListener('click', () => {
            state.setSelectedSession(session);
            renderSessionDashboard('attendance');
            window.scrollTo(0, 0);
        });
    }
    // comment for test

    infoContainer.appendChild(sessionText);

    if (session.isFinished) {
        const finishedBadge = document.createElement('span');
        finishedBadge.className = 'type-badge finished-badge';
        finishedBadge.textContent = 'خاتمه یافته';
        badgesContainer.appendChild(finishedBadge);
    }
    if (session.isMakeup) {
        const makeupBadge = document.createElement('span');
        makeupBadge.className = 'type-badge makeup-badge';
        makeupBadge.textContent = 'جبرانی';
        badgesContainer.appendChild(makeupBadge);
    }
    infoContainer.appendChild(badgesContainer);

    return infoContainer;
}

function createSessionListItem(session, sessionDisplayNumberMap) {
    const li = document.createElement('li');

    const displaySessionNumber = sessionDisplayNumberMap.get(session.sessionNumber);

    const infoContainer = createSessionInfoContainer(session, displaySessionNumber);
    li.appendChild(infoContainer);

    const buttonsContainer = createSessionActionButtons(session, displaySessionNumber);
    li.appendChild(buttonsContainer);

    // --- Add the right-click context menu ---
    attachUniversalContextMenu(li, () => {
        return [
            {
                label: 'یادداشت جلسه',
                icon: '📝',
                action: () => {
                    showSessionNoteModal(session, displaySessionNumber);
                }
            },

            {
                label: session.isCancelled ? 'بازگردانی جلسه' : 'لغو جلسه',
                icon: '❌',
                action: () => {
                    const actionText = session.isCancelled ? 'بازگردانی جلسه' : 'لغو جلسه';

                    const confirmMsg = session.isCancelled
                        ? `آیا از بازگردانی این جلسه مطمئن هستید؟`
                        : `آیا از لغو این جلسه مطمئن هستید؟ جلسه لغو شده در آمار تاثیری ندارد اما قابل بازگردانی است.`;

                    showCustomConfirm(
                        confirmMsg,
                        () => {
                            session.isCancelled = !session.isCancelled;

                            const logMessage = session.isCancelled
                                ? `جلسه ${displaySessionNumber} لغو شد.`
                                : `جلسه لغو شده (تاریخ: ${new Date(session.startTime).toLocaleDateString('fa-IR')}) بازگردانی شد.`;

                            logManager.addLog(
                                currentClassroom.info.name,
                                logMessage,
                                { type: 'VIEW_SESSIONS' }
                            );

                            saveData();
                            renderSessions();

                            showBottomUpNotification(
                                session.isCancelled
                                    ? '✅جلسه لغو شد.'
                                    : '✅جلسه بازگردانی شد.'
                            );
                        },
                        { confirmText: actionText, confirmClass: 'btn-warning' }
                    );
                }
            },

            {
                label: 'تغییر وضعیت جبرانی',
                icon: '🔄',
                action: () => {
                    currentClassroom.markAsMakeup(session.sessionNumber);
                    saveData();

                    const logMessage = session.isMakeup
                        ? `جلسه ${displaySessionNumber} به عنوان جبرانی علامت‌گذاری شد.`
                        : `جلسه ${displaySessionNumber} از حالت جبرانی خارج شد.`;

                    logManager.addLog(
                        currentClassroom.info.name,
                        logMessage,
                        { type: 'VIEW_SESSIONS' }
                    );

                    renderSessions();
                }
            },

            {
                label: 'حذف جلسه',
                icon: '🗑️',
                className: 'danger',
                action: () => {
                    const displayNumText = session.isCancelled ? 'لغو شده' : displaySessionNumber;

                    showCustomConfirm(
                        `آیا از انتقال جلسه ${displayNumText} به سطل زباله مطمئن هستید؟`,
                        () => {
                            const trashEntry = {
                                id: `trash_${Date.now()}_${Math.random()}`,
                                timestamp: new Date().toISOString(),
                                type: 'session',
                                description: `جلسه ${displayNumText} از کلاس «${currentClassroom.info.name}»`,
                                restoreData: {
                                    sessionNumber: session.sessionNumber,
                                    classId: currentClassroom.info.scheduleCode
                                }
                            };

                            state.addToTrashBin(trashEntry);

                            session.isDeleted = true;

                            logManager.addLog(
                                currentClassroom.info.name,
                                `جلسه ${displayNumText} به سطل زباله منتقل شد.`,
                                { type: 'VIEW_TRASH' }
                            );

                            saveData();
                            renderSessions();

                            showBottomUpNotification(`✅ جلسه ${displayNumText} به سطل زباله منتقل شد.`);
                        },
                        { confirmText: 'بله', confirmClass: 'btn-warning', isDelete: true }
                    );
                }
            },

            {
                label: 'تغییر تاریخ',
                icon: '📅',
                action: () => {
                    const daySelect = document.getElementById('dp-day');
                    const monthSelect = document.getElementById('dp-month');
                    const yearSelect = document.getElementById('dp-year');

                    const jDate = toJalaali(session.startTime);

                    // Days
                    daySelect.innerHTML = '';
                    for (let i = 1; i <= 31; i++) {
                        const option = document.createElement('option');


                        option.value = i;
                        option.textContent = i.toLocaleString('fa-IR');
                        if (i === jDate.jd) option.selected = true;
                        daySelect.appendChild(option);
                    }

                    // Months
                    const persianMonths = [
                        'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
                        'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
                    ];

                    monthSelect.innerHTML = '';
                    persianMonths.forEach((name, index) => {
                        const option = document.createElement('option');


                        option.value = index + 1;
                        option.textContent = name;
                        if (index + 1 === jDate.jm) option.selected = true;
                        monthSelect.appendChild(option);
                    });

                    // Years
                    yearSelect.innerHTML = '';
                    const currentYear = jDate.jy;

                    for (let i = currentYear - 5; i <= currentYear + 5; i++) {
                        const option = document.createElement('option');


                        option.value = i;
                        option.textContent = i.toString().replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
                        if (i === jDate.jy) option.selected = true;
                        yearSelect.appendChild(option);
                    }

                    state.setDatePickerCallback((dateObj) => {
                        if (!dateObj) return;

                        const gDate = toGregorian(
                            parseInt(dateObj.jy),
                            parseInt(dateObj.jm),
                            parseInt(dateObj.jd)
                        );

                        const updatedDate = new Date(gDate.gy, gDate.gm - 1, gDate.gd);

                        updatedDate.setHours(session.startTime.getHours());
                        updatedDate.setMinutes(session.startTime.getMinutes());
                        updatedDate.setSeconds(session.startTime.getSeconds());

                        const oldDateStr = session.startTime.toLocaleDateString('fa-IR');
                        session.startTime = updatedDate;
                        const newDateStr = session.startTime.toLocaleDateString('fa-IR');

                        logManager.addLog(
                            currentClassroom.info.name,
                            `تاریخ جلسه ${displaySessionNumber} از ${oldDateStr} به ${newDateStr} تغییر یافت.`,
                            { type: 'VIEW_SESSIONS' }
                        );

                        saveData();
                        renderSessions();
                        showBottomUpNotification(`✅ تاریخ جلسه به ${newDateStr} تغییر یافت.`);
                    });

                    openModal('date-picker-modal');
                }
            }
        ];
    });


    return li;
}

export function renderSessions() {

    const sessionListUl = document.getElementById('session-list');

    if (!currentClassroom) return;

    sessionListUl.innerHTML = '';

    if (currentClassroom.sessions.length === 0) {
        sessionListUl.innerHTML = '<li>هنوز جلسه‌ای شروع نشده است.</li>';
        return;
    }

    const sessionDisplayNumberMap = getSessionDisplayMap(currentClassroom);
    const reversedSessions = [...getActiveItems(currentClassroom.sessions)].reverse();

    reversedSessions.forEach(session => {
        // Pass the map instead of the activeSessions array
        const li = createSessionListItem(session, sessionDisplayNumberMap);
        sessionListUl.appendChild(li);
    });
}




export function renderSearchResults(filteredStudents) {
    studentSearchResultsDiv.innerHTML = '';

    if (filteredStudents.length > 0) {
        filteredStudents.forEach(student => {
            const studentDiv = document.createElement('div');
            studentDiv.textContent = student.identity.name;
            studentDiv.addEventListener('click', () => {
                showStudentProfile(student);
                studentSearchResultsDiv.style.display = 'none';


                studentSearchInput.value = '';
            });
            studentSearchResultsDiv.appendChild(studentDiv);
        });
        studentSearchResultsDiv.style.display = 'block';
    } else {
        // This new logic checks if the search was intentional before showing "Not found"


        if (studentSearchInput.value.trim() !== '') {
            const noResultsDiv = document.createElement('div');
            noResultsDiv.className = 'no-results';
            noResultsDiv.textContent = 'پیدا نشد';
            studentSearchResultsDiv.appendChild(noResultsDiv);
            studentSearchResultsDiv.style.display = 'block';
        } else {
            // If the input that led to empty results was also empty, just hide the dropdown.
            studentSearchResultsDiv.style.display = 'none';
        }
    }
}

export function renderGlobalSearchResults(results) {
    globalStudentSearchResultsDiv.innerHTML = '';

    if (results.length > 0) {
        results.forEach(result => {
            const resultDiv = document.createElement('div');
            resultDiv.className = 'global-search-result';

            if (result.type === 'student') {
                // --- This is the logic for rendering a STUDENT ---
                const studentNameSpan = document.createElement('span');
                studentNameSpan.className = 'student-name';
                studentNameSpan.textContent = result.student.identity.name;

                const classNameSpan = document.createElement('span');
                classNameSpan.className = 'class-name';
                classNameSpan.textContent = `کلاس: ${result.classroom.info.name}`;

                // 1. The main container navigates to the student profile.
                resultDiv.addEventListener('click', () => {
                    state.setCurrentClassroom(result.classroom);
                    showStudentProfile(result.student);
                    globalStudentSearchResultsDiv.style.display = 'none';


                    globalStudentSearchInput.value = '';
                });

                // 2. The class name is a separate action that stops the parent click.
                classNameSpan.addEventListener('click', (event) => {
                    event.stopPropagation();
                    state.setCurrentClassroom(result.classroom);
                    state.setSelectedSession(null);
                    state.setLiveSession(result.classroom.liveSession);
                    renderSessions();
                    showPage('session-page');
                    globalStudentSearchResultsDiv.style.display = 'none';


                    globalStudentSearchInput.value = '';
                });

                resultDiv.appendChild(studentNameSpan);
                resultDiv.appendChild(classNameSpan);

            } else if (result.type === 'classroom') {
                // --- This is the NEW logic for rendering a CLASSROOM ---
                const classNameSpan = document.createElement('span');
                classNameSpan.className = 'student-name'; // Use same style as student name for prominence
                classNameSpan.textContent = `[کلاس] ${result.classroom.info.name}`;

                // The whole item just navigates to the session page
                resultDiv.addEventListener('click', () => {
                    state.setCurrentClassroom(result.classroom);
                    state.setSelectedSession(null);
                    state.setLiveSession(result.classroom.liveSession);
                    renderSessions();
                    showPage('session-page');
                    globalStudentSearchResultsDiv.style.display = 'none';


                    globalStudentSearchInput.value = '';
                });

                resultDiv.appendChild(classNameSpan);
            }

            globalStudentSearchResultsDiv.appendChild(resultDiv);
        });
        globalStudentSearchResultsDiv.style.display = 'block';
    } else {


        if (globalStudentSearchInput.value.trim() !== '') {
            const noResultsDiv = document.createElement('div');
            noResultsDiv.className = 'no-results';
            noResultsDiv.textContent = 'پیدا نشد';
            globalStudentSearchResultsDiv.appendChild(noResultsDiv);
            globalStudentSearchResultsDiv.style.display = 'block';
        } else {
            globalStudentSearchResultsDiv.style.display = 'none';
        }
    }
}


export function renderTrashPage() {
    const trashedItemsList = document.getElementById('trashed-items-list');
    trashedItemsList.innerHTML = '';

    if (state.trashBin.length === 0) {
        trashedItemsList.innerHTML = '<li style="text-align: center; padding: 20px;">سطل زباله خالی است.</li>';
        return;
    }

    state.trashBin.forEach((entry, index) => {
        const li = document.createElement('li');

        const descriptionSpan = document.createElement('span');
        descriptionSpan.textContent = entry.description;
        descriptionSpan.style.flexGrow = "1";

        const buttonsContainer = document.createElement('div');
        buttonsContainer.className = 'list-item-buttons';

        // Restore Button
        const restoreBtn = document.createElement('button');
        restoreBtn.className = 'btn-icon';
        restoreBtn.innerHTML = '🔄';
        restoreBtn.title = 'بازیابی';
        restoreBtn.addEventListener('click', () => {
            let success = false;
            let errorMessage = null; // For custom error messages

            const r = entry.restoreData; // Shortcut for restoreData

            switch (entry.type) {
                case 'classroom': {
                    const classroom = state.classrooms[r.name];
                    // Conflict check: An active class with the same name already exists.
                    if (classroom && !classroom.isDeleted) {
                        errorMessage = `کلاسی با نام «${r.name}» از قبل فعال است.`;
                    } else if (classroom && classroom.isDeleted) {
                        classroom.isDeleted = false;
                        success = true;
                    }
                    break;
                }
                case 'student': {
                    const classroom = Object.values(state.classrooms).find(c => c.info.scheduleCode === r.classId);
                    const student = classroom?.students.find(s => s.identity.studentId === r.studentId);
                    if (student) {
                        student.isDeleted = false;
                        success = true;
                    }
                    break;
                }
                case 'session': {
                    const classroom = Object.values(state.classrooms).find(c => c.info.scheduleCode === r.classId);
                    const session = classroom?.sessions.find(s => s.sessionNumber === r.sessionNumber);
                    if (session) {
                        session.isDeleted = false;
                        success = true;
                    }
                    break;
                }
                case 'category': {
                    const classroom = Object.values(state.classrooms).find(c => c.info.scheduleCode === r.classId);
                    const category = classroom?.categories.find(c => c.id === r.categoryId);
                    if (category) {
                        category.isDeleted = false;
                        success = true;
                    }
                    break;
                }
                case 'score': {
                    const classroom = Object.values(state.classrooms).find(c => c.info.scheduleCode === r.classId);
                    const student = classroom?.students.find(s => s.identity.studentId === r.studentId);
                    const score = student?.logs.scores[r.skill.toLowerCase()]?.find(sc => sc.id === r.scoreId);
                    if (score) {
                        score.isDeleted = false;
                        success = true;
                    }
                    break;
                }
                case 'note': {
                    const classroom = Object.values(state.classrooms).find(c => c.info.scheduleCode === r.classId);
                    const student = classroom?.students.find(s => s.identity.studentId === r.studentId);
                    const note = student?.profile.notes.find(n => n.id === r.noteId);
                    if (note) {
                        note.isDeleted = false;
                        success = true;
                    }
                    break;
                }
                case 'discipline': {
                    const classroom = Object.values(state.classrooms).find(c => c.info.scheduleCode === r.classId);
                    const student = classroom?.students.find(s => s.identity.studentId === r.studentId);
                    const discipline = student?.ensureDisciplineLog?.();
                    const entry = discipline?.entries?.find(e => e.id === r.entryId);
                    if (entry) {
                        entry.isDeleted = false;
                        success = true;
                    }
                    break;
                }
            }

            if (success) {
                state.trashBin.splice(index, 1);
                saveData();
                renderTrashPage();
                if (entry.type === 'classroom') {
                    renderClassList(); // Update the class list if a class was restored
                }
                showBottomUpNotification('✅ آیتم با موفقیت بازیابی شد.');
            } else {
                if (errorMessage) {
                    showBottomUpNotification(`⚠️ ${errorMessage}`);
                } else {
                    showBottomUpNotification('⚠️ آیتم اصلی برای بازیابی یافت نشد.');
                }
            }
        });

        // Permanent Delete Button
        const permanentDeleteBtn = document.createElement('button');
        permanentDeleteBtn.className = 'btn-icon';
        permanentDeleteBtn.innerHTML = '🔥';
        permanentDeleteBtn.title = 'حذف دائمی';
        permanentDeleteBtn.addEventListener('click', () => {
            showCustomConfirm(
                `آیا از حذف دائمی این آیتم مطمئن هستید؟ این عمل غیرقابل بازgشت است.`,
                () => {
                    const r = entry.restoreData;

                    // Helper function to find the classroom by its unique scheduleCode (classId)
                    const findClass = (classId) => Object.values(state.classrooms).find(c => c.info.scheduleCode === classId);

                    let classroom; // Declare classroom variable here

                    switch (entry.type) {
                        case 'classroom':
                            delete state.classrooms[r.name];
                            break;
                        case 'student':
                            classroom = findClass(r.classId);
                            permanentlyDeleteStudent({ identity: { studentId: r.studentId } }, classroom);
                            break;
                        case 'session':
                            classroom = findClass(r.classId);
                            if (classroom) {
                                permanentlyDeleteSession(classroom.info.name, r.sessionNumber);
                            }
                            break;
                        case 'category':
                            classroom = findClass(r.classId);
                            if (classroom) {
                                permanentlyDeleteCategory(classroom.info.name, r.categoryId);
                            }
                            break;
                        case 'score':
                            classroom = findClass(r.classId);
                            if (classroom) {
                                permanentlyDeleteScore(classroom.info.name, r.studentId, r.skill, r.scoreId);
                            }
                            break;
                        case 'note':
                            classroom = findClass(r.classId);
                            if (classroom) {
                                permanentlyDeleteNote(classroom.info.name, r.studentId, r.noteId);
                            }
                            break;
                        case 'discipline':
                            classroom = findClass(r.classId);
                            if (classroom) {
                                permanentlyDeleteBehaviorEntry(classroom.info.name, r.studentId, r.entryId);
                            }
                            break;
                    }

                    state.trashBin.splice(index, 1);
                    saveData();
                    renderTrashPage();
                    showBottomUpNotification('✅ آیتم برای همیشه حذف شد.');
                },
                { confirmText: 'حذف دائمی', confirmClass: 'btn-warning' }
            );
        });

        buttonsContainer.appendChild(restoreBtn);
        buttonsContainer.appendChild(permanentDeleteBtn);
        li.appendChild(descriptionSpan);
        li.appendChild(buttonsContainer);
        trashedItemsList.appendChild(li);
    });
}

function escapeHtmlForModal(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function buildUnmarkedStudentsWarningHtml(unmarkedStudents, displaySessionNumber, promptText) {
    const countText = unmarkedStudents.length.toLocaleString('fa-IR');
    const listItemsHtml = unmarkedStudents
        .map(student => `<li>${escapeHtmlForModal(student.identity.name)}</li>`)
        .join('');
    return (
        `⚠️ حضور <strong>${countText}</strong> دانش‌آموز در جلسه شماره ${displaySessionNumber} هنوز مشخص نشده است (حضور؟).` +
        `<div class="unmarked-students-list-box"><ul>${listItemsHtml}</ul></div>` +
        promptText
    );
}

function createAbsenteesSummaryBox() {
    const summaryContainer = document.getElementById('absentees-summary-container');
    if (!summaryContainer) return;

    summaryContainer.innerHTML = `
        <div id="absentees-summary-box" class="absentees-summary">
            <div class="absentees-summary-header">
                <h4>لیست غایبین جلسه شماره <span id="absentee-summary-session-number"></span></h4>
                <button id="copy-absentees-btn" class="btn-icon" title="کپی گزارش حضور و غیاب">📋</button>
            </div>
            <div id="absentees-summary-list" class="summary-list"></div>
            <div class="attendance-counters">
                <span>تعداد حاضرین: <strong id="present-count">0</strong></span>
                <span>تعداد غایبین: <strong id="absent-count">0</strong></span>
                <span>تعداد نامشخص: <strong id="unknown-count">0</strong></span>
            </div>
        </div>
    `;
}

function renderAbsenteesSummary() {
    const summaryBox = document.getElementById('absentees-summary-box');
    const summaryList = document.getElementById('absentees-summary-list');
    const sessionNumberSpan = document.getElementById('absentee-summary-session-number');

    if (!summaryBox || !summaryList || !sessionNumberSpan) {
        console.error('Could not find all absentee summary elements.');
        return;
    }

    if (!currentClassroom || !selectedSession) {
        summaryBox.classList.remove('visible');
        return;
    }

    const absentStudents = getAbsentStudents();
    const presentStudents = getPresentStudents();
    const unknownStudents = getUnknownAttendanceStudents(selectedSession, currentClassroom);

    const totalAbsent = absentStudents.length;
    const totalPresent = presentStudents.length;
    const totalUnknown = unknownStudents.length;

    const presentEl = document.getElementById('present-count');
    const absentEl = document.getElementById('absent-count');
    const unknownEl = document.getElementById('unknown-count');

    if (presentEl) presentEl.textContent = totalPresent.toLocaleString('fa-IR');
    if (absentEl) absentEl.textContent = totalAbsent.toLocaleString('fa-IR');
    if (unknownEl) unknownEl.textContent = totalUnknown.toLocaleString('fa-IR');

    const sessionDisplayNumberMap = getSessionDisplayMap(currentClassroom);
    const displaySessionNumber = sessionDisplayNumberMap.get(selectedSession.sessionNumber);
    sessionNumberSpan.textContent = displaySessionNumber;

    const calculateTotalAbsences = (s) => {
        return currentClassroom.sessions.reduce((count, session) => {
            if (session.isDeleted || session.isCancelled) return count;
            const record = session.studentRecords[s.identity.studentId];
            return count + (record && record.attendance === 'absent' ? 1 : 0);
        }, 0);
    };

    // Always show the box
    summaryBox.classList.add('visible');
    summaryList.innerHTML = '';

    // Handle empty absentees case without falsely claiming everyone is present
    if (absentStudents.length === 0) {
        if (unknownStudents.length === 0) {
            summaryList.innerHTML = '<div class="all-present-message">✅ تمام دانش‌آموزان حاضر هستند</div>';
        } else {
            summaryList.innerHTML = `<div class="all-present-message all-present-with-unknown">ℹ️ غایبی ثبت نشده، اما حضور ${totalUnknown.toLocaleString('fa-IR')} دانش‌آموز مشخص نیست.</div>`;
        }
    }

    // Then render absent students
    absentStudents.forEach(student => {
        const totalAbsences = calculateTotalAbsences(student);

        const nameTag = document.createElement('span');
        nameTag.className = 'summary-name';
        nameTag.textContent = `${student.identity.name} (غیبت: ${totalAbsences})`;

        nameTag.addEventListener('click', () => {
            showLatenessModal({
                student,
                session: selectedSession,
                classroom: currentClassroom,
                source: 'auto',
                displaySessionNumber,
                onRecordLate: (minutes) => {
                    nameTag.classList.add('fading-out');
                    setTimeout(() => {
                        selectedSession.setLateness(student.identity.studentId, minutes, 'auto');
                        saveData();
                        renderAttendancePage();
                        showBottomUpNotification(`✅ تأخیر ${minutes.toLocaleString('fa-IR')} دقیقه‌ای برای «${student.identity.name}» ثبت شد.`);
                    }, 200);
                },
                onMarkPresentOnly: () => {
                    nameTag.classList.add('fading-out');
                    setTimeout(() => {
                        selectedSession.setAttendance(student.identity.studentId, 'present');
                        saveData();
                        renderAttendancePage();
                    }, 200);
                }
            });
        });
        summaryList.appendChild(nameTag);
    });

    const summaryParent = summaryList.parentElement;
    const countersEl = summaryParent.querySelector('.attendance-counters');
    const insertSectionEl = (el) => {
        if (countersEl) {
            summaryParent.insertBefore(el, countersEl);
        } else {
            summaryParent.appendChild(el);
        }
    };

    // Remove any existing unknown/homework section elements from previous render
    summaryParent.querySelectorAll(
        '.unknown-section-separator, .unknown-section-header, .unknown-section-list, ' +
        '.homework-section-separator, .homework-section-header, .homework-section-list'
    ).forEach(el => el.remove());

    // --- Unknown Attendance ("حضور؟") Section ---
    if (unknownStudents.length > 0) {
        const separator = document.createElement('hr');
        separator.className = 'unknown-section-separator';
        insertSectionEl(separator);

        const unknownHeader = document.createElement('div');
        unknownHeader.className = 'absentees-summary-header unknown-section-header';
        unknownHeader.innerHTML = '<h4>❓ لیست دانش‌آموزان با حضور تعیین نشده</h4>';
        insertSectionEl(unknownHeader);

        const unknownList = document.createElement('div');
        unknownList.className = 'summary-list unknown-section-list';

        unknownStudents.forEach(student => {
            const totalAbsences = calculateTotalAbsences(student);
            const nameTag = document.createElement('span');
            nameTag.className = 'summary-name summary-name-unknown';
            nameTag.textContent = `${student.identity.name} (غیبت: ${totalAbsences})`;

            nameTag.addEventListener('click', () => {
                showCustomConfirm(
                    `تعیین وضعیت حضور «${escapeHtmlForModal(student.identity.name)}» در جلسه شماره ${displaySessionNumber}:`,
                    (_text, selectedStatus) => {
                        if (selectedStatus === 'late') {
                            showLatenessModal({
                                student,
                                session: selectedSession,
                                classroom: currentClassroom,
                                source: 'auto',
                                displaySessionNumber,
                                onRecordLate: (minutes) => {
                                    nameTag.classList.add('fading-out');
                                    setTimeout(() => {
                                        selectedSession.setLateness(student.identity.studentId, minutes, 'auto');
                                        saveData();
                                        renderAttendancePage();
                                        showBottomUpNotification(`✅ تأخیر ${minutes.toLocaleString('fa-IR')} دقیقه‌ای برای «${student.identity.name}» ثبت شد.`);
                                    }, 200);
                                },
                                onMarkPresentOnly: () => {
                                    nameTag.classList.add('fading-out');
                                    setTimeout(() => {
                                        selectedSession.setAttendance(student.identity.studentId, 'present');
                                        saveData();
                                        renderAttendancePage();
                                    }, 200);
                                }
                            });
                            return;
                        }

                        if (selectedStatus === 'present' || selectedStatus === 'absent') {
                            nameTag.classList.add('fading-out');
                            setTimeout(() => {
                                const studentId = student.identity.studentId;
                                selectedSession.setAttendance(studentId, selectedStatus);
                                if (selectedStatus === 'absent' && selectedSession.studentRecords[studentId]) {
                                    selectedSession.studentRecords[studentId].hadIssue = false;
                                }
                                saveData();
                                renderAttendancePage();
                                const statusLabel = selectedStatus === 'present' ? 'حاضر' : 'غایب';
                                showBottomUpNotification(`✅ وضعیت حضور «${student.identity.name}» به «${statusLabel}» تغییر یافت.`);
                            }, 200);
                        }
                    },
                    {
                        confirmText: 'ثبت وضعیت',
                        cancelText: 'انصراف',
                        confirmClass: 'btn-success',
                        dropdown: true,
                        dropdownLabel: 'وضعیت حضور:',
                        dropdownSelected: 'present',
                        dropdownOptions: [
                            { value: 'present', label: '✅ حاضر' },
                            { value: 'absent', label: '❌ غایب' },
                            { value: 'late', label: '⏰ تاخیر' }
                        ]
                    }
                );
            });
            unknownList.appendChild(nameTag);
        });

        insertSectionEl(unknownList);
    }

    // --- Homework "None" & "Incomplete" Section ---
    const homeworkIssueStudents = getActiveItems(currentClassroom.students).filter(student => {
        const record = selectedSession.studentRecords[student.identity.studentId];
        return record && record.homework && (record.homework.status === 'none' || record.homework.status === 'incomplete');
    });

    if (homeworkIssueStudents.length > 0) {
        // Add separator line
        const separator = document.createElement('hr');
        separator.className = 'homework-section-separator';
        insertSectionEl(separator);

        // Add section header
        const homeworkHeader = document.createElement('div');
        homeworkHeader.className = 'absentees-summary-header homework-section-header';
        homeworkHeader.innerHTML = '<h4>📋 لیست افراد با نقص تکلیف</h4>';
        insertSectionEl(homeworkHeader);

        // Create container for homework list
        const homeworkList = document.createElement('div');
        homeworkList.className = 'summary-list homework-section-list';

        homeworkIssueStudents.forEach(student => {
            const status = selectedSession.studentRecords[student.identity.studentId].homework.status;
            const nameTag = document.createElement('span');
            nameTag.className = `summary-name ${status === 'none' ? 'summary-name-none' : 'summary-name-incomplete'}`;

            if (status === 'none') {
                const totalNoneCount = countHomeworkStatus(student, currentClassroom, 'none');
                nameTag.textContent = `${student.identity.name} (بدون تکلیف در ${totalNoneCount} جلسه)`;
            } else {
                const totalIncompleteCount = countHomeworkStatus(student, currentClassroom, 'incomplete');
                nameTag.textContent = `${student.identity.name} (تکلیف ناقص در ${totalIncompleteCount} جلسه)`;
            }

            nameTag.addEventListener('click', () => {
                showCustomConfirm(
                    `آیا وضعیت تکلیف «${student.identity.name}» به کامل تغییر کند؟`,
                    () => {
                        nameTag.classList.add('fading-out');
                        setTimeout(() => {
                            const record = selectedSession.studentRecords[student.identity.studentId];
                            if (record && record.homework) {
                                record.homework.status = 'complete';
                                saveData();
                                renderAttendancePage();
                            }
                        }, 200);
                    },
                    { confirmText: 'تأیید', cancelText: 'انصراف', confirmClass: 'btn-success' }
                );
            });
            homeworkList.appendChild(nameTag);
        });

        insertSectionEl(homeworkList);
    }
}

function setupAbsenteesCopyButton() {

    // 1. Get a fresh reference to the button just in time.
    const copyBtn = document.getElementById('copy-absentees-btn');

    // 2. Add a defensive check to ensure the button exists before proceeding.
    if (!copyBtn) {
        console.error('Could not find the copy absentees button to attach listener.');
        return;
    }

    copyBtn.addEventListener('click', () => {
        if (!currentClassroom || !selectedSession) return;

        // Helper to calculate total absences for the text format
        const calculateTotalAbsences = (s) => {
            return currentClassroom.sessions.reduce((count, session) => {
                if (session.isDeleted || session.isCancelled) return count;
                const record = session.studentRecords[s.identity.studentId];
                return count + (record && record.attendance === 'absent' ? 1 : 0);
            }, 0);
        };

        // Build the formatted string for the clipboard
        const allActiveStudents = getActiveItems(currentClassroom.students);
        const absentStudents = getAbsentStudents();
        const presentStudents = getPresentStudents();
        const unknownStudents = getUnknownAttendanceStudents(selectedSession, currentClassroom);
        const totalAbsent = absentStudents.length;
        const totalPresent = presentStudents.length;
        const totalUnknown = unknownStudents.length;
        const displaySessionNumber = getRealSessionNumber();

        let textToCopy = `گزارش حضور و غیاب جلسه شماره ${displaySessionNumber}:\n\n`;
        textToCopy += `کلاس ${currentClassroom.info.name}\n`;
        textToCopy += `تاریخ ${formatPersianDate(selectedSession.createdAt)}\n\n`;
        textToCopy += `✅ حاضرین: ${totalPresent.toLocaleString('fa-IR')}\n`;
        textToCopy += `❌ غایبین: ${totalAbsent.toLocaleString('fa-IR')}\n`;
        if (totalUnknown > 0) {
            textToCopy += `❓ تعیین نشده: ${totalUnknown.toLocaleString('fa-IR')}\n`;
        }
        textToCopy += `\nلیست اسامی غایبین:\n\n`;

        if (absentStudents.length === 0) {
            if (unknownStudents.length === 0) {
                textToCopy += `✅ تمام دانش‌آموزان حاضر هستند\n`;
            } else {
                textToCopy += `ℹ️ غایبی ثبت نشده است، اما وضعیت حضور برخی دانش‌آموزان هنوز مشخص نیست.\n`;
            }
        } else {
            absentStudents.forEach(student => {
                const totalAbsences = calculateTotalAbsences(student).toLocaleString('fa-IR');
                textToCopy += `❌ ${student.identity.name} (تعداد غیبت‌ها: ${totalAbsences})\n`;
            });
        }

        if (unknownStudents.length > 0) {
            textToCopy += `\n❓ دانش‌آموزان با حضور تعیین نشده:\n\n`;
            unknownStudents.forEach(student => {
                const totalAbsences = calculateTotalAbsences(student).toLocaleString('fa-IR');
                textToCopy += `❓ ${student.identity.name} (تعداد غیبت‌ها: ${totalAbsences})\n`;
            });
        }

        textToCopy += `\nلیست اسامی حاضرین:\n\n`;

        presentStudents.forEach(student => {
            const totalAbsences = calculateTotalAbsences(student).toLocaleString('fa-IR');
            textToCopy += `✅ ${student.identity.name} (تعداد غیبت‌ها: ${totalAbsences})\n`;
        });

        const sessionMap = getSessionDisplayMap(currentClassroom);
        const getHomeworkSessionsByStatus = (student, status) => {
            return currentClassroom.sessions
                .filter(session => {
                    if (session.isDeleted || session.isCancelled) return false;
                    const record = session.studentRecords[student.identity.studentId];
                    return record && record.homework && record.homework.status === status;
                })
                .map(session => sessionMap.get(session.sessionNumber))
                .filter(num => num !== undefined)
                .sort((a, b) => a - b);
        };

        // --- Homework 'none' section ---
        const studentsWithNoHomework = allActiveStudents.filter(student => {
            const record = selectedSession.studentRecords[student.identity.studentId];
            return record && record.homework && record.homework.status === 'none';
        });

        if (studentsWithNoHomework.length > 0) {
            textToCopy += `\n🟠 دانش‌آموزانی که تکلیف ندارند:\n\n`;

            studentsWithNoHomework.forEach(student => {
                const sessionNumbers = getHomeworkSessionsByStatus(student, 'none').join('، ');
                textToCopy += `🔴 ${student.identity.name} (بدون تکلیف در جلسات: ${sessionNumbers})\n`;
            });
        }

        // --- Homework 'incomplete' section ---
        const studentsWithIncompleteHomework = allActiveStudents.filter(student => {
            const record = selectedSession.studentRecords[student.identity.studentId];
            return record && record.homework && record.homework.status === 'incomplete';
        });

        if (studentsWithIncompleteHomework.length > 0) {
            textToCopy += `\n🟡 دانش‌آموزانی که تکلیف ناقص دارند:\n\n`;

            studentsWithIncompleteHomework.forEach(student => {
                const sessionNumbers = getHomeworkSessionsByStatus(student, 'incomplete').join('، ');
                textToCopy += `⚠️ ${student.identity.name} (تکلیف ناقص در جلسات: ${sessionNumbers})\n`;
            });
        }

        const performCopy = () => {
            navigator.clipboard.writeText(textToCopy).then(() => {
                showBottomUpNotification('✅ گزارش حضور و غیاب با موفقیت کپی شد.');
            }).catch(err => {
                console.error('Failed to copy text: ', err);
                showBottomUpNotification('❌خطا در کپی کردن گزارش.');
            });
        };

        if (unknownStudents.length === 0) {
            performCopy();
            return;
        }

        const warningMessage = buildUnmarkedStudentsWarningHtml(
            unknownStudents,
            displaySessionNumber,
            'آیا می‌خواهید گزارش را با همین وضعیت کپی کنید؟'
        );

        showCustomConfirm(
            warningMessage,
            performCopy,
            {
                confirmText: 'کپی گزارش',
                cancelText: 'انصراف',
                confirmClass: 'btn-warning'
            }
        );
    });
}

function getClassScheduleStatus(classroom) {
    const { scheduleDays, scheduleStartTime, scheduleEndTime } = classroom.info;
    const hasDays = scheduleDays && scheduleDays.length > 0;
    const hasTime = scheduleStartTime && scheduleEndTime;

    // Priority 4: Unscheduled (No data at all)
    if (!hasDays && !hasTime) return { type: 'unscheduled', sortIndex: 3 };

    // Priority 3: Incomplete (Missing days OR time)
    if (!hasDays || !hasTime) return { type: 'incomplete', sortIndex: 2 };

    // Priority 1 & 2: Scheduled
    const now = new Date();
    const currentDay = now.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
    const currentTime = now.getHours() * 60 + now.getMinutes(); // Minutes since midnight

    const [startH, startM] = scheduleStartTime.split(':').map(Number);
    const [endH, endM] = scheduleEndTime.split(':').map(Number);
    const startTimeVal = startH * 60 + startM;
    const endTimeVal = endH * 60 + endM;

    // Check if Active NOW
    // Logic: Is today a class day? AND Is current time between start and end?
    if (scheduleDays.includes(currentDay)) {
        if (currentTime >= startTimeVal && currentTime < endTimeVal) {
            return { type: 'active', sortIndex: 0 };
        }
    }

    // Calculate Next Occurrence for "Upcoming" sorting
    // We look ahead up to 7 days to find the next class
    for (let i = 0; i <= 7; i++) {
        const checkDay = (currentDay + i) % 7;

        if (scheduleDays.includes(checkDay)) {
            // If it's today (i=0), we only care if the class hasn't started yet
            if (i === 0 && currentTime >= startTimeVal) continue;

            // Found the next class slot
            const targetDate = new Date(now);
            targetDate.setDate(now.getDate() + i);
            targetDate.setHours(startH, startM, 0, 0);
            return { type: 'upcoming', sortIndex: 1, nextTimestamp: targetDate.getTime() };
        }
    }

    // Fallback (Should rarely happen if hasDays is true)
    return { type: 'upcoming', sortIndex: 1, nextTimestamp: 9999999999999 };
}

function findScheduleConflict(currentClass, allClasses) {
    const { scheduleDays, scheduleStartTime, scheduleEndTime } = currentClass.info;

    // Safety check: If current class is incomplete, we don't check for conflicts
    if (!scheduleDays || !scheduleDays.length || !scheduleStartTime || !scheduleEndTime) return null;

    const [currentStartH, currentStartM] = scheduleStartTime.split(':').map(Number);
    const [currentEndH, currentEndM] = scheduleEndTime.split(':').map(Number);
    const currentStartVal = currentStartH * 60 + currentStartM;
    const currentEndVal = currentEndH * 60 + currentEndM;

    for (const otherClass of Object.values(allClasses)) {
        // Skip self, deleted classes, or same name
        if (otherClass === currentClass || otherClass.isDeleted || otherClass.info.name === currentClass.info.name) continue;

        const otherInfo = otherClass.info;
        // Skip incomplete other classes
        if (!otherInfo.scheduleDays || !otherInfo.scheduleDays.length || !otherInfo.scheduleStartTime || !otherInfo.scheduleEndTime) continue;

        // Check for Day Overlap
        const daysOverlap = scheduleDays.some(day => otherInfo.scheduleDays.includes(day));
        if (!daysOverlap) continue;

        // Check for Time Overlap
        const [otherStartH, otherStartM] = otherInfo.scheduleStartTime.split(':').map(Number);
        const [otherEndH, otherEndM] = otherInfo.scheduleEndTime.split(':').map(Number);
        const otherStartVal = otherStartH * 60 + otherStartM;
        const otherEndVal = otherEndH * 60 + otherEndM;

        // Overlap Logic: (StartA < EndB) and (EndA > StartB)
        if (currentStartVal < otherEndVal && currentEndVal > otherStartVal) {
            return otherClass.info.name; // Return the name of the first conflicting class
        }
    }

    return null; // No conflicts found
}

function formatClassDays(dayIndices) {
    if (!dayIndices || dayIndices.length === 0) return '';

    const dayMap = {
        6: 'شنبه',
        0: '۱شنبه',
        1: '۲شنبه',
        2: '۳شنبه',
        3: '۴شنبه',
        4: '۵شنبه',
        5: 'جمعه'
    };

    // Sort days based on Persian week: Sat(6) is first, then Sun(0), etc.
    const sortedIndices = [...dayIndices].sort((a, b) => {
        const persianOrder = { 6: 0, 0: 1, 1: 2, 2: 3, 3: 4, 4: 5, 5: 6 };
        return persianOrder[a] - persianOrder[b];
    });

    return sortedIndices.map(i => dayMap[i]).join('، ');
}

// --- Restore Points Logic ---

export async function renderRestorePointsPage() {
    const list = document.getElementById('restore-points-list');
    list.innerHTML = '<li style="text-align:center; padding:20px;">در حال بارگذاری...</li>';

    try {
        const snapshots = await getBackupSnapshots();

        if (snapshots.length === 0) {
            list.innerHTML = '<li style="text-align:center; padding:20px;">هیچ فایل پشتیبانی یافت نشد.</li>';
            return;
        }

        list.innerHTML = ''; // Clear loading message

        snapshots.forEach(record => {
            const li = document.createElement('li');
            li.className = 'restore-point-card';

            // 1. Format Date & Size (Now with Weekday)
            const date = new Date(record.timestamp).toLocaleString('fa-IR', {
                weekday: 'long', // Adds "شنبه", "یکشنبه", etc.
                year: 'numeric',
                month: 'numeric',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
            const sizeKB = (record.file.size / 1024).toFixed(1) + ' KB';

            // 2. Build HTML Structure
            li.innerHTML = `
                <div class="restore-card-header">
                    <span class="restore-date">${date}</span>
                    <span class="restore-size">${sizeKB}</span>
                </div>
                <div class="restore-desc">${record.metadata.description || 'بدون توضیحات'}</div>
                <div class="restore-actions">
                    <button class="btn-restore-action">بازگردانی</button>
                </div>
            `;

            // 3. Add Restore Logic
            const restoreBtn = li.querySelector('.btn-restore-action');
            restoreBtn.addEventListener('click', async () => {
                try {
                    // 1. Read the text content from the file blob
                    // content will be the Base64 string like "UEsDB..."
                    const base64Content = await record.file.text();

                    //2. Load the Zip from that Base64 string
                    const zip = new JSZip();
                    const unzipped = await zip.loadAsync(base64Content, { base64: true });

                    const backupFile = unzipped.file("backup.json");

                    if (!backupFile) throw new Error("فایل backup.json یافت نشد.");

                    const jsonString = await backupFile.async("string");
                    const plainData = JSON.parse(jsonString);

                    // B. Trigger the existing Restore Modal
                    const snapshotFileName = record.metadata?.name || record.file?.name || null;
                    showRestoreConfirmModal(plainData, snapshotFileName);

                } catch (err) {
                    console.error("Restore failed:", err);
                    showBottomUpNotification("❌ فایل پشتیبان معتبر نیست.");
                }
            });

            list.appendChild(li);
        });

    } catch (err) {
        console.error("Failed to load snapshots:", err);
        list.innerHTML = '<li style="text-align:center; color:red;">خطا در بارگذاری اطلاعات.</li>';
    }
}

function createQualitativeButtons(student, categoryName) {
    const container = document.createElement('div');
    container.className = 'qualitative-button-container';

    // 1. Determine Context: Are we in History Mode or Manual Mode?
    const historyIndex = state.winnerHistoryIndex;
    const isHistoryMode = historyIndex !== -1 && selectedSession.winnerHistory[historyIndex];

    // We prioritize the History Entry if available. 
    // If Manual selection (index -1), we fall back to the session record (or just null if you prefer).
    const historyEntry = isHistoryMode ? selectedSession.winnerHistory[historyIndex] : null;
    const sessionRecord = selectedSession.studentRecords[student.identity.studentId];

    // Initialize stats containers if missing
    if (!student.qualitativeStats) student.qualitativeStats = {};
    if (!student.qualitativeStats[categoryName]) {
        student.qualitativeStats[categoryName] = { effort: 0, good: 0, excellent: 0 };
    }
    if (!sessionRecord.performanceRatings) sessionRecord.performanceRatings = {};

    // 2. Determine "Current Rating" Source
    // If in history mode, the truth is in the history entry. Otherwise, check session record.
    const currentRating = isHistoryMode ? historyEntry.rating : sessionRecord.performanceRatings[categoryName];

    // Check lock state
    const isLocked = selectedSession.isFinished ||
        sessionRecord.attendance === 'absent' ||
        sessionRecord.hadIssue ||
        sessionRecord.wasOutOfClass;

    const buttons = [
        { key: 'effort', label: 'تلاش', className: 'effort-btn' },
        { key: 'good', label: 'خوب', className: 'good-btn' },
        { key: 'excellent', label: 'عالی', className: 'excellent-btn' }
    ];

    buttons.forEach(btnData => {
        const btn = document.createElement('button');
        btn.className = `qualitative-btn ${btnData.className}`;
        btn.textContent = btnData.label;
        btn.disabled = isLocked;

        if (currentRating === btnData.key) {


            btn.classList.add('active');
        }

        btn.addEventListener('click', () => {

            const newRating = btnData.key;

            // A. Update Global Stats (Student Model)
            // 1. Remove old impact if exists
            if (currentRating) {
                if (student.qualitativeStats[categoryName][currentRating] > 0) {
                    student.qualitativeStats[categoryName][currentRating]--;
                }
            }
            // 2. Add new impact (Toggle logic: if clicking same button, we just removed it above and stop there)
            if (currentRating !== newRating) {
                student.qualitativeStats[categoryName][newRating] = (student.qualitativeStats[categoryName][newRating] || 0) + 1;
            }

            // B. Update The Source of Truth (History or Session)
            const finalRating = (currentRating === newRating) ? null : newRating;
            if (isHistoryMode) {
                historyEntry.rating = finalRating;
            } else {
                if (finalRating) sessionRecord.performanceRatings[categoryName] = finalRating;
                else delete sessionRecord.performanceRatings[categoryName];
            }

            saveData();

            // Fix: If we are in Manual/Assessment mode (not history), 
            // we must explicitly pass the student back to displayWinner 
            // to prevent the screen from clearing.
            if (isHistoryMode) {
                displayWinner();
            } else {
                displayWinner(student, categoryName);
            }
        });

        container.appendChild(btn);
    });

    return container;
}

export function populateSystemLevelSelects(systemSelect, levelSelect, initialSystem = 'custom', initialLevel = null) {
    // 1. Clear and Populate System Select
    systemSelect.innerHTML = '';
    Object.values(EDUCATIONAL_SYSTEMS).forEach(sys => {
        const option = document.createElement('option');
        option.value = sys.id;
        option.textContent = sys.label;
        systemSelect.appendChild(option);
    });

    // Set the initial system selection
    systemSelect.value = initialSystem;

    // 2. Define the Logic to Update Levels
    const updateLevels = (systemId) => {
        levelSelect.innerHTML = '';
        const system = EDUCATIONAL_SYSTEMS[systemId];

        if (system && system.levels.length > 0) {
            system.levels.forEach(lvl => {
                const option = document.createElement('option');
                option.value = lvl;
                option.textContent = lvl;
                levelSelect.appendChild(option);
            });
            levelSelect.disabled = false;
        } else {
            const option = document.createElement('option');
            option.value = '';
            option.textContent = '---';
            levelSelect.appendChild(option);
            levelSelect.disabled = true;
        }
    };

    // 3. Initialize Levels based on the initial system
    updateLevels(initialSystem);

    // 4. Set the initial level if provided
    if (initialLevel) {
        levelSelect.value = initialLevel;
    }

    // 5. Attach Change Listener
    systemSelect.onchange = () => {
        updateLevels(systemSelect.value);
        // Trigger a change event on levelSelect so other listeners know it updated
        levelSelect.dispatchEvent(new Event('change'));
    };
}

export function openAddClassModal() {
    // 1. Reset Inputs


    modalNewClassNameInput.value = '';

    // 2. Populate Dropdowns (using our shared helper)
    // Default to 'custom' system and no specific level
    populateSystemLevelSelects(modalAddClassSystemSelect, modalAddClassLevelSelect, 'custom');

    // 3. Show Modal using the standard app function
    // This handles the 'modal-visible' class and back-button history automatically
    openModal('add-class-modal');

    // Generate day checkboxes in Persian order: Starting from شنبه (Saturday=6) to جمعه (Friday=5)  
    const persianDays = [
        { label: 'شنبه', value: 6 }, // Saturday  
        { label: 'یکشنبه', value: 0 }, // Sunday  
        { label: 'دوشنبه', value: 1 }, // Monday  
        { label: 'سه‌شنبه', value: 2 }, // Tuesday  
        { label: 'چهارشنبه', value: 3 }, // Wednesday  
        { label: 'پنج‌شنبه', value: 4 }, // Thursday  
        { label: 'جمعه', value: 5 } // Friday  
    ];
    modalScheduleDaysContainer.innerHTML = '';
    persianDays.forEach(day => {
        const label = document.createElement('label');
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';


        checkbox.value = day.value;
        label.appendChild(checkbox);
        label.appendChild(document.createTextNode(day.label));
        modalScheduleDaysContainer.appendChild(label);
    });

    // Set up accordion toggle for the scheduling section
    modalScheduleToggle.addEventListener('click', () => {
        modalScheduleToggle.classList.toggle('open');
        modalScheduleContent.classList.toggle('open');
        const arrow = modalScheduleToggle.querySelector('.arrow');
        arrow.textContent = modalScheduleToggle.classList.contains('open') ? '▼' : '▶';
    });

    modalNewClassNameInput.focus();
}

export function openAddCategoryModal() {


    newCategoryModalNameInput.value = '';


    newCategoryModalIsGradedCheckbox.checked = false;


    newCategoryModalWeightInput.value = 1;
    newCategoryModalWeightGroup.style.visibility = 'hidden'; // Hide weight group initially
    openModal('category-modal');
    newCategoryModalNameInput.focus();
}

export function closeAddClassModal() {
    // Use the standard app function to close
    closeActiveModal();
}

/**
 * Determines the winner and category based on manual input or history.
 * Updates state for manual selection if needed.
 */
function resolveWinnerState(manualWinner, manualCategoryName) {
    let winner, categoryName;

    // 1. Prioritize manual override from table click
    if (manualWinner && manualCategoryName) {
        winner = manualWinner;
        categoryName = manualCategoryName;
        state.setManualSelection({ student: manualWinner, categoryName: manualCategoryName });

        // When a student is manually selected, we are not browsing the history.
        state.setWinnerHistoryIndex(-1);
    } else {
        state.setManualSelection(null);
        updateCategoryColumnHighlight(null);

        // 2. Fallback: Original logic for showing a historical winner
        if (!selectedSession || state.winnerHistoryIndex < 0 || !selectedSession.winnerHistory[state.winnerHistoryIndex]) {
            return null; // No winner to display
        }
        const historyEntry = selectedSession.winnerHistory[state.winnerHistoryIndex];
        winner = historyEntry.winner;
        categoryName = historyEntry.categoryName;
    }

    return { winner, categoryName };
}

/**
 * Handles UI highlights (Table Row, Category Pills, Quick Grade Form).
 */
function updateWinnerHighlights(winner, categoryName) {
    clearWinnerDisplay();
    // 1. Table Row Highlight
    const previousWinnerRow = document.querySelector('.current-winner-highlight');
    if (previousWinnerRow) {
        previousWinnerRow.classList.remove('current-winner-highlight');
    }

    if (winner) {
        const winnerRow = document.querySelector(`.student-stats-table tr[data-student-id="${winner.identity.studentId}"]`);
        if (winnerRow) {
            winnerRow.classList.add('current-winner-highlight');
        }
    }

    // 2. Sync Category State and UI
    const correspondingCategory = currentClassroom.categories.find(c => c.name === categoryName);
    if (correspondingCategory) {
        // Update State
        state.setSelectedCategory(correspondingCategory);

        // Update UI Components
        updateSelectButtonText(correspondingCategory);
        updateCategoryWeightLabel(correspondingCategory);
        updateQualitativeStatsLabel(winner, state.selectedCategory);
        updateQuickGradeUIForCategory(correspondingCategory);
        updateCategoryColumnHighlight(correspondingCategory.name);

        // Update Active Pill
        const allPills = document.querySelectorAll('#category-selection-container .pill');
        allPills.forEach(p => p.classList.remove('active'));
        const activePill = Array.from(allPills).find(p => p.textContent === categoryName);
        if (activePill) {
            activePill.classList.add('active');
        }
    }
}

/**
 * Renders the top navigation (arrows) and the winner's name.
 * Returns the name element so we can update its style later (e.g., if marked absent).
 */
function renderWinnerHeader(winner, categoryName, isHistoryMode) {
    const nameContainer = document.createElement('div');
    nameContainer.className = 'winner-name-container';

    // --- Back Button ---
    const backBtn = document.createElement('button');
    backBtn.className = 'btn-icon';
    backBtn.innerHTML = '˅';
    backBtn.title = 'برنده قبلی';
    backBtn.classList.toggle('is-disabled', !isHistoryMode || state.winnerHistoryIndex <= 0);
    backBtn.addEventListener('click', () => {
        if (backBtn.classList.contains('is-disabled')) {
            backBtn.classList.add('shake-animation');
            setTimeout(() => backBtn.classList.remove('shake-animation'), 200);
        } else {
            state.setWinnerHistoryIndex(state.winnerHistoryIndex - 1);
            displayWinner(); // Re-render
        }
    });

    // --- Winner Name ---
    const studentRecord = selectedSession.studentRecords[winner.identity.studentId];
    const isAbsent = studentRecord?.attendance === 'absent';

    const winnerNameEl = document.createElement('div');
    winnerNameEl.className = 'winner-name';
    winnerNameEl.innerHTML = `✨ <strong>${winner.identity.name}</strong>✨`;
    setDisplayedWinnerID(winner.identity.studentId);
    winnerNameEl.classList.add('heartbeat-animation');

    // Initial Styling based on status
    if (isAbsent) {
        winnerNameEl.style.textDecoration = 'line-through';
        winnerNameEl.style.opacity = '0.6';
        winnerNameEl.style.color = 'var(--color-secondary)';
    } else if (studentRecord?.hadIssue) {
        winnerNameEl.style.color = 'var(--color-warning)';
        winnerNameEl.title = 'این دانش‌آموز در انتخاب قبلی با مشکل مواجه شده بود';
    } else if (studentRecord?.wasOutOfClass) {
        winnerNameEl.style.color = 'var(--color-strong-warning)';
        winnerNameEl.title = 'این دانش‌آموز در زمان انتخاب خارج از کلاس بود';
    }

    // --- Long Press (Undo) ---
    const startPress = () => {
        winnerRemovalLongPressTimer = setTimeout(() => {
            handleUndoLastSelection(winner, categoryName);
            winnerRemovalLongPressTimer = null;
        }, 1000);
    };
    const cancelPress = () => {
        if (winnerRemovalLongPressTimer) {
            clearTimeout(winnerRemovalLongPressTimer);
            winnerRemovalLongPressTimer = null;
        }
    };

    // Desktop & Mobile Events
    ['mousedown', 'touchstart'].forEach(evt => winnerNameEl.addEventListener(evt, startPress));
    ['mouseup', 'mouseout', 'touchend', 'touchcancel', 'touchmove'].forEach(evt => winnerNameEl.addEventListener(evt, cancelPress));

    // --- Forward Button ---
    const forwardBtn = document.createElement('button');
    forwardBtn.className = 'btn-icon';
    forwardBtn.innerHTML = '˄';
    forwardBtn.title = 'برنده بعدی';
    forwardBtn.classList.toggle('is-disabled', !isHistoryMode || state.winnerHistoryIndex >= selectedSession.winnerHistory.length - 1);
    forwardBtn.addEventListener('click', () => {
        if (forwardBtn.classList.contains('is-disabled')) {
            forwardBtn.classList.add('shake-animation');
            setTimeout(() => forwardBtn.classList.remove('shake-animation'), 200);
        } else {
            state.setWinnerHistoryIndex(state.winnerHistoryIndex + 1);
            displayWinner(); // Re-render
        }
    });

    // --- Assembly ---
    nameContainer.appendChild(forwardBtn);
    nameContainer.appendChild(winnerNameEl);

    // New Student Badge
    if (winner.onboardingSession === selectedSession.sessionNumber) {
        const newStudentBadge = document.createElement('div');
        newStudentBadge.className = 'new-student-badge';
        newStudentBadge.textContent = 'دانش آموز جدید';
        nameContainer.appendChild(newStudentBadge);
    }

    // === Absence Warning – غیبت در جلسه قبل ===
    const absentWarning = document.createElement('div');
    absentWarning.className = 'absent-warning';
    absentWarning.innerHTML = '⚠️ غیبت در جلسه قبل';

    // Determine if the student was absent in the immediately previous session
    let wasAbsentInPreviousSession = false;
    const currentSessionNum = selectedSession.sessionNumber;
    const prevSessionNum = currentClassroom.sessions
        .filter(s => s.sessionNumber < currentSessionNum && !s.isDeleted && !s.isCancelled)
        .sort((a, b) => b.sessionNumber - a.sessionNumber)[0]?.sessionNumber ?? -1;

    if (prevSessionNum > 0 && currentClassroom && currentClassroom.sessions) {
        const prevSession = currentClassroom.sessions.find(s => s.sessionNumber === prevSessionNum);
        if (prevSession && prevSession.studentRecords) {
            const prevRecord = prevSession.studentRecords[winner.identity.studentId];
            wasAbsentInPreviousSession = prevRecord?.attendance === 'absent';
        }
    }

    if (wasAbsentInPreviousSession) {
        absentWarning.classList.add('show');
    }

    nameContainer.appendChild(absentWarning);

    nameContainer.appendChild(backBtn);

    // Side Effect: Disable/Enable Main Select Button
    const selectStudentBtn = document.getElementById('select-student-btn');
    if (selectStudentBtn) {

        selectStudentBtn.disabled = isHistoryMode && !forwardBtn.classList.contains('is-disabled');
    }

    return { nameContainer, winnerNameEl };
}

/**
 * Renders the status buttons (Absent, Issue, Exit, Profile) and handles their logic.
 * Triggers a re-render of the winner view upon status changes.
 */
function renderWinnerStatusControls(winner, studentRecord, categoryName) {
    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'status-button-container';

    // 1. Create Buttons
    const absentBtn = document.createElement('button');
    absentBtn.textContent = 'غایب';
    absentBtn.classList.add('status-button', 'absent-btn');
    if (studentRecord?.attendance === 'absent') absentBtn.classList.add('active');

    const issueBtn = document.createElement('button');
    issueBtn.textContent = 'مشکل';
    issueBtn.classList.add('status-button', 'issue-btn');
    if (studentRecord?.hadIssue) issueBtn.classList.add('active');

    const exitBtn = document.createElement('button');
    exitBtn.textContent = 'خروج';
    exitBtn.classList.add('status-button', 'exit-btn');
    if (studentRecord?.wasOutOfClass) exitBtn.classList.add('active');

    const profileBtn = document.createElement('button');
    profileBtn.textContent = 'پروفایل';
    profileBtn.className = 'status-button profile-btn';

    const behPosBtn = document.createElement('button');
    behPosBtn.type = 'button';
    behPosBtn.textContent = '+';
    behPosBtn.title = 'ثبت امتیاز مثبت';
    behPosBtn.className = 'status-button behavior-pos-btn';

    const behNegBtn = document.createElement('button');
    behNegBtn.type = 'button';
    behNegBtn.textContent = '−';
    behNegBtn.title = 'ثبت امتیاز منفی';
    behNegBtn.className = 'status-button behavior-neg-btn';

    // Behavior buttons are intentionally always enabled, even in finished sessions.
    behPosBtn.addEventListener('click', () => {
        showBehaviorModal({
            student: winner,
            classroom: currentClassroom,
            session: selectedSession,
            initialType: 'positive',
            source: 'selector',
            onChange: () => {
                renderStudentStatsList();
                displayWinner(winner, categoryName);
            }
        });
    });

    behNegBtn.addEventListener('click', () => {
        showBehaviorModal({
            student: winner,
            classroom: currentClassroom,
            session: selectedSession,
            initialType: 'negative',
            source: 'selector',
            onChange: () => {
                renderStudentStatsList();
                displayWinner(winner, categoryName);
            }
        });
    });

    // 2. Helper to refresh UI after status change
    const refreshAfterChange = () => {
        renderStudentStatsList(); // Update the sidebar list
        setTimeout(() => {
            // Re-render the winner view to reflect changes (colors, badges, etc.)
            if (state.winnerHistoryIndex !== -1) {
                displayWinner();
            } else {
                displayWinner(winner, categoryName);
            }
        }, 0);
        saveData();
    };

    // 3. Event Listeners (Logic for updating counters and state)
    if (selectedSession.isFinished) {
        // Disable all if session is finished
        [absentBtn, issueBtn, exitBtn, profileBtn].forEach(btn => btn.disabled = true);
    } else {
        // --- Absent Logic ---
        absentBtn.addEventListener('click', () => {
            const isCurrentlyActive = absentBtn.classList.contains('active');

            // Handle mutual exclusivity: If Exit was active, deactivate it
            if (exitBtn.classList.contains('active')) {
                exitBtn.classList.remove('active');
                studentRecord.wasOutOfClass = false;
                winner.statusCounters.outOfClassCount = Math.max(0, (winner.statusCounters.outOfClassCount || 0) - 1);
                winner.statusCounters.missedChances = Math.max(0, winner.statusCounters.missedChances - 1);
            }

            if (!isCurrentlyActive) {
                // If Issue was active, deactivate it
                if (issueBtn.classList.contains('active')) {
                    issueBtn.classList.remove('active');
                    studentRecord.hadIssue = false;
                    winner.statusCounters.otherIssues = Math.max(0, winner.statusCounters.otherIssues - 1);
                    winner.statusCounters.missedChances = Math.max(0, winner.statusCounters.missedChances - 1);
                }
                // Activate Absent
                absentBtn.classList.add('active');
                selectedSession.setAttendance(winner.identity.studentId, 'absent');
                winner.statusCounters.missedChances++;
            } else {
                // Deactivate Absent
                absentBtn.classList.remove('active');
                selectedSession.setAttendance(winner.identity.studentId, 'present');
                winner.statusCounters.missedChances = Math.max(0, winner.statusCounters.missedChances - 1);
            }
            refreshAfterChange();
        });

        // --- Issue Logic ---
        issueBtn.addEventListener('click', () => {
            const isCurrentlyActive = issueBtn.classList.contains('active');

            if (exitBtn.classList.contains('active')) {
                exitBtn.classList.remove('active');
                studentRecord.wasOutOfClass = false;
                winner.statusCounters.outOfClassCount = Math.max(0, (winner.statusCounters.outOfClassCount || 0) - 1);
                winner.statusCounters.missedChances = Math.max(0, winner.statusCounters.missedChances - 1);
            }

            if (!isCurrentlyActive) {
                if (absentBtn.classList.contains('active')) {
                    absentBtn.classList.remove('active');
                    selectedSession.setAttendance(winner.identity.studentId, 'present');
                    winner.statusCounters.missedChances = Math.max(0, winner.statusCounters.missedChances - 1);
                }
                // Activate Issue
                issueBtn.classList.add('active');
                studentRecord.hadIssue = true;

                // Track category specific issues
                winner.categoryIssues[categoryName] = (winner.categoryIssues[categoryName] || 0) + 1;
                winner.statusCounters.missedChances++;
            } else {
                // Deactivate Issue
                issueBtn.classList.remove('active');
                studentRecord.hadIssue = false;

                if (winner.categoryIssues[categoryName]) {
                    winner.categoryIssues[categoryName] = Math.max(0, winner.categoryIssues[categoryName] - 1);
                }
                winner.statusCounters.missedChances = Math.max(0, winner.statusCounters.missedChances - 1);
            }
            refreshAfterChange();
        });

        // --- Exit Logic ---
        exitBtn.addEventListener('click', () => {
            const isCurrentlyActive = exitBtn.classList.contains('active');

            if (!isCurrentlyActive) {
                // Deactivate Absent if active
                if (absentBtn.classList.contains('active')) {
                    absentBtn.classList.remove('active');
                    selectedSession.setAttendance(winner.identity.studentId, 'present');
                    winner.statusCounters.missedChances = Math.max(0, winner.statusCounters.missedChances - 1);
                }
                // Deactivate Issue if active
                if (issueBtn.classList.contains('active')) {
                    issueBtn.classList.remove('active');
                    studentRecord.hadIssue = false;
                    if (winner.categoryIssues[categoryName]) {
                        winner.categoryIssues[categoryName] = Math.max(0, winner.categoryIssues[categoryName] - 1);
                    }
                    winner.statusCounters.missedChances = Math.max(0, winner.statusCounters.missedChances - 1);
                }

                // Activate Exit
                exitBtn.classList.add('active');
                studentRecord.wasOutOfClass = true;
                winner.statusCounters.outOfClassCount = (winner.statusCounters.outOfClassCount || 0) + 1;
                winner.statusCounters.missedChances++;
            } else {
                // Deactivate Exit
                exitBtn.classList.remove('active');
                studentRecord.wasOutOfClass = false;
                winner.statusCounters.outOfClassCount = Math.max(0, (winner.statusCounters.outOfClassCount || 0) - 1);
                winner.statusCounters.missedChances = Math.max(0, winner.statusCounters.missedChances - 1);
            }
            refreshAfterChange();
        });

        // --- Profile Logic ---
        profileBtn.addEventListener('click', () => {
            showStudentProfile(winner);
        });
    }

    buttonContainer.appendChild(absentBtn);
    buttonContainer.appendChild(exitBtn);
    buttonContainer.appendChild(issueBtn);
    buttonContainer.appendChild(behPosBtn);
    buttonContainer.appendChild(behNegBtn);
    buttonContainer.appendChild(profileBtn);

    return buttonContainer;
}

/**
 * Renders the bottom details section: Recent Scores and Notes.
 */
function renderWinnerDetails(winner, categoryName) {
    const detailsContainer = document.createElement('div');
    detailsContainer.className = 'student-details-container';

    // --- 1. Recent Scores Section ---
    const scoresDiv = document.createElement('div');
    scoresDiv.className = 'student-details-scores';
    scoresDiv.innerHTML = '<h4>آخرین نمرات</h4>';

    const scoresList = document.createElement('ul');
    scoresList.className = 'scores-list';

    // Get all *active* graded categories
    const gradedCategories = currentClassroom.categories.filter(
        cat => cat.isGradedCategory && !cat.isDeleted
    );

    let hasAnyScore = false;
    const studentScores = winner.logs.scores || {};

    gradedCategories.forEach(category => {
        const catName = category.name;
        const skillKey = catName.toLowerCase();
        const scoresForSkill = studentScores[skillKey]?.filter(s => !s.isDeleted);

        const li = document.createElement('li');
        const skillNameSpan = document.createElement('span');
        skillNameSpan.className = 'skill-name';
        skillNameSpan.textContent = `${catName}:`;

        const skillScoresSpan = document.createElement('span');
        skillScoresSpan.className = 'skill-scores';

        if (scoresForSkill && scoresForSkill.length > 0) {
            hasAnyScore = true;
            // Show last 3 scores
            const recentScores = scoresForSkill.slice(-3);

            recentScores.forEach((score, index) => {
                const scoreItem = document.createElement('span');
                scoreItem.textContent = score.value + (score.comment ? '\'' : '');

                if (score.comment) {
                    scoreItem.dataset.tooltip = score.comment;
                    scoreItem.style.position = 'relative';
                    scoreItem.style.cursor = 'help';
                    scoreItem.classList.add('tooltip-container');
                }

                skillScoresSpan.appendChild(scoreItem);

                if (index < recentScores.length - 1) {
                    skillScoresSpan.appendChild(document.createTextNode(','));
                }
            });
        } else {
            skillScoresSpan.textContent = 'none';
        }

        li.appendChild(skillNameSpan);
        li.appendChild(skillScoresSpan);
        scoresList.appendChild(li);
    });

    if (!hasAnyScore) {
        scoresList.innerHTML = `<div class="no-content-message">هنوز نمره‌ای ثبت نشده است.</div>`;
    }

    scoresDiv.appendChild(scoresList);
    detailsContainer.appendChild(scoresDiv);

    // --- 2. Notes Section ---
    const notesDiv = document.createElement('div');
    notesDiv.className = 'student-details-notes';

    // Header with Add Button
    const notesHeader = document.createElement('div');
    notesHeader.className = 'history-section-header';

    const notesTitle = document.createElement('h4');
    notesTitle.textContent = 'یادداشت‌ها';

    const addNoteBtn = document.createElement('button');
    addNoteBtn.className = 'btn-icon';
    addNoteBtn.innerHTML = '📝';
    addNoteBtn.title = 'افزودن یادداشت جدید';

    if (selectedSession.isFinished) {
        addNoteBtn.disabled = true;
    } else {
        // Capture current session (we're definitely in one on selector tab)
        const currentSession = selectedSession;
        const sessionNumber = currentSession ? currentSession.sessionNumber : null;

        addNoteBtn.addEventListener('click', () => {
            newNoteContent.value = '';
            newNoteContent.dispatchEvent(new Event('input', { bubbles: true }));

            state.setSaveNoteCallback((content) => {
                if (content) {
                    //Attach session source if available
                    const source = sessionNumber ? { type: 'fromSession', sessionNumber } : null;
                    winner.addNote(content, source);
                    saveData();
                    displayWinner();
                    showBottomUpNotification('✅ یادداشت با موفقیت ثبت شد.');
                }
            });

            openModal('add-note-modal');
            newNoteContent.focus();
        });
    }

    notesHeader.appendChild(notesTitle);
    notesHeader.appendChild(addNoteBtn);
    notesDiv.appendChild(notesHeader);

    // Notes List
    const notesList = document.createElement('ul');
    notesList.className = 'notes-list';

    if (winner.profile.notes && winner.profile.notes.length > 0) {


        const sortedNotes = [...winner.profile.notes].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        sortedNotes.forEach(note => {
            const noteItem = document.createElement('li');
            noteItem.dir = detectTextDirection(note.content);
            noteItem.textContent = note.content;
            notesList.appendChild(noteItem);
        });
    } else {
        notesList.innerHTML = '<div class="no-content-message">یادداشتی وجود ندارد.</div>';
    }

    notesDiv.appendChild(notesList);
    detailsContainer.appendChild(notesDiv);

    return detailsContainer;
}

/**
 * Synchronizes the visibility of the Weight input group based on the 'Is Graded' checkbox.
 */
export function syncWeightGroupVisibility() {
    if (newCategoryModalIsGradedCheckbox && newCategoryModalWeightGroup) {

        newCategoryModalWeightGroup.style.display = 'flex';


        const isGraded = newCategoryModalIsGradedCheckbox.checked;

        newCategoryModalWeightGroup.style.visibility = isGraded ? 'visible' : 'hidden';

    }
}
