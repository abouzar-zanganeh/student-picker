// @ts-nocheck
/* ==========================================================================
   models.js introduction
   --------------------------------------------------------------------------
   This JS file defines core data models (Student, Classroom, Session, 
   Category) and their specific business logic.
   ========================================================================== */

export const DEFAULT_BEHAVIOR_SETTINGS = {
    defaultPositive: 1,
    defaultNegative: 1,
    impactTarget: 'average', // 'average' | 'final' | 'none' | 'category:<categoryId>'
    decimalPlaces: 2
};

export function clampScore(value, min = 0, max = 100) {
    if (!Number.isFinite(value)) return min;
    return Math.min(max, Math.max(min, value));
}

export function roundToDecimals(value, decimalPlaces = 2) {
    if (!Number.isFinite(value)) return 0;
    const places = Math.max(0, Math.min(6, Number.isInteger(decimalPlaces) ? decimalPlaces : 2));
    const factor = Math.pow(10, places);
    return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function formatDecimalNumber(value, decimalPlaces = 2) {
    if (!Number.isFinite(value)) return '0';
    const rounded = roundToDecimals(value, decimalPlaces);
    // Avoid "-0" and strip unnecessary trailing zeros
    const normalized = Object.is(rounded, -0) ? 0 : rounded;
    return normalized.toString();
}

export function normalizeBehaviorSettings(raw = null) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const parsedDecimals = Number(src.decimalPlaces);
    const decimalPlaces = Number.isInteger(parsedDecimals)
        ? Math.max(0, Math.min(6, parsedDecimals))
        : DEFAULT_BEHAVIOR_SETTINGS.decimalPlaces;

    const rawPos = Number(src.defaultPositive);
    const rawNeg = Number(src.defaultNegative);
    const defaultPositive = Number.isFinite(rawPos) && rawPos > 0
        ? roundToDecimals(rawPos, decimalPlaces)
        : DEFAULT_BEHAVIOR_SETTINGS.defaultPositive;
    const defaultNegative = Number.isFinite(rawNeg) && rawNeg > 0
        ? roundToDecimals(rawNeg, decimalPlaces)
        : DEFAULT_BEHAVIOR_SETTINGS.defaultNegative;

    const impactTarget = typeof src.impactTarget === 'string' && src.impactTarget.trim()
        ? src.impactTarget.trim()
        : DEFAULT_BEHAVIOR_SETTINGS.impactTarget;

    return {
        defaultPositive,
        defaultNegative,
        impactTarget,
        decimalPlaces
    };
}

export const EDUCATIONAL_SYSTEMS = {
    ili: {
        id: 'ili',
        label: 'کانون زبان ایران',
        // Centralized Age Groups definition
        ageGroups: {
            kids: [
                'Primer 1', 'Primer 2',
                'Step Up 1', 'Step Up 2', 'Step Up 3', 'Step Up 4',
                'Move Up 1', 'Move Up 2', 'Move Up 3', 'Move Up 4',
                'Jump Up 1', 'Jump Up 2', 'Jump Up 3', 'Jump Up 4'
            ],
            youngAdults: [
                'Start 1',
                'Run 1', 'Run 2', 'Run 3', 'Run 4',
                'Race 1', 'Race 2', 'Race 3',
                'Reach 1', 'Reach 2', 'Reach 3', 'Reach 4'
            ],
            adults: [
                'Basic 1', 'Basic 2', 'Basic 3',
                'Elementary 1', 'Elementary 2', 'Elementary 3',
                'Pre-intermediate 1', 'Pre-intermediate 2', 'Pre-intermediate 3',
                'Intermediate 1', 'Intermediate 2', 'Intermediate 3',
                'High-intermediate 1', 'High-intermediate 2', 'High-intermediate 3',
                'Advanced 1', 'Advanced 2', 'Advanced 3'
            ]
        },
        // We initialize levels as empty; it is populated dynamically below
        levels: []
    },

    school: {
        id: 'school',
        label: 'آموزش و پرورش',
        levels: [
            'کلاس اول', 'کلاس دوم', 'کلاس سوم',
            'کلاس چهارم', 'کلاس پنجم', 'کلاس ششم',
            'کلاس هفتم', 'کلاس هشتم', 'کلاس نهم',
            'کلاس دهم', 'کلاس یازدهم', 'کلاس دوازدهم'
        ]
    },
    custom: {
        id: 'custom',
        label: 'سایر / آزاد',
        levels: []
    }
};

