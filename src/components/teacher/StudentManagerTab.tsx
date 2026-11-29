import React, { useState } from 'react';
import {
  Edit3,
  ExternalLink,
  FileBarChart2,
  Music,
  Plus,
  Share2,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { DEFAULT_TEACHER_NAME, INSTRUMENT_PRESETS } from '../../constants/defaults';
import { useApp } from '../../context/AppContext';
import type { Division, Student } from '../../types';
import { buildPortfolioShareUrl, copyTextToClipboard } from '../../utils/urlUtils';
import { DivisionBadge } from '../common/DivisionBadge';

export const StudentManagerTab: React.FC = () => {
  const {
    students,
    entries,
    addStudent,
    editStudent,
    removeStudent,
    openStudentDashboard,
    openGrowthReport,
    showToast,
  } = useApp();

  const [name, setName] = useState('');
  const [division, setDivision] = useState<Division>('elementary');
  const [pin, setPin] = useState('');
  const [instrument, setInstrument] = useState('');
  const [teacher, setTeacher] = useState(DEFAULT_TEACHER_NAME);
  const [bio, setBio] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('수강생 이름을 입력해 주세요.', 'error');
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      showToast('PIN 번호는 숫자 4자리로 입력해 주세요.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await addStudent({
        name: name.trim(),
        division,
        pin,
        instrument: instrument.trim(),
        teacher: teacher.trim() || DEFAULT_TEACHER_NAME,
        bio: bio.trim(),
      });
      setName('');
      setDivision('elementary');
      setPin('');
      setInstrument('');
      setTeacher(DEFAULT_TEACHER_NAME);
      setBio('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '등록 중 오류가 발생했습니다.';
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    if (!editingStudent.name.trim()) {
      showToast('이름을 입력해 주세요.', 'error');
      return;
    }
    if (!/^\d{4}$/.test(editingStudent.pin)) {
      showToast('PIN 번호는 숫자 4자리여야 합니다.', 'error');
      return;
    }

    await editStudent({
      ...editingStudent,
      name: editingStudent.name.trim(),
      instrument: editingStudent.instrument?.trim() ?? '',
      teacher: editingStudent.teacher?.trim() || DEFAULT_TEACHER_NAME,
      bio: editingStudent.bio?.trim() ?? '',
    });
    setEditingStudent(null);
  };

  return (
    <div className="space-y-6">
      {/* Add New Student Card */}
      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4"
      >
        <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
          <UserPlus className="w-4 h-4 text-indigo-600" />
          신규 수강생 등록
        </h3>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1">이름</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="예: 홍길동"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1">구분</label>
            <select
              value={division}
              onChange={(e) => setDivision(e.target.value as Division)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            >
              <option value="elementary">초등부</option>
              <option value="middle">중등부</option>
              <option value="adult">성인부</option>
            </select>
          </div>
          <div>
            <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1">4자리 PIN</label>
            <input
              type="text"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="숫자 4자리"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono focus:border-slate-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1">
              악기
            </label>
            <input
              type="text"
              list="instrument-presets"
              value={instrument}
              onChange={(e) => setInstrument(e.target.value)}
              placeholder="예: 통기타, 일렉기타, 베이스, 드럼"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
            <datalist id="instrument-presets">
              {INSTRUMENT_PRESETS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1">
              담당 강사
            </label>
            <input
              type="text"
              value={teacher}
              onChange={(e) => setTeacher(e.target.value)}
              placeholder={DEFAULT_TEACHER_NAME}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1">
              한 줄 소개 / 음악 목표
            </label>
            <input
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="예: 좋아하는 곡을 끝까지 완주하기"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {['통기타', '일렉기타', '베이스', '드럼'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setInstrument(preset)}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                  instrument === preset
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 transition"
          >
            <Plus className="w-4 h-4" />
            등록하기
          </button>
        </div>
      </form>

      {/* Student List */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
        <div className="border-b border-slate-100 px-5 py-3.5 flex items-center justify-between">
          <h3 className="text-base font-extrabold text-slate-900">
            등록된 수강생 목록 ({students.length}명)
          </h3>
        </div>

        <div className="divide-y divide-slate-100">
          {students.map((student) => {
            const count = entries.filter((e) => e.studentId === student.id).length;
            const isEditing = editingStudent?.id === student.id;

            return (
              <div key={student.id} className="p-4 sm:px-5">
                {isEditing && editingStudent ? (
                  <form onSubmit={handleSaveEdit} className="space-y-3">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <input
                        type="text"
                        value={editingStudent.name}
                        onChange={(e) =>
                          setEditingStudent({ ...editingStudent, name: e.target.value })
                        }
                        placeholder="이름"
                        className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                      />
                      <select
                        value={editingStudent.division}
                        onChange={(e) =>
                          setEditingStudent({
                            ...editingStudent,
                            division: e.target.value as Division,
                          })
                        }
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="elementary">초등부</option>
                        <option value="middle">중등부</option>
                        <option value="adult">성인부</option>
                      </select>
                      <input
                        type="text"
                        maxLength={4}
                        value={editingStudent.pin}
                        onChange={(e) =>
                          setEditingStudent({
                            ...editingStudent,
                            pin: e.target.value.replace(/\D/g, '').slice(0, 4),
                          })
                        }
                        placeholder="PIN 4자리"
                        className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <input
                        type="text"
                        list="instrument-presets"
                        value={editingStudent.instrument ?? ''}
                        onChange={(e) =>
                          setEditingStudent({ ...editingStudent, instrument: e.target.value })
                        }
                        placeholder="악기 (예: 통기타, 일렉기타, 베이스, 드럼)"
                        className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={editingStudent.teacher ?? DEFAULT_TEACHER_NAME}
                        onChange={(e) =>
                          setEditingStudent({ ...editingStudent, teacher: e.target.value })
                        }
                        placeholder="담당 강사"
                        className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={editingStudent.bio ?? ''}
                        onChange={(e) =>
                          setEditingStudent({ ...editingStudent, bio: e.target.value })
                        }
                        placeholder="한 줄 소개 / 음악 목표"
                        className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>

                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setEditingStudent(null)}
                        className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-600"
                      >
                        취소
                      </button>
                      <button
                        type="submit"
                        className="rounded-xl bg-slate-900 px-4 py-1.5 text-xs font-bold text-white"
                      >
                        저장
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 font-bold text-slate-800">
                        {student.name.slice(0, 1)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900">{student.name}</span>
                          <DivisionBadge division={student.division} />
                          {student.instrument && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                              <Music className="w-3 h-3" />
                              {student.instrument}
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                          PIN: <span className="font-mono font-semibold">{student.pin}</span> · 담당:{' '}
                          {student.teacher || DEFAULT_TEACHER_NAME} · 누적 {count}건
                        </p>
                        {student.bio && (
                          <p className="mt-1 text-xs sm:text-sm text-slate-600">{student.bio}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openStudentDashboard(student.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        일지장 열기
                      </button>
                      <button
                        type="button"
                        onClick={() => openGrowthReport(student.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                      >
                        <FileBarChart2 className="w-3.5 h-3.5" />
                        리포트·코멘트
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const url = buildPortfolioShareUrl(student.id);
                          const ok = await copyTextToClipboard(url);
                          showToast(
                            ok
                              ? `${student.name} 학생의 포트폴리오 공유 링크를 복사했습니다.`
                              : `공유 링크: ${url}`,
                            ok ? 'success' : 'info'
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-100"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        공유 링크
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingStudent({
                            ...student,
                            instrument: student.instrument ?? '',
                            teacher: student.teacher || DEFAULT_TEACHER_NAME,
                            bio: student.bio ?? '',
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        수정
                      </button>

                      {confirmDeleteId === student.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              void removeStudent(student.id);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded-xl bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white"
                          >
                            삭제 확인
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600"
                          >
                            취소
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(student.id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          삭제
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
