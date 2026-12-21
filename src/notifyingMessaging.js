// @ts-nocheck
/* ==========================================================================
   notifyingMessaging.js introduction
   --------------------------------------------------------------------------
   This JS file manages notification and user alerting logic
   ========================================================================== */


import * as state from "./state";
import { setActiveModal } from './state.js';

import {
    confirmModalCancelBtn, confirmModalConfirmBtn, confirmModalMessage, openModal, closeActiveModal,
    secureConfirmCode, secureConfirmConfirmBtn, secureConfirmInput,
    secureConfirmMessage, showPage, undoMessage, undoToast
} from "./ui";

import { settingsPage } from './ui.js'
import { calculateAutoLatenessMinutes, getClassLengthMinutes, normalizeDigitsToEnglish } from './classroomUtils.js';

export function showUndoToast(message) {

    clearTimeout(state.undoTimeout);

    if (!state.previousState) {
        state.setPreviousState(JSON.stringify(state.classrooms));
    }

    undoMessage.textContent = message;
    undoToast.classList.add('show');

    state.setUndoTimeout(setTimeout(() => {
        undoToast.classList.remove('show');
        state.setPreviousState(null);
    }, 5000));
}

/**
 * The main function for app's notifications. These notifications pop up from the button
 * of the screen.
 * @param {*} message the message the notification should display
 * @param {*} duration duration after which the notification hides
 * @returns null
 */
export function showBottomUpNotification(message, duration = 3000) {
    const notificationToast = document.getElementById('notification-toast');
    if (!notificationToast) return;

    notificationToast.textContent = message;
    notificationToast.classList.add('show');

    clearTimeout(state.notificationTimeout);
    state.setNotificationTimeout(setTimeout(() => {
        notificationToast.classList.remove('show');
    }, duration));
}

