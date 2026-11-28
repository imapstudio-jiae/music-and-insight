import React, { useMemo, useState } from 'react';
import { BookOpen, Home, Music2, Plus, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { JournalEntry, PracticeLocation, Student } from '../../types';
import { formatKoreanDate } from '../../utils/dateUtils';
import { sortEntriesNewestFirst } from '../../utils/statsUtils';
import { DivisionBadge } from '../common/DivisionBadge';
import { JournalDetailModal } from '../dashboard/JournalDetailModal';
import { JournalFormModal } from '../journal/JournalFormModal';

export const AllJournalsTab: React.FC = () => {
  const { students, entries, removeJournalEntry } = useApp();

  const [selectedStudentFilter, setSelectedStudentFilter] = useState<string>('all');
  const [locationFilter, setLocationFilter] = useState<'all' | PracticeLocation>('all');
  const [search, setSearch] = useState('');

  // Quick proxy entry state
  const [proxyStudentId, setProxyStudentId] = useState<string>(students[0]?.id ?? '');
  const [formOpen, setFormOpen] = useState(false);
  const [formStudent, setFormStudent] = useState<Student | null>(null);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [detailEntry, setDetailEntry] = useState<JournalEntry | null>(null);

  const studentMap = useMemo(() => {
    const m = new Map<string, Student>();
    for (const s of students) m.set(s.id, s);
    return m;
  }, [students]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortEntriesNewestFirst(entries).filter((e) => {
      if (selectedStudentFilter !== 'all' && e.studentId !== selectedStudentFilter) return false;
      if (locationFilter !== 'all' && e.location !== locationFilter) return false;
      if (!q) return true;
      const stu = studentMap.get(e.studentId);
      const hay = [
        stu?.name ?? '',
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

  const handleOpenProxyWrite = () => {
    const target = studentMap.get(proxyStudentId) ?? students[0];
    if (!target) return;
    setEditingEntry(null);
    setFormStudent(target);
    setFormOpen(true);
  };

  const handleEditFromDetail = (entry: JournalEntry) => {
    const target = studentMap.get(entry.studentId);
    if (!target) return;
    setDetailEntry(null);
    setFormStudent(target);
    setEditingEntry(entry);
    setFormOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Quick Proxy Entry Box */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50/70 to-sky-50/60 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900">
            수업 중 빠른 대리 입력
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            스튜디오 레슨 직후 강사가 수강생을 선택해 바로 일지를 대신 기록할 수 있습니다.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={proxyStudentId || students[0]?.id || ''}
            onChange={(e) => setProxyStudentId(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none"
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
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            대리 일지 작성
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedStudentFilter}
            onChange={(e) => setSelectedStudentFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 focus:outline-none"
          >
            <option value="all">전체 수강생 ({entries.length}건)</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            {(
              [
                { id: 'all', label: '전체 장소' },
                { id: 'home', label: '🏠 집' },
                { id: 'studio', label: '🎵 스튜디오' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLocationFilter(tab.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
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

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="이름·곡·교재 검색"
            className="w-48 rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
          />
        </div>
      </div>

      {/* Entries Feed */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
          조건에 해당하는 일지가 없습니다.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((entry) => {
            const stu = studentMap.get(entry.studentId);
            return (
              <div
                key={entry.id}
                onClick={() => setDetailEntry(entry)}
                className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-slate-400 hover:shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-sm text-slate-900">
                      {stu?.name ?? '알 수 없음'}
                    </span>
                    {stu && <DivisionBadge division={stu.division} />}
                    <span className="text-xs font-medium text-slate-500">
                      {formatKoreanDate(entry.date)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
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
                  </div>

                  <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white">
                    {entry.selfScore}/10점
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-bold text-slate-800">
                    {entry.practicePiece || '자유 연습'}
                  </span>
                  {entry.textbookProgress && (
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <BookOpen className="w-3 h-3" />
                      {entry.textbookProgress}
                    </span>
                  )}
                </div>
                {entry.goodPoint && (
                  <p className="mt-1.5 text-xs text-slate-600 line-clamp-1">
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
        onClose={() => setDetailEntry(null)}
        onEdit={handleEditFromDetail}
        onDelete={removeJournalEntry}
      />

      {formStudent && (
        <JournalFormModal
          isOpen={formOpen}
          student={formStudent}
          editingEntry={editingEntry}
          enteredBy="teacher"
          onClose={() => {
            setFormOpen(false);
            setEditingEntry(null);
            setFormStudent(null);
          }}
        />
      )}
    </div>
  );
};

