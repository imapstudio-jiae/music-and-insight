import React, { useMemo } from 'react';
import { BookOpen, ChevronRight, Lock, Music, Sparkles, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { LandingFilter, Student } from '../../types';
import { formatKoreanDate } from '../../utils/dateUtils';
import { sortEntriesNewestFirst } from '../../utils/statsUtils';
import { DivisionBadge } from '../common/DivisionBadge';

interface LandingPageProps {
  onSelectStudent: (student: Student) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onSelectStudent }) => {
  const { students, entries, landingFilter, setLandingFilter } = useApp();

  const tabs: { id: LandingFilter; label: string; count: number }[] = useMemo(() => {
    return [
      { id: 'all', label: '전체', count: students.length },
      {
        id: 'elementary',
        label: '초등',
        count: students.filter((s) => s.division === 'elementary').length,
      },
      {
        id: 'middle',
        label: '중등',
        count: students.filter((s) => s.division === 'middle').length,
      },
      {
        id: 'adult',
        label: '성인',
        count: students.filter((s) => s.division === 'adult').length,
      },
    ];
  }, [students]);

  const filteredStudents = useMemo(() => {
    if (landingFilter === 'all') return students;
    return students.filter((s) => s.division === landingFilter);
  }, [students, landingFilter]);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Intro Hero */}
      <section className="relative w-full overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-9 shadow-sm">
        <div className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-gradient-to-br from-emerald-100/70 via-sky-100/60 to-indigo-100/70 blur-2xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-slate-700">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              <span>I-M-A-P 스튜디오 성장 프로젝트</span>
            </div>
            <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Music &amp; Insight — 사유와 표현의 시간
            </h1>
            <p className="mt-3 text-[15px] sm:text-base leading-relaxed text-slate-600">
              집에서의 혼자 연습과 스튜디오의 레슨을 하나의 흐름으로 연결합니다.
              오늘의 손끝 감각과 마음의 발견을 기록하고, 나만의 성장 리포트를 완성해 보세요.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 w-full sm:w-auto shrink-0">
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 px-4 py-3.5">
              <p className="text-xs sm:text-sm font-semibold text-emerald-700">등록 수강생</p>
              <p className="mt-0.5 text-2xl font-extrabold text-slate-900">{students.length}명</p>
            </div>
            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 px-4 py-3.5">
              <p className="text-xs sm:text-sm font-semibold text-indigo-700">누적 성장 일지</p>
              <p className="mt-0.5 text-2xl font-extrabold text-slate-900">{entries.length}건</p>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Tabs + Student Grid */}
      <section className="mt-7 sm:mt-8">
        <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Users className="w-5 h-5 text-slate-700" />
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">수강생 프로필 선택</h2>
            <span className="text-sm text-slate-500">본인 이름 카드를 눌러 입장하세요</span>
          </div>

          <div className="grid grid-cols-4 sm:inline-flex gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs w-full sm:w-auto">
            {tabs.map((t) => {
              const active = landingFilter === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLandingFilter(t.id)}
                  className={`inline-flex items-center justify-center gap-1 rounded-xl px-2.5 sm:px-3.5 py-2 text-sm font-bold transition ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span>{t.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredStudents.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white/70 p-10 text-center">
            <p className="text-[15px] font-medium text-slate-500">
              해당 구분에 등록된 수강생이 없습니다. 우측 상단 &lsquo;선생님 관리 모드&rsquo;에서 수강생을 등록해 주세요.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredStudents.map((student) => {
              const studentEntries = sortEntriesNewestFirst(
                entries.filter((e) => e.studentId === student.id)
              );
              const latest = studentEntries[0];
              const isAdult = student.division === 'adult';

              return (
                <button
                  key={student.id}
                  type="button"
                  onClick={() => onSelectStudent(student)}
                  className={`group relative flex w-full flex-col justify-between text-left border bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-lg ${
                    isAdult
                      ? 'rounded-2xl border-slate-200 hover:border-slate-400'
                      : 'rounded-3xl border-emerald-200/80 hover:border-emerald-400'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-12 w-12 shrink-0 items-center justify-center font-extrabold text-lg ${
                            isAdult
                              ? 'rounded-xl bg-slate-900 text-white'
                              : 'rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-sm'
                          }`}
                        >
                          {student.name.slice(0, 1)}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-lg font-bold text-slate-900">
                              {student.name}
                            </span>
                            <DivisionBadge division={student.division} />
                            {student.instrument && (
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                                {student.instrument}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-sm font-medium text-slate-500">
                            누적 {studentEntries.length}회 기록
                          </p>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 group-hover:bg-slate-900 group-hover:text-white transition shrink-0">
                        <Lock className="w-3.5 h-3.5" />
                        입장
                      </span>
                    </div>

                    <div className="mt-4 rounded-xl bg-slate-50/90 border border-slate-100 p-3.5">
                      {latest ? (
                        <div className="space-y-1.5 text-sm">
                          <div className="flex items-center justify-between text-xs sm:text-sm text-slate-400">
                            <span>최근 기록 · {formatKoreanDate(latest.date)}</span>
                            <span className="font-bold text-slate-700">{latest.selfScore}/10점</span>
                          </div>
                          <p className="flex items-center gap-1.5 font-semibold text-slate-800 truncate">
                            <Music className="w-4 h-4 text-slate-400 shrink-0" />
                            <span className="truncate">
                              {latest.songTitle?.trim() || latest.practicePiece || '연습 기록'}
                            </span>
                          </p>
                          {latest.textbookProgress && (
                            <p className="flex items-center gap-1.5 text-slate-500 truncate">
                              <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
                              <span className="truncate">{latest.textbookProgress}</span>
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-sm text-slate-400">
                          아직 기록된 일지가 없습니다. 첫 연습을 기록해 보세요!
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between text-sm font-semibold text-slate-500 group-hover:text-slate-900">
                    <span>성장 일지</span>
                    <ChevronRight className="w-4 h-4 transition group-hover:translate-x-0.5" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
};