export function showCustomConfirm(message, onConfirm, options = {}) {
    const {
        confirmText = 'تایید',
        cancelText = 'لغو',
        confirmClass = 'btn-success',
        onCancel = () => { },
        isDelete = false,
        textarea = false,
        textareaValue = '',
        textareaPlaceholder = '',
        dropdown = false,
        dropdownOptions = [],
        dropdownLabel = '',
        dropdownSelected = '',
        disableConfirm = false,
        confirmWarning = ''
    } = options;

    // Determine the correct confirm action
    const confirmAction = isDelete
        ? () => showSecureConfirm(message, onConfirm)
        : onConfirm;

    // --- Set up the modal content ---
    let modalContent = message.replace(/\n/g, '<br>');

    // If dropdown is requested, add it
    if (dropdown) {
        let optionsHtml = dropdownOptions.map(opt =>
            `<option value="${opt.value}" ${opt.value === dropdownSelected ? 'selected' : ''}>${opt.label}</option>`
        ).join('');

        modalContent += `
            <div style="margin: 15px 0;">
                <label style="display: block; font-size: 14px; color: var(--color-text-muted); margin-bottom: 5px;">${dropdownLabel}</label>
                <select id="custom-confirm-dropdown" 
                        style="width: 100%; padding: 8px; border-radius: 4px; border: 1px solid var(--color-border); font-family: var(--font-family-main); font-size: 14px; background-color: var(--color-surface); color: var(--color-text-dark);">
                    ${optionsHtml}
                </select>
            </div>
        `;
    }

    // If textarea is requested, add it
    if (textarea) {
        modalContent += `
            <div style="margin: 15px 0;">
                <textarea id="custom-confirm-textarea" 
                          rows="5" 
                          style="width: 100%; padding: 8px; border-radius: 4px; border: 1px solid var(--color-border); font-family: var(--font-family-main); background-color: var(--color-surface); color: var(--color-text-dark);"
                          placeholder="${textareaPlaceholder}">${textareaValue}</textarea>
            </div>
        `;
    }

    confirmModalMessage.innerHTML = modalContent;
    confirmModalConfirmBtn.textContent = confirmText;
    confirmModalCancelBtn.textContent = cancelText;

    // Reset classes before adding the new one
    confirmModalConfirmBtn.className = 'modal-action-btn';
    confirmModalConfirmBtn.classList.add(confirmClass);
    confirmModalConfirmBtn.disabled = disableConfirm;

    // Get modal actions container
    const modalActions = confirmModalConfirmBtn.parentElement;

    // --- Handle warning text (remove existing and add new if needed) ---
    const existingWarning = document.querySelector('.confirm-warning-text');
    if (existingWarning) existingWarning.remove();

    if (confirmWarning) {
        const warningDiv = document.createElement('div');
        warningDiv.className = 'confirm-warning-text';
        warningDiv.style.marginTop = '15px';
        warningDiv.style.color = 'var(--color-strong-warning)';
        warningDiv.style.fontSize = '14px';
        warningDiv.style.textAlign = 'center';
        warningDiv.style.fontWeight = '500';
        warningDiv.textContent = `⚠️ ${confirmWarning}`;

        // Insert it after the modal actions
        modalActions.parentElement.insertBefore(warningDiv, modalActions.nextSibling);
    }

    // Set the appropriate callbacks
    state.setConfirmCallback(() => {
        // Collect values from dropdown and textarea
        let dropdownValue = null;
        if (dropdown) {
            const dropdownEl = document.getElementById('custom-confirm-dropdown');
            dropdownValue = dropdownEl ? dropdownEl.value : null;
        }

        let textValue = null;
        if (textarea) {
            const textareaEl = document.getElementById('custom-confirm-textarea');
            textValue = textareaEl ? textareaEl.value : '';
        }

        // Define the final action
        const finalAction = () => {
            if (typeof onConfirm === 'function') {
                onConfirm(textValue, dropdownValue);
            }
        };

        // If isDelete is true, wrap the action with secure confirm
        if (isDelete) {
            showSecureConfirm(message, finalAction);
        } else {
            finalAction();
        }
    });
    state.setCancelCallback(onCancel);

    confirmModalCancelBtn.style.display = onCancel === null ? 'none' : 'inline-block';
    modalActions.style.justifyContent = onCancel === null ? 'center' : 'space-between';

    openModal('custom-confirm-modal');

    // Focus the textarea if it exists
    if (textarea) {
        setTimeout(() => {
            const textareaEl = document.getElementById('custom-confirm-textarea');
            if (textareaEl) {
                textareaEl.focus();
                textareaEl.select();
            }
        }, 100);
    }
}

export function showSecureConfirm(message, onConfirm) {
    const randomCode = Math.floor(10000 + Math.random() * 90000).toString();
    secureConfirmMessage.textContent = message;
    secureConfirmCode.textContent = randomCode;
    //@ts-ignore

    secureConfirmInput.value = '';
    //@ts-ignore

    secureConfirmConfirmBtn.disabled = true;

    state.setSecureConfirmCallback(onConfirm);

    openModal('secure-confirm-modal');
    secureConfirmInput.focus();

    const validationHandler = () => {
        //@ts-ignore

        if (secureConfirmInput.value === randomCode) {
            //@ts-ignore

            secureConfirmConfirmBtn.disabled = false;
        } else {
            //@ts-ignore

            secureConfirmConfirmBtn.disabled = true;
        }
    };

    secureConfirmInput.addEventListener('input', validationHandler);

    return () => {
        secureConfirmInput.removeEventListener('input', validationHandler);
    };
}


/**
 * Shows a modal asking the teacher to choose attendance status for all past sessions.
 * Used when adding a new student to a class that already has completed sessions.
 * @param {Function} onConfirm - Callback receiving chosen status ('present', 'absent', or 'unknown')
 * @param {Function|null} onCancel - Optional callback if user cancels
 */