// --- Dynamic Population of ILI Levels ---
// This ensures the UI gets a flat list while we maintain structure in 'ageGroups'
EDUCATIONAL_SYSTEMS.ili.levels = [
    ...EDUCATIONAL_SYSTEMS.ili.ageGroups.kids,
    ...EDUCATIONAL_SYSTEMS.ili.ageGroups.youngAdults,
    ...EDUCATIONAL_SYSTEMS.ili.ageGroups.adults
];

// --- Configuration for Default Categories ---
const SYSTEM_CATEGORY_DEFAULTS = {
    'ili': {
        // Fallback for ILI levels not defined below
        'default': [
            { name: 'عمومی', description: 'دسته‌بندی پیش‌فرض', isGraded: true, weight: 1 }
        ],
        // Specific overrides for levels
        'levels': {}
    }
};

// --- Apply Default Categories to Adult Levels ---
// Now referencing the centralized object directly
EDUCATIONAL_SYSTEMS.ili.ageGroups.adults.forEach(level => {
    SYSTEM_CATEGORY_DEFAULTS.ili.levels[level] = [
        { name: 'Listen-Speak', description: 'Listening and Speaking', isGraded: true, weight: 3 },
        { name: 'Reading', description: '', isGraded: true, weight: 2 },
        { name: 'Writing', description: '', isGraded: true, weight: 1 }
    ];
});

// --- Helper Function to generate categories ---
function generateDefaultCategories(systemId, levelId) {
    // 1. Check if the system exists in our config
    const systemConfig = SYSTEM_CATEGORY_DEFAULTS[systemId];
    if (!systemConfig) {
        // Fallback to the old hardcoded defaults if system is unknown (e.g. 'custom')
        return [
            new Category('عمومی', 'دسته‌بندی پیش‌فرض', true, 1)
        ];
    }

    // 2. Check for specific level overrides
    let configList = systemConfig.levels[levelId];

    // 3. If no level override, use the system default
    if (!configList) {
        configList = systemConfig.default;
    }

    // 4. Convert the config objects into Category instances
    return configList.map(conf => new Category(
        conf.name,
        conf.description || '',
        conf.isGraded || false,
        conf.weight || 1
    ));
}


export class Student {
    constructor(identityInfo) {
        this.identity = {
            name: identityInfo.name,

            firstName: identityInfo.firstName || null,
            lastName: identityInfo.lastName || null,

            studentId: identityInfo.studentId || `id_${new Date().getTime()}_${Math.random()}`,
            branchName: identityInfo.branchName || null,
            ageGroup: identityInfo.ageGroup || 'adult',
            level: identityInfo.level || null,
            contact: {
                social: identityInfo.socialContact || null,
                parent: identityInfo.parentContact || null,
            }
        };
        this.isDeleted = false;
        this.statusCounters = {
            totalSelections: 0,
            missedChances: 0,
            earlyLeaves: 0,
            outOfClassCount: 0,
        };

        this.settledWarnings = {}; // { sessionNumber: { warningType: { action, note } } }

        this.categoryCounts = {};
        this.categoryIssues = {};

        this.qualitativeStats = {}; // Stores qualitative feedback per category: { "Grammar": { effort: 0, good: 0, excellent: 0 } }

        this.logs = {
            parentContacts: [],
            scores: {},
            discipline: { entries: [] }, // stores positive and negative behavior entries
            sessionHistory: {},
        };
        this.profile = {
            notes: [],
            tags: [],
        };
        this.finalClassActivityScore = null;
        this.onboardingSession = null;
    }

