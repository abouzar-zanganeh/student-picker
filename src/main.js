// @ts-nocheck
/* ==========================================================================
   main.js introduction
   --------------------------------------------------------------------------
   This JS file is the application entry point; orchestrates initialization, global 
   event listeners, and high-level module coordination.
   ========================================================================== */


import * as state from './state.js';
import { currentClassroom, selectedSession, saveData } from './state.js';
import * as demo from './demo.js';
import * as ui from './ui.js';
import * as notifyingMessaging from './notifyingMessaging.js';
import { showBottomUpNotification } from './notifyingMessaging.js';
import * as utils from './otherUtils.js';
import * as logManager from './logManager.js';
import * as db from './db.js';
import * as reporting from './adminReporting.js';

import {
    resetAllStudentCounters, getActiveItems, permanentlyDeleteStudent,
    getSessionDisplayMap, isAssessmentModeActive, setIsAssessmentModeActive, setIsDemoMode
} from './state.js';


import {
    renderRestorePointsPage, newCategoryModalIsGradedCheckbox,
    quickGradeSubmitBtn, quickScoreInput, quickNoteTextarea, updateQualitativeStatsLabel,
    newSessionBtn
} from './ui.js';


import { Classroom, Student, Category } from './models.js';
import {
    normalizeText, matchesSearchQuery, matchesStudentSearch, parseStudentName, playSuccessSound,
    setupAutoSelectOnFocus, flashElement, scrollToElement,
    setupSwipeNavigation,
    getTotalScoresForCategory
} from './otherUtils.js';
import { hideKeyboard } from './keyboard.js';
import { setupKeyboardShortcutOnElement } from './keyboard.js';
import { activateDeveloperAccessOnConsole } from './developer.js';
import { keyDownShortcuts } from './keyboard.js';
import { testClassHook } from './testclass.js';

import { prepareDemoModeButtons } from './demo.js';
import { prepareBackupBtn, prepareRestoreBtn, restoreButtonMainFunction } from './backup.js';
import { initClassSharingUI } from './classSharing.js';
import {
    initializeScreenSaver,
    deinitializeScreenSaver, prepareScreenSaverToggle
} from './screensaver.js';



// --- Navigation Hierarchy Map which states which page is the parent of which ---
const NAVIGATION_HIERARCHY = {
    'session-dashboard-page': 'session-page',
    'column-mapping-page': 'settings-page',
    'csv-preview-page': 'settings-page',
    'restore-points-page': 'class-management-page',
    'session-page': 'class-management-page',
    'settings-page': 'class-management-page',
    'trash-page': 'class-management-page',
    'class-management-page': null // Root
};

// Navigates and renders without adding a new entry to the browser history
function navigateSilently(pageId) {
    // 1. Perform state cleanup ONLY when going to the root page
    if (pageId === 'class-management-page') {
        state.setCurrentClassroom(null);
        state.setSelectedSession(null);

        // This "cleans" the current history entry so 'Back' won't 
        // find old class parameters in this slot.
        history.replaceState({ pageId }, '', '#class-management-page');
        ui._internalShowPage(pageId);
        return; // Exit early
    }
    // When going to the session list, only clear the selected session
    else if (pageId === 'session-page') {
        state.setSelectedSession(null);
        // Ensure UI is refreshed for the classroom we are still in
        if (currentClassroom) {
            ui.renderSessions();
        }
    }

    // 2. Update the URL to match the parent without pushing a new history item
    const params = new URLSearchParams();
    if (currentClassroom) params.set('class', currentClassroom.info.name);
    if (selectedSession) params.set('session', selectedSession.sessionNumber);

    const newHash = `#${pageId}${params.toString() ? '?' + params.toString() : ''}`;

    // This is the magic line: it updates the address bar but stays on the same history "slot"
    history.replaceState({ pageId }, '', newHash);

    // 3. Render the UI
    ui._internalShowPage(pageId);
}

// Centralized function to navigate one level up the hierarchy
export function navigateUpHierarchy(isSilent = false) {
    if (state.activeModal) {
        ui.closeActiveModal();
        return;
    }

    const activePage = document.querySelector('.page.active');
    if (!activePage) return;

    const parentPageId = NAVIGATION_HIERARCHY[activePage.id];

    if (parentPageId) {
        if (isSilent) {
            navigateSilently(parentPageId);
        } else {
            ui.showPage(parentPageId);
        }
    }
}

// Restores application state based on the URL hash and query parameters.
// Returns true if a page was restored, false otherwise.
function restoreStateFromURL() {
    const hash = window.location.hash;
    if (!hash || hash === '#') return false;

    const [hashPath, queryString] = hash.split('?');
    const pageId = hashPath.substring(1); // Remove the '#'
    const params = new URLSearchParams(queryString);

    const className = params.get('class');
    const sessionNumber = parseInt(params.get('session'), 10);
    const studentId = params.get('student');

    const tab = params.get('tab') || 'selector'; // Default to 'selector' if not specified

    if (className && state.classrooms[className]) {
        state.setCurrentClassroom(state.classrooms[className]);

        if (sessionNumber && currentClassroom.getSession(sessionNumber)) {
            state.setSelectedSession(currentClassroom.getSession(sessionNumber));
        }

        if (studentId && currentClassroom.students.find(s => s.identity.studentId === studentId)) {
            state.setSelectedStudentForProfile(currentClassroom.students.find(s => s.identity.studentId === studentId));
        }
    } else {
        // If there's a hash but no valid class, can't restore the state.
        return false;
    }

    // Based on the pageId, render and show the correct page
    switch (pageId) {

        case 'session-page':
            ui.renderSessions();
            ui.showPage('session-page');
            break;

        case 'session-dashboard-page':
            // AI_COMMENT: Simplified logic since we are already inside the 'session-dashboard-page' case
            const effectiveTab = tab;

            ui.renderSessionDashboard(effectiveTab);
            break;

        case 'settings-page':
            ui.showSettingsPage(currentClassroom);
            break;


        default:
            // If the pageId is something else (like trash-page, etc.), we don't restore it.
            return false;
    }

    return true; // Indicates that a page was successfully restored
}