export function showPastAttendanceChoiceModal(onConfirm, onCancel = null) {
    const pastAttendanceModal = document.getElementById('past-attendance-modal');
    const confirmBtn = document.getElementById('past-attendance-confirm-btn');
    const cancelBtn = document.getElementById('past-attendance-cancel-btn');
    const select = document.getElementById('past-attendance-select');

    if (!pastAttendanceModal) {
        console.error("past-attendance-modal not found in DOM");
        return;
    }



    // Clean up and open modal
    confirmBtn.onclick = () => {
        const chosenStatus = select.value;
        if (typeof onConfirm === 'function') {
            onConfirm(chosenStatus);
        }
        closeModal(pastAttendanceModal);
        showPage('settings-page');

    };

    cancelBtn.onclick = () => {
        if (typeof onCancel === 'function') {
            onCancel();
        }
        closeModal(pastAttendanceModal);
        showPage('settings-page');
    };

    openModal('past-attendance-modal');
}

function closeModal(modal) {
    modal.classList.remove('modal-visible');
    setActiveModal(null);
    document.body.style.overflow = 'auto';
}

/**
 * Shows a modal for settling student warnings.
 * @param {Object} student - The student instance
 * @param {Array} warnings - Array of warning objects from getStudentWarnings()
 * @param {number} sessionNumber - Current session number
 * @param {Function} onSettled - Callback after settlement is complete
 */
