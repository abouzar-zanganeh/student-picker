import { describe, it, expect, vi } from 'vitest';
import JSZip from 'jszip';

vi.mock('../src/main.js', () => ({
    closeSideNav: vi.fn(),
    syncDarkModeUI: vi.fn()
}));

vi.mock('../src/ui.js', () => ({
    openModal: vi.fn(),
    closeActiveModal: vi.fn(),
    renderClassList: vi.fn(),
    showPage: vi.fn(),
    renderClassManagementStats: vi.fn()
}));

vi.mock('../src/notifyingMessaging.js', () => ({
    showBottomUpNotification: vi.fn(),
    showCustomConfirm: vi.fn()
}));

vi.mock('../src/state.js', () => ({
    classrooms: {},
    trashBin: [],
    userSettings: {},
    isDemoMode: false,
    getActiveItems: (items) => (Array.isArray(items) ? items.filter(item => !item.isDeleted) : []),
    saveData: vi.fn(),
    rehydrateData: vi.fn(),
    setTrashBin: vi.fn(),
    setUserSettings: vi.fn()
}));

import {
    CLASS_SHARE_TYPE,
    CLASS_SHARE_ZIP_ENTRY,
    buildSharedClassPayload,
    generateClassShareFileName,
    parseClassShareFileContent,
    getUniqueClassName,
    importSharedClasses
} from '../src/classSharing.js';
import { Classroom, Student } from '../src/models.js';

function createRichClassroom() {
    const cls = new Classroom({
        name: 'Basic 1',
        teacherName: 'Mr. Ahmadi',
        scheduleCode: 'code_secret_123',
        scheduleDays: [6, 1],
        scheduleStartTime: '14:00',
        scheduleEndTime: '15:30',
        lastReportedAdminId: 'admin_99'
    });
    cls.note = 'Private teacher note';
    cls.futurePlans = { 1: 'Secret plan' };

    const activeStudent = new Student({
        name: 'سارا محمدی',
        firstName: 'سارا',
        lastName: 'محمدی',
        studentId: 'id_private_1',
        branchName: 'Tehran',
        socialContact: '@sara',
        parentContact: '09120000000'
    });
    activeStudent.addScore('Reading', 95, 'Great job');
    activeStudent.addNote('Needs extra practice');
    activeStudent.addBehaviorEntry({ type: 'positive', points: 2, comment: 'Helpful' });
    activeStudent.statusCounters.totalSelections = 7;
    activeStudent.finalClassActivityScore = 19;

    const deletedStudent = new Student({
        name: 'علی رضایی',
        firstName: 'علی',
        lastName: 'رضایی'
    });
    deletedStudent.isDeleted = true;

    cls.addStudent(activeStudent);
    cls.addStudent(deletedStudent);

    const session = cls.startNewSession();
    session.setAttendance(activeStudent.identity.studentId, 'absent');
    session.note = 'Class was noisy';

    return cls;
}

describe('buildSharedClassPayload', () => {
    it('exports ONLY class name and active student names without records or sessions', () => {
        const mathClass = createRichClassroom();
        const deletedClass = new Classroom({ name: 'Old Class' });
        deletedClass.isDeleted = true;

        const source = {
            'Basic 1': mathClass,
            'Old Class': deletedClass
        };

        const payload = buildSharedClassPayload(['Basic 1', 'Old Class'], source);

        expect(payload.metadata.type).toBe(CLASS_SHARE_TYPE);
        expect(payload.data.trashBin).toBeUndefined();
        expect(payload.data.userSettings).toBeUndefined();
        expect(Object.keys(payload.data.classrooms)).toEqual(['Basic 1']);

        const sharedCls = payload.data.classrooms['Basic 1'];
        expect(Object.keys(sharedCls)).toEqual(['info', 'students']);
        expect(sharedCls.info).toEqual({ name: 'Basic 1' });
        expect(sharedCls.sessions).toBeUndefined();
        expect(sharedCls.note).toBeUndefined();
        expect(sharedCls.futurePlans).toBeUndefined();
        expect(sharedCls.categories).toBeUndefined();

        expect(sharedCls.students).toHaveLength(1);
        expect(sharedCls.students[0]).toEqual({
            identity: {
                name: 'سارا محمدی',
                firstName: 'سارا',
                lastName: 'محمدی'
            }
        });
    });
});

