import type { TeacherComment } from '../types';

/**
 * 일지별 선생님 코멘트(답글)는 기존 성장 리포트 총평 코멘트와 같은
 * `teacher_comments` 테이블을 공유합니다. 실제 테이블에는
 * UNIQUE (student_id, period_key) 제약이 있으므로, 일지 코멘트는
 * `entry:<entryId>:<commentId>` 형식의 period_key 로 한 줄씩 누적 저장합니다.
 * (entryId·commentId 모두 콜론을 쓰지 않아 파싱이 안전합니다.)
 */
export const ENTRY_COMMENT_PREFIX = 'entry:';

export function buildEntryCommentPeriodKey(entryId: string, commentId: string): string {
  return `${ENTRY_COMMENT_PREFIX}${entryId}:${commentId}`;
}

/** 일지 코멘트 period_key 에서 일지 id를 꺼냅니다. 기간 총평 키면 null. */
export function getEntryIdFromPeriodKey(periodKey: string): string | null {
  if (!periodKey.startsWith(ENTRY_COMMENT_PREFIX)) return null;
  const rest = periodKey.slice(ENTRY_COMMENT_PREFIX.length);
  const separator = rest.indexOf(':');
  if (separator <= 0) return null;
  const entryId = rest.slice(0, separator);
  return entryId || null;
}

export function isEntryComment(periodKey: string): boolean {
  return getEntryIdFromPeriodKey(periodKey) !== null;
}

/** 한 일지에 달린 선생님 코멘트만 오래된 순으로 정렬합니다. */
export function getCommentsForEntry(
  comments: TeacherComment[],
  entryId: string
): TeacherComment[] {
  return comments
    .filter((c) => getEntryIdFromPeriodKey(c.periodKey) === entryId)
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
}

/** 일지 id별 코멘트 개수 (목록 카드 배지용). */
export function buildEntryCommentCountMap(
  comments: TeacherComment[]
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const c of comments) {
    const entryId = getEntryIdFromPeriodKey(c.periodKey);
    if (!entryId) continue;
    counts[entryId] = (counts[entryId] ?? 0) + 1;
  }
  return counts;
}