    addScore(skill, value, comment) {
        if (value > 100 || value < 0) {
            console.log("نمره نباید از ۱۰۰ بیشتر و از صفر کمتر باشد");
            return;
        }
        const skillKey = skill.toLowerCase(); // Normalize the key to lowercase
        if (!this.logs.scores[skillKey]) {
            this.logs.scores[skillKey] = [];
        }
        // Still pass the original skill name to the Score object for display purposes
        const newScore = new Score(skill, value, comment);
        this.logs.scores[skillKey].push(newScore);
    }

    addNote(content, source = null) {
        const newNote = new Note(content, source);
        this.profile.notes.push(newNote);
    }

    ensureDisciplineLog() {
        if (!this.logs) {
            this.logs = { parentContacts: [], scores: {}, discipline: { entries: [] }, sessionHistory: {} };
        }
        if (!this.logs.discipline || typeof this.logs.discipline !== 'object') {
            this.logs.discipline = { entries: [] };
        }
        if (!Array.isArray(this.logs.discipline.entries)) {
            this.logs.discipline.entries = [];
        }
        return this.logs.discipline;
    }

    addBehaviorEntry({ type, points, comment = '', sessionNumber = null, source = 'profile' }) {
        const discipline = this.ensureDisciplineLog();
        const entry = new BehaviorEntry({ type, points, comment, sessionNumber, source });
        discipline.entries.push(entry);
        return entry;
    }

    updateBehaviorEntry(entryId, { type, points, comment }) {
        const discipline = this.ensureDisciplineLog();
        const entry = discipline.entries.find(e => e.id === entryId);
        if (!entry) return null;
        if (type === 'positive' || type === 'negative') {
            entry.type = type;
        }
        if (points !== undefined) {
            const parsedPoints = Number(points);
            if (Number.isFinite(parsedPoints) && parsedPoints > 0) {
                entry.points = parsedPoints;
            }
        }
        if (comment !== undefined) {
            entry.comment = String(comment).trim();
        }
        entry.updatedAt = new Date().toISOString();
        return entry;
    }

    getActiveBehaviorEntries() {
        const discipline = this.ensureDisciplineLog();
        return discipline.entries
            .filter(entry => entry && !entry.isDeleted)
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    }

    getBehaviorSummary(decimalPlaces = 2) {
        const entries = this.getActiveBehaviorEntries();
        let positiveCount = 0;
        let negativeCount = 0;
        let positiveSum = 0;
        let negativeSum = 0;

        entries.forEach(entry => {
            const pts = Number(entry.points);
            if (!Number.isFinite(pts) || pts <= 0) return;
            if (entry.type === 'positive') {
                positiveCount++;
                positiveSum += pts;
            } else if (entry.type === 'negative') {
                negativeCount++;
                negativeSum += pts;
            }
        });

        const roundedPosSum = roundToDecimals(positiveSum, decimalPlaces);
        const roundedNegSum = roundToDecimals(negativeSum, decimalPlaces);
        const netPoints = roundToDecimals(positiveSum - negativeSum, decimalPlaces);

        return {
            positiveCount,
            negativeCount,
            totalCount: positiveCount + negativeCount,
            positiveSum: roundedPosSum,
            negativeSum: roundedNegSum,
            netPoints
        };
    }

    getRawOverallAverageScore(categories = [], decimalPlaces = 1) {
        let totalWeightedScore = 0;
        let totalWeight = 0;
        let hasAnyScore = false;

        for (const skillKey in this.logs.scores) {
            const scores = this.logs.scores[skillKey].filter(s => !s.isDeleted);
            if (scores.length === 0) continue;

            hasAnyScore = true;

            const categoryMatch = categories.find(c => !c.isDeleted && c.name.toLowerCase() === skillKey);
            const weight = (categoryMatch && categoryMatch.isGradedCategory) ? (categoryMatch.weight || 1) : 0;

            if (weight === 0) continue;

            const categoryAvg = scores.reduce((sum, s) => sum + s.value, 0) / scores.length;
            totalWeightedScore += (categoryAvg * weight);
            totalWeight += weight;
        }

        if (!hasAnyScore || totalWeight === 0) {
            return null;
        }

        const average = totalWeightedScore / totalWeight;
        return roundToDecimals(average, Math.max(1, decimalPlaces));
    }