document.addEventListener('DOMContentLoaded', () => {

    // --- HTML Elements (from ui.js, but needed for event listeners) ---
    const {
        globalStudentSearchInput, globalStudentSearchResultsDiv, classListUl, undoBtn,
        settingsPage, settingsClassNameHeader, settingsStudentListUl, categoryListUl,
        newStudentNameInput, addStudentBtn, pasteArea,
        processPasteBtn, csvPreviewPage, csvPreviewList, csvConfirmBtn,
        csvCancelBtn, importCsvBtn, csvFileInput, columnMappingPage,
        columnSelectDropdown, confirmColumnBtn, cancelImportBtn,
        selectStudentBtn, attendancePage,
        attendanceListUl, finishAttendanceBtn,
        classListHeader, studentStatsHeader, hamburgerMenuBtn,
        sideNavMenu, closeNavBtn, overlay, backupDataBtn, restoreDataBtn,
        restoreFileInput, customConfirmModal, confirmModalMessage,
        confirmModalCancelBtn, confirmModalConfirmBtn, secureConfirmModal,
        secureConfirmMessage, secureConfirmCode, secureConfirmInput,
        secureConfirmCancelBtn, secureConfirmConfirmBtn, addNoteModal,
        newNoteContent, classSaveNoteBtn, cancelNoteBtn, studentSearchInput,
        studentSearchResultsDiv, profileStatsSummaryDiv,
        profileScoresListUl, categoryModalSaveBtn, categoryModalCancelBtn,
        massCommentBtn, massCommentCancelBtn, massCommentSaveBtn,
        massCommentContent, massCommentAppendCheckbox, processMassHomeworkComment,
        attendanceSearchInput, newCategoryModalNameInput, newCategoryModalIsGradedCheckbox,
        newCategoryModalWeightInput, newCategoryModalWeightGroup, openAddCategoryBtn
    } = ui;
    const trashNavBtn = document.getElementById('trash-nav-btn');

    const globalSearchIcon = document.querySelector('.global-search-container .search-icon');

    // --- Initial Load ---
    state.loadData();

    utils.addClickEffect(selectStudentBtn);
    utils.addClickEffect(newSessionBtn);

    if (state.userSettings.isDeveloperMode) {
        import('./developer.js').then(devModule => {
            devModule.bootstrapDeveloperMode();
        });
    }

    demo.updateDemoModeBanner();

    // Try to restore the state from the URL
    const wasRestored = restoreStateFromURL();

    // If no state was restored from the URL (e.g., it's a fresh visit), load the default page
    if (!wasRestored) {
        ui.renderClassList();
        ui.showPage('class-management-page');
    }

    function initializeAnimatedSearch(containerSelector, clearResultsCallback) {
        const container = document.querySelector(containerSelector);
        if (!container) return; // Exit if the container doesn't exist on the current page

        const icon = container.querySelector('.search-icon');
        const input = container.querySelector('.animated-search-input');

        if (!icon || !input) return;

        icon.addEventListener('mousedown', (e) => {
            // By always preventing the default mousedown action, we stop the browser
            // from creating an unstable focus state when the window regains focus.
            e.preventDefault();
        });

        icon.addEventListener('click', () => {
            // This logic now only needs to handle showing the input
            if (!container.classList.contains('search-active')) {
                container.classList.add('search-active');
                input.focus();
            }
        });

        input.addEventListener('blur', () => {
            setTimeout(() => {
                container.classList.remove('search-active');
                input.value = '';
                if (clearResultsCallback) {
                    clearResultsCallback([]);
                }
            }, 150);
        });
    }



    // --- Event Listeners ---

    attendanceSearchInput.addEventListener('input', () => {
        const searchTerm = attendanceSearchInput.value;
        const studentListItems = ui.attendanceListUl.querySelectorAll('.attendance-list-item');
        const studentsById = new Map(
            (currentClassroom?.students || []).map(student => [student.identity.studentId, student])
        );

        studentListItems.forEach(item => {
            const student = studentsById.get(item.dataset.studentId);
            let isMatch = false;

            if (student) {
                isMatch = matchesStudentSearch(student, searchTerm);
            } else {
                const nameSpan = item.querySelector('.student-name');
                isMatch = nameSpan ? matchesSearchQuery(nameSpan.textContent, searchTerm) : true;
            }

            item.style.display = isMatch ? 'flex' : 'none';
        });
    });

    setupAutoSelectOnFocus(attendanceSearchInput);
    setupAutoSelectOnFocus(quickNoteTextarea);

    categoryModalCancelBtn.addEventListener('click', () => {

        ui.closeActiveModal();
        state.setSaveCategoryCallback(null); // Clear the callback on cancel
    });

    categoryModalSaveBtn.addEventListener('click', () => {

        const categoryName = newCategoryModalNameInput.value.trim();

        const isGraded = newCategoryModalIsGradedCheckbox.checked;

        const weight = parseInt(newCategoryModalWeightInput.value, 10) || 1;

        if (!categoryName) {
            flashElement(newCategoryModalNameInput, 3000);
            showBottomUpNotification('⚠️ نام دسته‌بندی نمی‌تواند خالی باشد.');
            return;
        }

        // Run the callback (adds the category)
        if (typeof state.saveCategoryCallback === 'function') {
            state.saveCategoryCallback(categoryName, isGraded, weight);
        }

        ui.closeActiveModal();
        showBottomUpNotification(`✅ دسته‌بندی جدید ${categoryName} با موفقیت اضافه شد.`);
        ui.renderSettingsCategories(); // Refresh list
        ui.renderStudentStatsList();
    });

    window.addEventListener('scroll', ui.closeContextMenu);

    // REPLACE the old document click listener with this one
    document.addEventListener('click', (e) => {
        // Close context menu if visible


        if (ui.contextMenu.classList.contains('visible') && !ui.contextMenu.contains(e.target)) {
            ui.closeContextMenu();
        }

        // Hide student search dropdown


        if (!studentSearchInput.contains(e.target)) {
            studentSearchResultsDiv.style.display = 'none';
        }

        // Handle clicks on log links


        const logLink = e.target.closest('.log-action-link');
        if (logLink && logLink.dataset.action) {
            try {
                const action = JSON.parse(logLink.dataset.action);
                handleLogClick(action);
            } catch (error) {
                console.error("Could not parse log action:", error);
            }
        }
    });

    ui.selectStudentBtnWrapper.addEventListener('click', () => {
        // Check for either of the two conditions that make the button disabled.


        if (ui.selectStudentBtnWrapper.classList.contains('disabled-wrapper') || ui.selectStudentBtn.disabled) {

            ui.selectStudentBtn.classList.add('shake-animation');

            // Remove the animation class after it finishes so it can be re-triggered.
            setTimeout(() => {
                ui.selectStudentBtn.classList.remove('shake-animation');
            }, 200); // This duration must match the animation in style.css
        }
    });

    studentStatsHeader.addEventListener('click', () => {
        const now = new Date().getTime();
        if (now - state.resetEasterEggLastClickTime > 500) {
            state.setResetEasterEggClickCount(1);
        } else {
            state.setResetEasterEggClickCount(state.resetEasterEggClickCount + 1);
        }
        state.setResetEasterEggLastClickTime(now);

        if (state.resetEasterEggClickCount === 10) {
            state.setResetEasterEggClickCount(0);
            notifyingMessaging.showCustomConfirm(
                "آیا از صفر کردن تمام شمارنده‌های دانش‌آموزان مطمئن هستید؟ این عمل غیرقابل بازگشت است.",
                () => {

                    resetAllStudentCounters();
                    ui.renderStudentStatsList();
                    showBottomUpNotification("تمام آمارها صفر شدند ✅.");
                },
                { confirmText: 'بله', confirmClass: 'btn-warning' }
            );
        }
    });

    testClassHook(classListHeader);


    // --- Developer Mode Activation ---
    // This developer mode will expose internal modules to the global 'dev' object after 10 clicks on the header.
    activateDeveloperAccessOnConsole();

    secureConfirmCancelBtn.addEventListener('click', () => {
        ui.closeActiveModal();
        state.setSecureConfirmCallback(null);
    });

    // --- Date Picker Modal Listeners ---
    const datePickerConfirmBtn = document.getElementById('date-picker-confirm-btn');
    const datePickerCancelBtn = document.getElementById('date-picker-cancel-btn');
    // Get references to the 3 dropdowns
    const dpDay = document.getElementById('dp-day');
    const dpMonth = document.getElementById('dp-month');
    const dpYear = document.getElementById('dp-year');

    datePickerConfirmBtn.addEventListener('click', () => {
        // Collect values


        const jy = dpYear.value;


        const jm = dpMonth.value;


        const jd = dpDay.value;

        if (jy && jm && jd && typeof state.datePickerCallback === 'function') {
            // Pass simple object to callback
            state.datePickerCallback({ jy, jm, jd });
            ui.closeActiveModal();
        } else {
            showBottomUpNotification("⚠️ خطا در انتخاب تاریخ.");
        }
        state.setDatePickerCallback(null);
    });

    if (datePickerCancelBtn) {
        datePickerCancelBtn.addEventListener('click', () => {
            ui.closeActiveModal();
            state.setDatePickerCallback(null); // Clear the callback so it doesn't fire later
        });
    }


    // --- End of Date Picker Modal Listeners ---


    secureConfirmConfirmBtn.addEventListener('click', () => {
        if (typeof state.secureConfirmCallback === 'function') {
            state.secureConfirmCallback();
        }
        ui.closeActiveModal();
        state.setSecureConfirmCallback(null);
    });

    confirmModalCancelBtn.addEventListener('click', () => {
        ui.closeActiveModal(state.cancelCallback);
    });

    confirmModalConfirmBtn.addEventListener('click', () => {
        ui.closeActiveModal(state.confirmCallback);
    });


    ui.selectStudentBtn.addEventListener('click', () => {


        scrollToElement(ui.quickNoteTextarea, 0.02);

        // 1. Guard check: Prevent selection if there's unsaved data (Applies to both modes)


        if (ui.quickScoreInput.value.trim() !== '' || ui.quickNoteTextarea.value.trim() !== '') {
            showBottomUpNotification("⚠️لطفاً ابتدا با دکمه «ثبت»، تغییرات را ذخیره کنید و یا نمره و یادداشت را پاک کنید.", 4200);

            flashElement(ui.quickScoreInput);
            flashElement(ui.quickNoteTextarea);

            return;
        }

        if (isAssessmentModeActive) {
            const winner = pickAssessmentWinner(currentClassroom, state.selectedCategory);

            if (winner) {
                playSuccessSound();
                // Trigger highlights
                ui.renderStudentStatsList();
                ui.displayWinner(winner, state.selectedCategory.name);
                updateQualitativeStatsLabel(winner, state.selectedCategory);
                ui.updateCategoryColumnHighlight(state.selectedCategory.name);
                saveData();
            } else {
                // THE DETECTION: This runs when pickAssessmentWinner returns null
                notifyingMessaging.showCustomConfirm(
                    "برای تمام دانش‌آموزان در این جلسه یک بار فرصت نمره‌گیری فراهم شده؛ آیا می‌خواهید برای بار دوم این کار را تکرار کنید؟",
                    () => {
                        const categoryId = state.selectedCategory.id;
                        // Reset the round for this category
                        state.assessmentPools[categoryId].pickedCandidatesThisSession = [];

                        // Automatically trigger the first selection of the new round
                        ui.selectStudentBtn.click();
                    },
                    { confirmText: 'بله', cancelText: 'خیر', confirmClass: 'btn-success' }
                );
            }
        } else {
            // 3. Standard Mode Logic
            if (!currentClassroom || !selectedSession || !state.selectedCategory) return;

            const winner = currentClassroom.selectNextWinner(state.selectedCategory.name, selectedSession);

            if (winner) {
                playSuccessSound();

                // Increment standard counters
                const studentRecord = selectedSession.studentRecords[winner.identity.studentId];
                if (studentRecord?.attendance === 'absent') winner.statusCounters.missedChances++;
                if (studentRecord?.hadIssue) {
                    winner.statusCounters.missedChances++;
                    winner.categoryIssues[state.selectedCategory.name] = (winner.categoryIssues[state.selectedCategory.name] || 0) + 1;
                }
                if (studentRecord?.wasOutOfClass) {
                    winner.statusCounters.outOfClassCount = (winner.statusCounters.outOfClassCount || 0) + 1;
                    winner.statusCounters.missedChances++;
                }

                // Update History
                const historyEntry = { winner, categoryName: state.selectedCategory.name };
                selectedSession.winnerHistory.push(historyEntry);
                if (selectedSession.winnerHistory.length > 10) selectedSession.winnerHistory.shift();
                state.setWinnerHistoryIndex(selectedSession.winnerHistory.length - 1);

                selectedSession.lastUsedCategoryId = state.selectedCategory.id;
                selectedSession.lastSelectedWinnerId = winner.identity.studentId;

                ui.renderStudentStatsList();
                setTimeout(() => {
                    ui.displayWinner();
                    updateQualitativeStatsLabel(winner, state.selectedCategory);
                }, 0);
                saveData();
            } else {
                showBottomUpNotification("❌دانش‌آموز واجد شرایطی برای انتخاب یافت نشد.");
            }
        }
    });


    // --- EVENT LISTENERS FOR CLASS TYPE ---
    const classTypeSettingRadios = document.querySelectorAll('#settings-page input[name="class-type-setting"]');

    classTypeSettingRadios.forEach(radio => {
        radio.addEventListener('change', () => {
            if (!currentClassroom) return;

            const newType = radio.value;
            const oldType = currentClassroom.info.type || 'in-person';

            // If the type hasn't actually changed, do nothing.
            if (newType === oldType) return;

            const typeText = (type) => type === 'online' ? 'آنلاین' : 'حضوری';
            const oldTypeText = typeText(oldType);
            const newTypeText = typeText(newType);

            // Show confirmation modal
            notifyingMessaging.showCustomConfirm(
                `آیا از تغییر نوع کلاس از «${oldTypeText}» به «${newTypeText}» مطمئن هستید؟`,
                () => {
                    // --- ON CONFIRM ---
                    // This is the original logic
                    currentClassroom.info.type = newType;
                    saveData();

                    logManager.addLog(currentClassroom.info.name, `نوع کلاس به «${newTypeText}» تغییر یافت.`, { type: 'VIEW_CLASS_SETTINGS' });
                    ui.renderClassList();
                    showBottomUpNotification(`✅ نوع کلاس به «${newTypeText}» تغییر یافت.`);
                },
                {
                    confirmText: 'بله',
                    confirmClass: 'btn-warning',
                    onCancel: () => {
                        // --- ON CANCEL ---
                        // Revert the radio button check to the old value
                        const oldRadio = document.querySelector(`#settings-page input[name="class-type-setting"][value="${oldType}"]`);
                        if (oldRadio) {


                            oldRadio.checked = true;
                        }
                    }
                }
            );
        });
    });

    // --- EVENT LISTENERS FOR SCHEDULE SETTINGS ---
    const scheduleDayCheckboxes = document.querySelectorAll('input[name="schedule-day"]');
    const scheduleStartTimeInput = document.getElementById('settings-schedule-start');
    const scheduleEndTimeInput = document.getElementById('settings-schedule-end');

    scheduleDayCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', () => {
            if (!currentClassroom) return;

            // Create an array of selected days (e.g., [6, 0])
            const selectedDays = Array.from(scheduleDayCheckboxes)


                .filter(cb => cb.checked)


                .map(cb => parseInt(cb.value));

            currentClassroom.info.scheduleDays = selectedDays;
            saveData();
        });
    });

    const handleTimeChange = () => {
        if (!currentClassroom) return;


        currentClassroom.info.scheduleStartTime = scheduleStartTimeInput.value;


        currentClassroom.info.scheduleEndTime = scheduleEndTimeInput.value;
        saveData();
    };

    scheduleStartTimeInput.addEventListener('change', handleTimeChange);
    scheduleEndTimeInput.addEventListener('change', handleTimeChange);

    // --- EVENT LISTENERS FOR CLASSROOM BEHAVIOR SETTINGS ---
    const behPositiveInput = document.getElementById('settings-behavior-positive');
    const behNegativeInput = document.getElementById('settings-behavior-negative');
    const behDecimalsInput = document.getElementById('settings-behavior-decimals');
    const behTargetSelect = document.getElementById('settings-behavior-target');

    const saveBehaviorSettingNumeric = (inputEl, key, label) => {
        if (!inputEl) return;
        inputEl.addEventListener('change', async () => {
            if (!currentClassroom) return;
            const { parseBehaviorPoints } = await import('./classroomUtils.js');
            const { roundToDecimals, formatDecimalNumber } = await import('./models.js');
            const settings = currentClassroom.getBehaviorSettings();
            const parsed = parseBehaviorPoints(inputEl.value);
            if (parsed === null) {
                inputEl.value = formatDecimalNumber(settings[key], settings.decimalPlaces);
                showBottomUpNotification(`⚠️ مقدار ${label} باید یک عدد مثبت معتبر باشد.`);
                return;
            }
            settings[key] = roundToDecimals(parsed, settings.decimalPlaces);
            inputEl.value = formatDecimalNumber(settings[key], settings.decimalPlaces);
            saveData();
            ui.renderStudentStatsList();
            showBottomUpNotification(`✅ مقدار پیش‌فرض ${label} ذخیره شد.`);
        });
    };

    saveBehaviorSettingNumeric(behPositiveInput, 'defaultPositive', 'مثبت');
    saveBehaviorSettingNumeric(behNegativeInput, 'defaultNegative', 'منفی');

    if (behDecimalsInput) {
        behDecimalsInput.addEventListener('change', async () => {
            if (!currentClassroom) return;
            const { roundToDecimals, formatDecimalNumber } = await import('./models.js');
            const settings = currentClassroom.getBehaviorSettings();
            const parsed = parseInt(behDecimalsInput.value, 10);
            const clamped = Number.isInteger(parsed) ? Math.max(0, Math.min(6, parsed)) : 2;
            settings.decimalPlaces = clamped;
            settings.defaultPositive = roundToDecimals(settings.defaultPositive, clamped);
            settings.defaultNegative = roundToDecimals(settings.defaultNegative, clamped);
            behDecimalsInput.value = String(clamped);
            if (behPositiveInput) behPositiveInput.value = formatDecimalNumber(settings.defaultPositive, clamped);
            if (behNegativeInput) behNegativeInput.value = formatDecimalNumber(settings.defaultNegative, clamped);
            saveData();
            ui.renderStudentStatsList();
            showBottomUpNotification(`✅ تعداد ارقام اعشار روی ${clamped} تنظیم شد.`);
        });
    }

    if (behTargetSelect) {
        behTargetSelect.addEventListener('change', () => {
            if (!currentClassroom) return;
            const settings = currentClassroom.getBehaviorSettings();
            settings.impactTarget = behTargetSelect.value || 'average';
            saveData();
            ui.renderStudentStatsList();
            showBottomUpNotification(`✅ محل اعمال مثبت و منفی به‌روزرسانی شد.`);
        });
    }

    // --- END EVENT LISTENERS ---


    confirmColumnBtn.addEventListener('click', () => {
        if (!state.importedFileContent) {
            showBottomUpNotification("❌خطایی رخ داده است. لطفاً فایل را دوباره انتخاب کنید.");
            ui.showPage('settings-page');
            return;
        }


        const selectedColumnIndex = parseInt(columnSelectDropdown.value, 10);
        const lines = state.importedFileContent.split('\n');
        const dataRows = lines.slice(1);
        const names = dataRows.map(row => {
            const columns = row.split(',');
            return columns[selectedColumnIndex]?.trim();
        }).filter(name => name && name.length > 0);

        if (names.length > 0) {
            state.setNamesToImport(names);
            ui.renderImportPreview();
            ui.showPage('csv-preview-page');
        } else {
            showBottomUpNotification("هیچ نامی در ستون انتخاب شده پیدا نشد. لطفاً ستون دیگری را امتحان کنید یا فایل خود را بررسی کنید.");
        }
        state.setImportedFileContent(null);
    });

    importCsvBtn.addEventListener('click', () => {
        csvFileInput.click();
    });

    csvFileInput.addEventListener('change', (event) => {


        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            const text = e.target.result;
            state.setImportedFileContent(text);


            const firstLine = text.split('\n')[0];
            const headers = firstLine.split(',');
            ui.renderColumnSelector(headers);
            ui.showPage('column-mapping-page');
        };
        reader.readAsText(file);


        event.target.value = null;
    });

    cancelImportBtn.addEventListener('click', () => {
        state.setImportedFileContent(null);
        ui.showPage('settings-page');
    });

    csvConfirmBtn.addEventListener('click', () => {
        // 1. Get selected students from preview list
        const checkboxes = Array.from(csvPreviewList.querySelectorAll('input[type="checkbox"]:checked'));

        if (checkboxes.length === 0) {
            showBottomUpNotification("⚠️ هیچ دانش‌آموزی برای افزودن انتخاب نشده است.");
            return;
        }

        // 2. Parse all names and check for duplicates FIRST
        const studentsToAdd = [];
        const skippedNames = [];

        for (const checkbox of checkboxes) {
            const name = checkbox.dataset.name;
            const parsedName = parseStudentName(name);
            const normalizedNewName = normalizeText(parsedName.name);

            // Check for existing active student
            const existingStudent = currentClassroom.students.find(student => {
                const normalizedExisting = normalizeText(student.identity.name);
                return normalizedExisting === normalizedNewName && normalizedNewName !== '';
            });

            if (existingStudent) {
                if (existingStudent.isDeleted) {
                    // Permanently delete the soft-deleted one first
                    permanentlyDeleteStudent(existingStudent, currentClassroom);
                    studentsToAdd.push({ parsedName, rawName: name });
                } else {
                    skippedNames.push(parsedName.name);
                }
            } else {
                studentsToAdd.push({ parsedName, rawName: name });
            }
        }

        if (studentsToAdd.length === 0) {
            showBottomUpNotification("⚠️ هیچ دانش‌آموز جدیدی برای افزودن وجود ندارد.");
            return;
        }

        // 3. Handle past sessions (show modal ONCE at the beginning if needed)
        const hasPastSessions = state.hasPastFinishedSessions(currentClassroom);

        const addStudents = (attendanceStatusForPast = null) => {
            let addedCount = 0;

            // Add all students
            for (const studentData of studentsToAdd) {
                const newStudent = new Student(studentData.parsedName);
                currentClassroom.addStudent(newStudent);
                onboardNewStudent(newStudent, currentClassroom);

                // Apply past session attendance if status provided
                if (attendanceStatusForPast !== null) {
                    state.applyAttendanceToPastSessions(
                        newStudent.identity.studentId,
                        currentClassroom,
                        attendanceStatusForPast
                    );
                }

                addedCount++;
            }

            // 4. Save and show final confirmation
            saveData();

            // Build confirmation message
            let message = `✅ ${addedCount} دانش‌آموز با موفقیت اضافه شدند.`;
            if (skippedNames.length > 0) {
                message += `\n\n⚠️ موارد زیر به دلیل تکراری بودن نادیده گرفته شدند:\n- ${skippedNames.join('\n- ')}`;
            }
            if (hasPastSessions && attendanceStatusForPast !== null) {
                const statusText = attendanceStatusForPast === 'present' ? 'حاضر' :
                    attendanceStatusForPast === 'absent' ? 'غایب' : 'نامشخص';
                message += `\n\n💡 وضعیت حضور در جلسات گذشته برای دانش‌آموزان جدید: "${statusText}"`;
            }

            setTimeout(() => {
                notifyingMessaging.showCustomConfirm(
                    message,
                    () => { },
                    {
                        confirmText: 'متوجه شدم',
                        confirmClass: 'btn-success',
                        onCancel: null
                    }
                );
            }, 200);

            // Refresh UI
            ui.showSettingsPage(currentClassroom);
            pasteArea.value = '';
            state.setNamesToImport([]);
        };

        // 4. Show modal if needed, otherwise add directly
        if (hasPastSessions) {
            notifyingMessaging.showPastAttendanceChoiceModal(
                (chosenStatus) => {
                    addStudents(chosenStatus);
                },
                () => {
                    showBottomUpNotification("❌ افزودن دانش‌آموزان لغو شد.");
                }
            );
        } else {
            addStudents(); // No past sessions, add normally
        }
    });

    csvCancelBtn.addEventListener('click', () => {
        state.setNamesToImport([]);
        ui.showPage('settings-page');
    });

    pasteArea.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {


            const value = pasteArea.value;


            const cursorPosition = pasteArea.selectionStart;
            const lastNewLineIndex = value.lastIndexOf('\n', cursorPosition - 1);
            const currentLine = value.substring(lastNewLineIndex + 1, cursorPosition).trim();

            const dotIndex = currentLine.indexOf('.');
            if (currentLine && (dotIndex <= 0 || dotIndex >= currentLine.length - 1)) {
                e.preventDefault(); // Prevents the new line from being created
                showBottomUpNotification("لطفا یک نقطه بین نام و نام خانوادگی قرار دهید.⚠️ مثال: علی . احمدی", 5000);
            }
        }
    });

    processPasteBtn.addEventListener('click', () => {


        const text = pasteArea.value.trim();
        if (!text) {
            flashElement(pasteArea, 3000);
            showBottomUpNotification("کادر متنی خالی است. لطفاً اسامی را وارد کنید.");
            return;
        }
        const names = text.split('\n').map(name => name.trim()).filter(name => name.length > 0);

        // Validation: Check every name for the dot format
        const invalidName = names.find(name => {
            const dotIndex = name.indexOf('.');
            return dotIndex <= 0 || dotIndex >= name.length - 1;
        });

        if (invalidName) {
            showBottomUpNotification(`فرمت نام «${invalidName}» صحیح نیست. لطفا نام و نام خانوادگی را با نقطه جدا کنید⚠️.`, 5000);
            return;
        }

        if (names.length > 0) {
            state.setNamesToImport(names);
            ui.renderImportPreview();
            ui.showPage('csv-preview-page');
        } else {
            showBottomUpNotification("هیچ نام معتبری برای ورود پیدا نشد.");
        }
    });

    newStudentNameInput.addEventListener('keyup', (event) => {
        if (event.key === 'Enter') {
            addStudentBtn.click();
        }
    });

    setupAutoSelectOnFocus(newStudentNameInput);

    addStudentBtn.addEventListener('click', () => {
        if (!currentClassroom) return;

        const studentName = normalizeText(newStudentNameInput.value.trim());

        // If the student name field is empty, use flashElement to draw user's attention to the empty field
        if (!studentName) {
            flashElement(newStudentNameInput, 3000);
            showBottomUpNotification("لطفاً نام دانش‌آموز را وارد کنید.");
            return;
        }

        //Warn if the user hasn't separated the first name and last name using a dot
        const dotIndex = studentName.indexOf('.');
        if (dotIndex <= 0 || dotIndex >= studentName.length - 1) {
            showBottomUpNotification("لطفا یک نقطه بین نام و نام خانوادگی قرار دهید.⚠️ مثال: علی . احمدی", 5000);
            return;
        }

        //duplication check
        const parsedName = parseStudentName(studentName);
        const isDuplicate = getActiveItems(currentClassroom.students).some(s =>
            normalizeText(s.identity.name) === normalizeText(parsedName.name)
        );

        if (isDuplicate) {
            showBottomUpNotification(`دانش‌آموز «${parsedName.name}» قبلاً در لیست وجود دارد ⚠️`, 4000);
            return;
        }
        // checks if the class has passed finished sessions and if yes, it will show a modal for 
        // the user to decide on previous sessions attendance state for the new student
        const newStudent = new Student(parsedName);
        if (state.hasPastFinishedSessions(currentClassroom)) {
            notifyingMessaging.showPastAttendanceChoiceModal(
                (chosenStatus) => {
                    applyPastSessionAndOnboard(newStudent, currentClassroom, chosenStatus);
                    setTimeout(() => {
                        //this is to remove the racing issue between this modal and the previous open modal
                        showOnboardingNotification(1);

                    }, 100);
                    completeStudentAddition(newStudent, newStudentNameInput);
                },
                () => {
                    showBottomUpNotification("❌ افزودن دانش‌آموز لغو شد.");
                }
            );
            return; // Exit early, wait for modal
        } else {
            applyPastSessionAndOnboard(newStudent, currentClassroom);
            showOnboardingNotification(1);
            completeStudentAddition(newStudent, newStudentNameInput);
        }
    });

    /**
     * Adds a new student to a classroom and optionally applies attendance status for past sessions.
     * @param {Object} newStudent - Student instance to add
     * @param {Object} classroom - Target classroom
     * @param {string|null} chosenStatus - 'present', 'absent', 'unknown', or null if no past sessions
     */
    function applyPastSessionAndOnboard(newStudent, currentClassroom, chosenStatus = null) {

        currentClassroom.addStudent(newStudent);

        if (chosenStatus !== null) {
            onboardNewStudent(newStudent, currentClassroom);
            state.applyAttendanceToPastSessions(
                newStudent.identity.studentId,
                currentClassroom,
                chosenStatus
            );
            saveData();
        } else {
            onboardNewStudent(newStudent, currentClassroom);
            saveData();

        }
    }


    newSessionBtn.addEventListener('click', () => {

        if (currentClassroom) {
            const unfinishedSession = currentClassroom.sessions.find(session => !session.isFinished && !session.isCancelled && !session.isDeleted);
            if (unfinishedSession) {
                showBottomUpNotification(`⚠️ جلسه ${unfinishedSession.sessionNumber} هنوز تمام نشده است. لطفاً ابتدا با دکمه «پایان جلسه» آن را خاتمه دهید.`, 4500);
                const endSessionBtn = document.querySelector('#session-list > li:nth-child(1) > div.list-item-buttons > button.btn-success');
                if (endSessionBtn) {
                    flashElement(endSessionBtn);
                }
                return;
            }

            // This function encapsulates the original logic of asking about attendance.
            const askAboutAttendanceAndStart = () => {
                const startSession = (takeAttendance) => {
                    const newSession = currentClassroom.startNewSession();
                    state.setLiveSession(newSession);
                    state.setSelectedSession(newSession);
                    currentClassroom.students.forEach(student => {
                        state.liveSession.setAttendance(student.identity.studentId, 'unknown');
                    });

                    // --- CORRECT ORDER ---
                    // 1. Save the new session data.
                    saveData();

                    // 2. Create the log entry.
                    const sessionMap = getSessionDisplayMap(currentClassroom);
                    const displayNumber = sessionMap.get(newSession.sessionNumber);
                    logManager.addLog(currentClassroom.info.name, `جلسه ${displayNumber} شروع شد.`, { type: 'VIEW_SESSIONS' });

                    // 3. Navigate to the tabbed dashboard
                    ui.renderSessionDashboard(takeAttendance ? 'attendance' : 'selector');
                };
                notifyingMessaging.showCustomConfirm(
                    "آیا تمایل به انجام فرآیند حضور و غیاب دارید؟",
                    () => startSession(true),
                    {
                        confirmText: 'بله',
                        cancelText: 'خیر',
                        confirmClass: 'btn-success',
                        onCancel: () => startSession(false)
                    }
                );
            };

            //checks if a session exists for today.
            if (currentClassroom.hasSessionToday()) {
                notifyingMessaging.showCustomConfirm(
                    "شما امروز یک جلسه برای این کلاس ثبت کرده‌اید. آیا از شروع یک جلسه جدید دیگر مطمئن هستید؟",
                    askAboutAttendanceAndStart, // On confirm, it proceeds to ask about attendance.
                    { confirmText: 'بله', confirmClass: 'btn-warning' }
                );
            } else {
                // Otherwise, just ask about attendance as before.
                askAboutAttendanceAndStart();
            }
        }
    });

    // --- Add Class Modal Logic ---

    // 1. Open Modal
    // We get the element here to be safe
    const openAddClassBtn = document.getElementById('open-add-class-modal-btn');

    if (openAddClassBtn) {
        openAddClassBtn.addEventListener('click', () => {
            ui.openAddClassModal();
        });
    }

    // 2. Cancel / Close
    if (ui.cancelAddClassBtn) {
        ui.cancelAddClassBtn.addEventListener('click', () => {
            ui.closeAddClassModal();
        });
    }

    // 3. Confirm Creation (Debug Version)
    if (ui.confirmAddClassBtn) {

        ui.confirmAddClassBtn.addEventListener('click', () => {

            // 1. Check Input
            const nameInput = ui.modalNewClassNameInput;
            if (!nameInput) {
                console.error("❌ DEBUG: Name Input element is missing!");
                return;
            }


            const name = nameInput.value.trim();

            // Basic Validation
            if (!name) {
                flashElement(nameInput, 3000);
                showBottomUpNotification('لطفاً نام کلاس را وارد کنید.');
                return;
            }
            if (state.classrooms[name]) {
                flashElement(nameInput, 3000);
                showBottomUpNotification('کلاسی با این نام قبلاً ایجاد شده است.');
                return;
            }

            try {
                // --- Read & validate class name ---


                const newClassName = ui.modalNewClassNameInput.value.trim();
                if (!newClassName) {
                    showBottomUpNotification('⚠️ لطفاً نام کلاس را وارد کنید.');
                    return;
                }
                if (state.classrooms[newClassName]) {
                    showBottomUpNotification('⚠️ کلاسی با این نام وجود دارد.');
                    return;
                }

                // --- Read class type ---
                const typeRadio = document.querySelector('input[name="modal-class-type"]:checked');
                if (!typeRadio) {
                    console.error('Class type radio not selected');
                    return;
                }


                const classType = typeRadio.value;

                // --- Read educational info ---


                const eduSystem = ui.modalAddClassSystemSelect.value;


                const level = ui.modalAddClassLevelSelect.value || null;

                // --- Read schedule info ---


                const scheduleText = ui.modalScheduleTextInput.value.trim() || null;
                const scheduleDays = Array.from(
                    ui.modalScheduleDaysContainer.querySelectorAll('input:checked')


                ).map(cb => parseInt(cb.value, 10));




                const scheduleStartTime = ui.modalScheduleStartTimeInput.value || null;


                const scheduleEndTime = ui.modalScheduleEndTimeInput.value || null;

                // --- Create classroom ---
                const newClassroom = new Classroom({
                    name: newClassName,
                    type: classType,
                    educationalSystem: eduSystem,
                    level,
                    scheduleText,
                    scheduleDays,
                    scheduleStartTime,
                    scheduleEndTime
                });

                // --- Persist state (ONCE) ---
                state.classrooms[newClassName] = newClassroom;
                saveData();

                // --- Update UI (ONCE) ---
                ui.renderClassList();
                ui.closeAddClassModal();
                showBottomUpNotification(`✅ کلاس «${newClassName}» ایجاد شد.`);

            } catch (error) {
                console.error('CRASH ERROR:', error);
                showBottomUpNotification('خطایی رخ داد: ' + error.message);
            }
        });
    } else {
        console.error("❌ DEBUG: Create Button (ui.confirmAddClassBtn) is NOT found!");
    }
    //---------------------------------



    globalStudentSearchInput.addEventListener('input', (e) => {
        const searchTerm = e.target.value;
        if (searchTerm.trim().length < 2) {
            ui.renderGlobalSearchResults([]);
            return;
        }

        const allResults = [];

        // Search for classrooms first
        for (const className in state.classrooms) {
            const classroom = state.classrooms[className];
            if (classroom.isDeleted) continue;

            if (matchesSearchQuery(className, searchTerm)) {
                allResults.push({ type: 'classroom', classroom: classroom });
            }
        }

        // Search for students across all active classrooms
        for (const className in state.classrooms) {
            const classroom = state.classrooms[className];
            if (classroom.isDeleted) continue;

            const foundStudents = getActiveItems(classroom.students).filter(student =>
                matchesStudentSearch(student, searchTerm)
            );

            foundStudents.forEach(student => {
                allResults.push({ type: 'student', student, classroom });
            });
        }

        ui.renderGlobalSearchResults(allResults);
    });

    undoBtn.addEventListener('click', ui.handleUndo);

    finishAttendanceBtn.addEventListener('click', () => {
        ui.switchDashboardTab('selector');
    });

    const filterCurrentClassStudents = (searchTerm) => {
        if (!searchTerm.trim() || !currentClassroom) {
            return [];
        }
        return getActiveItems(currentClassroom.students).filter(student =>
            matchesStudentSearch(student, searchTerm)
        );
    };

    studentSearchInput.addEventListener('input', (e) => {
        ui.renderSearchResults(filterCurrentClassStudents(e.target.value));
    });

    studentSearchInput.addEventListener('focus', () => {
        if (studentSearchInput.value.trim()) {
            ui.renderSearchResults(filterCurrentClassStudents(studentSearchInput.value));
        }
    });

    quickGradeSubmitBtn.addEventListener('click', () => {


        const scoreValue = ui.quickScoreInput.value;


        const noteText = ui.quickNoteTextarea.value.trim();
        let student;
        //Checks for a manual selection (from the stats table) first ---
        if (state.manualSelection) {
            student = state.manualSelection.student;
        } else {
            // Fallback to the original history logic
            const historyEntry = selectedSession?.winnerHistory[state.winnerHistoryIndex];
            student = historyEntry?.winner;
        }

        if (!student) {
            showBottomUpNotification("❌خطا: دانش‌آموز معتبری برای ثبت نمره یافت نشد.");
            return;
        }
        const category = state.selectedCategory;

        if (!student || !category) {
            showBottomUpNotification("⚠️لطفاً ابتدا یک دانش‌آموز و یک دسته‌بندی را انتخاب کنید.");
            return;
        }

        if (!scoreValue) {
            showBottomUpNotification("⚠️لطفاً مقدار نمره را وارد کنید.");
            return;
        }

        if (scoreValue > 100 || scoreValue < 0) {
            showBottomUpNotification("❌نمره نباید از ۱۰۰ بیشتر و از صفر کمتر باشد");
            return;
        }


        if (student) {
            student.addScore(category.name, parseFloat(scoreValue), noteText);

            logManager.addLog(currentClassroom.info.name,
                `نمره ${scoreValue} در ${category.name} برای «${student.identity.name}» ثبت شد.`,
                { type: 'VIEW_STUDENT_PROFILE', studentId: student.identity.studentId });

            saveData();
            ui.renderStudentStatsList(); // Refreshes the stats table to show the new score.
            showBottomUpNotification(`✅نمره برای ${student.identity.name} در مهارت ${category.name} ثبت شد.`);
            state.markStudentAsPickedForAssessmentInSession(state.selectedCategory.id, student.identity.studentId);
            // Clear inputs for the next entry


            ui.quickScoreInput.value = '';


            ui.quickNoteTextarea.value = '';

            // Refresh the winner display to show the new score/note instantly
            ui.displayWinner();
        }
    });

    setupKeyboardShortcutOnElement(quickScoreInput, 'Enter', () => {
        hideKeyboard(quickScoreInput);
        quickGradeSubmitBtn.click();
    });

    setupAutoSelectOnFocus(quickScoreInput);

    setupKeyboardShortcutOnElement(quickNoteTextarea, 'Enter', () => {
        hideKeyboard(quickNoteTextarea);
        quickGradeSubmitBtn.click();
    });

    cancelNoteBtn.addEventListener('click', () => {
        ui.closeActiveModal();
    });

    classSaveNoteBtn.addEventListener('click', () => {


        const content = newNoteContent.value.trim();
        const callback = state.saveNoteCallback;

        if (typeof callback === 'function') {
            // execute the callback first
            const result = callback(content);



            if (result === false) {
                // Do not close the modal
                return;
            }

            ui.closeActiveModal(() => {
                if (typeof result === 'function') {
                    result(); // Run the post-close navigation (like opening profile)
                }
            });
        } else {
            ui.closeActiveModal();
        }
    });

    const moveStudentConfirmBtn = document.getElementById('move-student-confirm-btn');
    const moveStudentCancelBtn = document.getElementById('move-student-cancel-btn');
    const classSelectDropdown = document.getElementById('move-student-class-select');

    moveStudentCancelBtn.addEventListener('click', () => {
        ui.closeActiveModal();
    });

    moveStudentConfirmBtn.addEventListener('click', () => {


        const destinationClassName = classSelectDropdown.value;
        const destinationClassroom = state.classrooms[destinationClassName];
        const { studentToMove, sourceClassForMove } = state;

        if (!studentToMove || !sourceClassForMove || !destinationClassroom) {
            showBottomUpNotification('خطایی رخ داد. لطفاً دوباره امتحان کنید⚠️.');
            ui.closeActiveModal();
            return;
        }

        const result = state.moveStudent(studentToMove, sourceClassForMove, destinationClassroom);

        if (result.success) {

            logManager.addLog(sourceClassForMove.info.name, `دانش‌آموز «${studentToMove.identity.name}» به کلاس «${destinationClassName}» منتقل شد.`, { type: 'VIEW_SESSIONS' });
            logManager.addLog(destinationClassName, `دانش‌آموز «${studentToMove.identity.name}» از کلاس «${sourceClassForMove.info.name}» به این کلاس منتقل شد.`, { type: 'VIEW_SESSIONS' });

            saveData();
            ui.renderSettingsStudentList();
            ui.renderStudentStatsList();
            ui.renderAttendancePage();
            showBottomUpNotification(`دانش‌آموز «${studentToMove.identity.name}» با موفقیت به کلاس «${destinationClassName}» منتقل شد✅.`);
        } else {
            showBottomUpNotification(result.message);
        }

        ui.closeActiveModal();
    });


    hamburgerMenuBtn.addEventListener('click', () => {
        sideNavMenu.style.width = '300px';
        overlay.classList.add('modal-visible');
    });

    hamburgerMenuBtn.addEventListener('click', () => {
        sideNavMenu.style.width = '300px';
        overlay.classList.add('modal-visible');
    });

    // --- NEW HEADER SETTINGS BUTTON LISTENER ---
    const headerSettingsBtn = document.getElementById('header-settings-btn');
    if (headerSettingsBtn) {
        headerSettingsBtn.addEventListener('click', () => {
            if (currentClassroom) {
                ui.showSettingsPage(currentClassroom);
            }
        });
    }
    // --- END NEW LISTENER ---

    closeNavBtn.addEventListener('click', closeSideNav);

    closeNavBtn.addEventListener('click', closeSideNav);
    overlay.addEventListener('click', closeSideNav);

    trashNavBtn.addEventListener('click', () => {
        ui.renderTrashPage();
        ui.showPage('trash-page');
        closeSideNav(); // Close the nav menu after clicking
    });

    // Restore Points Menu Button
    const restorePointsBtn = document.getElementById('restore-points-nav-btn');
    if (restorePointsBtn) {
        restorePointsBtn.addEventListener('click', () => {
            ui.renderRestorePointsPage();
            ui.showPage('restore-points-page');
            closeSideNav(); // Reuse your existing helper
        });
    }


    prepareDemoModeButtons();

    prepareBackupBtn(backupDataBtn);

    prepareRestoreBtn(restoreDataBtn, restoreFileInput);

    restoreButtonMainFunction(restoreFileInput);

    initClassSharingUI();

    window.addEventListener('popstate', (event) => {
        // If a modal is open OR we just closed one manually
        if (state.activeModal || state.isModalTransitioning) {
            ui.closeActiveModal(null, true);
            state.setIsModalTransitioning(false); // Reset the flag
            return;
        }

        ui.closeContextMenu();

        // Pass 'true' to ensure we don't create new history entries
        navigateUpHierarchy(true);
    });


    // All keyboard shortcust will be defined here
    keyDownShortcuts(selectStudentBtn, attendancePage);





    // --- Initialize UI Components ---
    initializeAnimatedSearch('.global-search-container .animated-search-container', ui.renderGlobalSearchResults);
    initializeAnimatedSearch('.action-column-header .animated-search-container', ui.renderSearchResults);

    setupSwipeNavigation();

    // --- Apply Auto-Direction to Textareas ---
    const textareasToMonitor = [
        ui.newNoteContent,          // Main note modal
        ui.newScoreCommentTextarea, // Score comments on profile page
        ui.quickNoteTextarea,       // Quick-grade note on student page
        ui.pasteArea                // Pasting student names in settings
    ];

    textareasToMonitor.forEach(textarea => {
        if (textarea) { // A small check to ensure the element exists
            utils.setAutoDirectionOnInput(textarea);
        }
    });

    /**
     * Copies participation statistics from the most active student in the classroom to a new student.
     * Includes total selections, missed chances, category counts, and category issues.
     * @param {Object} newStudent - Student instance to onboard
     * @param {Object} classroom - Classroom containing existing students as templates
     */
    function onboardNewStudent(newStudent, classroom) {
        const existingStudents = getActiveItems(classroom.students).filter(s => s.identity.studentId !== newStudent.identity.studentId);
        if (existingStudents.length === 0) return;

        // --- 1. Find the most active student to use as a template ---
        const templateStudent = existingStudents.reduce((maxStudent, currentStudent) => {
            return currentStudent.statusCounters.totalSelections > maxStudent.statusCounters.totalSelections ? currentStudent : maxStudent;
        }, existingStudents[0]);

        if (!templateStudent || templateStudent.statusCounters.totalSelections === 0) {
            return; // No stats to copy, so we exit.
        }

        // --- 2. Copy participation stats from the template student ---
        newStudent.categoryCounts = JSON.parse(JSON.stringify(templateStudent.categoryCounts));
        newStudent.statusCounters.totalSelections = templateStudent.statusCounters.totalSelections;

        // --- 3. Calculate absence-related stats based on the class average ---
        const totalClassSelections = existingStudents.reduce((sum, s) => sum + s.statusCounters.totalSelections, 0);
        const totalClassMissedChances = existingStudents.reduce((sum, s) => sum + (s.statusCounters.missedChances || 0), 0);
        const missedChanceRate = totalClassSelections > 0 ? totalClassMissedChances / totalClassSelections : 0;
        newStudent.statusCounters.missedChances = Math.round(newStudent.statusCounters.totalSelections * missedChanceRate);

        const activeCategories = getActiveItems(classroom.categories);
        const categoryIssueRates = {};
        activeCategories.forEach(category => {
            const totalCatSelections = existingStudents.reduce((sum, s) => sum + (s.categoryCounts[category.name] || 0), 0);
            const totalCatIssues = existingStudents.reduce((sum, s) => sum + (s.categoryIssues[category.name] || 0), 0);
            categoryIssueRates[category.name] = totalCatSelections > 0 ? totalCatIssues / totalCatSelections : 0;
        });
        activeCategories.forEach(category => {
            const studentCatSelections = newStudent.categoryCounts[category.name] || 0;
            const issueRate = categoryIssueRates[category.name] || 0;
            newStudent.categoryIssues[category.name] = Math.round(studentCatSelections * issueRate);
        });


        // --- 4. Set the correct onboarding session ---
        const liveSession = classroom.liveSession;
        if (liveSession) {
            newStudent.onboardingSession = liveSession.sessionNumber;
        } else {
            newStudent.onboardingSession = classroom.sessions.length + 1;
        }

        // --- 5. Generate the updated onboarding note ---
        const pastSessions = getActiveItems(classroom.sessions).filter(s => s.isFinished && !s.isCancelled);
        const noteHeader = '📝 یادداشت خودکار سیستم';
        const sessionCount = pastSessions.length + 1;
        const reason = `این دانش‌آموز  از جلسه شماره ${sessionCount} به کلاس اضافه شد. آمار مشارکت او بر اساس فعال‌ترین دانش‌آموز و آمار «فرصت از دست رفته» او بر اساس میانگین کلاس ثبت گردید:`;

        const details = [];
        if (newStudent.statusCounters.totalSelections > 0) {
            details.push(`کل انتخاب‌ها: ${newStudent.statusCounters.totalSelections}`);
        }
        if (newStudent.statusCounters.missedChances > 0) {
            details.push(`فرصت‌های از دست رفته: ${newStudent.statusCounters.missedChances}`);
        }
        for (const categoryName in newStudent.categoryCounts) {
            const count = newStudent.categoryCounts[categoryName];
            if (count > 0) {
                details.push(`انتخاب در «${categoryName}»: ${count}`);
            }
        }
        for (const categoryName in newStudent.categoryIssues) {
            const count = newStudent.categoryIssues[categoryName];
            if (count > 0) {
                details.push(`مشکل در «${categoryName}»: ${count}`);
            }
        }

        if (details.length > 0) {
            const noteContent = `${noteHeader}\n${reason}\n\n- ${details.join('\n- ')}`;
            newStudent.addNote(noteContent);
        }
    }
    /**
     * Completes the student addition process by saving data, logging, and refreshing UI.
     * @param {Object} student - The added student
     * @param {HTMLElement} nameInputElement - Input field to clear and refocus
     */
    function completeStudentAddition(student, nameInputElement) {
        saveData();
        logManager.addLog(currentClassroom.info.name,
            `دانش‌آموز «${student.identity.name}» به کلاس اضافه شد.`, {
            type: 'VIEW_STUDENT_PROFILE',
            studentId: student.identity.studentId
        });
        ui.renderSettingsStudentList();
        ui.renderStudentStatsList();
        nameInputElement.value = '';
        nameInputElement.focus();
    }
    /**
     * Displays a confirmation notification after student(s) are added.
     * Shows the number added and explains that base statistics were copied if the class has past sessions.
     * @param {number} addedCount - Number of students successfully added
     * @param {string} extraMessage - Optional additional info (e.g., duplicate warnings)
     */
    function showOnboardingNotification(addedCount, extraMessage = '') {

        // success header
        let message = `✅ ${addedCount} دانش آموز جدید با موفقیت اضافه شد.\n`;



        // onboarding explanation
        if (state.hasPastFinishedSessions(currentClassroom)) {
            message += `💡 چون این کلاس جلسات برگزار شده دارد، برای این افراد آمار پایه‌ای (متناسب با کلاس) ثبت شد تا در فرایند انتخاب اختلالی ایجاد نشود.`;
        }

        // Appending duplicate info if any
        if (extraMessage) {
            message += `\n${extraMessage}`;
        }

        notifyingMessaging.showCustomConfirm(
            message,
            () => { },
            {
                confirmText: 'متوجه شدم',
                confirmClass: 'btn-success',
                onCancel: null
            }
        );
    }

    // Displaying app version and build count

    const appVersion = import.meta.env.VITE_APP_VERSION;

    // Checking if the build count exists (injected by Vite)


    const buildCount = typeof __APP_BUILD_COUNT__ !== 'undefined' ? __APP_BUILD_COUNT__ : '';

    if (appVersion) {
        const buildText = buildCount ? ` (ساخت ${buildCount})` : '';
        document.getElementById('app-version').textContent = `نسخه ${appVersion}${buildText}`;
    }

    function handleLogClick(action) {
        if (!action || !action.classroomName) return;

        const classroom = state.classrooms[action.classroomName];
        if (!classroom) {
            showBottomUpNotification('⚠️ کلاس مربوط به این گزارش یافت نشد.');
            return;
        }

        // Set the current class context before navigating
        state.setCurrentClassroom(classroom);

        ui.closeActiveModal();

        setTimeout(() => {
            switch (action.type) {
                case 'VIEW_STUDENT_PROFILE': {
                    const student = classroom.students.find(s => s.identity.studentId === action.studentId);
                    if (student) {
                        ui.showStudentProfile(student);
                    } else {
                        showBottomUpNotification('⚠️ دانش‌آموز مورد نظر یافت نشد.');
                    }
                    break;
                }
                case 'VIEW_TRASH':
                    ui.renderTrashPage();
                    ui.showPage('trash-page');
                    break;

                case 'VIEW_SESSIONS':
                    ui.renderSessions();
                    ui.showPage('session-page');
                    break;

                case 'VIEW_CLASS_NOTE':
                    ui.showClassNoteModal(classroom);
                    break;

                case 'VIEW_CLASS_SETTINGS':
                    ui.showSettingsPage(classroom);
                    break;
            }
        }, 300);
    }

    // --- Mass Comment Event Listeners ---
    massCommentBtn.addEventListener('click', () => {
        ui.showMassCommentModal();
    });

    massCommentCancelBtn.addEventListener('click', () => {
        ui.closeActiveModal();
    });

    massCommentSaveBtn.addEventListener('click', () => {


        const commentText = massCommentContent.value.trim();

        const append = massCommentAppendCheckbox.checked;

        if (!commentText) {
            // Confirmation for clearing existing comments
            if (ui.massCommentAppendCheckbox.style.display === 'flex') {
                notifyingMessaging.showCustomConfirm(
                    'کادر یادداشت خالی است. آیا مطمئنید که می‌خواهید یادداشت‌های قبلی دانش‌آموزان انتخاب‌شده را پاک کنید؟',
                    () => {
                        ui.closeActiveModal();
                        ui.processMassHomeworkComment('', false); // Pass empty text to clear
                    },
                    { confirmText: 'پاک کردن', confirmClass: 'btn-warning' }
                );
            } else {
                showBottomUpNotification('⚠️ لطفاً متن یادداشت را وارد کنید.');
            }
            return;
        }

        // Execute the mass update logic
        ui.closeActiveModal(() => {
            ui.processMassHomeworkComment(commentText, append);
        });
    });



    // --- Initialize based on saved settings ---
    // --- App Settings Logic ---
    const appSettingsModal = document.getElementById('app-settings-modal');
    const appSettingsBtn = document.getElementById('app-settings-nav-btn');
    const closeSettingsBtn = document.getElementById('close-settings-btn');

    // Toggle Elements
    const soundToggle = document.getElementById('setting-sound-toggle');
    const vibrationToggle = document.getElementById('setting-vibration-toggle');
    const screensaverToggle = document.getElementById('setting-screensaver-toggle');

    //screensaver toggle
    // Initial state
    if (state.userSettings.isScreenSaverEnabled) {
        initializeScreenSaver();
    }

    // Toggle handling
    prepareScreenSaverToggle(screensaverToggle);


    // 1. Open Settings Modal
    if (appSettingsBtn) {
        appSettingsBtn.addEventListener('click', () => {
            closeSideNav();

            // Sync UI with current state


            soundToggle.checked = state.userSettings.isSoundEnabled;


            vibrationToggle.checked = state.userSettings.isVibrationEnabled;


            screensaverToggle.checked = state.userSettings.isScreenSaverEnabled;

            ui.openModal('app-settings-modal');

            ui.renderAdminContacts();
        });
    }

    // 2. Close Settings Modal
    if (closeSettingsBtn) {
        closeSettingsBtn.addEventListener('click', () => {
            ui.closeActiveModal();
        });
    }

    // 2.1 Close Settings Modal via X button
    const appSettingsCloseBtn = document.getElementById('app-settings-close-btn');
    if (appSettingsCloseBtn) {
        appSettingsCloseBtn.addEventListener('click', () => {
            ui.closeActiveModal();
        });
    }

    // 3. Handle Sound Toggle
    soundToggle.addEventListener('change', (e) => {


        state.setUserSettings({ isSoundEnabled: e.target.checked });
        // Optional: Play a test sound so user knows it's on


        if (e.target.checked) {
            playSuccessSound();
        }
    });

    // 4. Handle Vibration Toggle
    vibrationToggle.addEventListener('change', (e) => {


        state.setUserSettings({ isVibrationEnabled: e.target.checked });
        // Optional: Trigger a test vibration


        if (e.target.checked && navigator.vibrate) {
            navigator.vibrate(50);
        }
    });

    // 5. Handle Screen Saver Toggle (Moved from Side Nav)
    // Initialize state on load
    if (state.userSettings.isScreenSaverEnabled) {
        initializeScreenSaver();
    }

    // 6. Handle Dark Mode Preference (System-aware)
    const darkModeSelect = document.getElementById('setting-darkmode-preference');
    if (darkModeSelect) {
        // Set initial state from saved settings
        darkModeSelect.value = state.userSettings.darkModePreference || 'system';
        applyDarkMode();
        watchSystemTheme();

        // Add change listener
        darkModeSelect.addEventListener('change', (e) => {
            const preference = e.target.value;
            state.setUserSettings({ darkModePreference: preference });
            applyDarkMode();

            // Re-watch system theme if needed (cleanup and reattach)
            if (preference === 'system') {
                watchSystemTheme();
            }
        });
    }

    // --- Warning Thresholds ---
    const thresholdTotalAbsences = document.getElementById('threshold-total-absences');
    const thresholdConsecutiveAbsences = document.getElementById('threshold-consecutive-absences');
    const thresholdHomeworkFailures = document.getElementById('threshold-homework-failures');

    // Load current values from settings
    if (thresholdTotalAbsences) {
        thresholdTotalAbsences.value = state.userSettings.warningThresholds?.totalAbsences || 4;
        thresholdTotalAbsences.addEventListener('change', () => {
            const val = parseInt(thresholdTotalAbsences.value, 10);
            if (val > 0) {
                state.userSettings.warningThresholds.totalAbsences = val;
                state.saveData();
            }
        });
    }

    if (thresholdConsecutiveAbsences) {
        thresholdConsecutiveAbsences.value = state.userSettings.warningThresholds?.consecutiveAbsences || 2;
        thresholdConsecutiveAbsences.addEventListener('change', () => {
            const val = parseInt(thresholdConsecutiveAbsences.value, 10);
            if (val > 0) {
                state.userSettings.warningThresholds.consecutiveAbsences = val;
                state.saveData();
            }
        });
    }

    if (thresholdHomeworkFailures) {
        thresholdHomeworkFailures.value = state.userSettings.warningThresholds?.homeworkFailures || 4;
        thresholdHomeworkFailures.addEventListener('change', () => {
            const val = parseInt(thresholdHomeworkFailures.value, 10);
            if (val > 0) {
                state.userSettings.warningThresholds.homeworkFailures = val;
                state.saveData();
            }
        });
    }

    // --- Admin Contact Management ---
    const addContactBtn = document.getElementById('add-admin-contact-btn');
    const adminNameInput = document.getElementById('admin-name-input');
    const adminPhoneInput = document.getElementById('admin-phone-input');
    const adminEmailInput = document.getElementById('admin-email-input');

    if (addContactBtn) {
        addContactBtn.addEventListener('click', () => {
            const name = adminNameInput.value.trim();
            const phone = adminPhoneInput.value.trim();
            const email = adminEmailInput.value.trim();

            if (!name && !phone && !email) {
                showBottomUpNotification('⚠️ حداقل یکی از فیلدهای نام، شماره یا ایمیل را پر کنید.');
                return;
            }

            const newContact = {
                id: `contact_${Date.now()}`,
                name: name || 'بدون نام',
                phone: phone || '',
                email: email || ''
            };

            state.userSettings.adminContacts = [...(state.userSettings.adminContacts || []), newContact];
            state.saveData();
            ui.renderAdminContacts();

            // Clear inputs
            adminNameInput.value = '';
            adminPhoneInput.value = '';
            adminEmailInput.value = '';

            showBottomUpNotification('✅ تماس مدیریت با موفقیت اضافه شد.');
        });
    }

    // --- Pick Contact from Device ---
    const pickContactBtn = document.getElementById('pick-contact-btn');

    if (pickContactBtn) {
        pickContactBtn.addEventListener('click', async () => {
            // Check if the Contact Picker API is supported
            if (!('contacts' in navigator) || !navigator.contacts) {
                showBottomUpNotification('⚠️ این قابلیت فقط در مرورگر کروم روی اندروید پشتیبانی می‌شود.');
                return;
            }

            try {
                // Request permission and pick a contact
                const contacts = await navigator.contacts.select(
                    ['name', 'tel', 'email'],
                    { multiple: false }
                );

                if (contacts.length === 0) {
                    showBottomUpNotification('❌ هیچ مخاطبی انتخاب نشد.');
                    return;
                }

                const contact = contacts[0];


                // Extract name
                const name = contact.name?.[0] || '';

                // Extract phone number
                let phone = '';
                if (contact.tel && contact.tel.length > 0) {
                    // The API may return strings directly or objects with a 'value' property
                    const firstTel = contact.tel[0];
                    // If it's a string, use it directly. If it's an object, use its value property.
                    phone = typeof firstTel === 'string' ? firstTel : (firstTel.value || '');
                    // Remove any spaces
                    phone = phone.replace(/\s/g, '');
                }

                // Extract email
                const email = contact.email?.[0] || '';

                // Check if the contact has at least a phone number (required for SMS)
                if (!phone) {
                    showBottomUpNotification('⚠️ مخاطب انتخاب شده فاقد شماره موبایل است. لطفاً مخاطب دیگری انتخاب کنید.', 5000);
                    return;
                }

                if (!name && !email) {
                    showBottomUpNotification('⚠️ مخاطب انتخاب شده فاقد اطلاعات قابل استفاده است.', 5000);
                    return;
                }

                // Auto-fill the form fields
                const nameInput = document.getElementById('admin-name-input');
                const phoneInput = document.getElementById('admin-phone-input');
                const emailInput = document.getElementById('admin-email-input');

                if (nameInput && name) nameInput.value = name;
                if (phoneInput && phone) phoneInput.value = phone;
                if (emailInput && email) emailInput.value = email;

                showBottomUpNotification('✅ اطلاعات مخاطب در فرم قرار گرفت. برای ذخیره، دکمه افزودن را بزنید.', 5000);

                const addBtn = document.getElementById('add-admin-contact-btn');
                if (addBtn) {
                    flashElement(addBtn, 3000);
                }


            } catch (error) {
                // User cancelled or permission denied
                if (error.name === 'AbortError' || error.name === 'NotAllowedError') {
                    console.log('Contact picker cancelled or permission denied.');
                } else {
                    console.error('Contact picker error:', error);
                    showBottomUpNotification('❌ خطا در دسترسی به مخاطبین.');
                }
            }
        });
    }


    utils.setupLongPress(selectStudentBtn, () => {

        toggleSelectionModes();

    });

    openAddCategoryBtn.addEventListener('click', () => {
        state.setSaveCategoryCallback((name, isGraded, weight) => {
            if (!name) return;
            if (currentClassroom.categories.some(c => c.name.toLowerCase() === name.toLowerCase())) {
                showBottomUpNotification('⚠️ این دسته‌بندی قبلاً اضافه شده است.');
                return;
            }
            currentClassroom.categories.push(new Category(name, '', isGraded, weight));
            saveData();
            ui.renderSettingsCategories();
        });
        ui.openAddCategoryModal();
    });

    // Sync weight visibility in the category modal
    if (newCategoryModalIsGradedCheckbox) {
        newCategoryModalIsGradedCheckbox.addEventListener('change', ui.syncWeightGroupVisibility);
    }

});



