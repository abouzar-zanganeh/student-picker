// @ts-nocheck
import * as state from './state.js'
import { getActiveItems, currentClassroom, selectedSession } from './state.js';

export function getAbsentStudents() {

    const absentStudents = getActiveItems(currentClassroom.students).filter(student => {
        const record = selectedSession.studentRecords[student.identity.studentId];
        return record && record.attendance === 'absent';
    });

    return absentStudents;
}

export function getPresentStudents() {

    const presentStudents = getActiveItems(currentClassroom.students).filter(student => {
        const record = selectedSession.studentRecords[student.identity.studentId];
        return record && (record.attendance === 'present' || record.attendance === 'late');
    });

    return presentStudents;
}

export function getUnknownAttendanceStudents(session = selectedSession, classroom = currentClassroom) {
    if (!classroom || !session) return [];
    return getActiveItems(classroom.students).filter(student => {
        const record = session.studentRecords?.[student.identity.studentId];
        return !record || !record.attendance || record.attendance === 'unknown';
    });
}

/**
 * Converts Persian/Arabic numerals in a string to ASCII English digits.
 * @param {string|number} value
 * @returns {string}
 */
export function normalizeDigitsToEnglish(value) {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0))
        .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660));
}

/**
 * Parses a positive decimal number accepting Persian/Arabic/English digits
 * and either '.' or '٫' as decimal separator.
 * @param {string|number} rawValue
 * @returns {number|null}
 */
export function parseBehaviorPoints(rawValue) {
    if (rawValue === null || rawValue === undefined) return null;
    const normalized = normalizeDigitsToEnglish(rawValue)
        .replace(/[٫,]/g, '.')
        .trim();
    if (!normalized || !/^\d+(\.\d+)?$/.test(normalized)) return null;
    const num = Number(normalized);
    if (!Number.isFinite(num) || num <= 0) return null;
    return num;
}

/**
 * Builds preset point options centered around the classroom's default value.
 * @param {number} defaultValue
 * @param {number} decimalPlaces
 * @returns {number[]}
 */
export function buildBehaviorPresetValues(defaultValue = 1, decimalPlaces = 2) {
    const places = Math.max(0, Math.min(6, Number.isInteger(decimalPlaces) ? decimalPlaces : 2));
    const factor = Math.pow(10, places);
    const round = (v) => Math.round((v + Number.EPSILON) * factor) / factor;
    const base = Number.isFinite(defaultValue) && defaultValue > 0 ? round(defaultValue) : 1;

    const candidates = [
        base * 0.5,
        base,
        base * 1.5,
        base * 2,
        base * 3,
        base * 5
    ];

    const seen = new Set();
    const presets = [];
    for (const c of candidates) {
        if (places === 0 && !Number.isInteger(c)) continue;
        const r = round(c);
        if (r > 0 && !seen.has(r)) {
            seen.add(r);
            presets.push(r);
        }
    }

    if (!seen.has(base)) {
        presets.push(base);
    }

    return presets.sort((a, b) => a - b);
}

/**
 * Formats a concise Persian tooltip showing entry counts, point sums, and net score effect.
 * @param {{ positiveCount: number, negativeCount: number, positiveSum: number, negativeSum: number, netPoints: number }} summary
 * @param {string} [targetLabel]
 * @returns {string}
 */
export function formatBehaviorTooltip(summary, targetLabel = 'میانگین') {
    const netSign = summary.netPoints > 0 ? '+' : '';
    const lines = [
        `مثبت: ${summary.positiveCount} مورد (+${summary.positiveSum})`,
        `منفی: ${summary.negativeCount} مورد (-${summary.negativeSum})`,
        `خالص: ${netSign}${summary.netPoints}`
    ];
    if (targetLabel) {
        lines.push(`اعمال روی: ${targetLabel}`);
    }
    return lines.join('\n');
}

/**
 * Parses an "HH:MM" time string into minutes since midnight.
 * @param {string|null} timeStr
 * @returns {number|null}
 */
