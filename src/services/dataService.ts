import { DEFAULT_INSIGHT_QUESTIONS } from '../constants/defaults';
import { buildSeedComments, buildSeedEntries, buildSeedStudents } from '../constants/seedData';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  InsightQuestion,
  JournalEntry,
  JournalPhoto,
  Student,
  SyncStatus,
  TeacherComment,
} from '../types';
import { compressImageFile } from '../utils/imageUtils';
import { generateId } from '../utils/idUtils';

const STORAGE_KEYS = {
  students: 'imap_mi_students_v1',
  entries: 'imap_mi_entries_v1',
  questions: 'imap_mi_questions_v1',
  comments: 'imap_mi_comments_v1',
  initialized: 'imap_mi_initialized_v1',
} as const;

const STORAGE_BUCKET = 'journal-photos';

export interface AppDataSnapshot {
  students: Student[];
  entries: JournalEntry[];
  questions: InsightQuestion[];
  comments: TeacherComment[];
  syncStatus: SyncStatus;
}

function safeReadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteLocal<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    if (err instanceof DOMException && (err.name === 'QuotaExceededError' || err.code === 22)) {
      throw new Error(
        '로컬 브라우저 저장 공간이 가득 찼습니다. 첨부 사진 수를 줄이거나 Supabase 연동을 설정해 주세요.'
      );
    }
    throw err;
  }
}

function ensureLocalSeeded(): void {
  const alreadyInit = window.localStorage.getItem(STORAGE_KEYS.initialized);
  if (alreadyInit) return;

  safeWriteLocal(STORAGE_KEYS.students, buildSeedStudents());
  safeWriteLocal(STORAGE_KEYS.entries, buildSeedEntries());
  safeWriteLocal(STORAGE_KEYS.questions, DEFAULT_INSIGHT_QUESTIONS);
  safeWriteLocal(STORAGE_KEYS.comments, buildSeedComments());
  window.localStorage.setItem(STORAGE_KEYS.initialized, '1');
}

// --- Supabase Row Mappers ---
interface StudentRow {
  id: string;
  name: string;
  division: Student['division'];
  pin: string;
  instrument?: string | null;
  teacher?: string | null;
  bio?: string | null;
  created_at: string;
}

interface EntryRow {
  id: string;
  student_id: string;
  date: string;
  location: JournalEntry['location'];
  textbook_progress: string;
  song_title?: string | null;
  practice_piece: string;
  practice_minutes?: number | null;
  media_url?: string | null;
  practice_points: string[];
  good_point: string;
  improve_point: string;
  self_score: number;
  insight_answers: JournalEntry['insightAnswers'];
  mood_tags: string[];
  closing_note: string;
  photos: JournalEntry['photos'];
  entered_by: JournalEntry['enteredBy'];
  created_at: string;
  updated_at: string;
}