describe('generateClassShareFileName', () => {
    it('generates readable single-class and multi-class filenames', () => {
        const fixedDate = new Date('2026-05-10T09:30:00Z');
        const single = generateClassShareFileName(['Math 101: A'], fixedDate);
        expect(single.startsWith('SP_Share_Math_101_A_')).toBe(true);
        expect(single.endsWith('.txt')).toBe(true);

        const multi = generateClassShareFileName(['A', 'B', 'C'], fixedDate);
        expect(multi.startsWith('SP_Share_Selected-3_')).toBe(true);
        expect(multi.endsWith('.txt')).toBe(true);
    });
});

describe('parseClassShareFileContent', () => {
    it('parses a Base64-compressed class-share zip and strips extra injected fields', async () => {
        const rawPayload = {
            metadata: { type: CLASS_SHARE_TYPE, version: '2.0-b64-share', createdAt: new Date().toISOString() },
            data: {
                classrooms: {
                    'English 2': {
                        info: { name: 'English 2', teacherName: 'Should Strip' },
                        sessions: [{ sessionNumber: 1 }],
                        students: [
                            {
                                identity: {
                                    name: 'رضا کریمی',
                                    firstName: 'رضا',
                                    lastName: 'کریمی',
                                    contact: { parent: '09121111111' }
                                },
                                logs: { scores: { grammar: [{ value: 10 }] } }
                            }
                        ]
                    }
                }
            }
        };

        const zip = new JSZip();
        zip.file(CLASS_SHARE_ZIP_ENTRY, JSON.stringify(rawPayload));
        const base64 = await zip.generateAsync({ type: 'base64', compression: 'DEFLATE' });

        const result = await parseClassShareFileContent(base64);
        expect(result.ok).toBe(true);
        expect(Object.keys(result.classrooms)).toEqual(['English 2']);
        expect(result.classrooms['English 2']).toEqual({
            info: { name: 'English 2' },
            students: [
                {
                    identity: {
                        name: 'رضا کریمی',
                        firstName: 'رضا',
                        lastName: 'کریمی'
                    }
                }
            ]
        });
    });

    it('rejects a full backup file cleanly', async () => {
        const backupPayload = {
            metadata: { version: '2.0-b64', createdAt: new Date().toISOString() },
            data: { classrooms: { 'Math': { info: { name: 'Math' }, students: [] } } }
        };

        const zip = new JSZip();
        zip.file('backup.json', JSON.stringify(backupPayload));
        const base64 = await zip.generateAsync({ type: 'base64' });

        const result = await parseClassShareFileContent(base64);
        expect(result.ok).toBe(false);
        expect(result.reason).toBe('is-backup');
    });
});

describe('getUniqueClassName & importSharedClasses', () => {
    it('adds shared classes with unique names, fresh IDs, and zero history without overwriting existing classes', () => {
        const existing = {
            'Basic 1': new Classroom({ name: 'Basic 1', scheduleCode: 'existing_code' })
        };

        expect(getUniqueClassName('Basic 1', existing)).toBe('Basic 1 (اشتراکی)');
        expect(getUniqueClassName('New Class', existing)).toBe('New Class');

        const shared = {
            'Basic 1': {
                info: { name: 'Basic 1' },
                students: [
                    { identity: { name: 'نگار حسینی', firstName: 'نگار', lastName: 'حسینی' } }
                ]
            },
            'Physics': {
                info: { name: 'Physics' },
                students: [
                    { identity: { name: 'امیر امینی', firstName: 'امیر', lastName: 'امینی' } }
                ]
            }
        };

        const res = importSharedClasses(shared, ['Basic 1', 'Physics'], existing);
        expect(res.importedCount).toBe(2);
        expect(res.importedStudentCount).toBe(2);

        const importedBasic = existing['Basic 1 (اشتراکی)'];
        expect(importedBasic).toBeInstanceOf(Classroom);
        expect(importedBasic.sessions).toEqual([]);
        expect(importedBasic.info.scheduleCode).not.toBe('existing_code');
        expect(importedBasic.students[0]).toBeInstanceOf(Student);
        expect(importedBasic.students[0].identity.name).toBe('نگار حسینی');
        expect(importedBasic.students[0].logs.scores).toEqual({});
        expect(importedBasic.students[0].profile.notes).toEqual([]);
    });
});
