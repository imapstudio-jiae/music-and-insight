import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { DEFAULT_INSIGHT_QUESTIONS, getThemeForDivision } from '../constants/defaults';
import {
  createEntry,
  createStudent,
  createTeacherComment,
  deleteEntry,
  deleteStudent,
  deleteTeacherComment,
  loadInitialSnapshot,
  saveAllQuestions,
  subscribeToRealtimeUpdates,
  updateEntry,
  updateStudent,
  upsertTeacherComment,
} from '../services/dataService';
import type {
  ActiveView,
  AuthState,
  InsightQuestion,
  JournalEntry,
  LandingFilter,
  ModalState,
  NavHistoryState,
  NavSnapshot,
  QuestionSection,
  Student,
  SyncStatus,
  TeacherComment,
  TeacherTab,
  ThemeMode,
} from '../types';
import { buildEntryCommentPeriodKey } from '../utils/commentUtils';
import { generateId } from '../utils/idUtils';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

const SESSION_STORAGE_KEY = 'imap_mi_auth_session_v1';

interface PersistedStudentSession {
  role: 'student';
  studentId: string;
}

function readPersistedStudentSession(): PersistedStudentSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedStudentSession>;
    if (parsed.role === 'student' && typeof parsed.studentId === 'string' && parsed.studentId.trim()) {
      return { role: 'student', studentId: parsed.studentId };
    }
    return null;
  } catch {
    return null;
  }
}

function writePersistedStudentSession(studentId: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (studentId) {
      window.localStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({ role: 'student', studentId })
      );
    } else {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage write errors
  }
}

function getSharedStudentIdFromLocation(): string | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('share');
  const trimmed = raw?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : null;
}

const INITIAL_SHARED_STUDENT_ID = getSharedStudentIdFromLocation();

const INITIAL_NAV: NavSnapshot = INITIAL_SHARED_STUDENT_ID
  ? {
      auth: { role: 'guest' },
      activeView: 'report',
      activeStudentId: INITIAL_SHARED_STUDENT_ID,
      landingFilter: 'all',
      teacherTab: 'students',
      questionSection: 'youth_core',
      modal: null,
    }
  : {
      auth: { role: 'guest' },
      activeView: 'landing',
      activeStudentId: null,
      landingFilter: 'all',
      teacherTab: 'students',
      questionSection: 'youth_core',
      modal: null,
    };

function isNavHistoryState(state: unknown): state is NavHistoryState {
  return Boolean(
    state &&
      typeof state === 'object' &&
      (state as Partial<NavHistoryState>).__miNav === true
  );
}

interface OpenJournalFormOptions {
  studentId: string;
  editingEntryId?: string | null;
  enteredBy: 'student' | 'teacher';
  replace?: boolean;
}

interface AppContextValue {
  students: Student[];
  entries: JournalEntry[];
  questions: InsightQuestion[];
  comments: TeacherComment[];
  syncStatus: SyncStatus;
  isLoading: boolean;
  isShareMode: boolean;
  sharedStudentId: string | null;
  auth: AuthState;
  activeView: ActiveView;
  activeStudentId: string | null;
  activeStudent: Student | null;
  landingFilter: LandingFilter;
  teacherTab: TeacherTab;
  questionSection: QuestionSection;
  modal: ModalState;
  themeMode: ThemeMode;
  toasts: ToastMessage[];

  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  setLandingFilter: (filter: LandingFilter) => void;
  setTeacherTab: (tab: TeacherTab) => void;
  setQuestionSection: (section: QuestionSection) => void;
  openPinStudent: (studentId: string) => void;
  openPinTeacher: () => void;
  openJournalDetail: (entryId: string) => void;
  openJournalForm: (options: OpenJournalFormOptions) => void;
  closeModal: () => void;
  goBack: () => void;
  loginAsStudent: (studentId: string) => void;
  loginAsTeacher: () => void;
  logout: () => void;
  openStudentDashboard: (studentId: string) => void;
  openGrowthReport: (studentId: string) => void;
  openTeacherDashboard: () => void;
  goLanding: () => void;

