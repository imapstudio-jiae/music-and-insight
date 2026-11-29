import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  ExternalLink,
  Home,
  Link2,
  Music,
  Music2,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { JournalEntry } from '../../types';
import { formatKoreanDate } from '../../utils/dateUtils';
import { formatMinutesLabel, normalizeSafeExternalUrl } from '../../utils/urlUtils';

interface SongTimelineSectionProps {
  entries: JournalEntry[];
}

interface SongGroup {
  songName: string;
  entriesChronological: JournalEntry[];
  firstDate: string;
  lastDate: string;
  totalMinutes: number;
  startScore: number;
  latestScore: number;
  photoCount: number;
  videoCount: number;
}

export const SongTimelineSection: React.FC<SongTimelineSectionProps> = ({ entries }) => {
  const [selectedSong, setSelectedSong] = useState<string>('all');
  const [lightbox, setLightbox] = useState<{ url: string; caption: string } | null>(null);

  const songGroups: SongGroup[] = useMemo(() => {
    const map = new Map<string, JournalEntry[]>();
    for (const entry of entries) {
      const key =
        (entry.songTitle ?? '').trim() ||
        entry.practicePiece.trim() ||
        '자유 연습';
      const list = map.get(key) ?? [];
      list.push(entry);
      map.set(key, list);
    }

    const groups: SongGroup[] = [];
    for (const [songName, groupEntries] of map.entries()) {
      const chronological = [...groupEntries].sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.createdAt.localeCompare(b.createdAt);
      });

      const totalMinutes = chronological.reduce(
        (acc, e) => acc + (typeof e.practiceMinutes === 'number' ? e.practiceMinutes : 0),
        0
      );
      const photoCount = chronological.reduce((acc, e) => acc + e.photos.length, 0);
      const videoCount = chronological.filter((e) =>
        Boolean(normalizeSafeExternalUrl(e.mediaUrl))
      ).length;

      groups.push({
        songName,
        entriesChronological: chronological,
        firstDate: chronological[0].date,
        lastDate: chronological[chronological.length - 1].date,
        totalMinutes,
        startScore: chronological[0].selfScore,
        latestScore: chronological[chronological.length - 1].selfScore,
        photoCount,
        videoCount,
      });
    }

    // Order song groups by most recently practiced song first
    return groups.sort((a, b) => b.lastDate.localeCompare(a.lastDate));
  }, [entries]);

  const visibleGroups = useMemo(() => {
    if (selectedSong === 'all') return songGroups;
    return songGroups.filter((g) => g.songName === selectedSong);
  }, [songGroups, selectedSong]);

  if (songGroups.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400">
        해당 기간에 기록된 연습 곡이 없습니다.
      </div>
    );
  }

  return (
    <section className="space-y-5">
      {/* Song Filter Pills (Screen only) */}
      <div className="no-print flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setSelectedSong('all')}
          className={`rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-bold transition ${
            selectedSong === 'all'
              ? 'bg-slate-900 text-white'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          전체 곡 ({songGroups.length})
        </button>
        {songGroups.map((g) => (
          <button
            key={g.songName}
            type="button"
            onClick={() => setSelectedSong(g.songName)}
            className={`rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-bold transition ${
              selectedSong === g.songName
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {g.songName} ({g.entriesChronological.length})
          </button>
        ))}
      </div>

      {/* Song Groups */}
      <div className="space-y-6">
        {visibleGroups.map((group) => {
          const scoreDelta = group.latestScore - group.startScore;
          return (
            <div
              key={group.songName}
              className="rounded-2xl border border-slate-200 bg-slate-50/40 p-4 sm:p-6"
            >
              {/* Song Group Header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 pb-3.5">
                <div>
                  <h2 className="flex items-center gap-2 text-lg sm:text-xl font-extrabold text-slate-900">
                    <Music className="w-5 h-5 text-indigo-600 shrink-0" />
                    <span>{group.songName}</span>
                  </h2>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm font-medium text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatKoreanDate(group.firstDate)} ~ {formatKoreanDate(group.lastDate)}
                    </span>
                    <span>·</span>
                    <span>총 {group.entriesChronological.length}회 연습</span>
                    {group.totalMinutes > 0 && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          누적 {formatMinutesLabel(group.totalMinutes)}
                        </span>
                      </>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 px-3 py-1 text-xs font-bold text-slate-700">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                    {group.startScore}점 → {group.latestScore}점
                    {group.entriesChronological.length > 1 && scoreDelta !== 0 && (
                      <span className={scoreDelta > 0 ? 'text-emerald-600' : 'text-rose-500'}>
                        ({scoreDelta > 0 ? `+${scoreDelta}` : scoreDelta})
                      </span>
                    )}
                  </span>
                  {group.videoCount > 0 && (
                    <span className="rounded-full bg-sky-50 border border-sky-200 px-2.5 py-1 text-xs font-bold text-sky-700">
                      영상 {group.videoCount}개
                    </span>
                  )}
                  {group.photoCount > 0 && (
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-bold text-emerald-700">
                      사진 {group.photoCount}장
                    </span>
                  )}
                </div>
              </div>

              {/* Chronological Timeline (Oldest -> Newest) */}
              <div className="mt-4 space-y-3 pl-3 sm:pl-4 border-l-2 border-indigo-200">
                {group.entriesChronological.map((entry, idx) => {
                  const safeVideoUrl = normalizeSafeExternalUrl(entry.mediaUrl);
                  const filledInsight = entry.insightAnswers.find(
                    (a) => a.answer.trim().length > 0
                  );

                  return (
                    <div
                      key={entry.id}
                      className="print-avoid-break relative rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
                    >
                      <span className="absolute -left-[21px] sm:-left-[25px] top-5 h-3 w-3 rounded-full border-2 border-white bg-indigo-500" />

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-extrabold text-slate-700">
                            {idx + 1}회차
                          </span>
                          <span className="text-sm font-bold text-slate-900">
                            {formatKoreanDate(entry.date)}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              entry.location === 'studio'
                                ? 'bg-indigo-50 text-indigo-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {entry.location === 'studio' ? (
                              <Music2 className="w-3 h-3" />
                            ) : (
                              <Home className="w-3 h-3" />
                            )}
                            {entry.location === 'studio' ? '스튜디오' : '집'}
                          </span>
                          {typeof entry.practiceMinutes === 'number' && entry.practiceMinutes > 0 && (
                            <span className="text-xs font-semibold text-slate-500">
                              · {entry.practiceMinutes}분
                            </span>
                          )}
                        </div>

                        <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-extrabold text-white">
                          {entry.selfScore}/10점
                        </span>
                      </div>

                      {entry.practicePiece && entry.practicePiece.trim() !== group.songName && (
                        <p className="mt-2 text-sm font-bold text-slate-800">
                          집중 부분: {entry.practicePiece}
                        </p>
                      )}

                      {(entry.goodPoint || entry.improvePoint) && (
                        <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                          {entry.goodPoint && (
                            <p className="rounded-xl bg-emerald-50/60 px-3 py-2 text-slate-700">
                              <span className="font-bold text-emerald-700">잘 된 점 · </span>
                              {entry.goodPoint}
                            </p>
                          )}
                          {entry.improvePoint && (
                            <p className="rounded-xl bg-slate-50 px-3 py-2 text-slate-700">
                              <span className="font-bold text-slate-700">다듬을 점 · </span>
                              {entry.improvePoint}
                            </p>
                          )}
                        </div>
                      )}

                      {filledInsight && (
                        <div className="mt-2 flex items-start gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-sm">
                          <Sparkles className="w-4 h-4 mt-0.5 text-indigo-500 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-500">
                              {filledInsight.questionText}
                            </p>
                            <p className="mt-0.5 text-slate-800">{filledInsight.answer}</p>
                          </div>
                        </div>
                      )}

                      {entry.closingNote && (
                        <p className="mt-2 text-xs sm:text-sm font-medium text-slate-600">
                          다짐 · {entry.closingNote}
                        </p>
                      )}

                      {safeVideoUrl && (
                        <a
                          href={safeVideoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-100 transition max-w-full"
                        >
                          <Link2 className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">연주 영상 보기 ({safeVideoUrl})</span>
                          <ExternalLink className="no-print w-3 h-3 shrink-0" />
                        </a>
                      )}

                      {entry.photos.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {entry.photos.map((ph) => (
                            <button
                              key={ph.id}
                              type="button"
                              onClick={() =>
                                setLightbox({
                                  url: ph.url,
                                  caption: `${formatKoreanDate(entry.date)} · ${group.songName}`,
                                })
                              }
                              className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 hover:border-slate-400 transition"
                            >
                              <img
                                src={ph.url}
                                alt={ph.name ?? `${group.songName} 사진`}
                                loading="eager"
                                className="h-20 w-24 object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div
          className="no-print fixed inset-0 z-[70] flex flex-col items-center justify-center bg-slate-950/90 p-4"
          onClick={() => setLightbox(null)}
        >
          <img
            src={lightbox.url}
            alt={lightbox.caption}
            className="max-h-[82vh] max-w-full rounded-2xl object-contain shadow-2xl"
          />
          <p className="mt-3 text-sm font-semibold text-white/90">{lightbox.caption}</p>
        </div>
      )}
    </section>
  );
};