    getOverallAverageScore(categories = [], behaviorSettings = null) {
        const normalizedSettings = behaviorSettings ? normalizeBehaviorSettings(behaviorSettings) : null;
        const decimals = normalizedSettings ? Math.max(1, normalizedSettings.decimalPlaces) : 1;
        const target = normalizedSettings ? normalizedSettings.impactTarget : 'none';
        const targetCategoryId = target.startsWith('category:') ? target.slice('category:'.length) : null;
        const behaviorNet = normalizedSettings ? this.getBehaviorSummary(normalizedSettings.decimalPlaces).netPoints : 0;

        let totalWeightedScore = 0;
        let totalWeight = 0;
        let hasAnyScore = false;

        for (const skillKey in this.logs.scores) {
            const scores = this.logs.scores[skillKey].filter(s => !s.isDeleted);
            if (scores.length === 0) continue;

            hasAnyScore = true;

            // Find the weight for this skill from the provided categories list
            const categoryMatch = categories.find(c => c.name.toLowerCase() === skillKey);
            const weight = (categoryMatch && categoryMatch.isGradedCategory) ? (categoryMatch.weight || 1) : 0;

            // If the category is not graded (weight 0), we ignore it in this "Overall Average"
            if (weight === 0) continue;

            let categoryAvg = scores.reduce((sum, s) => sum + s.value, 0) / scores.length;
            if (targetCategoryId && categoryMatch && categoryMatch.id === targetCategoryId && !categoryMatch.isDeleted) {
                categoryAvg = clampScore(categoryAvg + behaviorNet, 0, 100);
            }
            totalWeightedScore += (categoryAvg * weight);
            totalWeight += weight;
        }

        if (!hasAnyScore || totalWeight === 0) {
            return null;
        }

        let average = totalWeightedScore / totalWeight;
        if (target === 'average' && normalizedSettings) {
            average = clampScore(average + behaviorNet, 0, 100);
            return roundToDecimals(average, decimals);
        }
        if (targetCategoryId && normalizedSettings) {
            return roundToDecimals(clampScore(average, 0, 100), decimals);
        }

        return Math.trunc(average * 10) / 10;
    }
}

