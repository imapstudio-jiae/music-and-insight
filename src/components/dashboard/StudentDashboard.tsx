import React, { useMemo } from 'react';
import {
  Award,
  BookOpen,
  FileBarChart2,
  Home,
  Music2,
  Plus,
  Share2,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { JournalEntry } from '../../types';
import { formatKoreanDate } from '../../utils/dateUtils';
import { buildEntryCommentCountMap } from '../../utils/commentUtils';
import { computeStudentStats } from '../../utils/statsUtils';
import {
  buildPortfolioShareUrl,
  copyTextToClipboard,
  formatMinutesLabel,
} from '../../utils/urlUtils';
import { DivisionBadge } from '../common/DivisionBadge';
import { JournalFormModal } from '../journal/JournalFormModal';
import { JournalDetailModal } from './JournalDetailModal';
import { JournalTimeline } from './JournalTimeline';
import { ScoreTrendChart } from './ScoreTrendChart';

export const StudentDashboard: React.FC = () => {
  const {
    auth,
    activeStudent,
    entries,
    comments,
    modal,
    openGrowthReport,
    openJournalDetail,
    openJournalForm,
    closeModal,
    removeJournalEntry,
    showToast,
  } = useApp();

  const studentEntries = useMemo(() => {
    if (!activeStudent) return [];
    return entries.filter((e) => e.studentId === activeStudent.id);
  }, [entries, activeStudent]);

  const stats = useMemo(() => computeStudentStats(studentEntries), [studentEntries]);

  const commentCounts = useMemo(() => buildEntryCommentCountMap(comments), [comments]);

  if (!activeStudent) return null;

  const isAdult = activeStudent.division === 'adult';
  const chartColor = isAdult ? '#3b82f6' : '#10b981';

  const selectedEntry =
    modal?.type === 'journal-detail'
      ? studentEntries.find((e) => e.id === modal.entryId) ?? null
      : null;

  const isFormOpen =
    modal?.type === 'journal-form' && modal.studentId === activeStudent.id;
  const editingEntry =
    isFormOpen && modal.editingEntryId
      ? studentEntries.find((e) => e.id === modal.editingEntryId) ?? null
      : null;

  const handleCreateNew = () => {
    openJournalForm({
      studentId: activeStudent.id,
      editingEntryId: null,
      enteredBy: auth.role === 'teacher' ? 'teacher' : 'student',
    });
  };

  const handleEditEntry = (entry: JournalEntry) => {
    openJournalForm({
      studentId: activeStudent.id,
      editingEntryId: entry.id,
      enteredBy: auth.role === 'teacher' ? 'teacher' : 'student',
      replace: true,
    });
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

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Greeting & Primary Actions */}
      <section className="theme-card p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <DivisionBadge division={activeStudent.division} size="md" />
              {activeStudent.instrument && (
                <span className="rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-0.5 text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
                  {activeStudent.instrument}
                </span>
              )}
              <span className="text-sm font-semibold text-[var(--text-muted)]">
                {isAdult ? '아틀리에 사유와 감각 아카이브' : '장기 성장 일지 프로젝트'}
              </span>
            </div>

            <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              {isAdult
                ? `${activeStudent.name}님의 음악 사유 노트`
                : `${activeStudent.name}의 음악 성장 일지`}
            </h1>
            <p className="mt-1.5 text-[15px] sm:text-base leading-relaxed text-[var(--text-secondary)]">
              {activeStudent.bio?.trim()
                ? activeStudent.bio
                : isAdult
                  ? '연주 기술과 내면의 호흡을 차분히 기록하며 나만의 음악적 언어를 가꾸는 시간입니다.'
                  : '오늘의 연습이 나만의 성장 리포트로 이어져요'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="theme-control inline-flex items-center justify-center gap-1.5 border border-indigo-200 bg-indigo-50 px-3.5 py-3 sm:py-2.5 text-sm font-bold text-indigo-700 transition hover:bg-indigo-100"
            >
              <Share2 className="w-4 h-4" />
              <span>포트폴리오 공유 링크 복사</span>
            </button>

            <button
              type="button"
              onClick={() => openGrowthReport(activeStudent.id)}
              className="theme-control inline-flex items-center justify-center gap-2 border border-[var(--border-strong)] bg-white px-4 py-3 sm:py-2.5 text-[15px] font-bold text-[var(--text-primary)] shadow-2xs transition hover:bg-[var(--bg-subtle)]"
            >
              <FileBarChart2 className="w-4 h-4 text-[var(--accent-secondary)]" />
              <span>성장 리포트 보기</span>
            </button>

            <button
              type="button"
              onClick={handleCreateNew}
              className="theme-control inline-flex items-center justify-center gap-2 bg-[var(--accent-primary)] px-5 py-3 sm:py-2.5 text-[15px] font-bold text-[var(--accent-primary-text)] shadow-sm transition hover:bg-[var(--accent-primary-hover)]"
            >
              <Plus className="w-4 h-4" />
              <span>오늘의 일지 작성</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4 Summary Cards */}
      <section className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Cumulative Days & Home vs Studio Ratio Bar */}
        <div className="theme-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[var(--text-muted)]">
                누적 기록 일수
              </span>
              <Award className="w-4 h-4 text-[var(--accent-secondary)]" />
            </div>
            <div className="mt-2 flex flex-wrap items-baseline gap-2">
              <span className="text-3xl font-extrabold text-[var(--text-primary)]">
                {stats.uniqueDays}일
              </span>
              <span className="text-sm font-semibold text-[var(--text-muted)]">
                (총 {stats.totalEntries}회
                {stats.totalPracticeMinutes > 0
                  ? ` · ${formatMinutesLabel(stats.totalPracticeMinutes)}`
                  : ' 작성'}
                )
              </span>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1">
                <Home className="w-3.5 h-3.5 text-emerald-500" /> 집 {stats.homeCount}회 ({stats.homePct}%)
              </span>
              <span className="inline-flex items-center gap-1">
                <Music2 className="w-3.5 h-3.5 text-indigo-500" /> 스튜디오 {stats.studioCount}회 ({stats.studioPct}%)
              </span>
            </div>
            <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              {stats.totalEntries > 0 ? (
                <>
                  <div
                    className="bg-emerald-400 transition-all"
                    style={{ width: `${stats.homePct}%` }}
                  />
                  <div
                    className="bg-indigo-500 transition-all"
                    style={{ width: `${stats.studioPct}%` }}
                  />
                </>
              ) : (
                <div className="w-full bg-slate-200" />
              )}
            </div>
          </div>
        </div>

        {/* Card 2: Self Score Trend Mini Chart */}
        <div className="theme-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[var(--text-muted)]">
              스스로 점수 추이 (1~10점)
            </span>
            <TrendingUp className="w-4 h-4 text-[var(--accent-primary)]" />
          </div>
          <div className="mt-1.5 mb-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-[var(--text-primary)]">
              평균 {stats.averageScore > 0 ? `${stats.averageScore}점` : '-'}
            </span>
            {stats.scorePoints.length >= 2 && (
              <span
                className={`text-sm font-bold ${
                  stats.scoreTrendDelta >= 0 ? 'text-emerald-600' : 'text-rose-500'
                }`}
              >
                {stats.scoreTrendDelta >= 0
                  ? `+${stats.scoreTrendDelta}점 상승`
                  : `${stats.scoreTrendDelta}점`}
              </span>
            )}
          </div>
          <ScoreTrendChart
            points={stats.scorePoints}
            averageScore={stats.averageScore}
            themeColor={chartColor}
            height={88}
          />
        </div>

        {/* Card 3: Top 4 Practice Points & Mood Tags */}
        <div className="theme-card p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[var(--text-muted)]">
                연습 포인트 Top 4
              </span>
              <Sparkles className="w-4 h-4 text-[var(--accent-secondary)]" />
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {stats.topPracticePoints.length > 0 ? (
                stats.topPracticePoints.map((item) => (
                  <span
                    key={item.tag}
                    className="rounded-full bg-[var(--accent-secondary-soft)] px-2.5 py-1 text-xs sm:text-sm font-bold text-[var(--text-primary)]"
                  >
                    {item.tag} <span className="opacity-65">({item.count})</span>
                  </span>
                ))
              ) : (
                <span className="text-sm text-[var(--text-muted)]">태그 기록 대기 중</span>
              )}
            </div>
          </div>

          <div className="border-t border-[var(--border-color)] pt-2.5">
            <span className="text-sm font-bold text-[var(--text-muted)]">느낌 태그 Top 4</span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {stats.topMoodTags.length > 0 ? (
                stats.topMoodTags.map((item) => (
                  <span
                    key={item.tag}
                    className="rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs sm:text-sm font-semibold text-[var(--text-secondary)]"
                  >
                    {item.tag} <span className="opacity-65">({item.count})</span>
                  </span>
                ))
              ) : (
                <span className="text-sm text-[var(--text-muted)]">태그 기록 대기 중</span>
              )}
            </div>
          </div>
        </div>

        {/* Card 4: Latest Textbook Progress Highlight */}
        <div className="theme-card p-5 flex flex-col justify-between bg-gradient-to-br from-white to-[var(--bg-subtle)]">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[var(--text-muted)]">
                최근 교재 진도 하이라이트
              </span>
              <BookOpen className="w-4 h-4 text-[var(--accent-primary)]" />
            </div>
            {stats.latestEntry ? (
              <div className="mt-3">
                <p className="text-base sm:text-lg font-extrabold text-[var(--text-primary)] leading-snug">
                  {stats.latestEntry.textbookProgress || '교재 진도 미입력'}
                </p>
                <p className="mt-1.5 text-sm font-semibold text-[var(--accent-secondary)]">
                  {stats.latestEntry.practicePiece || '연습 곡목'}
                </p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-[var(--text-muted)]">
                첫 일지를 작성하면 최신 교재 진도가 표시됩니다.
              </p>
            )}
          </div>

          {stats.latestEntry && (
            <p className="mt-4 text-xs sm:text-sm font-medium text-[var(--text-muted)]">
              최근 업데이트 · {formatKoreanDate(stats.latestEntry.date)}
            </p>
          )}
        </div>
      </section>

      {/* Timeline Feed */}
      <JournalTimeline
        entries={studentEntries}
        isAdult={isAdult}
        commentCounts={commentCounts}
        onSelectEntry={(entry) => openJournalDetail(entry.id)}
      />

      {/* Detail Modal */}
      <JournalDetailModal
        entry={selectedEntry}
        onClose={closeModal}
        onEdit={handleEditEntry}
        onDelete={removeJournalEntry}
      />

      {/* Write / Edit Journal Modal */}
      <JournalFormModal
        isOpen={isFormOpen}
        student={activeStudent}
        editingEntry={editingEntry}
        enteredBy={
          isFormOpen ? modal.enteredBy : auth.role === 'teacher' ? 'teacher' : 'student'
        }
        onClose={closeModal}
      />
    </main>
  );
};