  addStudent: (input: Omit<Student, 'id' | 'createdAt'>) => Promise<Student>;
  editStudent: (student: Student) => Promise<void>;
  removeStudent: (studentId: string) => Promise<void>;

  addJournalEntry: (
    input: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<JournalEntry>;
  editJournalEntry: (entry: JournalEntry) => Promise<void>;
  removeJournalEntry: (entryId: string) => Promise<void>;

  updateQuestions: (nextQuestions: InsightQuestion[]) => Promise<void>;
  resetQuestionsToDefault: () => Promise<void>;

  saveTeacherComment: (studentId: string, periodKey: string, comment: string) => Promise<void>;
  addJournalComment: (entryId: string, studentId: string, comment: string) => Promise<void>;
  removeJournalComment: (commentId: string) => Promise<void>;
  refreshData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [students, setStudents] = useState<Student[]>([]);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [questions, setQuestions] = useState<InsightQuestion[]>(DEFAULT_INSIGHT_QUESTIONS);
  const [comments, setComments] = useState<TeacherComment[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [isLoading, setIsLoading] = useState(true);

  const sharedStudentId = INITIAL_SHARED_STUDENT_ID;
  const isShareMode = Boolean(sharedStudentId);

  const [nav, setNav] = useState<NavSnapshot>(INITIAL_NAV);
  const navRef = useRef<NavSnapshot>(INITIAL_NAV);
  const restoredSessionRef = useRef(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const applyNav = useCallback(
    (next: NavSnapshot, historyMode: 'push' | 'replace' | 'none' = 'push') => {
      const prevStr = JSON.stringify(navRef.current);
      const nextStr = JSON.stringify(next);
      if (prevStr === nextStr && historyMode !== 'replace') {
        return;
      }

      navRef.current = next;
      setNav(next);

      if (historyMode !== 'none' && typeof window !== 'undefined') {
        const payload: NavHistoryState = { __miNav: true, ...next };
        if (historyMode === 'replace') {
          window.history.replaceState(payload, '', window.location.href);
        } else {
          window.history.pushState(payload, '', window.location.href);
        }
      }
    },
    []
  );

  // Initialize browser history state & listen for smartphone/browser back (popstate)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (isShareMode) {
      const sharePayload: NavHistoryState = { __miNav: true, ...INITIAL_NAV };
      window.history.replaceState(sharePayload, '', window.location.href);
      return;
    }

    const currentState = window.history.state;
    if (isNavHistoryState(currentState)) {
      const restored: NavSnapshot = {
        auth: currentState.auth ?? INITIAL_NAV.auth,
        activeView: currentState.activeView ?? INITIAL_NAV.activeView,
        activeStudentId: currentState.activeStudentId ?? null,
        landingFilter: currentState.landingFilter ?? 'all',
        teacherTab: currentState.teacherTab ?? 'students',
        questionSection: currentState.questionSection ?? 'youth_core',
        modal: currentState.modal ?? null,
      };
      navRef.current = restored;
      setNav(restored);
    } else {
      const initialPayload: NavHistoryState = { __miNav: true, ...INITIAL_NAV };
      window.history.replaceState(initialPayload, '', window.location.href);
    }

    const handlePopState = (event: PopStateEvent) => {
      if (isNavHistoryState(event.state)) {
        const restored: NavSnapshot = {
          auth: event.state.auth ?? INITIAL_NAV.auth,
          activeView: event.state.activeView ?? INITIAL_NAV.activeView,
          activeStudentId: event.state.activeStudentId ?? null,
          landingFilter: event.state.landingFilter ?? 'all',
          teacherTab: event.state.teacherTab ?? 'students',
          questionSection: event.state.questionSection ?? 'youth_core',
          modal: event.state.modal ?? null,
        };
        navRef.current = restored;
        setNav(restored);
      } else {
        navRef.current = INITIAL_NAV;
        setNav(INITIAL_NAV);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isShareMode]);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const refreshData = useCallback(async () => {
    const snapshot = await loadInitialSnapshot();
    setStudents(snapshot.students);
    setEntries(snapshot.entries);
    setQuestions(snapshot.questions);
    setComments(snapshot.comments);
    setSyncStatus(snapshot.syncStatus);

    if (!isShareMode && !restoredSessionRef.current) {
      restoredSessionRef.current = true;
      const saved = readPersistedStudentSession();
      if (saved) {
        const exists = snapshot.students.some((s) => s.id === saved.studentId);
        if (exists) {
          applyNav(
            {
              ...INITIAL_NAV,
              auth: { role: 'student', studentId: saved.studentId },
              activeView: 'student-dashboard',
              activeStudentId: saved.studentId,
            },
            'replace'
          );
        } else {
          writePersistedStudentSession(null);
        }
      }
    }

    setIsLoading(false);
  }, [applyNav, isShareMode]);

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    void refreshData().then(() => {
      cleanup = subscribeToRealtimeUpdates(() => {
        void refreshData();
      });
    });
    return () => {
      cleanup?.();
    };
  }, [refreshData]);