export function closeSideNav() {
    ui.sideNavMenu.style.width = '0';
    ui.overlay.classList.add('modal-closing'); // Use the modal's closing class

    setTimeout(() => {
        // This removes all classes after the animation finishes
        ui.overlay.classList.remove('modal-visible', 'modal-closing');
    }, 300); // This duration must match your CSS animation time
}


export function handleUndoLastSelection(student, categoryName) {

    // 1. Check if we are in a valid state
    if (!selectedSession || selectedSession.isFinished) {
        showBottomUpNotification("⚠️ امکان لغو انتخاب در جلسه خاتمه یافته وجود ندارد.");
        return;
    }

    // --- Assessment Mode Undo Logic ---
    if (isAssessmentModeActive) {
        notifyingMessaging.showCustomConfirm(`آیا از لغو وضعیت نمره‌دهی «${student.identity.name}» مطمئن هستید؟ این دانش‌آموز به لیست انتظار بازمی‌گردد.`, () => {
            const categoryId = state.selectedCategory.id;
            const poolData = state.assessmentPools[categoryId];

            if (poolData) {
                // Simply remove them from this list; refreshAssessmentPool will naturally 
                // include them again on the next click because their score didn't increase.
                poolData.pickedCandidatesThisSession = poolData.pickedCandidatesThisSession.filter(id => id !== student.identity.studentId);
            }

            // 3. Reset UI state
            state.setManualSelection(null);
            ui.renderStudentStatsList();
            ui.displayWinner(); // Clears the display because there is no history entry to show.

            saveData();
            showBottomUpNotification(`✅ «${student.identity.name}» به لیست انتظار نمره بازگشت.`);
        });
        return; // Stop here so we don't run the standard history undo logic.
    }

    // 2. Check if we are viewing the MOST RECENT winner.
    // We use winnerHistoryIndex to know if the user is browsing past winners.
    const history = selectedSession.winnerHistory;
    const isLastWinner = state.winnerHistoryIndex === history.length - 1;

    if (!isLastWinner || history.length === 0) {
        showBottomUpNotification("⚠️ فقط آخرین انتخاب قابل لغو است.");
        return;
    }

    // 3. Final check to be extra sure the student matches
    if (history[history.length - 1].winner.identity.studentId !== student.identity.studentId) {
        console.error("Undo mismatch!"); // Safety check for us
        return;
    }

    // --- Confirmation ---
    notifyingMessaging.showCustomConfirm(
        `آیا از حذف انتخاب «${student.identity.name}» برای «${categoryName}» مطمئن هستید؟ آمار این انتخاب بازگردانی خواهد شد.`,
        () => {
            const history = selectedSession.winnerHistory;

            // 1. Pop the last winner off the history stack
            const undoneEntry = history.pop();
            if (!undoneEntry) return; // Should never happen, but good to check

            const student = undoneEntry.winner;
            const categoryName = undoneEntry.categoryName;
            const studentId = student.identity.studentId;

            // 2. Decrement student's global stats
            student.statusCounters.totalSelections = Math.max(0, student.statusCounters.totalSelections - 1);
            if (student.categoryCounts[categoryName]) {
                student.categoryCounts[categoryName] = Math.max(0, student.categoryCounts[categoryName] - 1);
            }

            // 3. Decrement session-specific stats
            const record = selectedSession.studentRecords[studentId];
            if (record && record.selections[categoryName]) {
                record.selections[categoryName] = Math.max(0, record.selections[categoryName] - 1);
            }

            // --- Revert Qualitative Stats (History Based) ---
            if (undoneEntry.rating) {
                const ratingToRemove = undoneEntry.rating;

                // Decrement global counter
                if (student.qualitativeStats &&
                    student.qualitativeStats[categoryName] &&
                    student.qualitativeStats[categoryName][ratingToRemove] > 0) {
                    student.qualitativeStats[categoryName][ratingToRemove]--;
                }
            }
            // -----------------------------------------------------

            // 4. Find the *new* last winner for this category
            let newLastWinnerId = null;
            // We iterate backward through the *remaining* history
            for (let i = history.length - 1; i >= 0; i--) {
                if (history[i].categoryName === categoryName) {
                    newLastWinnerId = history[i].winner.identity.studentId;
                    break; // Found it
                }
            }

            if (newLastWinnerId) {
                selectedSession.lastWinnerByCategory[categoryName] = newLastWinnerId;
            } else {
                // No one else was selected for this category in the history
                delete selectedSession.lastWinnerByCategory[categoryName];
            }

            // --- Step 6: Refresh UI ---

            // 5. Update the history index to point to the new last item
            state.setWinnerHistoryIndex(history.length - 1);

            // 6. Re-render the stats table and winner display
            ui.renderStudentStatsList();
            ui.displayWinner(); // This will now show the new last winner (or nothing if history is empty)

            // 7. Save and notify
            saveData();
            showBottomUpNotification(`✅ انتخاب «${student.identity.name}» لغو شد.`);
        },
        { confirmText: 'بله', confirmClass: 'btn-warning' }
    );
}

