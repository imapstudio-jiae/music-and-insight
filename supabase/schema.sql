-- Music & Insight — 사유와 표현의 시간 (I-M-A-P 스튜디오)
-- Supabase PostgreSQL + Realtime + Storage 초기화 스크립트

-- 1. 수강생 테이블
CREATE TABLE IF NOT EXISTS public.students (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  division TEXT NOT NULL CHECK (division IN ('elementary', 'middle', 'adult')),
  pin TEXT NOT NULL DEFAULT '1234',
  instrument TEXT,
  teacher TEXT DEFAULT '김지애',
  bio TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.students ADD COLUMN IF NOT EXISTS instrument TEXT;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS teacher TEXT DEFAULT '김지애';
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS bio TEXT;

-- 2. 연습 & 사유 일지 테이블
CREATE TABLE IF NOT EXISTS public.journal_entries (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  location TEXT NOT NULL CHECK (location IN ('home', 'studio')),
  textbook_progress TEXT NOT NULL DEFAULT '',
  song_title TEXT,
  practice_piece TEXT NOT NULL DEFAULT '',
  practice_minutes INTEGER,
  media_url TEXT,
  practice_points JSONB NOT NULL DEFAULT '[]'::jsonb,
  good_point TEXT NOT NULL DEFAULT '',
  improve_point TEXT NOT NULL DEFAULT '',
  self_score INTEGER NOT NULL DEFAULT 7 CHECK (self_score >= 1 AND self_score <= 10),
  insight_answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  mood_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  closing_note TEXT NOT NULL DEFAULT '',
  photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  entered_by TEXT NOT NULL DEFAULT 'student' CHECK (entered_by IN ('student', 'teacher')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.journal_entries ADD COLUMN IF NOT EXISTS practice_minutes INTEGER;
ALTER TABLE public.journal_entries ADD COLUMN IF NOT EXISTS song_title TEXT;
ALTER TABLE public.journal_entries ADD COLUMN IF NOT EXISTS media_url TEXT;

CREATE INDEX IF NOT EXISTS idx_journal_entries_student_date
  ON public.journal_entries (student_id, date DESC);

CREATE INDEX IF NOT EXISTS idx_journal_entries_student_song
  ON public.journal_entries (student_id, song_title);

-- 3. 대상별 Insight 질문 문항 테이블 (선생님 관리 모드에서 편집 가능)
CREATE TABLE IF NOT EXISTS public.insight_questions (
  id TEXT PRIMARY KEY,
  target_group TEXT NOT NULL CHECK (target_group IN ('youth', 'adult')),
  section TEXT NOT NULL CHECK (section IN ('youth_core', 'adult_part_a', 'adult_part_b')),
  question_text TEXT NOT NULL,
  placeholder TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_insight_questions_group_order
  ON public.insight_questions (target_group, sort_order ASC);

-- 4. 성장 리포트 선생님 코멘트 테이블
--    period_key 규칙
--      · 기간별 총평: '2026-all' | '2026-Q1' | 'recent3m'   → 수강생·기간당 1건 (upsert)
--      · 일지별 답글: 'entry:<entryId>:<commentId>'         → 일지당 여러 건 누적 (insert)
--    아래 UNIQUE (student_id, period_key) 제약 덕분에 일지별 답글도 서로 충돌하지 않고 쌓입니다.
--    (별도 마이그레이션 없이 기존 테이블을 그대로 사용합니다.)
CREATE TABLE IF NOT EXISTS public.teacher_comments (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  period_key TEXT NOT NULL,
  comment TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, period_key)
);

-- 5. RLS (Row Level Security) 활성화 및 앱 클라이언트 접근 정책
-- PIN 기반 간편 출석/일지 구조이므로 익명 클라이언트(anon) 읽기/쓰기를 허용합니다.
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.insight_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anon all students" ON public.students;
CREATE POLICY "Allow anon all students" ON public.students FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anon all journal_entries" ON public.journal_entries;
CREATE POLICY "Allow anon all journal_entries" ON public.journal_entries FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anon all insight_questions" ON public.insight_questions;
CREATE POLICY "Allow anon all insight_questions" ON public.insight_questions FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anon all teacher_comments" ON public.teacher_comments;
CREATE POLICY "Allow anon all teacher_comments" ON public.teacher_comments FOR ALL USING (true) WITH CHECK (true);

-- 6. 실시간 동기화 (Realtime Publication)
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.students;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.journal_entries;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.insight_questions;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.teacher_comments;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 7. 사진 첨부용 Storage 버킷 ('journal-photos')
INSERT INTO storage.buckets (id, name, public)
VALUES ('journal-photos', 'journal-photos', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read journal photos" ON storage.objects;
CREATE POLICY "Public read journal photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'journal-photos');

DROP POLICY IF EXISTS "Public upload journal photos" ON storage.objects;
CREATE POLICY "Public upload journal photos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'journal-photos');

DROP POLICY IF EXISTS "Public delete journal photos" ON storage.objects;
CREATE POLICY "Public delete journal photos"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'journal-photos');