  const activeStudent = useMemo(
    () => students.find((s) => s.id === nav.activeStudentId) ?? null,
    [students, nav.activeStudentId]
  );

  const themeMode: ThemeMode = useMemo(() => {
    if (nav.activeView === 'student-dashboard' || nav.activeView === 'report') {
      return getThemeForDivision(activeStudent?.division);
    }
    return 'default';
  }, [nav.activeView, activeStudent]);

  // --- History-backed Navigation Actions ---
  const setLandingFilter = useCallback(
    (landingFilter: LandingFilter) => {
      if (isShareMode) return;
      applyNav({ ...navRef.current, landingFilter }, 'push');
    },
    [applyNav, isShareMode]
  );

  const setTeacherTab = useCallback(
    (teacherTab: TeacherTab) => {
      if (isShareMode) return;
      applyNav({ ...navRef.current, teacherTab, modal: null }, 'push');
    },
    [applyNav, isShareMode]
  );

  const setQuestionSection = useCallback(
    (questionSection: QuestionSection) => {
      if (isShareMode) return;
      applyNav({ ...navRef.current, questionSection }, 'push');
    },
    [applyNav, isShareMode]
  );

  const openPinStudent = useCallback(
    (studentId: string) => {
      if (isShareMode) return;
      applyNav(
        { ...navRef.current, modal: { type: 'pin-student', studentId } },
        'push'
      );
    },
    [applyNav, isShareMode]
  );

  const openPinTeacher = useCallback(() => {
    if (isShareMode) return;
    applyNav({ ...navRef.current, modal: { type: 'pin-teacher' } }, 'push');
  }, [applyNav, isShareMode]);

  const openJournalDetail = useCallback(
    (entryId: string) => {
      if (isShareMode) return;
      applyNav(
        { ...navRef.current, modal: { type: 'journal-detail', entryId } },
        'push'
      );
    },
    [applyNav, isShareMode]
  );

  const openJournalForm = useCallback(
    ({ studentId, editingEntryId = null, enteredBy, replace = false }: OpenJournalFormOptions) => {
      if (isShareMode) return;
      applyNav(
        {
          ...navRef.current,
          modal: { type: 'journal-form', studentId, editingEntryId, enteredBy },
        },
        replace ? 'replace' : 'push'
      );
    },
    [applyNav, isShareMode]
  );

  const closeModal = useCallback(() => {
    if (!navRef.current.modal) return;
    if (
      typeof window !== 'undefined' &&
      isNavHistoryState(window.history.state) &&
      window.history.state.modal !== null
    ) {
      window.history.back();
    } else {
      applyNav({ ...navRef.current, modal: null }, 'replace');
    }
  }, [applyNav]);

  const goBack = useCallback(() => {
    if (isShareMode) return;
    if (navRef.current.activeView === 'landing' && navRef.current.modal === null) {
      return;
    }
    if (typeof window !== 'undefined') {
      window.history.back();
    }
  }, [isShareMode]);

  const loginAsStudent = useCallback(
    (studentId: string) => {
      if (isShareMode) return;
      writePersistedStudentSession(studentId);
      const hadPinModal = navRef.current.modal?.type === 'pin-student';
      applyNav(
        {
          ...navRef.current,
          auth: { role: 'student', studentId },
          activeStudentId: studentId,
          activeView: 'student-dashboard',
          modal: null,
        },
        hadPinModal ? 'replace' : 'push'
      );
    },
    [applyNav, isShareMode]
  );