// Generates or refreshes the assessmentCandidates pool based on minimum score counts
function refreshAssessmentPool(classroom, category) {
    const categoryId = category.id;
    // 1. Initialize state object if missing
    if (!state.assessmentPools[categoryId]) {
        state.assessmentPools[categoryId] = { assessmentCandidates: [], pickedCandidatesThisSession: [] };
    }

    const poolData = state.assessmentPools[categoryId];
    const activeStudents = state.getActiveItems(classroom.students);

    // 2. Filter students not yet scored this session
    const eligibleStudents = activeStudents.filter(s => !poolData.pickedCandidatesThisSession.includes(s.identity.studentId));

    if (eligibleStudents.length === 0) {
        poolData.assessmentCandidates = [];
        return [];
    }

    // 3. Find candidates with the minimum score count
    const scoreCounts = eligibleStudents.map(s => getTotalScoresForCategory(s, category.name));
    const minScores = Math.min(...scoreCounts);

    // 4. Update the state property so you can see it in the console
    poolData.assessmentCandidates = eligibleStudents
        .filter(s => getTotalScoresForCategory(s, category.name) === minScores)
        .map(s => s.identity.studentId);

    return poolData.assessmentCandidates;
}

export function pickAssessmentWinner(classroom, category) {
    // 1. Always refresh the pool to get the latest min-score candidates
    const pool = refreshAssessmentPool(classroom, category);

    if (pool.length === 0) {
        return null;
    }
    // 2. Random selection from the fresh pool
    const randomIndex = Math.floor(Math.random() * pool.length);
    const winnerId = pool[randomIndex];

    // 3. Mark as scored for this session
    state.markStudentAsPickedForAssessmentInSession(category.id, winnerId);

    return classroom.students.find(s => s.identity.studentId === winnerId);
}

