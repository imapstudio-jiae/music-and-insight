import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_INSIGHT_QUESTIONS, getThemeForDivision } from '../constants/defaults';
import {
  createEntry,
  createStudent,
  deleteEntry,
  deleteStudent,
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
  Student,
  SyncStatus,
  TeacherComment,
  ThemeMode,
} from '../types';
import { generateId } from '../utils/idUtils';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface AppContextValue {
  students: Student[];
  entries: JournalEntry[];
  questions: InsightQuestion[];
  comments: TeacherComment[];
  syncStatus: SyncStatus;
  isLoading: boolean;
  auth: AuthState;
  activeView: ActiveView;
  activeStudentId: string | null;
  activeStudent: Student | null;
  themeMode: ThemeMode;
  toasts: ToastMessage[];

  showToast: (text: string, tone?: ToastMessage['tone']) => void;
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

  const [auth, setAuth] = useState<AuthState>({ role: 'guest' });
  const [activeView, setActiveView] = useState<ActiveView>('landing');
  const [activeStudentId, setActiveStudentId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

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
    setIsLoading(false);
  }, []);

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
    () => students.find((s) => s.id === activeStudentId) ?? null,
    [students, activeStudentId]
  );

  const themeMode: ThemeMode = useMemo(() => {
    if (activeView === 'student-dashboard' || activeView === 'report') {
      return getThemeForDivision(activeStudent?.division);
    }
    return 'default';
  }, [activeView, activeStudent]);

  const loginAsStudent = useCallback((studentId: string) => {
    setAuth({ role: 'student', studentId });
    setActiveStudentId(studentId);
    setActiveView('student-dashboard');
  }, []);

  const loginAsTeacher = useCallback(() => {
    setAuth({ role: 'teacher' });
    setActiveStudentId(null);
    setActiveView('teacher');
  }, []);

  const logout = useCallback(() => {
    setAuth({ role: 'guest' });
    setActiveStudentId(null);
    setActiveView('landing');
  }, []);

  const openStudentDashboard = useCallback((studentId: string) => {
    setActiveStudentId(studentId);
    setActiveView('student-dashboard');
  }, []);

  const openGrowthReport = useCallback((studentId: string) => {
    setActiveStudentId(studentId);
    setActiveView('report');
  }, []);

  const openTeacherDashboard = useCallback(() => {
    if (auth.role === 'teacher') {
      setActiveView('teacher');
    }
  }, [auth.role]);

  const goLanding = useCallback(() => {
    setActiveView('landing');
    setActiveStudentId(null);
    setAuth({ role: 'guest' });
  }, []);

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
      if (activeStudentId === studentId) {
        setActiveStudentId(null);
        setActiveView(auth.role === 'teacher' ? 'teacher' : 'landing');
      }
      showToast('수강생과 관련 일지가 삭제되었습니다.', 'info');
    },
    [activeStudentId, auth.role, showToast]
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
      showToast('선생님의 성장 코멘트가 저장되었습니다.');
    },
    [comments, showToast]
  );

  const value: AppContextValue = {
    students,
    entries,
    questions,
    comments,
    syncStatus,
    isLoading,
    auth,
    activeView,
    activeStudentId,
    activeStudent,
    themeMode,
    toasts,
    showToast,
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
    refreshData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