interface QuestionRow {
  id: string;
  target_group: InsightQuestion['targetGroup'];
  section: InsightQuestion['section'];
  question_text: string;
  placeholder: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

interface CommentRow {
  id: string;
  student_id: string;
  period_key: string;
  comment: string;
  updated_at: string;
}

function mapStudentFromRow(r: StudentRow): Student {
  return {
    id: r.id,
    name: r.name,
    division: r.division,
    pin: r.pin,
    instrument: r.instrument ?? '',
    teacher: r.teacher ?? '김지애',
    bio: r.bio ?? '',
    createdAt: r.created_at,
  };
}

function mapStudentToRow(s: Student): StudentRow {
  return {
    id: s.id,
    name: s.name,
    division: s.division,
    pin: s.pin,
    instrument: s.instrument?.trim() || null,
    teacher: s.teacher?.trim() || '김지애',
    bio: s.bio?.trim() || null,
    created_at: s.createdAt,
  };
}

function mapEntryFromRow(r: EntryRow): JournalEntry {
  return {
    id: r.id,
    studentId: r.student_id,
    date: r.date,
    location: r.location,
    textbookProgress: r.textbook_progress ?? '',
    songTitle: r.song_title ?? '',
    practicePiece: r.practice_piece ?? '',
    practiceMinutes: typeof r.practice_minutes === 'number' ? r.practice_minutes : null,
    mediaUrl: r.media_url ?? '',
    practicePoints: Array.isArray(r.practice_points) ? r.practice_points : [],
    goodPoint: r.good_point ?? '',
    improvePoint: r.improve_point ?? '',
    selfScore: Number(r.self_score) || 7,
    insightAnswers: Array.isArray(r.insight_answers) ? r.insight_answers : [],
    moodTags: Array.isArray(r.mood_tags) ? r.mood_tags : [],
    closingNote: r.closing_note ?? '',
    photos: Array.isArray(r.photos) ? r.photos : [],
    enteredBy: r.entered_by ?? 'student',
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapEntryToRow(e: JournalEntry): EntryRow {
  return {
    id: e.id,
    student_id: e.studentId,
    date: e.date,
    location: e.location,
    textbook_progress: e.textbookProgress,
    song_title: e.songTitle?.trim() || null,
    practice_piece: e.practicePiece,
    practice_minutes:
      typeof e.practiceMinutes === 'number' && e.practiceMinutes > 0
        ? e.practiceMinutes
        : null,
    media_url: e.mediaUrl?.trim() || null,
    practice_points: e.practicePoints,
    good_point: e.goodPoint,
    improve_point: e.improvePoint,
    self_score: e.selfScore,
    insight_answers: e.insightAnswers,
    mood_tags: e.moodTags,
    closing_note: e.closingNote,
    photos: e.photos,
    entered_by: e.enteredBy,
    created_at: e.createdAt,
    updated_at: e.updatedAt,
  };
}

function mapQuestionFromRow(r: QuestionRow): InsightQuestion {
  return {
    id: r.id,
    targetGroup: r.target_group,
    section: r.section,
    questionText: r.question_text,
    placeholder: r.placeholder ?? '',
    sortOrder: r.sort_order,
    isActive: Boolean(r.is_active),
    createdAt: r.created_at,
  };
}

function mapQuestionToRow(q: InsightQuestion): QuestionRow {
  return {
    id: q.id,
    target_group: q.targetGroup,
    section: q.section,
    question_text: q.questionText,
    placeholder: q.placeholder,
    sort_order: q.sortOrder,
    is_active: q.isActive,
    created_at: q.createdAt,
  };
}

function mapCommentFromRow(r: CommentRow): TeacherComment {
  return {
    id: r.id,
    studentId: r.student_id,
    periodKey: r.period_key,
    comment: r.comment,
    updatedAt: r.updated_at,
  };
}

function mapCommentToRow(c: TeacherComment): CommentRow {
  return {
    id: c.id,
    student_id: c.studentId,
    period_key: c.periodKey,
    comment: c.comment,
    updated_at: c.updatedAt,
  };
}

let activeMode: SyncStatus = isSupabaseConfigured ? 'supabase' : 'local';

export function getActiveSyncStatus(): SyncStatus {
  return activeMode;
}

export async function loadInitialSnapshot(): Promise<AppDataSnapshot> {
  if (!isSupabaseConfigured || !supabase) {
    ensureLocalSeeded();
    activeMode = 'local';
    return {
      students: safeReadLocal<Student[]>(STORAGE_KEYS.students, []),
      entries: safeReadLocal<JournalEntry[]>(STORAGE_KEYS.entries, []),
      questions: safeReadLocal<InsightQuestion[]>(STORAGE_KEYS.questions, DEFAULT_INSIGHT_QUESTIONS),
      comments: safeReadLocal<TeacherComment[]>(STORAGE_KEYS.comments, []),
      syncStatus: 'local',
    };
  }

  try {
    const [stuRes, entRes, qRes, cmtRes] = await Promise.all([
      supabase.from('students').select('*').order('created_at', { ascending: true }),
      supabase.from('journal_entries').select('*').order('date', { ascending: false }),
      supabase.from('insight_questions').select('*').order('sort_order', { ascending: true }),
      supabase.from('teacher_comments').select('*'),
    ]);

    if (stuRes.error || entRes.error || qRes.error || cmtRes.error) {
      throw stuRes.error || entRes.error || qRes.error || cmtRes.error;
    }

    let students = (stuRes.data as StudentRow[]).map(mapStudentFromRow);
    let entries = (entRes.data as EntryRow[]).map(mapEntryFromRow);
    let questions = (qRes.data as QuestionRow[]).map(mapQuestionFromRow);
    let comments = (cmtRes.data as CommentRow[]).map(mapCommentFromRow);

    // Seed initial defaults in Supabase if database is completely fresh
    if (questions.length === 0) {
      const seedQuestions = DEFAULT_INSIGHT_QUESTIONS;
      await supabase.from('insight_questions').upsert(seedQuestions.map(mapQuestionToRow));
      questions = seedQuestions;
    }
    if (students.length === 0) {
      const seedStudents = buildSeedStudents();
      const seedEntries = buildSeedEntries();
      const seedComments = buildSeedComments();
      await supabase.from('students').upsert(seedStudents.map(mapStudentToRow));
      await supabase.from('journal_entries').upsert(seedEntries.map(mapEntryToRow));
      await supabase.from('teacher_comments').upsert(seedComments.map(mapCommentToRow));
      students = seedStudents;
      entries = seedEntries;
      comments = seedComments;
    }

    activeMode = 'supabase';
    return { students, entries, questions, comments, syncStatus: 'supabase' };
  } catch (err) {
    console.warn('[Music & Insight] Supabase connection failed, switching to local fallback:', err);
    ensureLocalSeeded();
    activeMode = 'fallback-error';
    return {
      students: safeReadLocal<Student[]>(STORAGE_KEYS.students, []),
      entries: safeReadLocal<JournalEntry[]>(STORAGE_KEYS.entries, []),
      questions: safeReadLocal<InsightQuestion[]>(STORAGE_KEYS.questions, DEFAULT_INSIGHT_QUESTIONS),
      comments: safeReadLocal<TeacherComment[]>(STORAGE_KEYS.comments, []),
      syncStatus: 'fallback-error',
    };
  }
}

// --- Students ---
export async function createStudent(student: Student): Promise<Student> {
  if (activeMode === 'supabase' && supabase) {
    const { error } = await supabase.from('students').insert(mapStudentToRow(student));
    if (error) throw error;
    return student;
  }
  const current = safeReadLocal<Student[]>(STORAGE_KEYS.students, []);
  safeWriteLocal(STORAGE_KEYS.students, [...current, student]);
  return student;
}

export async function updateStudent(student: Student): Promise<Student> {
  if (activeMode === 'supabase' && supabase) {
    const { error } = await supabase
      .from('students')
      .update({
        name: student.name,
        division: student.division,
        pin: student.pin,
        instrument: student.instrument?.trim() || null,
        teacher: student.teacher?.trim() || '김지애',
        bio: student.bio?.trim() || null,
      })
      .eq('id', student.id);
    if (error) throw error;
    return student;
  }
  const current = safeReadLocal<Student[]>(STORAGE_KEYS.students, []);
  safeWriteLocal(
    STORAGE_KEYS.students,
    current.map((s) => (s.id === student.id ? student : s))
  );
  return student;
}

export async function deleteStudent(studentId: string): Promise<void> {
  if (activeMode === 'supabase' && supabase) {
    const { error } = await supabase.from('students').delete().eq('id', studentId);
    if (error) throw error;
    return;
  }
  const students = safeReadLocal<Student[]>(STORAGE_KEYS.students, []);
  const entries = safeReadLocal<JournalEntry[]>(STORAGE_KEYS.entries, []);
  const comments = safeReadLocal<TeacherComment[]>(STORAGE_KEYS.comments, []);
  safeWriteLocal(
    STORAGE_KEYS.students,
    students.filter((s) => s.id !== studentId)
  );
  safeWriteLocal(
    STORAGE_KEYS.entries,
    entries.filter((e) => e.studentId !== studentId)
  );
  safeWriteLocal(
    STORAGE_KEYS.comments,
    comments.filter((c) => c.studentId !== studentId)
  );
}

// --- Journal Entries ---
export async function createEntry(entry: JournalEntry): Promise<JournalEntry> {
  if (activeMode === 'supabase' && supabase) {
    const { error } = await supabase.from('journal_entries').insert(mapEntryToRow(entry));
    if (error) throw error;
    return entry;
  }
  const current = safeReadLocal<JournalEntry[]>(STORAGE_KEYS.entries, []);
  safeWriteLocal(STORAGE_KEYS.entries, [entry, ...current]);
  return entry;
}

export async function updateEntry(entry: JournalEntry): Promise<JournalEntry> {
  if (activeMode === 'supabase' && supabase) {
    const { error } = await supabase
      .from('journal_entries')
      .update(mapEntryToRow(entry))
      .eq('id', entry.id);
    if (error) throw error;
    return entry;
  }
  const current = safeReadLocal<JournalEntry[]>(STORAGE_KEYS.entries, []);
  safeWriteLocal(
    STORAGE_KEYS.entries,
    current.map((e) => (e.id === entry.id ? entry : e))
  );
  return entry;
}

export async function deleteEntry(entryId: string): Promise<void> {
  if (activeMode === 'supabase' && supabase) {
    const { error } = await supabase.from('journal_entries').delete().eq('id', entryId);
    if (error) throw error;
    // 일지에 달린 선생님 코멘트(period_key = entry:<entryId>:<commentId>)도 함께 정리
    const { error: cmtErr } = await supabase
      .from('teacher_comments')
      .delete()
      .like('period_key', `entry:${entryId}:%`);
    if (cmtErr) {
      console.warn('[Music & Insight] Failed to clean up entry comments:', cmtErr);
    }
    return;
  }
  const current = safeReadLocal<JournalEntry[]>(STORAGE_KEYS.entries, []);
  safeWriteLocal(
    STORAGE_KEYS.entries,
    current.filter((e) => e.id !== entryId)
  );
  const comments = safeReadLocal<TeacherComment[]>(STORAGE_KEYS.comments, []);
  safeWriteLocal(
    STORAGE_KEYS.comments,
    comments.filter((c) => !c.periodKey.startsWith(`entry:${entryId}:`))
  );
}

// --- Insight Questions ---
export async function saveAllQuestions(questions: InsightQuestion[]): Promise<InsightQuestion[]> {
  if (activeMode === 'supabase' && supabase) {
    // Upsert current questions and delete removed ones
    const { data: existingRows, error: readErr } = await supabase
      .from('insight_questions')
      .select('id');
    if (readErr) throw readErr;

    const nextIds = new Set(questions.map((q) => q.id));
    const toDelete = (existingRows ?? [])
      .map((r: { id: string }) => r.id)
      .filter((id) => !nextIds.has(id));

    if (toDelete.length > 0) {
      const { error: delErr } = await supabase.from('insight_questions').delete().in('id', toDelete);
      if (delErr) throw delErr;
    }

    if (questions.length > 0) {
      const { error: upErr } = await supabase
        .from('insight_questions')
        .upsert(questions.map(mapQuestionToRow));
      if (upErr) throw upErr;
    }
    return questions;
  }
  safeWriteLocal(STORAGE_KEYS.questions, questions);
  return questions;
}

// --- Teacher Comments ---
export async function upsertTeacherComment(comment: TeacherComment): Promise<TeacherComment> {
  if (activeMode === 'supabase' && supabase) {
    const { error } = await supabase
      .from('teacher_comments')
      .upsert(mapCommentToRow(comment), { onConflict: 'student_id,period_key' });
    if (error) throw error;
    return comment;
  }
  const current = safeReadLocal<TeacherComment[]>(STORAGE_KEYS.comments, []);
  const exists = current.some(
    (c) => c.studentId === comment.studentId && c.periodKey === comment.periodKey
  );
  const next = exists
    ? current.map((c) =>
        c.studentId === comment.studentId && c.periodKey === comment.periodKey ? comment : c
      )
    : [...current, comment];
  safeWriteLocal(STORAGE_KEYS.comments, next);
  return comment;
}

// --- Journal Entry Comments (일지별 선생님 코멘트) ---
export async function createTeacherComment(comment: TeacherComment): Promise<TeacherComment> {
  if (activeMode === 'supabase' && supabase) {
    const { error } = await supabase.from('teacher_comments').insert(mapCommentToRow(comment));
    if (error) throw error;
    return comment;
  }
  const current = safeReadLocal<TeacherComment[]>(STORAGE_KEYS.comments, []);
  safeWriteLocal(STORAGE_KEYS.comments, [...current, comment]);
  return comment;
}

export async function deleteTeacherComment(commentId: string): Promise<void> {
  if (activeMode === 'supabase' && supabase) {
    const { error } = await supabase.from('teacher_comments').delete().eq('id', commentId);
    if (error) throw error;
    return;
  }
  const current = safeReadLocal<TeacherComment[]>(STORAGE_KEYS.comments, []);
  safeWriteLocal(
    STORAGE_KEYS.comments,
    current.filter((c) => c.id !== commentId)
  );
}

// --- Photo Upload ---
export async function uploadJournalPhoto(file: File, studentId: string): Promise<JournalPhoto> {
  const { blob, dataUrl } = await compressImageFile(file);
  const photoId = generateId('photo');

  if (activeMode === 'supabase' && supabase) {
    try {
      const filePath = `${studentId}/${photoId}.jpg`;
      const { error: uploadErr } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(filePath, blob, { contentType: 'image/jpeg', upsert: false });

      if (uploadErr) throw uploadErr;

      const { data: urlData } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
      if (urlData?.publicUrl) {
        return { id: photoId, url: urlData.publicUrl, name: file.name };
      }
    } catch (err) {
      console.warn('[Music & Insight] Storage upload fallback to inline compressed image:', err);
    }
  }

  return { id: photoId, url: dataUrl, name: file.name };
}

// --- Realtime Subscription ---
export function subscribeToRealtimeUpdates(onSyncNeeded: () => void): () => void {
  if (activeMode === 'supabase' && supabase) {
    const channel = supabase
      .channel('music-insight-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'students' }, onSyncNeeded)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'journal_entries' }, onSyncNeeded)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'insight_questions' }, onSyncNeeded)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'teacher_comments' }, onSyncNeeded)
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }

  const handleStorage = (e: StorageEvent) => {
    if (e.key && e.key.startsWith('imap_mi_')) {
      onSyncNeeded();
    }
  };
  window.addEventListener('storage', handleStorage);
  return () => window.removeEventListener('storage', handleStorage);
}