export function showWarningHandlerModal(student, warnings, sessionNumber, onSettled) {
    // Build the warning list with checkboxes
    let warningsHtml = warnings.map((w, index) => `
        <div style="display: flex; align-items: center; gap: 10px; padding: 6px 0; border-bottom: 1px solid var(--color-border);">
            <input type="checkbox" id="settle-warning-${index}" checked data-warning-type="${w.type}">
            <label for="settle-warning-${index}" style="cursor: pointer; font-size: 14px; flex: 1;">⚠️ ${w.message}</label>
        </div>
    `).join('');

    // Create modal overlay
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay modal-visible';
    overlay.style.display = 'flex';

    // Create modal content
    const modalContent = document.createElement('div');
    modalContent.className = 'modal-content';
    modalContent.style.maxWidth = '500px';
    modalContent.style.position = 'relative';

    // Close button (X)
    const closeBtn = document.createElement('button');
    closeBtn.style.position = 'absolute';
    closeBtn.style.top = '5px';
    closeBtn.style.left = '15px';
    closeBtn.style.fontSize = '28px';
    closeBtn.style.background = 'none';
    closeBtn.style.border = 'none';
    closeBtn.style.cursor = 'pointer';
    closeBtn.style.color = 'var(--color-text-muted)';
    closeBtn.style.padding = '0 8px';
    closeBtn.style.zIndex = '10';
    closeBtn.textContent = '×';
    closeBtn.title = 'بستن';
    modalContent.appendChild(closeBtn);

    // Header
    const headerP = document.createElement('p');
    headerP.style.fontSize = '14px';
    headerP.style.color = 'var(--color-text-muted)';
    headerP.style.marginBottom = '10px';
    headerP.style.marginTop = '10px';
    headerP.textContent = `هشدارهای زیر برای دانش‌آموز «${student.identity.name}» ثبت شده است. لطفاً اقدام مورد نظر را انتخاب کنید:`;
    modalContent.appendChild(headerP);

    // Warnings container
    const warningsDiv = document.createElement('div');
    warningsDiv.style.backgroundColor = 'var(--color-surface-secondary)';
    warningsDiv.style.borderRadius = '5px';
    warningsDiv.style.padding = '10px';
    warningsDiv.style.marginBottom = '15px';
    warningsDiv.innerHTML = warningsHtml;
    modalContent.appendChild(warningsDiv);

    // Note section
    const noteDiv = document.createElement('div');
    noteDiv.style.marginBottom = '15px';

    const label = document.createElement('label');
    label.style.display = 'block';
    label.style.fontSize = '14px';
    label.style.color = 'var(--color-text-muted)';
    label.style.marginBottom = '5px';
    label.textContent = 'یادداشت (اختیاری - قابل ویرایش):';
    noteDiv.appendChild(label);

    const textarea = document.createElement('textarea');
    textarea.id = 'settlement-note-textarea';
    textarea.rows = 4;
    textarea.style.width = '100%';
    textarea.style.padding = '8px';
    textarea.style.borderRadius = '4px';
    textarea.style.border = '1px solid var(--color-border)';
    textarea.style.fontFamily = 'var(--font-family-main)';
    textarea.style.backgroundColor = 'var(--color-surface)';
    textarea.style.color = 'var(--color-text-dark)';
    textarea.style.boxSizing = 'border-box';
    textarea.placeholder = 'یادداشت خود را وارد کنید...';
    noteDiv.appendChild(textarea);
    modalContent.appendChild(noteDiv);

    // Action buttons
    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'modal-actions';
    actionsDiv.style.display = 'flex';
    actionsDiv.style.justifyContent = 'center';
    actionsDiv.style.gap = '10px';
    actionsDiv.style.flexWrap = 'wrap';

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'btn-secondary';
    cancelBtn.textContent = 'لغو';
    cancelBtn.style.minWidth = '100px';

    const ignoreBtn = document.createElement('button');
    ignoreBtn.className = 'btn-secondary';
    ignoreBtn.textContent = 'چشم‌پوشی';
    ignoreBtn.style.minWidth = '100px';
    ignoreBtn.style.backgroundColor = '#6c757d';

    const reportBtn = document.createElement('button');
    reportBtn.className = 'btn-warning';
    reportBtn.textContent = 'گزارش به مدیر';
    reportBtn.style.minWidth = '100px';

    actionsDiv.appendChild(cancelBtn);
    actionsDiv.appendChild(ignoreBtn);
    actionsDiv.appendChild(reportBtn);
    modalContent.appendChild(actionsDiv);

    overlay.appendChild(modalContent);
    document.body.appendChild(overlay);

    // --- Event Handlers ---

    // Close function
    const closeSettlementModal = () => {
        overlay.classList.remove('modal-visible');
        overlay.classList.add('modal-closing');
        setTimeout(() => {
            overlay.remove();
            document.body.style.overflow = 'auto';
            state.setActiveModal(null);
        }, 300);
    };

    // Helper to get selected warning types
    const getSelectedWarnings = () => {
        const selected = [];
        warnings.forEach((w, index) => {
            const checkbox = document.getElementById(`settle-warning-${index}`);
            if (checkbox && checkbox.checked) {
                selected.push(w.type);
            }
        });
        return selected;
    };

    // Helper to settle warnings
    const settleWarnings = (selectedWarnings, finalNote, action) => {
        if (!student.settledWarnings) {
            student.settledWarnings = {};
        }
        if (!student.settledWarnings[sessionNumber]) {
            student.settledWarnings[sessionNumber] = {};
        }

        selectedWarnings.forEach(type => {
            student.settledWarnings[sessionNumber][type] = {
                action: action,
                note: finalNote || ''
            };
        });

        // Build note content
        const dateStr = new Date().toLocaleDateString('fa-IR');

        let noteContent;
        if (action === 'reported') {
            // For reported warnings: just the warning messages, no extra headers
            const warningLines = selectedWarnings.map(type => {
                const warningObj = warnings.find(w => w.type === type);
                const messageParts = warningObj ? warningObj.message.split('(آستانه:') : [type];
                return messageParts[0].trim();
            }).join('\n');

            noteContent = `[گزارش به مدیریت] تاریخ: ${dateStr}\n${warningLines}`;
        } else {
            // For ignored warnings: include the teacher's note and a list
            const settledWarningDetails = selectedWarnings.map(type => {
                const warningObj = warnings.find(w => w.type === type);
                const messageParts = warningObj ? warningObj.message.split('(آستانه:') : [type];
                return `- ${messageParts[0].trim()}`;
            }).join('\n');

            noteContent = `[تسویه هشدار - چشم‌پوشی] تاریخ: ${dateStr}\n${finalNote ? finalNote + '\n' : ''}موارد زیر پیگیری شد:\n${settledWarningDetails}`;
        }
        student.addNote(noteContent, { type: 'fromSession', sessionNumber: sessionNumber });

        state.saveData();
    };

    // X button
    closeBtn.addEventListener('click', () => {
        closeSettlementModal();
        showBottomUpNotification('❌ تسویه هشدار لغو شد.');
    });

    // Cancel button
    cancelBtn.addEventListener('click', () => {
        closeSettlementModal();
        showBottomUpNotification('❌ تسویه هشدار لغو شد.');
    });

    // Ignore button (چشم‌پوشی)
    ignoreBtn.addEventListener('click', () => {
        const finalNote = textarea.value.trim();
        const selectedWarnings = getSelectedWarnings();

        if (selectedWarnings.length === 0) {
            showBottomUpNotification('⚠️ هیچ هشدار انتخاب نشده است.');
            return;
        }

        settleWarnings(selectedWarnings, finalNote, 'ignored');
        closeSettlementModal();
        if (typeof onSettled === 'function') {
            onSettled();
        }
        showBottomUpNotification(`✅ ${selectedWarnings.length} هشدار با چشم‌پوشی تسویه شد.`);
    });

    // Report button (گزارش به مدیریت)
    reportBtn.addEventListener('click', () => {
        const selectedWarnings = getSelectedWarnings();

        if (selectedWarnings.length === 0) {
            showBottomUpNotification('⚠️ هیچ هشدار انتخاب نشده است.');
            return;
        }

        // Build clean warning messages without threshold info
        const warningMessages = selectedWarnings.map(type => {
            const w = warnings.find(w => w.type === type);
            if (w) {
                // Remove the threshold part (آستانه: X)
                const cleanMessage = w.message.split('(آستانه:')[0].trim();
                return cleanMessage;
            }
            return type;
        }).join('\n');

        // Pre-fill the report message with clean warning details
        const preFilledMessage = `گزارش وضعیت دانش‌آموز «${student.identity.name}»:\n\n${warningMessages}`;

        // Close the settlement modal first
        closeSettlementModal();

        // Delay opening the report modal to ensure the settlement modal is fully closed
        setTimeout(() => {
            import('./adminReporting').then(module => {
                module.showReportModal(
                    student,
                    { sessionNumber: sessionNumber },
                    preFilledMessage,
                    (finalMessage, contact) => {
                        // This callback runs after the report is successfully sent and confirmed
                        const teacherNote = finalMessage || preFilledMessage;

                        // Settle warnings and save note
                        if (!student.settledWarnings) {
                            student.settledWarnings = {};
                        }
                        if (!student.settledWarnings[sessionNumber]) {
                            student.settledWarnings[sessionNumber] = {};
                        }

                        selectedWarnings.forEach(type => {
                            student.settledWarnings[sessionNumber][type] = {
                                action: 'reported',
                                note: teacherNote
                            };
                        });

                        const dateStr = new Date().toLocaleDateString('fa-IR');
                        const noteContent = `[گزارش به مدیریت] تاریخ: ${dateStr}\n${teacherNote}`;
                        student.addNote(noteContent, { type: 'fromSession', sessionNumber: sessionNumber });

                        state.saveData();

                        if (typeof onSettled === 'function') {
                            onSettled();
                        }
                        showBottomUpNotification(`✅ ${selectedWarnings.length} هشدار گزارش و تسویه شد.`);
                    }
                );
            }).catch(err => {
                console.error('Failed to load report modal:', err);
                showBottomUpNotification('❌ خطا در باز کردن پنجره گزارش.');
            });
        }, 350);
    });

    // Prevent body scroll
    document.body.style.overflow = 'hidden';
    state.setActiveModal('settlement-modal');
}

