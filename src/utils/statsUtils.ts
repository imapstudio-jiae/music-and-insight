import type { JournalEntry } from '../types';

export interface TagCount {
  tag: string;
  count: number;
}

export interface ScorePoint {
  entryId: string;
  date: string;
  score: number;
  piece: string;
}

export interface StudentStats {
  totalEntries: number;
  uniqueDays: number;
  homeCount: number;
  studioCount: number;
  homePct: number;
  studioPct: number;
  totalPracticeMinutes: number;
  averagePracticeMinutes: number;
  averageScore: number;
  highestScore: number;
  scoreTrendDelta: number;
  scorePoints: ScorePoint[];
  topPracticePoints: TagCount[];
  topMoodTags: TagCount[];
  latestEntry: JournalEntry | null;
  repertoireList: string[];
  songList: string[];
}

function getTopTags(entries: JournalEntry[], selector: (entry: JournalEntry) => string[], limit = 4): TagCount[] {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    for (const raw of selector(entry)) {
      const tag = raw.trim();
      if (!tag) continue;
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'ko'))
    .slice(0, limit);
}

export function sortEntriesNewestFirst(entries: JournalEntry[]): JournalEntry[] {
  return [...entries].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function computeStudentStats(entries: JournalEntry[]): StudentStats {
  const sortedNewest = sortEntriesNewestFirst(entries);
  const chronological = [...sortedNewest].reverse();

  const totalEntries = sortedNewest.length;
  const uniqueDays = new Set(sortedNewest.map((e) => e.date)).size;
  const homeCount = sortedNewest.filter((e) => e.location === 'home').length;
  const studioCount = sortedNewest.filter((e) => e.location === 'studio').length;

  const homePct = totalEntries > 0 ? Math.round((homeCount / totalEntries) * 100) : 0;
  const studioPct = totalEntries > 0 ? 100 - homePct : 0;

  const timedEntries = sortedNewest.filter(
    (e) => typeof e.practiceMinutes === 'number' && e.practiceMinutes > 0
  );
  const totalPracticeMinutes = timedEntries.reduce(
    (acc, e) => acc + (e.practiceMinutes ?? 0),
    0
  );
  const averagePracticeMinutes =
    timedEntries.length > 0 ? Math.round(totalPracticeMinutes / timedEntries.length) : 0;

  const scores = chronological.map((e) => e.selfScore);
  const averageScore =
    scores.length > 0 ? Number((scores.reduce((acc, s) => acc + s, 0) / scores.length).toFixed(1)) : 0;
  const highestScore = scores.length > 0 ? Math.max(...scores) : 0;
  const scoreTrendDelta =
    scores.length >= 2 ? Number((scores[scores.length - 1] - scores[0]).toFixed(1)) : 0;

  const scorePoints: ScorePoint[] = chronological.slice(-14).map((e) => ({
    entryId: e.id,
    date: e.date,
    score: e.selfScore,
    piece: e.songTitle?.trim() || e.practicePiece || '연습 기록',
  }));

  const topPracticePoints = getTopTags(sortedNewest, (e) => e.practicePoints, 4);
  const topMoodTags = getTopTags(sortedNewest, (e) => e.moodTags, 4);

  const latestWithTextbook = sortedNewest.find((e) => e.textbookProgress.trim().length > 0) ?? sortedNewest[0] ?? null;

  const songSet = new Set<string>();
  const repertoireSet = new Set<string>();
  for (const e of sortedNewest) {
    const song = (e.songTitle ?? '').trim();
    const piece = e.practicePiece.trim();
    if (song) {
      songSet.add(song);
      repertoireSet.add(piece ? `${song} (${piece})` : song);
    } else if (piece) {
      repertoireSet.add(piece);
    }
  }

  return {
    totalEntries,
    uniqueDays,
    homeCount,
    studioCount,
    homePct,
    studioPct,
    totalPracticeMinutes,
    averagePracticeMinutes,
    averageScore,
    highestScore,
    scoreTrendDelta,
    scorePoints,
    topPracticePoints,
    topMoodTags,
    latestEntry: latestWithTextbook,
    repertoireList: Array.from(repertoireSet),
    songList: Array.from(songSet),
  };
}