export class BehaviorEntry {
    constructor({ type = 'positive', points = 1, comment = '', sessionNumber = null, source = 'profile' } = {}) {
        this.id = `beh_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        this.type = type === 'negative' ? 'negative' : 'positive';
        this.points = Number(points) > 0 ? Number(points) : 1;
        this.comment = String(comment || '').trim();
        this.sessionNumber = sessionNumber !== undefined ? sessionNumber : null;
        this.source = source || 'profile';
        this.timestamp = new Date().toISOString();
        this.updatedAt = null;
        this.isDeleted = false;
    }
}

export class Score {
    constructor(skill, value, comment = '') {
        this.id = `score_${new Date().getTime()}`;
        this.skill = skill;
        this.value = value;
        this.timestamp = new Date();
        this.comment = comment;
        this.isDeleted = false;
    }
}

export class Note {
    constructor(content, source = null) {
        this.id = `note_${new Date().getTime()}`;
        this.timestamp = new Date();
        this.content = content;
        this.isDeleted = false;
        this.source = source;
    }
}

export class Homework {
    constructor(status = 'notChecked', comment = '') {
        this.status = status; // 'notChecked', 'complete', 'incomplete', 'none'
        this.comment = comment;
        this.timestamp = new Date();
    }
}

export class Session {
    constructor(sessionNumber) {
        this.sessionNumber = sessionNumber;

        // startTime: The "Logical" date of the session. 
        // This is what appears in the UI and can be edited by the teacher 
        // (e.g., to record a past cancelled session).
        this.startTime = new Date();

        // createdAt: The "Audit" timestamp. 
        // This marks exactly when the record was created in the system 
        // and should generally remain immutable.
        this.createdAt = new Date();

        this.note = '';
        this.isDeleted = false;
        this.endTime = null;
        this.isFinished = false;
        this.isMakeup = false;
        this.isCancelled = false;
        this.studentRecords = {};
        this.lastWinnerByCategory = {};
        this.lastUsedCategoryId = null;
        this.lastSelectedWinnerId = null;
        this.winnerHistory = [];

    }

    end() {
        this.isFinished = true;
        this.endTime = new Date();
    }

    markAsMakeup() {
        this.isMakeup = !this.isMakeup;
    }

    initializeStudentRecord(studentId) {
        if (!this.studentRecords[studentId]) {
            this.studentRecords[studentId] = {
                attendance: 'present', // 'present', 'absent', 'late', 'leftEarly'
                homework: new Homework(),
                selections: {}, //The recording of how many times a student was selected in this session per category. for example: { "Vocabulary": 2, "Grammar": 1 }.
                hadIssue: false,
                wasOutOfClass: false,
                performanceRatings: {}, // Stores the rating for this session per category: { "Grammar": "good" }
                lateness: null, // { minutes: number, recordedAt: string, source: 'auto' | 'manual' }

            };
        }
    }

    setAttendance(studentId, status) {
        this.initializeStudentRecord(studentId);
        this.studentRecords[studentId].attendance = status;
    }

    setLateness(studentId, minutes, source = 'manual') {
        this.initializeStudentRecord(studentId);
        const normalizedMinutes = Math.round(Number(minutes));
        this.studentRecords[studentId].lateness = {
            minutes: normalizedMinutes,
            recordedAt: new Date().toISOString(),
            source
        };
        this.studentRecords[studentId].attendance = 'late';
    }

    clearLateness(studentId, nextStatus = 'present') {
        this.initializeStudentRecord(studentId);
        this.studentRecords[studentId].lateness = null;
        if (nextStatus) {
            this.studentRecords[studentId].attendance = nextStatus;
        }
    }

    setHomeworkStatus(studentId, status) {
        this.initializeStudentRecord(studentId);
        this.studentRecords[studentId].homework.status = status;
    }

    selectNextWinner(categoryName, studentList, allCategories) {
        // Step 0: Check if there are any students to select from.
        if (!studentList || studentList.length === 0) {
            console.log("هیچ دانش‌آموزی در کلاس برای انتخاب وجود ندارد.");
            return null;
        }

        // Avoid selecting the same student twice in a row for the same category.
        const lastWinnerId = this.lastWinnerByCategory[categoryName];
        let candidates = studentList.filter(s => s.identity.studentId !== lastWinnerId && !s.isDeleted);

        // If filtering leaves no one, it means all students were the last winner.
        // In this case, all students become candidates again.
        if (candidates.length === 0) {
            candidates = studentList;
        }

        // This should ideally not happen if presentStudents has members, but as a safeguard:
        if (candidates.length === 0) {
            return null;
        }

        // Helper to get the total selection count for a student in a given category.
        const getGlobalSelectionCount = (student, catName) => {
            return student.categoryCounts[catName] || 0;
        };

        // Step 1: Primary Filter - Find students with the minimum selections in the CURRENT category.
        const minSelectionCount = Math.min(...candidates.map(s => getGlobalSelectionCount(s, categoryName)));
        const primaryCandidates = candidates.filter(s => getGlobalSelectionCount(s, categoryName) === minSelectionCount);

        let winner;

        // If the primary filter gives a single, clear winner, select them.
        if (primaryCandidates.length === 1) {
            winner = primaryCandidates[0];
        } else if (primaryCandidates.length > 1) {
            // Step 2: First Tie-Breaker - Use the sum of selections in OTHER categories.
            const otherCategoryNames = allCategories
                .filter(c => !c.isDeleted && c.name !== categoryName)
                .map(c => c.name);

            const candidatesWithOtherCounts = primaryCandidates.map(student => {
                const otherCategoriesTotal = otherCategoryNames.reduce((total, catName) => {
                    return total + getGlobalSelectionCount(student, catName);
                }, 0);
                return { student, otherCategoriesTotal };
            });

            const minOtherCount = Math.min(...candidatesWithOtherCounts.map(c => c.otherCategoriesTotal));
            const secondaryCandidates = candidatesWithOtherCounts
                .filter(c => c.otherCategoriesTotal === minOtherCount)
                .map(c => c.student);

            // If the tie-breaker gives a single winner, select them.
            if (secondaryCandidates.length === 1) {
                winner = secondaryCandidates[0];
            } else {
                // Step 3: Final Tie-Breaker - Randomly select from the final tied group.
                winner = secondaryCandidates[Math.floor(Math.random() * secondaryCandidates.length)];
            }
        } else {
            // This is a fallback. If `primaryCandidates` is empty while `candidates` is not,
            // it indicates a logic issue. As a safeguard, we select randomly from the available candidates.
            winner = candidates[Math.floor(Math.random() * candidates.length)];
        }

        // --- Update Winner's Stats ---
        const winnerId = winner.identity.studentId;

        // Ensure a record for the session exists.
        this.initializeStudentRecord(winnerId);

        // Increment the session-specific selection count.
        const sessionSelectionCount = (this.studentRecords[winnerId].selections[categoryName] || 0) + 1;
        this.studentRecords[winnerId].selections[categoryName] = sessionSelectionCount;

        // Increment the student's global counters.
        winner.statusCounters.totalSelections++;
        winner.categoryCounts[categoryName] = (winner.categoryCounts[categoryName] || 0) + 1;

        // Record this winner to avoid immediate re-selection.
        this.lastWinnerByCategory[categoryName] = winnerId;

        return winner;
    }
}

export class Classroom {
    constructor(info) {
        this.info = {
            name: info.name || 'NotNamed',
            teacherName: info.teacherName || null,
            type: info.type || 'in-person',

            educationalSystem: info.educationalSystem || 'custom',

            term: info.term || null,
            scheduleText: info.scheduleText || null,
            level: info.level || null,
            creationDate: info.creationDate ? new Date(info.creationDate) : new Date(),

            // Scheduling Data
            scheduleCode: info.scheduleCode || `code_${new Date().getTime()}`,
            scheduleDays: info.scheduleDays || [], // 0=Sunday, 1=Monday, ..., 6=Saturday
            scheduleStartTime: info.scheduleStartTime || null,
            scheduleEndTime: info.scheduleEndTime || null,
            lastReportedAdminId: info.lastReportedAdminId || null,
            behaviorSettings: normalizeBehaviorSettings(info.behaviorSettings)
        };
        this.students = [];
        this.sessions = [];
        this.note = '';
        this.isDeleted = false;

        // --- UPDATED: Use dynamic generation based on System and Level ---
        this.categories = generateDefaultCategories(this.info.educationalSystem, this.info.level);

        this.futurePlans = {};
    }

    addStudent(studentInstance) {
        this.students.push(studentInstance);
    }

    startNewSession() {

        const maxSessionNumber = this.sessions.reduce((max, s) => Math.max(max, s.sessionNumber), 0);
        const sessionNumber = maxSessionNumber + 1;

        const newSession = new Session(sessionNumber);
        this.sessions.push(newSession);
        return newSession;
    }

    endSpecificSession(sessionNumber) {
        const sessionToEnd = this.getSession(sessionNumber);
        if (sessionToEnd && !sessionToEnd.isFinished) {
            sessionToEnd.end();
            return true;
        }
        return false;
    }

    getSession(sessionNumber) {
        return this.sessions.find(s => s.sessionNumber === sessionNumber);
    }

    markAsMakeup(sessionNumber) {
        const session = this.getSession(sessionNumber);
        if (session) {
            session.markAsMakeup();
        }
    }

    planForSession(sessionNumber, planText) {
        this.futurePlans[sessionNumber] = planText;
    }

    hasSessionToday() {
        const todayString = new Date().toDateString();
        return this.sessions.some(session =>
            !session.isDeleted && session.startTime.toDateString() === todayString);
    }

    selectNextWinner(category, session) {
        if (session) {
            // Pass the full list of categories and all students to the selection algorithm.
            return session.selectNextWinner(category, this.students, this.categories);
        }
        return null;
    }

    get liveSession() {
        for (let i = this.sessions.length - 1; i >= 0; i--) {
            if (!this.sessions[i].isFinished) {
                return this.sessions[i];
            }
        }
        return null;
    }

    getBehaviorSettings() {
        this.info.behaviorSettings = normalizeBehaviorSettings(this.info.behaviorSettings);
        return this.info.behaviorSettings;
    }

    getBehaviorTargetLabel() {
        const settings = this.getBehaviorSettings();
        const target = settings.impactTarget || 'average';
        if (target === 'average') return 'میانگین';
        if (target === 'final') return 'نمره نهایی';
        if (target === 'none') return 'هیچکدام (فقط ثبت)';
        if (target.startsWith('category:')) {
            const catId = target.slice('category:'.length);
            const cat = this.categories.find(c => c.id === catId && !c.isDeleted);
            if (cat) return cat.name;
        }
        return 'میانگین';
    }

    getEffectiveBehaviorTarget() {
        const settings = this.getBehaviorSettings();
        const target = settings.impactTarget || 'average';
        if (target === 'final' || target === 'none' || target === 'average') return target;
        if (target.startsWith('category:')) {
            const catId = target.slice('category:'.length);
            const cat = this.categories.find(c => c.id === catId && !c.isDeleted && c.isGradedCategory);
            if (cat) return target;
        }
        return 'average';
    }

    calculateFinalStudentScore(student, { applyBehavior = true } = {}) {
        const activeGradableCategories = this.categories.filter(c => c.isGradedCategory && !c.isDeleted);
        if (activeGradableCategories.length === 0) return null;

        const settings = this.getBehaviorSettings();
        const target = applyBehavior ? this.getEffectiveBehaviorTarget() : 'none';
        const targetCategoryId = target.startsWith('category:') ? target.slice('category:'.length) : null;
        const behaviorNet = applyBehavior ? student.getBehaviorSummary(settings.decimalPlaces).netPoints : 0;

        let totalWeightedScore = 0;
        let totalWeight = 0;

        for (const cat of activeGradableCategories) {
            const skillKey = cat.name.toLowerCase();
            const scores = student.logs.scores[skillKey]?.filter(s => !s.isDeleted) || [];

            // Strict Completion Check: If any gradable category has 0 scores, abort calculation.
            if (scores.length === 0) return null;

            let avg = scores.reduce((sum, s) => sum + s.value, 0) / scores.length;
            if (targetCategoryId && cat.id === targetCategoryId) {
                avg = clampScore(avg + behaviorNet, 0, 100);
            }
            totalWeightedScore += (avg * (cat.weight || 1));
            totalWeight += (cat.weight || 1);
        }

        if (totalWeight === 0) return null;
        let finalScore = totalWeightedScore / totalWeight;
        if (target === 'final') {
            finalScore = clampScore(finalScore + behaviorNet, 0, 100);
            return roundToDecimals(finalScore, Math.max(1, settings.decimalPlaces));
        }
        if (targetCategoryId) {
            return roundToDecimals(clampScore(finalScore, 0, 100), Math.max(1, settings.decimalPlaces));
        }
        return Math.trunc(finalScore * 10) / 10; // Keeping one decimal place
    }
}

export class Category {
    constructor(name, description = '', isGradedCategory = false, weight = 1) {
        this.id = `cat_${new Date().getTime()}_${Math.random()}`;
        this.name = name;
        this.description = description;
        this.isDeleted = false;
        this.isGradedCategory = isGradedCategory;
        this.weight = weight;
        this.isDeleted = false;
    }
}