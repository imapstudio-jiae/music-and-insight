import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Camera,
  CheckSquare,
  MessageSquareHeart,
  Printer,
  Quote,
  Save,
  Square,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { ReportPeriod } from '../../types';
import {
  formatKoreanDate,
  getPeriodKey,
  getPeriodLabel,
  getTodayLocalISO,
  isDateInPeriod,
} from '../../utils/dateUtils';
import { computeStudentStats, sortEntriesNewestFirst } from '../../utils/statsUtils';
import { DivisionBadge } from '../common/DivisionBadge';
import { ScoreTrendChart } from '../dashboard/ScoreTrendChart';

interface InsightQuoteItem {
  id: string;
  date: string;
  piece: string;
  questionText: string;
  answer: string;
}

interface ReportPhotoItem {
  id: string;
  url: string;
  name?: string;
  date: string;
  piece: string;
}

export const GrowthReportView: React.FC = () => {
  const {
    auth,
    activeStudent,
    entries,
    comments,
    saveTeacherComment,
  } = useApp();

  const currentYear = new Date().getFullYear();
  const [period, setPeriod] = useState<ReportPeriod>('all');
  const [year, setYear] = useState<number>(currentYear);
  const [excludedQuoteIds, setExcludedQuoteIds] = useState<Set<string>>(new Set());
  const [excludedPhotoIds, setExcludedPhotoIds] = useState<Set<string>>(new Set());
  const [commentDraft, setCommentDraft] = useState('');
  const [savingComment, setSavingComment] = useState(false);

  const periodKey = getPeriodKey(period, year);

  const availableYears = useMemo(() => {
    const years = new Set<number>([currentYear]);
    if (activeStudent) {
      for (const e of entries) {
        if (e.studentId === activeStudent.id && e.date) {
          const y = Number(e.date.slice(0, 4));
          if (y) years.add(y);
        }
      }
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [entries, activeStudent, currentYear]);

  const filteredEntries = useMemo(() => {
    if (!activeStudent) return [];
    const stuEntries = entries.filter((e) => e.studentId === activeStudent.id);
    return sortEntriesNewestFirst(
      stuEntries.filter((e) => isDateInPeriod(e.date, period, year))
    );
  }, [entries, activeStudent, period, year]);

  const stats = useMemo(() => computeStudentStats(filteredEntries), [filteredEntries]);

  const insightQuotes: InsightQuoteItem[] = useMemo(() => {
    const list: InsightQuoteItem[] = [];
    for (const entry of filteredEntries) {
      for (const ans of entry.insightAnswers) {
        if (ans.answer.trim().length > 0) {
          list.push({
            id: `${entry.id}-${ans.questionId}`,
            date: entry.date,
            piece: entry.practicePiece || '연습 기록',
            questionText: ans.questionText,
            answer: ans.answer.trim(),
          });
        }
      }
    }
    return list;
  }, [filteredEntries]);

  const reportPhotos: ReportPhotoItem[] = useMemo(() => {
    const list: ReportPhotoItem[] = [];
    for (const entry of filteredEntries) {
      for (const ph of entry.photos) {
        if (ph.url) {
          list.push({
            id: `${entry.id}-${ph.id}`,
            url: ph.url,
            name: ph.name,
            date: entry.date,
            piece: entry.practicePiece || '연습 기록',
          });
        }
      }
    }
    return list;
  }, [filteredEntries]);

  const existingComment = useMemo(() => {
    if (!activeStudent) return '';
    return (
      comments.find(
        (c) => c.studentId === activeStudent.id && c.periodKey === periodKey
      )?.comment ?? ''
    );
  }, [comments, activeStudent, periodKey]);

  useEffect(() => {
    setCommentDraft(existingComment);
  }, [existingComment]);

  if (!activeStudent) return null;

  const isTeacher = auth.role === 'teacher';
  const isAdult = activeStudent.division === 'adult';
  const chartColor = isAdult ? '#3b82f6' : '#10b981';

  const toggleQuoteInclusion = (id: string) => {
    setExcludedQuoteIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const togglePhotoInclusion = (id: string) => {
    setExcludedPhotoIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSaveComment = async () => {
    setSavingComment(true);
    try {
      await saveTeacherComment(activeStudent.id, periodKey, commentDraft.trim());
    } finally {
      setSavingComment(false);
    }
  };

  const periodTabs: { id: ReportPeriod; label: string }[] = [
    { id: 'all', label: '연간 전체' },
    { id: 'recent3m', label: '최근 3개월' },
    { id: 'Q1', label: '1분기' },
    { id: 'Q2', label: '2분기' },
    { id: 'Q3', label: '3분기' },
    { id: 'Q4', label: '4분기' },
  ];

  const includedQuotes = insightQuotes.filter((q) => !excludedQuoteIds.has(q.id));
  const includedPhotos = reportPhotos.filter((p) => !excludedPhotoIds.has(p.id));
  const hasComment = existingComment.trim().length > 0;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Control Bar (Hidden on print) */}
      <div className="no-print mb-5 rounded-2xl border border-[var(--border-color)] bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div className="flex flex-wrap gap-1.5">
            {periodTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPeriod(t.id)}
                className={`rounded-xl px-3.5 py-2 sm:py-1.5 text-sm font-bold transition ${
                  period === t.id
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {period !== 'recent3m' && (
              <select
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 focus:outline-none"
              >
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    {y}년
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 sm:py-2 text-sm font-bold text-white shadow-sm hover:bg-slate-800 transition"
            >
              <Printer className="w-4 h-4" />
              <span>A4 인쇄 / PDF 저장</span>
            </button>
          </div>
        </div>
      </div>

      {/* A4 Printable Sheet */}
      <article className="print-sheet mx-auto w-full rounded-3xl border border-slate-200 bg-white p-5 sm:p-10 shadow-md">
        {/* Report Header */}
        <header className="print-header-row border-b-2 border-slate-900 pb-5 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
              I-M-A-P STUDIO · MUSIC &amp; INSIGHT
            </p>
            <h1 className="mt-1 break-keep text-xl sm:text-3xl font-extrabold tracking-tight leading-snug text-slate-900">
              <span>{activeStudent.name} · </span>
              <span className="whitespace-nowrap">성장 리포트</span> &amp;{' '}
              <span className="whitespace-nowrap">프로그램 노트</span>
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <DivisionBadge division={activeStudent.division} size="md" />
              <span className="text-sm font-semibold text-slate-600">
                기간: {getPeriodLabel(period, year)}
              </span>
            </div>
          </div>

          <div className="text-left sm:text-right text-sm text-slate-500 shrink-0">
            <p className="font-semibold text-slate-700">사유와 표현의 시간 아카이브</p>
            <p className="mt-0.5">발행일 · {formatKoreanDate(getTodayLocalISO())}</p>
          </div>
        </header>

        {/* Summary Metrics & Trend Chart */}
        <section className="mt-6 print-section-gap print-grid-12 grid grid-cols-1 gap-4 md:grid-cols-12 print-avoid-break">
          <div className="md:col-span-5 print-col-5 grid grid-cols-2 gap-3">
            <div className="print-compact-card rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs sm:text-sm font-bold text-slate-500">총 연습 기록</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                {stats.totalEntries}회
              </p>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
                누적 {stats.uniqueDays}일 실천
              </p>
            </div>

            <div className="print-compact-card rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs sm:text-sm font-bold text-slate-500">평균 스스로 점수</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                {stats.averageScore > 0 ? `${stats.averageScore}점` : '-'}
              </p>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
                최고 {stats.highestScore > 0 ? `${stats.highestScore}점` : '-'}
              </p>
            </div>

            <div className="print-compact-card col-span-2 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-slate-700">
                <span>집 {stats.homeCount}회 ({stats.homePct}%)</span>
                <span>스튜디오 {stats.studioCount}회 ({stats.studioPct}%)</span>
              </div>
              <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                {stats.totalEntries > 0 && (
                  <>
                    <div className="bg-emerald-400" style={{ width: `${stats.homePct}%` }} />
                    <div className="bg-indigo-500" style={{ width: `${stats.studioPct}%` }} />
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="md:col-span-7 print-col-7 print-compact-card rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-bold text-slate-700">자기 평가 점수 변화 추이</span>
              {stats.scorePoints.length >= 2 && (
                <span className="text-sm font-bold text-emerald-600">
                  초기 대비 {stats.scoreTrendDelta >= 0 ? `+${stats.scoreTrendDelta}` : stats.scoreTrendDelta}점
                </span>
              )}
            </div>
            <ScoreTrendChart
              points={stats.scorePoints}
              averageScore={stats.averageScore}
              themeColor={chartColor}
              height={102}
            />
          </div>
        </section>

        {/* Major Practice Repertoire & Tags */}
        <section className="mt-6 print-section-gap print-grid-2 grid grid-cols-1 gap-4 md:grid-cols-2 print-avoid-break">
          <div className="print-compact-card rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="flex items-center gap-1.5 text-base font-extrabold text-slate-900">
              <BookOpen className="w-4 h-4 text-indigo-500" />
              주요 연습 곡목 &amp; 최근 교재 진도
            </h2>
            {stats.latestEntry?.textbookProgress && (
              <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
                최근 교재 진도: {stats.latestEntry.textbookProgress}
              </p>
            )}
            <ul className="mt-2.5 space-y-1.5 text-[15px] sm:text-sm text-slate-700">
              {stats.repertoireList.length > 0 ? (
                stats.repertoireList.map((piece) => (
                  <li key={piece} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0" />
                    <span>{piece}</span>
                  </li>
                ))
              ) : (
                <li className="text-slate-400">해당 기간에 기록된 연습 곡이 없습니다.</li>
              )}
            </ul>
          </div>

          <div className="print-compact-card rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <h2 className="flex items-center gap-1.5 text-base font-extrabold text-slate-900">
              <Award className="w-4 h-4 text-emerald-500" />
              핵심 연습 포인트 &amp; 정서 키워드
            </h2>
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-500 mb-1.5">자주 집중한 연습 포인트</p>
              <div className="flex flex-wrap gap-1.5">
                {stats.topPracticePoints.length > 0 ? (
                  stats.topPracticePoints.map((t) => (
                    <span
                      key={t.tag}
                      className="rounded-full bg-slate-100 px-2.5 py-1 text-xs sm:text-sm font-bold text-slate-800"
                    >
                      {t.tag} ({t.count})
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-slate-400">-</span>
                )}
              </div>
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-500 mb-1.5">자주 느낀 연습 감정</p>
              <div className="flex flex-wrap gap-1.5">
                {stats.topMoodTags.length > 0 ? (
                  stats.topMoodTags.map((t) => (
                    <span
                      key={t.tag}
                      className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs sm:text-sm font-semibold text-slate-700"
                    >
                      {t.tag} ({t.count})
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-slate-400">-</span>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Insight Quotes — Program Note Collection */}
        <section className="mt-6 print-section-gap">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="flex items-center gap-1.5 text-base sm:text-lg font-extrabold text-slate-900">
                <Quote className="w-4 h-4 text-indigo-500" />
                Insight 핵심 문장 모음 (연주회 프로그램 노트)
              </h2>
              <p className="no-print text-sm text-slate-500 mt-0.5">
                체크박스로 인쇄 및 프로그램 노트에 실을 문장을 자유롭게 선택할 수 있습니다.
              </p>
            </div>
            <span className="no-print text-sm font-semibold text-slate-500 shrink-0">
              {includedQuotes.length} / {insightQuotes.length}개 선택됨
            </span>
          </div>

          {insightQuotes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-400">
              해당 기간에 작성된 Insight 답변이 없습니다.
            </div>
          ) : (
            <div className="space-y-2.5">
              {insightQuotes.map((item) => {
                const isIncluded = !excludedQuoteIds.has(item.id);
                return (
                  <div
                    key={item.id}
                    className={`print-avoid-break print-compact-card rounded-2xl border p-4 transition ${
                      isIncluded
                        ? 'border-slate-200 bg-slate-50/50'
                        : 'no-print border-dashed border-slate-200 bg-white opacity-45'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-slate-500">
                          <span>{formatKoreanDate(item.date)}</span>
                          <span>·</span>
                          <span className="text-slate-700">{item.piece}</span>
                        </div>
                        <p className="mt-1 text-sm font-bold text-slate-500">
                          {item.questionText}
                        </p>
                        <p className="mt-1.5 text-[15px] sm:text-base font-medium leading-relaxed text-slate-900">
                          &ldquo;{item.answer}&rdquo;
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleQuoteInclusion(item.id)}
                        className="no-print mt-0.5 shrink-0 text-slate-500 hover:text-slate-900 p-1"
                        title={isIncluded ? '인쇄에서 제외' : '인쇄에 포함'}
                      >
                        {isIncluded ? (
                          <CheckSquare className="w-5 h-5 text-indigo-600" />
                        ) : (
                          <Square className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Uploaded Journal Photos */}
        {reportPhotos.length > 0 && (
          <section className={`mt-6 print-section-gap ${includedPhotos.length === 0 ? 'no-print' : ''}`}>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="flex items-center gap-1.5 text-base sm:text-lg font-extrabold text-slate-900">
                  <Camera className="w-4 h-4 text-emerald-600" />
                  연습 기록 사진 모음
                </h2>
                <p className="no-print text-sm text-slate-500 mt-0.5">
                  체크박스로 인쇄물·PDF에 함께 포함할 사진을 선택할 수 있습니다.
                </p>
              </div>
              <span className="no-print text-sm font-semibold text-slate-500 shrink-0">
                {includedPhotos.length} / {reportPhotos.length}장 선택됨
              </span>
            </div>

            <div className="print-grid-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {reportPhotos.map((ph) => {
                const isIncluded = !excludedPhotoIds.has(ph.id);
                return (
                  <figure
                    key={ph.id}
                    className={`print-avoid-break rounded-2xl border p-3 transition ${
                      isIncluded
                        ? 'border-slate-200 bg-white'
                        : 'no-print border-dashed border-slate-200 bg-white opacity-45'
                    }`}
                  >
                    <div className="overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                      <img
                        src={ph.url}
                        alt={ph.name ?? `${ph.piece} 연습 사진`}
                        loading="eager"
                        className="h-44 print:h-40 w-full object-contain"
                      />
                    </div>
                    <figcaption className="mt-2 flex items-center justify-between gap-2">
                      <div className="min-w-0 text-xs sm:text-sm text-slate-600">
                        <span className="font-semibold text-slate-800">{formatKoreanDate(ph.date)}</span>
                        <span className="mx-1.5">·</span>
                        <span className="truncate">{ph.piece}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => togglePhotoInclusion(ph.id)}
                        className="no-print shrink-0 text-slate-500 hover:text-slate-900 p-1"
                        title={isIncluded ? '인쇄에서 제외' : '인쇄에 포함'}
                      >
                        {isIncluded ? (
                          <CheckSquare className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <Square className="w-5 h-5" />
                        )}
                      </button>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </section>
        )}

        {/* Teacher's Growth Comment Dedicated Box */}
        {(isTeacher || hasComment) ? (
          <section className="mt-6 print-section-gap print-avoid-break print-compact-card rounded-2xl border-2 border-slate-900 bg-slate-50/60 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base sm:text-lg font-extrabold text-slate-900">
                <MessageSquareHeart className="w-5 h-5 text-indigo-600" />
                선생님의 성장 코멘트
              </h2>
              <span className="text-xs sm:text-sm font-semibold text-slate-500">
                I-M-A-P 스튜디오 지도 강사
              </span>
            </div>

            {isTeacher ? (
              <div className="mt-3 space-y-2.5">
                <textarea
                  rows={4}
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  placeholder="수강생의 누적 또는 분기 성장을 격려하는 선생님 한 줄/문단 코멘트를 작성해 주세요."
                  className="no-print w-full rounded-xl border border-slate-300 bg-white p-3.5 text-[15px] sm:text-base leading-relaxed text-slate-800 focus:border-slate-900 focus:outline-none"
                />
                {/* Printed version of teacher's comment */}
                <div className="hidden print-only text-sm leading-relaxed text-slate-800 whitespace-pre-wrap">
                  {commentDraft.trim() || '작성된 코멘트가 없습니다.'}
                </div>
                <div className="no-print flex items-center justify-end">
                  <button
                    type="button"
                    disabled={savingComment}
                    onClick={handleSaveComment}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60 transition"
                  >
                    <Save className="w-4 h-4" />
                    <span>{savingComment ? '저장 중...' : '코멘트 저장'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 rounded-xl bg-white border border-slate-200 p-4 text-[15px] sm:text-base leading-relaxed text-slate-800 whitespace-pre-wrap">
                {existingComment}
              </div>
            )}
          </section>
        ) : (
          <section className="no-print mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-500">
            등록된 선생님 성장 코멘트가 아직 없습니다.
          </section>
        )}
      </article>
    </main>
  );
};
