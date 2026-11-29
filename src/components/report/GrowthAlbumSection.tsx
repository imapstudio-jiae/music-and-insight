import React, { useMemo, useState } from 'react';
import { Camera, CheckSquare, Square, X } from 'lucide-react';
import type { JournalEntry } from '../../types';
import { formatKoreanDate } from '../../utils/dateUtils';

export interface AlbumPhotoItem {
  id: string;
  url: string;
  name?: string;
  date: string;
  songLabel: string;
  caption: string;
}

interface GrowthAlbumSectionProps {
  entries: JournalEntry[];
}

export const GrowthAlbumSection: React.FC<GrowthAlbumSectionProps> = ({ entries }) => {
  const [selectedSong, setSelectedSong] = useState<string>('all');
  const [excludedIds, setExcludedIds] = useState<Set<string>>(new Set());
  const [lightbox, setLightbox] = useState<AlbumPhotoItem | null>(null);

  const photos: AlbumPhotoItem[] = useMemo(() => {
    const list: AlbumPhotoItem[] = [];
    for (const entry of entries) {
      const songLabel =
        (entry.songTitle ?? '').trim() || entry.practicePiece.trim() || '연습 기록';
      const caption = entry.goodPoint.trim() || entry.closingNote.trim();
      for (const ph of entry.photos) {
        if (ph.url) {
          list.push({
            id: `${entry.id}-${ph.id}`,
            url: ph.url,
            name: ph.name,
            date: entry.date,
            songLabel,
            caption,
          });
        }
      }
    }
    return list;
  }, [entries]);

  const songOptions = useMemo(() => {
    const set = new Set<string>();
    for (const p of photos) set.add(p.songLabel);
    return Array.from(set);
  }, [photos]);

  const visiblePhotos = useMemo(() => {
    if (selectedSong === 'all') return photos;
    return photos.filter((p) => p.songLabel === selectedSong);
  }, [photos, selectedSong]);

  const toggleInclude = (id: string) => {
    setExcludedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (photos.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-400">
        해당 기간에 업로드된 연습 사진이 없습니다. 일지 작성 시 악보 필기나 연습 사진을 첨부해 보세요!
      </div>
    );
  }

  const includedCount = visiblePhotos.filter((p) => !excludedIds.has(p.id)).length;

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-1.5 text-base sm:text-lg font-extrabold text-slate-900">
            <Camera className="w-4 h-4 text-emerald-600" />
            성장 앨범 ({photos.length}장)
          </h2>
          <p className="no-print text-sm text-slate-500 mt-0.5">
            사진을 누르면 크게 볼 수 있으며, 체크한 사진만 A4 인쇄/PDF에 담깁니다.
          </p>
        </div>

        <span className="no-print text-sm font-semibold text-slate-500">
          {includedCount} / {visiblePhotos.length}장 인쇄 포함
        </span>
      </div>

      {/* Song filter pills (screen only) */}
      {songOptions.length > 1 && (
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
            전체 ({photos.length})
          </button>
          {songOptions.map((song) => (
            <button
              key={song}
              type="button"
              onClick={() => setSelectedSong(song)}
              className={`rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-bold transition ${
                selectedSong === song
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {song}
            </button>
          ))}
        </div>
      )}

      {/* Gallery Grid */}
      <div className="print-grid-2 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visiblePhotos.map((ph) => {
          const isIncluded = !excludedIds.has(ph.id);
          return (
            <figure
              key={ph.id}
              className={`print-avoid-break rounded-2xl border p-3.5 transition ${
                isIncluded
                  ? 'border-slate-200 bg-white shadow-2xs'
                  : 'no-print border-dashed border-slate-200 bg-white opacity-45'
              }`}
            >
              <button
                type="button"
                onClick={() => setLightbox(ph)}
                className="block w-full overflow-hidden rounded-xl border border-slate-100 bg-slate-50"
              >
                <img
                  src={ph.url}
                  alt={ph.name ?? `${ph.songLabel} 사진`}
                  loading="eager"
                  className="h-52 print:h-44 w-full object-contain transition hover:scale-[1.02]"
                />
              </button>

              <figcaption className="mt-2.5 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500">
                    {formatKoreanDate(ph.date)}
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-slate-900 truncate">
                    {ph.songLabel}
                  </p>
                  {ph.caption && (
                    <p className="mt-1 text-xs text-slate-600 line-clamp-2">{ph.caption}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => toggleInclude(ph.id)}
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

      {/* Lightbox */}
      {lightbox && (
        <div
          className="no-print fixed inset-0 z-[70] flex flex-col items-center justify-center bg-slate-950/90 p-4"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightbox.url}
            alt={lightbox.songLabel}
            className="max-h-[78vh] max-w-full rounded-2xl object-contain shadow-2xl"
          />
          <div className="mt-3 text-center text-white">
            <p className="text-sm font-bold">
              {formatKoreanDate(lightbox.date)} · {lightbox.songLabel}
            </p>
            {lightbox.caption && (
              <p className="mt-1 text-xs text-white/80 max-w-lg">{lightbox.caption}</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