/**
 * Shows a confirmation dialog after a report is sent.
 * Asks the user if the report was successfully sent.
 * @param {Function} onConfirm - Callback when user confirms "بله"
 * @param {Function} onCancel - Callback when user confirms "خیر"
 */
export function showReportSentConfirmation(onConfirm, onCancel) {
    // Delay the confirmation to avoid UI glitch when returning from messaging app
    setTimeout(() => {
        showCustomConfirm(
            'آیا پیام با موفقیت ارسال شد؟\n\nدر صورت تأیید، گزارش در پروفایل دانش‌آموز ثبت خواهد شد.',
            () => {
                if (typeof onConfirm === 'function') {
                    onConfirm();
                }
            },
            {
                confirmText: 'بله',
                cancelText: 'خیر',
                confirmClass: 'btn-success',
                onCancel: () => {
                    if (typeof onCancel === 'function') {
                        onCancel();
                    }
                }
            }
        );
    }, 2000);
}

/**
 * Shared modal for recording, editing, or clearing student lateness.
 * Used by both automatic detection (Absentees Summary box) and manual submission (context menu).
 * @param {Object} params
 * @param {Object} params.student
 * @param {Object} params.session
 * @param {Object} params.classroom
 * @param {'auto'|'manual'} [params.source='manual']
 * @param {number|string|null} [params.displaySessionNumber=null]
 * @param {Function} [params.onRecordLate] - Called with (minutes, effectiveSource)
 * @param {Function} [params.onMarkPresentOnly] - Called in auto mode when teacher marks present without lateness
 * @param {Function} [params.onClearLate] - Called when teacher removes an existing lateness entry
 * @param {Function} [params.onCancel]
 */
