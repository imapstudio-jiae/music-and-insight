import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Clock,
  ExternalLink,
  Home,
  Image as ImageIcon,
  MessageCircle,
  Music,
  Music2,
  Search,
  Sparkles,
} from 'lucide-react';
import type { JournalEntry, PracticeLocation } from '../../types';
import { formatKoreanDate } from '../../utils/dateUtils';
import { sortEntriesNewestFirst } from '../../utils/statsUtils';
import { normalizeSafeExternalUrl } from '../../utils/urlUtils';

interface JournalTimelineProps {
  entries: JournalEntry[];
  isAdult: boolean;
  onSelectEntry: (entry: JournalEntry) => void;
  commentCounts?: Record<string, number>;
}

export const JournalTimeline: React.FC<JournalTimelineProps> = ({
  entries,
  isAdult,
  onSelectEntry,
  commentCounts,
}) => {
  const [locationFilter, setLocationFilter] = useState<'all' | PracticeLocation>('all');
  const [songFilter, setSongFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const availableSongs = useMemo(() => {
    const set = new Set<string>();
    for (const e of entries) {
      const s = (e.songTitle ?? '').trim();
      if (s) set.add(s);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ko'));
  }, [entries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortEntriesNewestFirst(entries).filter((e) => {
      if (locationFilter !== 'all' && e.location !== locationFilter) return false;
      if (songFilter !== 'all' && (e.songTitle ?? '').trim() !== songFilter) return false;
      if (!q) return true;
      const haystack = [
        e.songTitle ?? '',
        e.practicePiece,
        e.textbookProgress,
        e.goodPoint,
        e.improvePoint,
        e.closingNote,
        ...e.practicePoints,
        ...e.moodTags,
        ...e.insightAnswers.map((a) => a.answer),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [entries, locationFilter, songFilter, search]);

  return (
    <section className="mt-8 w-full">
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
            {isAdult ? '연습 & 사유 타임라인' : '나의 누적 성장 타임라인'}
          </h2>
          <p className="text-sm text-[var(--text-muted)]">
            카드를 클릭하면 전체 기록, 첨부 사진, 선생님 코멘트를 확인할 수 있어요.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
          <div className="grid grid-cols-3 sm:inline-flex rounded-xl border border-[var(--border-color)] bg-white p-1">
            {(
              [
                { id: 'all', label: '전체' },
                { id: 'home', label: '집' },
                { id: 'studio', label: '스튜디오' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLocationFilter(tab.id)}
                className={`rounded-lg px-3 py-2 sm:py-1.5 text-sm font-semibold transition ${
                  locationFilter === tab.id
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {availableSongs.length > 0 && (
            <select
              value={songFilter}
              onChange={(e) => setSongFilter(e.target.value)}
              className="w-full sm:w-44 rounded-xl border border-[var(--border-color)] bg-white px-3 py-2.5 sm:py-2 text-sm font-semibold text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-secondary)]"
            >
              <option value="all">전체 곡 ({availableSongs.length})</option>
              {availableSongs.map((song) => (
                <option key={song} value={song}>
                  {song}
                </option>
              ))}
            </select>
          )}

          <div className="relative w-full sm:w-52">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="곡명·교재·태그 검색"
              className="w-full rounded-xl border border-[var(--border-color)] bg-white pl-9 pr-3 py-2.5 sm:py-2 text-[15px] sm:text-sm text-[var(--text-primary)] placeholder:text-slate-400 focus:outline-none focus:border-[var(--accent-secondary)]"
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="theme-card mt-4 p-10 text-center">
          <p className="text-[15px] font-medium text-[var(--text-muted)]">
            {entries.length === 0
              ? '아직 작성된 일지가 없습니다. 상단의 [오늘의 일지 작성] 버튼으로 첫 기록을 남겨보세요!'
              : '검색 조건에 맞는 일지가 없습니다.'}
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-3.5">
          {filtered.map((entry) => {
            const firstInsight = entry.insightAnswers.find((a) => a.answer.trim().length > 0);
            const safeVideoUrl = normalizeSafeExternalUrl(entry.mediaUrl);
            const hasMinutes =
              typeof entry.practiceMinutes === 'number' && entry.practiceMinutes > 0;
            const commentCount = commentCounts?.[entry.id] ?? 0;

            return (
              <article
                key={entry.id}
                onClick={() => onSelectEntry(entry)}
                className="theme-card theme-card-interactive cursor-pointer p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[15px] sm:text-base font-bold text-[var(--text-primary)]">
                      {formatKoreanDate(entry.date)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs sm:text-sm font-semibold ${
                        entry.location === 'studio'
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {entry.location === 'studio' ? (
                        <>
                          <Music2 className="w-3.5 h-3.5" />
                          <span>스튜디오 레슨</span>
                        </>
                      ) : (
                        <>
                          <Home className="w-3.5 h-3.5" />
                          <span>집에서 연습</span>
                        </>
                      )}
                    </span>
                    {hasMinutes && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        <Clock className="w-3 h-3" />
                        {entry.practiceMinutes}분
                      </span>
                    )}
                    {entry.enteredBy === 'teacher' && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                        선생님 대리 기록
                      </span>
                    )}
                    {commentCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-extrabold text-indigo-800">
                        <MessageCircle className="w-3.5 h-3.5" />
                        선생님 코멘트 {commentCount}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {safeVideoUrl && (
                      <a
                        href={safeVideoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-700 hover:bg-sky-100 transition"
                      >
                        <ExternalLink className="w-3 h-3" />
                        영상
                      </a>
                    )}
                    {entry.photos.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                        <ImageIcon className="w-3.5 h-3.5" />
                        {entry.photos.length}
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-1 text-xs sm:text-sm font-extrabold ${
                        isAdult
                          ? 'bg-slate-900 text-white'
                          : 'bg-[var(--accent-primary)] text-white'
                      }`}
                    >
                      {entry.selfScore} / 10점
                    </span>
                  </div>
                </div>

                {/* Song Title, Practice Piece & Textbook */}
                <div className="mt-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:flex-wrap sm:gap-x-4 sm:gap-y-1">
                  {entry.songTitle?.trim() ? (
                    <p className="inline-flex items-center gap-1.5 text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
                      <Music className="w-4 h-4 text-[var(--accent-secondary)] shrink-0" />
                      <span>{entry.songTitle}</span>
                      {entry.practicePiece && (
                        <span className="font-semibold text-sm text-[var(--text-secondary)]">
                          · {entry.practicePiece}
                        </span>
                      )}
                    </p>
                  ) : (
                    <p className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                      {entry.practicePiece || '자유 연습'}
                    </p>
                  )}

                  {entry.textbookProgress && (
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)]">
                      <BookOpen className="w-4 h-4 text-[var(--accent-secondary)]" />
                      {entry.textbookProgress}
                    </span>
                  )}
                </div>

                {/* Key summary + Insight quote + Photo Thumbnails */}
                <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2 flex-1 min-w-0">
                    {(entry.goodPoint || entry.improvePoint) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[15px] sm:text-sm leading-relaxed">
                        {entry.goodPoint && (
                          <div className="rounded-xl bg-[var(--bg-subtle)] px-3.5 py-2.5">
                            <span className="font-bold text-[var(--accent-primary)]">잘 된 점 · </span>
                            <span className="text-[var(--text-secondary)]">{entry.goodPoint}</span>
                          </div>
                        )}
                        {entry.improvePoint && (
                          <div className="rounded-xl bg-slate-50 border border-slate-100 px-3.5 py-2.5">
                            <span className="font-bold text-slate-700">아쉬운 점 · </span>
                            <span className="text-[var(--text-secondary)]">{entry.improvePoint}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {firstInsight && (
                      <div className="flex items-start gap-2 rounded-xl border border-[var(--border-color)] bg-white/80 px-3.5 py-2.5 text-[15px] sm:text-sm leading-relaxed">
                        <Sparkles className="w-4 h-4 mt-0.5 text-[var(--accent-secondary)] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-semibold text-[var(--text-muted)] truncate">
                            {firstInsight.questionText}
                          </p>
                          <p className="mt-0.5 text-[var(--text-primary)] line-clamp-2">
                            {firstInsight.answer}
                          </p>
                        </div>
                      </div>
                    )}

                    {(entry.practicePoints.length > 0 || entry.moodTags.length > 0) && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {entry.practicePoints.slice(0, 4).map((tag) => (
                          <span
                            key={`p-${tag}`}
                            className="rounded-full bg-[var(--accent-secondary-soft)] px-2.5 py-1 text-xs sm:text-sm font-semibold text-[var(--text-primary)]"
                          >
                            {tag}
                          </span>
                        ))}
                        {entry.moodTags.slice(0, 3).map((tag) => (
                          <span
                            key={`m-${tag}`}
                            className="rounded-full border border-[var(--border-color)] bg-white px-2.5 py-1 text-xs sm:text-sm font-medium text-[var(--text-secondary)]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {entry.photos.length > 0 && (
                    <div className="flex gap-1.5 shrink-0">
                      {entry.photos.slice(0, 3).map((ph) => (
                        <img
                          key={ph.id}
                          src={ph.url}
                          alt={ph.name ?? '연습 사진'}
                          className="h-16 w-16 rounded-xl object-cover border border-[var(--border-color)]"
                        />
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