export function toggleSelectionModes() {
    if (!state.selectedCategory) {
        showBottomUpNotification("⚠️ ابتدا یک دسته‌بندی انتخاب کنید.");
        return;
    }

    if (!state.selectedCategory.isGradedCategory) {
        showBottomUpNotification("⚠️ این دسته‌بندی نمره‌دار نیست.");
        return;
    }

    setIsAssessmentModeActive(!isAssessmentModeActive);

    state.setWinnerHistoryIndex(-1);
    state.setManualSelection(null);
    ui.displayWinner();
    ui.updateQuickGradeUIForCategory(state.selectedCategory);

    syncAssessmentModeUI();
    const msg = isAssessmentModeActive ? "حالت «نمره‌دهی» فعال شد ✅" : "حالت «انتخاب» فعال شد ✅";

    if (!ui.fromAssessmentToNormalSelection) {
        ui.clearWinnerDisplay();
        showBottomUpNotification(msg);
    } else {
        ui.clearWinnerDisplay();
        showBottomUpNotification("حالت انتخاب برای نمره‌دهی غیرفعال شد. دسته‌بندی انتخاب شده قابل نمره دهی نیست.⚠️", 4500);
        ui.setFromAssessmentToNormalSelection(false);

    }
}

//adds the styling of 
export function syncAssessmentModeUI() {

    if (ui.selectStudentBtnWrapper) {
        ui.selectStudentBtnWrapper.classList.toggle('assessment-mode-active', isAssessmentModeActive);

    }
}