  const loginAsTeacher = useCallback(() => {
    if (isShareMode) return;
    writePersistedStudentSession(null);
    const hadPinModal = navRef.current.modal?.type === 'pin-teacher';
    applyNav(
      {
        ...navRef.current,
        auth: { role: 'teacher' },
        activeStudentId: null,
        activeView: 'teacher',
        modal: null,
      },
      hadPinModal ? 'replace' : 'push'
    );
  }, [applyNav, isShareMode]);

  const logout = useCallback(() => {
    if (isShareMode) return;
    writePersistedStudentSession(null);
    applyNav({ ...INITIAL_NAV }, 'replace');
  }, [applyNav, isShareMode]);

  const openStudentDashboard = useCallback(
    (studentId: string) => {
      if (isShareMode) return;
      applyNav(
        {
          ...navRef.current,
          activeStudentId: studentId,
          activeView: 'student-dashboard',
          modal: null,
        },
        'push'
      );
    },
    [applyNav, isShareMode]
  );

  const openGrowthReport = useCallback(
    (studentId: string) => {
      if (isShareMode) return;
      applyNav(
        {
          ...navRef.current,
          activeStudentId: studentId,
          activeView: 'report',
          modal: null,
        },
        'push'
      );
    },
    [applyNav, isShareMode]
  );

  const openTeacherDashboard = useCallback(() => {
    if (isShareMode) return;
    if (navRef.current.auth.role === 'teacher') {
      applyNav(
        {
          ...navRef.current,
          activeStudentId: null,
          activeView: 'teacher',
          modal: null,
        },
        'push'
      );
    }
  }, [applyNav, isShareMode]);

  const goLanding = useCallback(() => {
    if (isShareMode) return;
    if (navRef.current.auth.role === 'student') {
      applyNav(
        {
          ...navRef.current,
          activeStudentId: navRef.current.auth.studentId,
          activeView: 'student-dashboard',
          modal: null,
        },
        'push'
      );
      return;
    }
    if (navRef.current.auth.role === 'teacher') {
      applyNav(
        {
          ...navRef.current,
          activeStudentId: null,
          activeView: 'teacher',
          modal: null,
        },
        'push'
      );
      return;
    }
    applyNav({ ...INITIAL_NAV }, 'push');
  }, [applyNav, isShareMode]);

  // --- Mutations ---
  const addStudent = useCallback(
    async (input: Omit<Student, 'id' | 'createdAt'>) => {
      const next: Student = {
        ...input,
        id: generateId('stu'),
        createdAt: new Date().toISOString(),
      };
      await createStudent(next);
      setStudents((prev) => [...prev, next]);
      showToast(`${next.name} 수강생이 등록되었습니다.`);
      return next;
    },
    [showToast]
  );

  const editStudent = useCallback(
    async (student: Student) => {
      await updateStudent(student);
      setStudents((prev) => prev.map((s) => (s.id === student.id ? student : s)));
      showToast(`${student.name} 수강생 정보가 수정되었습니다.`);
    },
    [showToast]
  );

  const removeStudent = useCallback(
    async (studentId: string) => {
      await deleteStudent(studentId);
      setStudents((prev) => prev.filter((s) => s.id !== studentId));
      setEntries((prev) => prev.filter((e) => e.studentId !== studentId));
      setComments((prev) => prev.filter((c) => c.studentId !== studentId));
      if (navRef.current.activeStudentId === studentId) {
        applyNav(
          {
            ...navRef.current,
            activeStudentId: null,
            activeView: navRef.current.auth.role === 'teacher' ? 'teacher' : 'landing',
            modal: null,
          },
          'replace'
        );
      }
      showToast('수강생과 관련 일지가 삭제되었습니다.', 'info');
    },
    [applyNav, showToast]
  );

  const addJournalEntry = useCallback(
    async (input: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const next: JournalEntry = {
        ...input,
        id: generateId('entry'),
        createdAt: now,
        updatedAt: now,
      };
      await createEntry(next);
      setEntries((prev) => [next, ...prev]);
      showToast('오늘의 연습 & 사유 일지가 저장되었습니다.');
      return next;
    },
    [showToast]
  );

