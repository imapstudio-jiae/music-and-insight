import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  Clock,
  Edit3,
  ExternalLink,
  Home,
  MessageCircle,
  Music2,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { DEFAULT_TEACHER_NAME, QUESTION_SECTION_LABELS } from '../../constants/defaults';
import { useApp } from '../../context/AppContext';
import type { JournalEntry } from '../../types';
import { formatKoreanDate, formatKoreanDateTime } from '../../utils/dateUtils';
import { getCommentsForEntry } from '../../utils/commentUtils';
import { normalizeSafeExternalUrl } from '../../utils/urlUtils';

interface JournalDetailModalProps {
  entry: JournalEntry | null;
  onClose: () => void;
  onEdit: (entry: JournalEntry) => void;
  onDelete: (entryId: string) => Promise<void>;
}

export const JournalDetailModal: React.FC<JournalDetailModalProps> = ({
  entry,
  onClose,
  onEdit,
  onDelete,
}) => {
  const {
    students,
    comments,
    auth,
    isShareMode,
    addJournalComment,
    removeJournalComment,
    showToast,
  } = useApp();

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [confirmDeleteCommentId, setConfirmDeleteCommentId] = useState<string | null>(null);
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null);

  if (!entry) return null;

  const isTeacher = !isShareMode && auth.role === 'teacher';
  const student = students.find((s) => s.id === entry.studentId) ?? null;
  const teacherName = student?.teacher?.trim() || DEFAULT_TEACHER_NAME;
  const entryComments = getCommentsForEntry(comments, entry.id);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(entry.id);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  const handleAddComment = async () => {
    if (!commentDraft.trim()) {
      showToast('코멘트 내용을 입력해 주세요.', 'error');
      return;
    }
    setSubmittingComment(true);
    try {
      await addJournalComment(entry.id, entry.studentId, commentDraft);
      setCommentDraft('');
    } catch (err) {
      console.error('[Music & Insight] Failed to save journal comment:', err);
      showToast('코멘트 저장에 실패했습니다. 잠시 후 다시 시도해 주세요.', 'error');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    setDeletingCommentId(commentId);
    try {
      await removeJournalComment(commentId);
      setConfirmDeleteCommentId(null);
    } catch (err) {
      console.error('[Music & Insight] Failed to delete journal comment:', err);
      showToast('코멘트 삭제에 실패했습니다. 잠시 후 다시 시도해 주세요.', 'error');
    } finally {
      setDeletingCommentId(null);
    }
  };

  const filledInsights = entry.insightAnswers.filter((a) => a.answer.trim().length > 0);
  const safeMediaUrl = normalizeSafeExternalUrl(entry.mediaUrl);
  const hasMinutes = typeof entry.practiceMinutes === 'number' && entry.practiceMinutes > 0;
  const showCommentSection = isTeacher || entryComments.length > 0;

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
        onClick={onClose}
      >
        <div
          className="relative my-auto w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--border-color)] bg-white p-5 sm:p-7 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-700">
                  <Calendar className="w-4 h-4 text-[var(--accent-secondary)]" />
                  {formatKoreanDate(entry.date)}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    entry.location === 'studio'
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {entry.location === 'studio' ? (
                    <>
                      <Music2 className="w-3 h-3" />
                      <span>스튜디오 레슨</span>
                    </>
                  ) : (
                    <>
                      <Home className="w-3 h-3" />
                      <span>집에서 연습</span>
                    </>
                  )}
                </span>
                <span className="rounded-full bg-slate-900 px-3 py-0.5 text-xs font-extrabold text-white">
                  스스로 점수 {entry.selfScore} / 10점
                </span>
                {hasMinutes && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    <Clock className="w-3 h-3" />
                    {entry.practiceMinutes}분 연습
                  </span>
                )}
              </div>

              <h3 className="mt-2 text-xl font-extrabold text-slate-900">
                {entry.songTitle?.trim()
                  ? entry.practicePiece
                    ? `${entry.songTitle} · ${entry.practicePiece}`
                    : entry.songTitle
                  : entry.practicePiece || '자유 연습 기록'}
              </h3>
              {entry.textbookProgress && (
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <BookOpen className="w-3.5 h-3.5" />
                  {entry.textbookProgress}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-5 space-y-5">
            {/* Block 1 */}
            <section className="rounded-2xl bg-[var(--bg-subtle)] p-4 space-y-3">
              <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
                연습 체크 &amp; 자기 평가
              </h4>
              {entry.practicePoints.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {entry.practicePoints.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-white border border-[var(--border-color)] px-3 py-1 text-xs sm:text-sm font-semibold text-slate-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[15px] sm:text-sm leading-relaxed">
                <div className="rounded-xl bg-white p-3.5 border border-slate-100">
                  <p className="text-xs sm:text-sm font-bold text-emerald-600">잘 된 점</p>
                  <p className="mt-1 text-slate-700">{entry.goodPoint || '작성된 내용 없음'}</p>
                </div>
                <div className="rounded-xl bg-white p-3.5 border border-slate-100">
                  <p className="text-xs sm:text-sm font-bold text-slate-600">아쉬운 점</p>
                  <p className="mt-1 text-slate-700">{entry.improvePoint || '작성된 내용 없음'}</p>
                </div>
              </div>
            </section>

            {/* Block 2: Insight */}
            {filledInsights.length > 0 && (
              <section className="space-y-2.5">
                <h4 className="flex items-center gap-1.5 text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <Sparkles className="w-4 h-4 text-[var(--accent-secondary)]" />
                  과정과 발견 (Insight)
                </h4>
                <div className="space-y-2.5">
                  {filledInsights.map((ans) => (
                    <div
                      key={ans.questionId}
                      className="rounded-2xl border border-slate-200 bg-white p-4"
                    >
                      <span className="inline-block rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
                        {QUESTION_SECTION_LABELS[ans.section]}
                      </span>
                      <p className="mt-1.5 text-sm font-bold text-slate-700">{ans.questionText}</p>
                      <p className="mt-1.5 text-[15px] sm:text-base leading-relaxed text-slate-900 whitespace-pre-wrap">
                        {ans.answer}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Block 3: Mood & Closing & Photos */}
            <section className="space-y-3">
              <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
                연습 느낌 &amp; 마무리 기록
              </h4>
              {entry.moodTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {entry.moodTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-indigo-50 border border-indigo-100 px-3 py-1 text-xs sm:text-sm font-semibold text-indigo-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
              {entry.closingNote && (
                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4">
                  <p className="text-xs sm:text-sm font-bold text-slate-500">나에게 주는 칭찬 / 다음 다짐</p>
                  <p className="mt-1 text-[15px] sm:text-base font-medium leading-relaxed text-slate-800">{entry.closingNote}</p>
                </div>
              )}

              {safeMediaUrl && (
                <a
                  href={safeMediaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-sky-900 transition hover:bg-sky-100"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-sky-700">연주 영상 링크</p>
                    <p className="mt-0.5 truncate text-sm font-medium text-sky-900">{safeMediaUrl}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-sky-700 border border-sky-200 shrink-0">
                    <ExternalLink className="w-3.5 h-3.5" />
                    바로 보기
                  </span>
                </a>
              )}

              {entry.photos.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                  {entry.photos.map((ph) => (
                    <button
                      key={ph.id}
                      type="button"
                      onClick={() => setLightboxUrl(ph.url)}
                      className="group overflow-hidden rounded-2xl border border-slate-200 bg-slate-100"
                    >
                      <img
                        src={ph.url}
                        alt={ph.name ?? '첨부 이미지'}
                        className="h-32 w-full object-cover transition group-hover:scale-105"
                      />
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Teacher Comments (일지별 답글) */}
          {showCommentSection && (
            <section className="mt-5 rounded-2xl border-2 border-indigo-200 bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="flex items-center gap-2 text-sm sm:text-base font-extrabold text-slate-900">
                  <MessageCircle className="w-4 h-4 text-indigo-600" />
                  <span>선생님 코멘트</span>
                  {entryComments.length > 0 && (
                    <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-extrabold text-white">
                      {entryComments.length}
                    </span>
                  )}
                </h4>
                {isTeacher && entryComments.length > 0 && (
                  <span className="text-xs font-semibold text-slate-600">
                    기존 코멘트는 지우지 않고 계속 쌓입니다
                  </span>
                )}
              </div>

              {entryComments.length === 0 ? (
                <p className="mt-2 rounded-xl bg-slate-50 px-3.5 py-3 text-[15px] sm:text-sm font-medium text-slate-600">
                  {isTeacher
                    ? '아직 이 일지에 선생님 코멘트가 없습니다. 아래에서 첫 코멘트를 남겨 보세요.'
                    : '아직 선생님 코멘트가 없습니다.'}
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {entryComments.map((c) => (
                    <li
                      key={c.id}
                      className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-sm font-extrabold text-indigo-950">
                            {teacherName} 선생님
                          </span>
                          <span className="text-xs font-semibold text-slate-600">
                            {formatKoreanDateTime(c.updatedAt)}
                          </span>
                        </div>

                        {isTeacher &&
                          (confirmDeleteCommentId === c.id ? (
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                disabled={deletingCommentId === c.id}
                                onClick={() => void handleDeleteComment(c.id)}
                                className="rounded-lg bg-rose-600 px-2 py-1 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                              >
                                {deletingCommentId === c.id ? '삭제 중...' : '삭제'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCommentId(null)}
                                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50"
                              >
                                취소
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCommentId(c.id)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="w-3 h-3" />
                              삭제
                            </button>
                          ))}
                      </div>
                      <p className="mt-1.5 whitespace-pre-wrap text-[15px] sm:text-base font-medium leading-relaxed text-slate-900">
                        {c.comment}
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              {isTeacher && (
                <div className="mt-3 rounded-xl border border-slate-300 bg-slate-50 p-3 sm:p-3.5">
                  <label
                    htmlFor={`journal-comment-input-${entry.id}`}
                    className="text-xs sm:text-sm font-extrabold text-slate-800"
                  >
                    새 코멘트
                  </label>
                  <textarea
                    id={`journal-comment-input-${entry.id}`}
                    rows={3}
                    value={commentDraft}
                    onChange={(e) => setCommentDraft(e.target.value)}
                    placeholder="이 일지에 대한 피드백을 남겨 주세요. 등록하면 학생 일지 화면에도 바로 보입니다."
                    className="mt-1.5 w-full resize-y rounded-xl border-2 border-slate-300 bg-white px-3 py-2.5 text-[15px] sm:text-base font-medium leading-relaxed text-slate-900 placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                  />
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-600">
                      기존 코멘트는 그대로 남고, 새 코멘트가 아래에 더해집니다.
                    </p>
                    <button
                      type="button"
                      disabled={submittingComment || !commentDraft.trim()}
                      onClick={() => void handleAddComment()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-extrabold text-white hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-600 disabled:opacity-100 transition"
                    >
                      <Send className="w-4 h-4" />
                      {submittingComment ? '등록 중...' : '코멘트 등록'}
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Footer Actions */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-rose-600">
                  이 일지를 정말 삭제할까요?
                </span>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDelete}
                  className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                >
                  {deleting ? '삭제 중...' : '삭제 확인'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  취소
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-100 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                삭제
              </button>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onEdit(entry)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
                수정하기
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/85 p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <img
            src={lightboxUrl}
            alt="확대 이미지"
            className="max-h-[90vh] max-w-full rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </>
  );
};