function parseTimeToMinutes(timeStr) {
    if (typeof timeStr !== 'string') return null;
    const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return null;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
    return hours * 60 + minutes;
}

/**
 * Returns the class length in minutes from schedule times, falling back to 90 minutes.
 * @param {Object} classroom
 * @returns {number}
 */
export function getClassLengthMinutes(classroom) {
    const startMins = parseTimeToMinutes(classroom?.info?.scheduleStartTime);
    const endMins = parseTimeToMinutes(classroom?.info?.scheduleEndTime);
    if (startMins !== null && endMins !== null && endMins > startMins) {
        return endMins - startMins;
    }
    return 90;
}

/**
 * Calculates auto-detected lateness minutes using classroom.info.scheduleStartTime.
 * Returns minutes: null whenever auto-detection is not applicable (missing start time,
 * finished/cancelled session, different calendar day, early arrival, or beyond class length).
 * @param {Object} classroom
 * @param {Object} session
 * @param {Date} [now]
 * @returns {{ minutes: number|null, maxMinutes: number, referenceTime: string|null }}
 */
export function calculateAutoLatenessMinutes(classroom, session, now = new Date()) {
    const maxMinutes = getClassLengthMinutes(classroom);
    const referenceTime = classroom?.info?.scheduleStartTime || null;
    const startMins = parseTimeToMinutes(referenceTime);

    if (startMins === null || !session || session.isFinished || session.isCancelled) {
        return { minutes: null, maxMinutes, referenceTime };
    }

    const sessionDate = session.startTime instanceof Date ? session.startTime : new Date(session.startTime);
    if (Number.isNaN(sessionDate.getTime()) || sessionDate.toDateString() !== now.toDateString()) {
        return { minutes: null, maxMinutes, referenceTime };
    }

    const scheduledStart = new Date(now);
    scheduledStart.setHours(Math.floor(startMins / 60), startMins % 60, 0, 0);

    const diffMinutes = Math.floor((now.getTime() - scheduledStart.getTime()) / 60000);
    if (diffMinutes < 1 || diffMinutes > maxMinutes) {
        return { minutes: null, maxMinutes, referenceTime };
    }

    return { minutes: diffMinutes, maxMinutes, referenceTime };
}

/**
 * Aggregates cumulative lateness records dynamically from non-deleted, non-cancelled sessions.
 * @param {Object} student
 * @param {Object} classroom
 * @param {Map<number, number>} [sessionDisplayNumberMap]
 * @returns {{ count: number, totalMinutes: number, entries: Array<{ sessionNumber: number, displayNumber?: number, minutes: number, source: string }> }}
 */
export function getStudentLatenessSummary(student, classroom, sessionDisplayNumberMap = null) {
    const empty = { count: 0, totalMinutes: 0, entries: [] };
    if (!student || !classroom || !Array.isArray(classroom.sessions)) return empty;

    const studentId = student.identity.studentId;
    const entries = [];

    classroom.sessions.forEach(session => {
        if (session.isDeleted || session.isCancelled) return;
        const record = session.studentRecords?.[studentId];
        const lateMinutes = record?.lateness?.minutes;
        if (!record || record.attendance !== 'late' || typeof lateMinutes !== 'number' || lateMinutes <= 0) {
            return;
        }
        const displayNumber = sessionDisplayNumberMap ? sessionDisplayNumberMap.get(session.sessionNumber) : undefined;
        if (sessionDisplayNumberMap && displayNumber === undefined) return;

        entries.push({
            sessionNumber: session.sessionNumber,
            displayNumber,
            minutes: lateMinutes,
            source: record.lateness.source || 'manual'
        });
    });

    entries.sort((a, b) => a.sessionNumber - b.sessionNumber);
    const totalMinutes = entries.reduce((sum, entry) => sum + entry.minutes, 0);

    return {
        count: entries.length,
        totalMinutes,
        entries
    };
}

/**
 * Calculates the count of sessions where a student has a specific homework status.
 * @param {Object} student - Student instance
 * @param {Object} classroom - Classroom containing sessions
 * @param {string} status - Homework status to count ('none', 'incomplete', or 'complete')
 * @returns {number} Count of sessions with matching status
 */
