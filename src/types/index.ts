export type Division = 'elementary' | 'middle' | 'adult';

export type ThemeMode = 'default' | 'youth' | 'adult';

export type PracticeLocation = 'home' | 'studio';

export type QuestionTargetGroup = 'youth' | 'adult';

export type QuestionSection = 'youth_core' | 'adult_part_a' | 'adult_part_b';

export type ReportPeriod = 'all' | 'recent3m' | 'Q1' | 'Q2' | 'Q3' | 'Q4';

export type SyncStatus = 'supabase' | 'local' | 'fallback-error';

export type ActiveView = 'landing' | 'student-dashboard' | 'report' | 'teacher';

export type LandingFilter = 'all' | Division;

export type TeacherTab = 'students' | 'journals' | 'reports' | 'questions';

export type ModalState =
  | null
  | { type: 'pin-student'; studentId: string }
  | { type: 'pin-teacher' }
  | {
      type: 'journal-form';
      studentId: string;
      editingEntryId?: string | null;
      enteredBy: 'student' | 'teacher';
    }
  | { type: 'journal-detail'; entryId: string };

export interface NavSnapshot {
  auth: AuthState;
  activeView: ActiveView;
  activeStudentId: string | null;
  landingFilter: LandingFilter;
  teacherTab: TeacherTab;
  questionSection: QuestionSection;
  modal: ModalState;
}

export interface NavHistoryState extends NavSnapshot {
  __miNav: true;
}

export interface Student {
  id: string;
  name: string;
  division: Division;
  pin: string;
  instrument?: string;
  teacher?: string;
  bio?: string;
  createdAt: string;
}

export interface InsightQuestion {
  id: string;
  targetGroup: QuestionTargetGroup;
  section: QuestionSection;
  questionText: string;
  placeholder: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
}

export interface InsightAnswer {
  questionId: string;
  questionText: string;
  section: QuestionSection;
  answer: string;
}

export interface JournalPhoto {
  id: string;
  url: string;
  name?: string;
}

export interface JournalEntry {
  id: string;
  studentId: string;
  date: string; // YYYY-MM-DD (local)
  location: PracticeLocation;
  textbookProgress: string;
  songTitle?: string;
  practicePiece: string;
  practiceMinutes?: number | null;
  mediaUrl?: string;
  practicePoints: string[];
  goodPoint: string;
  improvePoint: string;
  selfScore: number; // 1..10
  insightAnswers: InsightAnswer[];
  moodTags: string[];
  closingNote: string;
  photos: JournalPhoto[];
  enteredBy: 'student' | 'teacher';
  createdAt: string;
  updatedAt: string;
}

export interface TeacherComment {
  id: string;
  studentId: string;
  // 기간별 총평: '2026-all' | '2026-Q1' | 'recent3m'
  // 일지별 답글: 'entry:<entryId>:<commentId>' (한 줄 = 코멘트 1개, 누적 저장)
  periodKey: string;
  comment: string;
  updatedAt: string;
}

export type AuthState =
  | { role: 'guest' }
  | { role: 'student'; studentId: string }
  | { role: 'teacher' };