export function showLatenessModal({
    student,
    session,
    classroom,
    source = 'manual',
    displaySessionNumber = null,
    onRecordLate = null,
    onMarkPresentOnly = null,
    onClearLate = null,
    onCancel = null
}) {
    const modal = document.getElementById('lateness-modal');
    if (!modal || !student || !session || !classroom) {
        console.error('lateness-modal or required parameters missing');
        return;
    }

    const titleEl = document.getElementById('lateness-modal-title');
    const messageEl = document.getElementById('lateness-modal-message');
    const refEl = document.getElementById('lateness-modal-ref');
    const inputEl = document.getElementById('lateness-minutes-input');
    const maxHintEl = document.getElementById('lateness-max-hint');
    const presetsEl = document.getElementById('lateness-presets');
    const errorEl = document.getElementById('lateness-error-msg');
    const cancelBtn = document.getElementById('lateness-cancel-btn');
    const clearBtn = document.getElementById('lateness-clear-btn');
    const presentOnlyBtn = document.getElementById('lateness-present-only-btn');
    const confirmBtn = document.getElementById('lateness-confirm-btn');

    const studentId = student.identity.studentId;
    const existingRecord = session.studentRecords?.[studentId];
    const existingLateness = (existingRecord?.attendance === 'late' && existingRecord?.lateness?.minutes > 0)
        ? existingRecord.lateness
        : null;

    const isAutoMode = source === 'auto';
    const isEditing = !isAutoMode && Boolean(existingLateness);
    const maxMinutes = getClassLengthMinutes(classroom);

    // Reset error state
    errorEl.textContent = '';
    errorEl.hidden = true;

    const sessionLabel = displaySessionNumber !== null && displaySessionNumber !== undefined
        ? `جلسه ${Number(displaySessionNumber).toLocaleString('fa-IR')}`
        : 'این جلسه';

    if (isAutoMode) {
        const autoCalc = calculateAutoLatenessMinutes(classroom, session);
        titleEl.textContent = 'تغییر وضعیت از غایب';
        messageEl.textContent = `وضعیت حضور «${student.identity.name}» از غایب تغییر می‌کند. در صورت تأخیر، مدت آن را تأیید یا اصلاح کنید:`;

        if (autoCalc.referenceTime) {
            const refTimeFa = autoCalc.referenceTime.replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
            if (autoCalc.minutes !== null) {
                refEl.textContent = `محاسبه‌شده بر اساس ساعت شروع کلاس (${refTimeFa})`;
            } else {
                refEl.textContent = `ساعت شروع کلاس: ${refTimeFa} (لطفاً در صورت نیاز دستی وارد کنید)`;
            }
            refEl.hidden = false;
        } else {
            refEl.textContent = '';
            refEl.hidden = true;
        }

        inputEl.value = autoCalc.minutes !== null ? String(autoCalc.minutes) : '';
        confirmBtn.textContent = 'ثبت تأخیر';
        presentOnlyBtn.hidden = false;
        clearBtn.hidden = true;
    } else if (isEditing) {
        titleEl.textContent = 'ویرایش تأخیر';
        messageEl.textContent = `مدت تأخیر «${student.identity.name}» در ${sessionLabel}:`;
        refEl.textContent = '';
        refEl.hidden = true;
        inputEl.value = String(existingLateness.minutes);
        confirmBtn.textContent = 'ذخیره تغییرات';
        presentOnlyBtn.hidden = true;
        clearBtn.hidden = false;
    } else {
        titleEl.textContent = 'ثبت تأخیر';
        messageEl.textContent = `مدت تأخیر «${student.identity.name}» در ${sessionLabel} را وارد کنید:`;
        refEl.textContent = '';
        refEl.hidden = true;
        inputEl.value = '';
        confirmBtn.textContent = 'ثبت تأخیر';
        presentOnlyBtn.hidden = true;
        clearBtn.hidden = true;
    }

    maxHintEl.textContent = `حداکثر ${maxMinutes.toLocaleString('fa-IR')} دقیقه`;

    // Render quick-preset chips within class length cap
    const defaultPresets = [5, 10, 15, 20, 30, 45];
    presetsEl.innerHTML = '';
    const availablePresets = defaultPresets.filter(m => m <= maxMinutes);

    const updateActivePreset = () => {
        const currentVal = Number(normalizeDigitsToEnglish(inputEl.value).trim());
        presetsEl.querySelectorAll('.lateness-preset-chip').forEach(chip => {
            chip.classList.toggle('active', Number(chip.dataset.minutes) === currentVal);
        });
    };

    availablePresets.forEach(mins => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'lateness-preset-chip';
        chip.dataset.minutes = String(mins);
        chip.textContent = `${mins.toLocaleString('fa-IR')} د`;
        chip.addEventListener('click', () => {
            inputEl.value = String(mins);
            errorEl.hidden = true;
            updateActivePreset();
        });
        presetsEl.appendChild(chip);
    });
    updateActivePreset();

    const showValidationError = (msg) => {
        errorEl.textContent = msg;
        errorEl.hidden = false;
        inputEl.focus();
    };

    const handleConfirm = () => {
        const normalized = normalizeDigitsToEnglish(inputEl.value).trim();
        if (!normalized || !/^\d+$/.test(normalized)) {
            showValidationError(`لطفاً عددی صحیح بین ۱ تا ${maxMinutes.toLocaleString('fa-IR')} دقیقه وارد کنید.`);
            return;
        }
        const parsed = Number(normalized);
        if (parsed < 1 || parsed > maxMinutes) {
            showValidationError(`مدت تأخیر باید بین ۱ تا ${maxMinutes.toLocaleString('fa-IR')} دقیقه باشد.`);
            return;
        }

        const effectiveSource = isEditing ? (existingLateness.source || 'manual') : source;
        closeActiveModal(() => {
            if (typeof onRecordLate === 'function') {
                onRecordLate(parsed, effectiveSource);
            }
        });
    };

    inputEl.oninput = () => {
        errorEl.hidden = true;
        updateActivePreset();
    };

    inputEl.onkeydown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleConfirm();
        }
    };

    confirmBtn.onclick = handleConfirm;

    presentOnlyBtn.onclick = () => {
        closeActiveModal(() => {
            if (typeof onMarkPresentOnly === 'function') {
                onMarkPresentOnly();
            }
        });
    };

    clearBtn.onclick = () => {
        closeActiveModal(() => {
            if (typeof onClearLate === 'function') {
                onClearLate();
            }
        });
    };

    cancelBtn.onclick = () => {
        closeActiveModal(() => {
            if (typeof onCancel === 'function') {
                onCancel();
            }
        });
    };

    openModal('lateness-modal');
    setTimeout(() => {
        inputEl.focus();
        inputEl.select();
    }, 100);
}