  const editJournalEntry = useCallback(
    async (entry: JournalEntry) => {
      const updated: JournalEntry = { ...entry, updatedAt: new Date().toISOString() };
      await updateEntry(updated);
      setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
      showToast('일지 내용이 수정되었습니다.');
    },
    [showToast]
  );

  const removeJournalEntry = useCallback(
    async (entryId: string) => {
      await deleteEntry(entryId);
      setEntries((prev) => prev.filter((e) => e.id !== entryId));
      setComments((prev) =>
        prev.filter((c) => !c.periodKey.startsWith(`entry:${entryId}:`))
      );
      showToast('일지가 삭제되었습니다.', 'info');
    },
    [showToast]
  );

  const updateQuestions = useCallback(
    async (nextQuestions: InsightQuestion[]) => {
      await saveAllQuestions(nextQuestions);
      setQuestions(nextQuestions);
      showToast('질문 문항이 저장되었습니다.');
    },
    [showToast]
  );

  const resetQuestionsToDefault = useCallback(async () => {
    await saveAllQuestions(DEFAULT_INSIGHT_QUESTIONS);
    setQuestions(DEFAULT_INSIGHT_QUESTIONS);
    showToast('기본 질문 문항으로 초기화되었습니다.', 'info');
  }, [showToast]);

  const saveTeacherComment = useCallback(
    async (studentId: string, periodKey: string, commentText: string) => {
      const existing = comments.find(
        (c) => c.studentId === studentId && c.periodKey === periodKey
      );
      const next: TeacherComment = {
        id: existing?.id ?? generateId('cmt'),
        studentId,
        periodKey,
        comment: commentText,
        updatedAt: new Date().toISOString(),
      };
      await upsertTeacherComment(next);
      setComments((prev) => {
        const idx = prev.findIndex(
          (c) => c.studentId === studentId && c.periodKey === periodKey
        );
        if (idx >= 0) {
          return prev.map((c, i) => (i === idx ? next : c));
        }
        return [...prev, next];
      });
      showToast('선생님의 총평 코멘트가 저장되었습니다.');
    },
    [comments, showToast]
  );

  const addJournalComment = useCallback(
    async (entryId: string, studentId: string, commentText: string) => {
      const trimmed = commentText.trim();
      if (!trimmed) return;
      const commentId = generateId('cmt');
      const next: TeacherComment = {
        id: commentId,
        studentId,
        periodKey: buildEntryCommentPeriodKey(entryId, commentId),
        comment: trimmed,
        updatedAt: new Date().toISOString(),
      };
      await createTeacherComment(next);
      setComments((prev) => [...prev, next]);
      showToast('선생님 코멘트를 남겼습니다.');
    },
    [showToast]
  );

  const removeJournalComment = useCallback(
    async (commentId: string) => {
      await deleteTeacherComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      showToast('코멘트가 삭제되었습니다.', 'info');
    },
    [showToast]
  );

  const value: AppContextValue = {
    students,
    entries,
    questions,
    comments,
    syncStatus,
    isLoading,
    isShareMode,
    sharedStudentId,
    auth: nav.auth,
    activeView: nav.activeView,
    activeStudentId: nav.activeStudentId,
    activeStudent,
    landingFilter: nav.landingFilter,
    teacherTab: nav.teacherTab,
    questionSection: nav.questionSection,
    modal: nav.modal,
    themeMode,
    toasts,
    showToast,
    setLandingFilter,
    setTeacherTab,
    setQuestionSection,
    openPinStudent,
    openPinTeacher,
    openJournalDetail,
    openJournalForm,
    closeModal,
    goBack,
    loginAsStudent,
    loginAsTeacher,
    logout,
    openStudentDashboard,
    openGrowthReport,
    openTeacherDashboard,
    goLanding,
    addStudent,
    editStudent,
    removeStudent,
    addJournalEntry,
    editJournalEntry,
    removeJournalEntry,
    updateQuestions,
    resetQuestionsToDefault,
    saveTeacherComment,
    addJournalComment,
    removeJournalComment,
    refreshData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
