import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Check,
  Home,
  Music2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  MOOD_TAGS,
  PRACTICE_POINT_TAGS,
} from '../../constants/defaults';
import { useApp } from '../../context/AppContext';
import { uploadJournalPhoto } from '../../services/dataService';
import type {
  InsightAnswer,
  InsightQuestion,
  JournalEntry,
  JournalPhoto,
  PracticeLocation,
  Student,
} from '../../types';
import { getTodayLocalISO } from '../../utils/dateUtils';
import { DivisionBadge } from '../common/DivisionBadge';

interface JournalFormModalProps {
  isOpen: boolean;
  student: Student;
  editingEntry: JournalEntry | null;
  enteredBy: 'student' | 'teacher';
  onClose: () => void;
}

export const JournalFormModal: React.FC<JournalFormModalProps> = ({
  isOpen,
  student,
  editingEntry,
  enteredBy,
  onClose,
}) => {
  const { questions, addJournalEntry, editJournalEntry, showToast } = useApp();

  const isAdult = student.division === 'adult';
  const targetGroup = isAdult ? 'adult' : 'youth';

  const [date, setDate] = useState(getTodayLocalISO());
  const [location, setLocation] = useState<PracticeLocation>(
    enteredBy === 'teacher' ? 'studio' : 'home'
  );
  const [textbookProgress, setTextbookProgress] = useState('');
  const [practicePiece, setPracticePiece] = useState('');

  // Block 1
  const [practicePoints, setPracticePoints] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState('');
  const [goodPoint, setGoodPoint] = useState('');
  const [improvePoint, setImprovePoint] = useState('');
  const [selfScore, setSelfScore] = useState<number>(8);

  // Block 2: answers mapped by questionId
  const [answersMap, setAnswersMap] = useState<Record<string, string>>({});

  // Block 3
  const [moodTags, setMoodTags] = useState<string[]>([]);
  const [closingNote, setClosingNote] = useState('');
  const [photos, setPhotos] = useState<JournalPhoto[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);

  const activeQuestions = useMemo(() => {
    const active = questions
      .filter((q) => q.targetGroup === targetGroup && q.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    if (!editingEntry) return active;

    // Preserve any historical answered questions that might have been deactivated/edited later
    const existingIds = new Set(active.map((q) => q.id));
    const preserved: InsightQuestion[] = editingEntry.insightAnswers
      .filter((ans) => ans.answer.trim().length > 0 && !existingIds.has(ans.questionId))
      .map((ans, idx) => ({
        id: ans.questionId,
        targetGroup,
        section: ans.section,
        questionText: ans.questionText,
        placeholder: '',
        sortOrder: 900 + idx,
        isActive: true,
        createdAt: editingEntry.createdAt,
      }));

    return [...active, ...preserved];
  }, [questions, targetGroup, editingEntry]);

  useEffect(() => {
    if (!isOpen) return;

    if (editingEntry) {
      setDate(editingEntry.date);
      setLocation(editingEntry.location);
      setTextbookProgress(editingEntry.textbookProgress);
      setPracticePiece(editingEntry.practicePiece);
      setPracticePoints(editingEntry.practicePoints);
      setGoodPoint(editingEntry.goodPoint);
      setImprovePoint(editingEntry.improvePoint);
      setSelfScore(editingEntry.selfScore);

      const map: Record<string, string> = {};
      for (const ans of editingEntry.insightAnswers) {
        map[ans.questionId] = ans.answer;
      }
      setAnswersMap(map);
      setMoodTags(editingEntry.moodTags);
      setClosingNote(editingEntry.closingNote);
      setPhotos(editingEntry.photos);
    } else {
      setDate(getTodayLocalISO());
      setLocation(enteredBy === 'teacher' ? 'studio' : 'home');
      setTextbookProgress('');
      setPracticePiece('');
      setPracticePoints([]);
      setCustomTagInput('');
      setGoodPoint('');
      setImprovePoint('');
      setSelfScore(8);
      setAnswersMap({});
      setMoodTags([]);
      setClosingNote('');
      setPhotos([]);
    }
  }, [isOpen, editingEntry, enteredBy]);

  if (!isOpen) return null;

  const togglePracticePoint = (tag: string) => {
    setPracticePoints((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleAddCustomPracticePoint = () => {
    const raw = customTagInput.trim();
    if (!raw) return;
    const formatted = raw.startsWith('#') ? raw : `#${raw}`;
    if (!practicePoints.includes(formatted)) {
      setPracticePoints((prev) => [...prev, formatted]);
    }
    setCustomTagInput('');
  };

  const toggleMoodTag = (tag: string) => {
    setMoodTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingPhoto(true);
    try {
      const uploaded: JournalPhoto[] = [];
      for (const file of Array.from(files)) {
        const photo = await uploadJournalPhoto(file, student.id);
        uploaded.push(photo);
      }
      setPhotos((prev) => [...prev, ...uploaded]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '이미지 업로드 중 오류가 발생했습니다.';
      showToast(msg, 'error');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!practicePiece.trim() && !textbookProgress.trim()) {
      showToast('교재 진도 또는 연습 곡/집중 부분을 입력해 주세요.', 'error');
      return;
    }

    const insightAnswers: InsightAnswer[] = activeQuestions.map((q) => ({
      questionId: q.id,
      questionText: q.questionText,
      section: q.section,
      answer: (answersMap[q.id] ?? '').trim(),
    }));

    setSaving(true);
    try {
      if (editingEntry) {
        await editJournalEntry({
          ...editingEntry,
          date,
          location,
          textbookProgress: textbookProgress.trim(),
          practicePiece: practicePiece.trim(),
          practicePoints,
          goodPoint: goodPoint.trim(),
          improvePoint: improvePoint.trim(),
          selfScore,
          insightAnswers,
          moodTags,
          closingNote: closingNote.trim(),
          photos,
        });
      } else {
        await addJournalEntry({
          studentId: student.id,
          date,
          location,
          textbookProgress: textbookProgress.trim(),
          practicePiece: practicePiece.trim(),
          practicePoints,
          goodPoint: goodPoint.trim(),
          improvePoint: improvePoint.trim(),
          selfScore,
          insightAnswers,
          moodTags,
          closingNote: closingNote.trim(),
          photos,
          enteredBy,
        });
      }
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '저장 중 오류가 발생했습니다.';
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const youthQuestions = activeQuestions.filter((q) => q.section === 'youth_core');
  const adultPartA = activeQuestions.filter((q) => q.section === 'adult_part_a');
  const adultPartB = activeQuestions.filter((q) => q.section === 'adult_part_b');

  // Combine preset + any custom added practice tags
  const allPracticePointChips = Array.from(
    new Set([...PRACTICE_POINT_TAGS, ...practicePoints])
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-2 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative my-auto w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl border border-[var(--border-color)] bg-white p-5 sm:p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold text-slate-900">
                {editingEntry ? '연습 & 사유 일지 수정' : '오늘의 연습 & 사유 일지 작성'}
              </span>
              <DivisionBadge division={student.division} />
              {enteredBy === 'teacher' && (
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                  선생님 대리 입력
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {student.name} ·{' '}
              {isAdult
                ? '성인부 맞춤형 사유 질문 (원하는 질문만 선택 작성 가능)'
                : '초등부·중등부 맞춤형 성장 질문'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-7">
          {/* 상단 기본 정보 (공통) */}
          <section className="space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">기본 정보</h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-bold text-slate-600 mb-1.5">
                  연습 날짜
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 sm:py-2.5 text-base sm:text-sm font-semibold text-slate-800 focus:bg-white focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-600 mb-1.5">
                  연습 장소
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setLocation('home')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-3 sm:py-2.5 text-sm font-bold transition ${
                      location === 'home'
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Home className="w-4 h-4" />
                    <span>🏠 집에서 연습</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLocation('studio')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-3 sm:py-2.5 text-sm font-bold transition ${
                      location === 'studio'
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Music2 className="w-4 h-4" />
                    <span>🎵 스튜디오 레슨</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-bold text-slate-600 mb-1.5">
                  교재 진도 (교재명·권수·페이지)
                </label>
                <input
                  type="text"
                  value={textbookProgress}
                  onChange={(e) => setTextbookProgress(e.target.value)}
                  placeholder="예: 즐거운 기타 1권 p.40~43"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 sm:py-2.5 text-base sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-600 mb-1.5">
                  연습 곡 / 집중 부분
                </label>
                <input
                  type="text"
                  value={practicePiece}
                  onChange={(e) => setPracticePiece(e.target.value)}
                  placeholder="예: 로망스 1~16마디"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 sm:py-2.5 text-base sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* 블록 1. 오늘의 연습 체크 & 자기 평가 */}
          <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-4 sm:p-5 space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">
              1. 오늘의 연습 체크 &amp; 자기 평가
            </h3>

            <div>
              <label className="block text-sm font-bold text-slate-600 mb-2">
                신경 쓴 연습 포인트 (다중 선택 + 직접 입력)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {allPracticePointChips.map((tag) => {
                  const selected = practicePoints.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => togglePracticePoint(tag)}
                      className={`inline-flex items-center gap-1 rounded-full px-3.5 py-2 sm:py-1.5 text-sm font-bold transition ${
                        selected
                          ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                          : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-400'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                      {tag}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2.5 flex gap-2">
                <input
                  type="text"
                  value={customTagInput}
                  onChange={(e) => setCustomTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomPracticePoint();
                    }
                  }}
                  placeholder="직접 입력 (예: 아르페지오균형)"
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-base sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddCustomPracticePoint}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-100 shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  추가
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-bold text-emerald-700 mb-1.5">
                  잘 된 점 한 줄
                </label>
                <input
                  type="text"
                  value={goodPoint}
                  onChange={(e) => setGoodPoint(e.target.value)}
                  placeholder="오늘 가장 뿌듯하거나 잘 풀린 점"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 sm:py-2.5 text-base sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-600 mb-1.5">
                  아쉬운 점 한 줄
                </label>
                <input
                  type="text"
                  value={improvePoint}
                  onChange={(e) => setImprovePoint(e.target.value)}
                  placeholder="조금 더 다듬고 싶은 부분"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 sm:py-2.5 text-base sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-bold text-slate-700">
                  오늘의 스스로 점수 (1점 ~ 10점)
                </label>
                <span className="text-base font-extrabold text-[var(--accent-primary)]">
                  {selfScore}점
                </span>
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                  const active = selfScore === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setSelfScore(num)}
                      className={`h-11 sm:h-10 rounded-xl text-base sm:text-sm font-extrabold transition ${
                        active
                          ? 'bg-[var(--accent-primary)] text-white shadow-sm scale-105'
                          : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-400'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 블록 2. 과정과 발견 (Insight 질문) — 대상별 자동 분기 */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-base font-extrabold text-slate-900">
                <Sparkles className="w-4 h-4 text-[var(--accent-secondary)]" />
                <span>2. 과정과 발견 (Insight 질문)</span>
              </h3>
              <span className="text-sm font-medium text-slate-500">
                {isAdult
                  ? 'Part A·B 중 오늘 마음에 닿는 질문만 선택해 작성하셔도 됩니다'
                  : '오늘 연습하며 발견한 나만의 이야기를 적어보세요'}
              </span>
            </div>

            {!isAdult ? (
              <div className="space-y-3">
                {youthQuestions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4"
                  >
                    <label className="block text-[15px] sm:text-sm font-bold text-slate-800 mb-2">
                      Q{idx + 1}. {q.questionText}
                    </label>
                    <textarea
                      rows={3}
                      value={answersMap[q.id] ?? ''}
                      onChange={(e) =>
                        setAnswersMap((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      placeholder={q.placeholder || '자유롭게 적어 보세요'}
                      className="w-full rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-base sm:text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-5">
                {/* Part A */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold uppercase tracking-wide text-slate-900">
                      Part A. 연주와 감각 회고
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      선택 작성 가능
                    </span>
                  </div>
                  {adultPartA.map((q, idx) => (
                    <div key={q.id} className="rounded-xl bg-white border border-slate-200 p-3.5">
                      <label className="block text-[15px] sm:text-sm font-bold text-slate-800 mb-2">
                        {idx + 1}. {q.questionText}
                      </label>
                      <textarea
                        rows={3}
                        value={answersMap[q.id] ?? ''}
                        onChange={(e) =>
                          setAnswersMap((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        placeholder={q.placeholder || '떠오르는 감각을 짧게 남겨보세요'}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-base sm:text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>

                {/* Part B */}
                <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold uppercase tracking-wide text-indigo-950">
                      Part B. 자기 발견과 일상 성찰
                    </span>
                    <span className="text-xs font-medium text-indigo-600">
                      선택 작성 가능
                    </span>
                  </div>
                  {adultPartB.map((q, idx) => (
                    <div key={q.id} className="rounded-xl bg-white border border-indigo-100 p-3.5">
                      <label className="block text-[15px] sm:text-sm font-bold text-slate-800 mb-2">
                        {adultPartA.length + idx + 1}. {q.questionText}
                      </label>
                      <textarea
                        rows={3}
                        value={answersMap[q.id] ?? ''}
                        onChange={(e) =>
                          setAnswersMap((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        placeholder={q.placeholder || '연습 전후 나의 변화를 기록해 보세요'}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-base sm:text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 블록 3. 연습 느낌 태그 & 마무리 기록 */}
          <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">
              3. 연습 느낌 태그 &amp; 마무리 기록
            </h3>

            <div>
              <label className="block text-sm font-bold text-slate-600 mb-2">
                오늘 연습의 느낌 &amp; 상태 태그 (다중 선택)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {MOOD_TAGS.map((tag) => {
                  const selected = moodTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleMoodTag(tag)}
                      className={`inline-flex items-center gap-1 rounded-full px-3.5 py-2 sm:py-1.5 text-sm font-bold transition ${
                        selected
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'bg-white border border-slate-200 text-slate-600 hover:border-indigo-300'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-600 mb-1.5">
                나에게 주는 칭찬 / 다음 다짐 한 줄
              </label>
              <input
                type="text"
                value={closingNote}
                onChange={(e) => setClosingNote(e.target.value)}
                placeholder="오늘의 나를 다독이는 한마디 또는 다음 연습 다짐"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 sm:py-2.5 text-base sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>

            {/* Photo Upload & Preview */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label className="text-sm font-bold text-slate-600">
                  사진 첨부 (악보 필기, 교재 메모, 연습 모습)
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 transition shrink-0">
                  <Camera className="w-4 h-4" />
                  <span>{uploadingPhoto ? '업로드 중...' : '사진 추가'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploadingPhoto}
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {photos.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 mt-2">
                  {photos.map((ph) => (
                    <div
                      key={ph.id}
                      className="relative group overflow-hidden rounded-xl border border-slate-200 bg-white"
                    >
                      <img
                        src={ph.url}
                        alt={ph.name ?? '첨부 미리보기'}
                        className="h-24 w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPhotos((prev) => prev.filter((item) => item.id !== ph.id))
                        }
                        className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/75 p-1 text-white opacity-90 hover:bg-rose-600 transition"
                        aria-label="사진 삭제"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Submit */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 sm:py-2.5 text-[15px] font-bold text-slate-600 hover:bg-slate-50"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={saving || uploadingPhoto}
              className="rounded-xl bg-[var(--accent-primary)] px-6 py-3 sm:py-2.5 text-[15px] font-bold text-white shadow-sm hover:bg-[var(--accent-primary-hover)] disabled:opacity-60 transition"
            >
              {saving ? '저장 중...' : editingEntry ? '수정 완료' : '일지 저장하기'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