// AI_COMMENT: Gets the effective dark mode value based on preference and OS
function getEffectiveDarkMode() {
    const preference = state.userSettings.darkModePreference || 'system';

    if (preference === 'light') {
        return false;
    }
    if (preference === 'dark') {
        return true;
    }
    // preference === 'system' - check OS preference
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

// AI_COMMENT: Applies or removes dark mode based on effective value
function applyDarkMode() {
    const enabled = getEffectiveDarkMode();
    if (enabled) {
        document.body.classList.add('dark-mode');
    } else {
        document.body.classList.remove('dark-mode');
    }
}

// Syncs the dark mode dropdown UI and applies the theme
export function syncDarkModeUI() {
    const darkModeSelect = document.getElementById('setting-darkmode-preference');
    if (darkModeSelect) {
        darkModeSelect.value = state.userSettings.darkModePreference || 'system';
        applyDarkMode();
    }
}

// Listens to OS theme changes when preference is 'system'
let systemThemeListener = null;

function watchSystemTheme() {
    // Remove existing listener if any
    if (systemThemeListener) {
        systemThemeListener.removeEventListener('change', systemThemeListener.callback);
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const callback = (e) => {
        if (state.userSettings.darkModePreference === 'system') {
            applyDarkMode();
        }
    };

    // Store callback for cleanup
    systemThemeListener = mediaQuery;
    systemThemeListener.callback = callback;
    mediaQuery.addEventListener('change', callback);
}