import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Camera,
  CheckSquare,
  ExternalLink,
  FileBarChart2,
  Link2,
  MessageSquareHeart,
  Music,
  Printer,
  Quote,
  Save,
  Share2,
  Square,
  UserCheck,
} from 'lucide-react';
import { DEFAULT_TEACHER_NAME } from '../../constants/defaults';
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
import {
  buildPortfolioShareUrl,
  copyTextToClipboard,
  formatMinutesLabel,
  normalizeSafeExternalUrl,
} from '../../utils/urlUtils';
import { DivisionBadge } from '../common/DivisionBadge';
import { ScoreTrendChart } from '../dashboard/ScoreTrendChart';
import { GrowthAlbumSection } from './GrowthAlbumSection';
import { SongTimelineSection } from './SongTimelineSection';

type PortfolioTab = 'overview' | 'songs' | 'album';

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

interface ReportMediaItem {
  id: string;
  url: string;
  date: string;
  piece: string;
}

export const GrowthReportView: React.FC = () => {
  const {
    auth,
    activeStudent,
    entries,
    comments,
    isShareMode,
    saveTeacherComment,
    showToast,
  } = useApp();

  const currentYear = new Date().getFullYear();
  const [portfolioTab, setPortfolioTab] = useState<PortfolioTab>('overview');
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
      const pieceLabel = entry.songTitle?.trim()
        ? entry.practicePiece
          ? `${entry.songTitle} (${entry.practicePiece})`
          : entry.songTitle
        : entry.practicePiece || '연습 기록';

      for (const ans of entry.insightAnswers) {
        if (ans.answer.trim().length > 0) {
          list.push({
            id: `${entry.id}-${ans.questionId}`,
            date: entry.date,
            piece: pieceLabel,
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
      const pieceLabel = entry.songTitle?.trim() || entry.practicePiece || '연습 기록';
      for (const ph of entry.photos) {
        if (ph.url) {
          list.push({
            id: `${entry.id}-${ph.id}`,
            url: ph.url,
            name: ph.name,
            date: entry.date,
            piece: pieceLabel,
          });
        }
      }
    }
    return list;
  }, [filteredEntries]);

  const reportMediaLinks: ReportMediaItem[] = useMemo(() => {
    const list: ReportMediaItem[] = [];
    for (const entry of filteredEntries) {
      const safe = normalizeSafeExternalUrl(entry.mediaUrl);
      if (safe) {
        list.push({
          id: entry.id,
          url: safe,
          date: entry.date,
          piece: entry.songTitle?.trim() || entry.practicePiece || '연습 영상',
        });
      }
    }
    return list;
  }, [filteredEntries]);

  const existingCommentObj = useMemo(() => {
    if (!activeStudent) return null;
    return (
      comments.find(
        (c) => c.studentId === activeStudent.id && c.periodKey === periodKey
      ) ?? null
    );
  }, [comments, activeStudent, periodKey]);

  const existingComment = existingCommentObj?.comment ?? '';

  useEffect(() => {
    setCommentDraft(existingComment);
  }, [existingComment]);

  if (!activeStudent) return null;

  const isTeacher = !isShareMode && auth.role === 'teacher';
  const isAdult = activeStudent.division === 'adult';
  const chartColor = isAdult ? '#3b82f6' : '#10b981';
  const teacherName = activeStudent.teacher?.trim() || DEFAULT_TEACHER_NAME;
  const periodLabel = getPeriodLabel(period, year);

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

  const handleCopyShareLink = async () => {
    const shareUrl = buildPortfolioShareUrl(activeStudent.id);
    const copied = await copyTextToClipboard(shareUrl);
    if (copied) {
      showToast(`${activeStudent.name} 학생의 읽기 전용 포트폴리오 공유 링크가 복사되었습니다.`);
    } else {
      showToast(`공유 링크: ${shareUrl}`, 'info');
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

  const portfolioTabs: { id: PortfolioTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: '성장 리포트', icon: <FileBarChart2 className="w-4 h-4" /> },
    { id: 'songs', label: '곡별 모아보기', icon: <Music className="w-4 h-4" /> },
    {
      id: 'album',
      label: `성장 앨범 (${reportPhotos.length})`,
      icon: <Camera className="w-4 h-4" />,
    },
  ];

  const includedQuotes = insightQuotes.filter((q) => !excludedQuoteIds.has(q.id));
  const includedPhotos = reportPhotos.filter((p) => !excludedPhotoIds.has(p.id));
  const hasComment = existingComment.trim().length > 0;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Control Bar (Hidden on print) */}
      <div className="no-print mb-5 rounded-2xl border border-[var(--border-color)] bg-white p-4 shadow-xs space-y-3">
        {/* Portfolio Mode Tabs + Share/Print */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap sm:inline-flex gap-1.5 rounded-2xl bg-slate-100 p-1">
            {portfolioTabs.map((tab) => {
              const active = portfolioTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPortfolioTab(tab.id)}
                  className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold whitespace-nowrap transition ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {!isShareMode && (
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 sm:py-2 text-xs sm:text-sm font-bold text-indigo-700 hover:bg-indigo-100 whitespace-nowrap transition"
              >
                <Share2 className="w-4 h-4 shrink-0" />
                <span>포트폴리오 공유 링크 복사</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 sm:py-2 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-slate-800 whitespace-nowrap transition"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>A4 인쇄 / PDF 저장</span>
            </button>
          </div>
        </div>

        {/* Period Filter Row */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap gap-1.5">
            {periodTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPeriod(t.id)}
                className={`rounded-xl px-3 py-1.5 text-xs sm:text-sm font-bold transition ${
                  period === t.id
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {period !== 'recent3m' && (
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="w-full sm:w-auto rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 focus:outline-none"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}년
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* A4 Printable Sheet */}
      <article className="print-sheet mx-auto w-full rounded-3xl border border-slate-200 bg-white p-5 sm:p-10 shadow-md">
        {/* Portfolio Cover Header */}
        <header className="border-b-2 border-slate-900 pb-5 space-y-3.5">
          <div className="print-header-row flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
                I-M-A-P STUDIO · MUSIC &amp; INSIGHT PORTFOLIO
              </p>
              <h1 className="mt-1 break-keep text-xl sm:text-3xl font-extrabold tracking-tight leading-snug text-slate-900">
                <span>{activeStudent.name} · </span>
                <span className="whitespace-nowrap">성장 리포트</span> &amp;{' '}
                <span className="whitespace-nowrap">프로그램 노트</span>
              </h1>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <DivisionBadge division={activeStudent.division} size="md" />
                {activeStudent.instrument?.trim() && (
                  <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-0.5 text-xs sm:text-sm font-bold text-slate-800">
                    악기 · {activeStudent.instrument}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full border border-indigo-100 bg-indigo-50 px-3 py-0.5 text-xs sm:text-sm font-semibold text-indigo-800">
                  <UserCheck className="w-3.5 h-3.5" />
                  담당 강사 · {teacherName}
                </span>
              </div>
            </div>

            <div className="text-left sm:text-right text-sm text-slate-500 shrink-0">
              <p className="font-semibold text-slate-700">{periodLabel}</p>
              <p className="mt-0.5">발행일 · {formatKoreanDate(getTodayLocalISO())}</p>
            </div>
          </div>

          {activeStudent.bio?.trim() && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm sm:text-[15px] text-slate-700">
              <span className="font-bold text-slate-900 mr-2">음악 목표 ·</span>
              <span>{activeStudent.bio}</span>
            </div>
          )}
        </header>

        {/* Tab 2: 곡별 모아보기 */}
        {portfolioTab === 'songs' && (
          <div className="mt-6 print-section-gap">
            <SongTimelineSection entries={filteredEntries} />
          </div>
        )}

        {/* Tab 3: 성장 앨범 */}
        {portfolioTab === 'album' && (
          <div className="mt-6 print-section-gap">
            <GrowthAlbumSection entries={filteredEntries} />
          </div>
        )}

        {/* Tab 1: 성장 리포트 (Overview) */}
        {portfolioTab === 'overview' && (
          <>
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
                    {stats.totalPracticeMinutes > 0
                      ? ` · ${formatMinutesLabel(stats.totalPracticeMinutes)}`
                      : ''}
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
                    Insight 핵심 문장 모음 (성장 리포트)
                  </h2>
                  <p className="no-print text-sm text-slate-500 mt-0.5">
                    체크박스로 인쇄 및 성장 리포트에 실을 문장을 자유롭게 선택할 수 있습니다.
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

            {/* Media Links Collection */}
            {reportMediaLinks.length > 0 && (
              <section className="mt-6 print-section-gap">
                <h2 className="flex items-center gap-1.5 text-base sm:text-lg font-extrabold text-slate-900 mb-3">
                  <Link2 className="w-4 h-4 text-sky-600" />
                  연주 영상 링크 모음
                </h2>
                <div className="space-y-2">
                  {reportMediaLinks.map((m) => (
                    <a
                      key={m.id}
                      href={m.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="print-avoid-break flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3 transition hover:bg-sky-50 hover:border-sky-200"
                    >
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-slate-500">
                          {formatKoreanDate(m.date)} · <span className="text-slate-800">{m.piece}</span>
                        </p>
                        <p className="mt-0.5 truncate text-sm font-medium text-sky-700">{m.url}</p>
                      </div>
                      <ExternalLink className="no-print w-4 h-4 text-sky-600 shrink-0" />
                    </a>
                  ))}
                </div>
              </section>
            )}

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

            {/* Teacher's Period/Quarterly Overall Comment Card */}
            {(isTeacher || hasComment) ? (
              <section className="mt-7 print-section-gap print-avoid-break overflow-hidden rounded-2xl border border-slate-300 bg-gradient-to-br from-slate-50 to-indigo-50/40 shadow-2xs">
                <div className="h-1.5 w-full bg-gradient-to-r from-slate-900 via-indigo-600 to-sky-500" />
                <div className="print-compact-card p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <MessageSquareHeart className="w-5 h-5 text-indigo-600 shrink-0" />
                      <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                        선생님 총평 코멘트
                      </h2>
                      <span className="rounded-full bg-indigo-100/80 px-2.5 py-0.5 text-xs font-bold text-indigo-800">
                        {periodLabel}
                      </span>
                    </div>
                    {existingCommentObj?.updatedAt && (
                      <span className="text-xs font-medium text-slate-500">
                        작성 · {existingCommentObj.updatedAt.slice(0, 10)}
                      </span>
                    )}
                  </div>

                  {isTeacher ? (
                    <div className="mt-3.5 space-y-3">
                      <textarea
                        rows={5}
                        value={commentDraft}
                        onChange={(e) => setCommentDraft(e.target.value)}
                        placeholder="학생과 학부모님께 전하는 기간별·분기별 총평 코멘트를 작성해 주세요."
                        className="no-print w-full rounded-xl border border-slate-300 bg-white p-4 text-[15px] sm:text-base leading-[1.8] text-slate-800 focus:border-slate-900 focus:outline-none"
                      />
                      {/* Printed version of teacher's comment */}
                      <div className="hidden print-only rounded-xl bg-white border border-slate-200 p-4 text-[10.5pt] leading-[1.75] text-slate-800 whitespace-pre-wrap">
                        {commentDraft.trim() || '작성된 코멘트가 없습니다.'}
                      </div>
                      <div className="no-print flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-500">
                          지도 강사 · {teacherName} 선생님
                        </span>
                        <button
                          type="button"
                          disabled={savingComment}
                          onClick={handleSaveComment}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60 transition"
                        >
                          <Save className="w-4 h-4" />
                          <span>{savingComment ? '저장 중...' : '총평 저장'}</span>
                        </button>
                      </div>
                      <p className="no-print rounded-xl bg-white/70 border border-slate-200 px-3.5 py-2.5 text-xs sm:text-sm font-medium leading-relaxed text-slate-600">
                        일지 한 편마다 남기는 답글 코멘트는 [전체 일지 &amp; 대리 입력] 탭에서 일지를 열어 작성할 수 있습니다. 여기 총평은 기간별로 한 편만 저장됩니다.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-3.5 rounded-xl bg-white border border-slate-200/90 p-4 sm:p-5">
                      <p className="text-[15.5px] sm:text-base leading-[1.85] text-slate-800 whitespace-pre-wrap">
                        {existingComment}
                      </p>
                      <div className="mt-4 border-t border-slate-100 pt-3 flex items-center justify-end text-xs sm:text-sm font-semibold text-slate-600">
                        지도 강사 · {teacherName} 선생님 · I-M-A-P 스튜디오
                      </div>
                    </div>
                  )}
                </div>
              </section>
            ) : (
              <section className="no-print mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-500">
                등록된 선생님 총평 코멘트가 아직 없습니다.
              </section>
            )}
          </>
        )}
      </article>
    </main>
  );
};