export function countHomeworkStatus(student, classroom, status) {
    if (!student || !classroom || !status) return 0;

    return classroom.sessions.reduce((count, session) => {
        if (session.isDeleted || session.isCancelled) return count;
        const record = session.studentRecords[student.identity.studentId];
        return count + (record && record.homework && record.homework.status === status ? 1 : 0);
    }, 0);
}



/**
 * Evaluates all warning conditions for a student and returns an array of active warnings.
 * @param {Object} student - Student instance
 * @param {Object} classroom - Classroom containing sessions
 * @param {Object} currentSession - The current session (for homework failure counting)
 * @returns {Array} Array of warning objects: { type, count, threshold, message }
 */
export function getStudentWarnings(student, classroom, currentSession) {
    const thresholds = state.userSettings.warningThresholds || {
        totalAbsences: 4,
        consecutiveAbsences: 2,
        homeworkFailures: 4
    };

    const warnings = [];
    const studentId = student.identity.studentId;

    // 1. Total absences (past sessions only - exclude current session)
    const pastSessions = classroom.sessions.filter(s =>
        !s.isDeleted && !s.isCancelled && s.sessionNumber !== currentSession?.sessionNumber
    );
    const totalAbsences = pastSessions.filter(s =>
        s.studentRecords[studentId]?.attendance === 'absent'
    ).length;
    if (totalAbsences >= thresholds.totalAbsences) {
        warnings.push({
            type: 'total_absences',
            count: totalAbsences,
            threshold: thresholds.totalAbsences,
            message: `غیبت کل: ${totalAbsences} جلسه (آستانه: ${thresholds.totalAbsences})`
        });
    }

    // 2. Consecutive absences (past sessions only)
    const sortedSessions = pastSessions
        .filter(s => s.studentRecords[studentId] !== undefined)
        .sort((a, b) => b.sessionNumber - a.sessionNumber);

    let consecutiveCount = 0;
    for (const session of sortedSessions) {
        if (session.studentRecords[studentId]?.attendance === 'absent') {
            consecutiveCount++;
            if (consecutiveCount >= thresholds.consecutiveAbsences) break;
        } else {
            break;
        }
    }
    if (consecutiveCount >= thresholds.consecutiveAbsences) {
        warnings.push({
            type: 'consecutive_absences',
            count: consecutiveCount,
            threshold: thresholds.consecutiveAbsences,
            message: `غیبت پیاپی: ${consecutiveCount} جلسه (آستانه: ${thresholds.consecutiveAbsences})`
        });
    }

    // 3. Homework failures (none or incomplete) - count current session + past sessions
    const allRelevantSessions = classroom.sessions.filter(s =>
        !s.isDeleted && !s.isCancelled
    );
    const homeworkFailures = allRelevantSessions.filter(s =>
        ['none', 'incomplete'].includes(s.studentRecords[studentId]?.homework?.status)
    ).length;
    if (homeworkFailures >= thresholds.homeworkFailures) {
        warnings.push({
            type: 'homework_failures',
            count: homeworkFailures,
            threshold: thresholds.homeworkFailures,
            message: `مشکل تکلیف: ${homeworkFailures} جلسه (آستانه: ${thresholds.homeworkFailures})`
        });
    }

    // Filter out warnings that have already been settled in this session
    const settled = getSettledWarningsForSession(student, currentSession?.sessionNumber);
    const settledTypes = Object.keys(settled);

    const filteredWarnings = warnings.filter(w => !settledTypes.includes(w.type));

    return filteredWarnings;
}


/**
 * Gets the settled warnings for a student in a specific session.
 * @param {Object} student - Student instance
 * @param {number} sessionNumber - The session number to check
 * @returns {Object} The settledWarnings object for that session, or empty object if none
 */
export function getSettledWarningsForSession(student, sessionNumber) {
    if (!student || !student.settledWarnings || !sessionNumber) {
        return {};
    }
    return student.settledWarnings[sessionNumber] || {};
}