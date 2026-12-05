import React, { useMemo, useState } from 'react';
import { BookOpen, Home, MessageCircle, Music2, Plus, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { JournalEntry, PracticeLocation, Student } from '../../types';
import { buildEntryCommentCountMap } from '../../utils/commentUtils';
import { formatKoreanDate } from '../../utils/dateUtils';
import { sortEntriesNewestFirst } from '../../utils/statsUtils';
import { DivisionBadge } from '../common/DivisionBadge';
import { JournalDetailModal } from '../dashboard/JournalDetailModal';
import { JournalFormModal } from '../journal/JournalFormModal';

export const AllJournalsTab: React.FC = () => {
  const {
    students,
    entries,
    comments,
    modal,
    openJournalDetail,
    openJournalForm,
    closeModal,
    removeJournalEntry,
  } = useApp();

  const [selectedStudentFilter, setSelectedStudentFilter] = useState<string>('all');
  const [locationFilter, setLocationFilter] = useState<'all' | PracticeLocation>('all');
  const [search, setSearch] = useState('');

  // Quick proxy entry state
  const [proxyStudentId, setProxyStudentId] = useState<string>(students[0]?.id ?? '');

  const studentMap = useMemo(() => {
    const m = new Map<string, Student>();
    for (const s of students) m.set(s.id, s);
    return m;
  }, [students]);

  const commentCounts = useMemo(() => buildEntryCommentCountMap(comments), [comments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortEntriesNewestFirst(entries).filter((e) => {
      if (selectedStudentFilter !== 'all' && e.studentId !== selectedStudentFilter) return false;
      if (locationFilter !== 'all' && e.location !== locationFilter) return false;
      if (!q) return true;
      const stu = studentMap.get(e.studentId);
      const hay = [
        stu?.name ?? '',
        e.songTitle ?? '',
        e.practicePiece,
        e.textbookProgress,
        e.goodPoint,
        e.improvePoint,
        e.closingNote,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [entries, selectedStudentFilter, locationFilter, search, studentMap]);

  const detailEntry =
    modal?.type === 'journal-detail'
      ? entries.find((e) => e.id === modal.entryId) ?? null
      : null;

  const isFormOpen = modal?.type === 'journal-form';
  const formStudent = isFormOpen ? studentMap.get(modal.studentId) ?? null : null;
  const editingEntry =
    isFormOpen && modal.editingEntryId
      ? entries.find((e) => e.id === modal.editingEntryId) ?? null
      : null;

  const handleOpenProxyWrite = () => {
    const target = studentMap.get(proxyStudentId) ?? students[0];
    if (!target) return;
    openJournalForm({
      studentId: target.id,
      editingEntryId: null,
      enteredBy: 'teacher',
    });
  };

  const handleEditFromDetail = (entry: JournalEntry) => {
    openJournalForm({
      studentId: entry.studentId,
      editingEntryId: entry.id,
      enteredBy: 'teacher',
      replace: true,
    });
  };

  return (
    <div className="space-y-5">
      {/* Quick Proxy Entry Box */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50/70 to-sky-50/60 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">
            수업 중 빠른 대리 입력
          </h3>
          <p className="text-[15px] sm:text-sm text-slate-600 mt-0.5">
            스튜디오 레슨 직후 강사가 수강생을 선택해 바로 일지를 대신 기록할 수 있습니다.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 w-full sm:w-auto">
          <select
            value={proxyStudentId || students[0]?.id || ''}
            onChange={(e) => setProxyStudentId(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-slate-800 focus:outline-none"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={students.length === 0}
            onClick={handleOpenProxyWrite}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50 transition"
          >
            <Plus className="w-4 h-4" />
            대리 일지 작성
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <select
            value={selectedStudentFilter}
            onChange={(e) => setSelectedStudentFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 focus:outline-none"
          >
            <option value="all">전체 수강생 ({entries.length}건)</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-3 sm:inline-flex rounded-xl border border-slate-200 bg-white p-1">
            {(
              [
                { id: 'all', label: '전체 장소' },
                { id: 'home', label: '집' },
                { id: 'studio', label: '스튜디오' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLocationFilter(tab.id)}
                className={`rounded-lg px-2.5 py-2 sm:py-1.5 text-xs sm:text-sm font-bold transition ${
                  locationFilter === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full sm:w-56">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="이름·곡·교재 검색"
            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2.5 sm:py-2 text-[15px] sm:text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>
      </div>

      {/* Entries Feed */}
      <p className="text-[15px] sm:text-sm font-medium text-slate-600">
        일지 카드를 클릭하면 전체 내용이 열리고, 그 아래 <strong className="font-extrabold text-slate-900">선생님 코멘트</strong> 칸에서 바로 답글을 남길 수 있습니다.
      </p>
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-[15px] text-slate-500">
          조건에 해당하는 일지가 없습니다.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((entry) => {
            const stu = studentMap.get(entry.studentId);
            const commentCount = commentCounts[entry.id] ?? 0;
            return (
              <div
                key={entry.id}
                onClick={() => openJournalDetail(entry.id)}
                className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 transition hover:border-slate-400 hover:shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-base text-slate-900">
                      {stu?.name ?? '알 수 없음'}
                    </span>
                    {stu && <DivisionBadge division={stu.division} />}
                    <span className="text-sm font-medium text-slate-500">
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
                        <Music2 className="w-3.5 h-3.5" />
                      ) : (
                        <Home className="w-3.5 h-3.5" />
                      )}
                      {entry.location === 'studio' ? '스튜디오' : '집'}
                    </span>
                    {commentCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-extrabold text-indigo-800">
                        <MessageCircle className="w-3 h-3" />
                        선생님 코멘트 {commentCount}
                      </span>
                    )}
                  </div>

                  <span className="rounded-full bg-slate-900 px-3 py-0.5 text-xs sm:text-sm font-bold text-white">
                    {entry.selfScore}/10점
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[15px] sm:text-sm">
                  <span className="font-bold text-slate-800">
                    {entry.songTitle?.trim()
                      ? entry.practicePiece
                        ? `${entry.songTitle} · ${entry.practicePiece}`
                        : entry.songTitle
                      : entry.practicePiece || '자유 연습'}
                  </span>
                  {typeof entry.practiceMinutes === 'number' && entry.practiceMinutes > 0 && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                      {entry.practiceMinutes}분
                    </span>
                  )}
                  {entry.textbookProgress && (
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <BookOpen className="w-3.5 h-3.5" />
                      {entry.textbookProgress}
                    </span>
                  )}
                </div>
                {entry.goodPoint && (
                  <p className="mt-1.5 text-[15px] sm:text-sm text-slate-600 line-clamp-1">
                    잘 된 점: {entry.goodPoint}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <JournalDetailModal
        entry={detailEntry}
        onClose={closeModal}
        onEdit={handleEditFromDetail}
        onDelete={removeJournalEntry}
      />

      {formStudent && (
        <JournalFormModal
          isOpen={isFormOpen}
          student={formStudent}
          editingEntry={editingEntry}
          enteredBy="teacher"
          onClose={closeModal}
        />
      )}
    </div>
  );
};
