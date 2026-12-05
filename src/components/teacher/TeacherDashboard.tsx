import React from 'react';
import {
  BookOpen,
  FileBarChart2,
  HelpCircle,
  Share2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { TeacherTab } from '../../types';
import { buildPortfolioShareUrl, copyTextToClipboard } from '../../utils/urlUtils';
import { DivisionBadge } from '../common/DivisionBadge';
import { AllJournalsTab } from './AllJournalsTab';
import { QuestionEditorTab } from './QuestionEditorTab';
import { StudentManagerTab } from './StudentManagerTab';

export const TeacherDashboard: React.FC = () => {
  const { students, entries, teacherTab, setTeacherTab, openGrowthReport, showToast } = useApp();

  const tabs: { id: TeacherTab; label: string; icon: React.ReactNode }[] = [
    { id: 'students', label: '수강생 관리', icon: <Users className="w-4 h-4" /> },
    { id: 'journals', label: '전체 일지 & 대리 입력', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'reports', label: '성장 리포트 & 코멘트', icon: <FileBarChart2 className="w-4 h-4" /> },
    { id: 'questions', label: '질문 문항 편집', icon: <HelpCircle className="w-4 h-4" /> },
  ];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Header Banner */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-xs sm:text-sm font-bold text-white">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>선생님 관리 모드</span>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
              I-M-A-P 스튜디오 통합 관리
            </h1>
            <p className="mt-1 text-[15px] sm:text-sm leading-relaxed text-slate-500">
              수강생 등록·수정, 수업 중 대리 일지 작성, 일지별·기간별 선생님 코멘트, 대상별 질문 문항을 관리할 수 있습니다.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 w-full sm:w-auto shrink-0">
            <div className="rounded-2xl bg-slate-50 border border-slate-200 px-4 py-2.5 text-center">
              <p className="text-xs font-semibold text-slate-500">수강생</p>
              <p className="text-lg font-extrabold text-slate-900">{students.length}명</p>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200 px-4 py-2.5 text-center">
              <p className="text-xs font-semibold text-slate-500">전체 일지</p>
              <p className="text-lg font-extrabold text-slate-900">{entries.length}건</p>
            </div>
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="mt-5 grid grid-cols-2 sm:flex sm:flex-wrap gap-2 border-t border-slate-100 pt-4">
          {tabs.map((tab) => {
            const active = teacherTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTeacherTab(tab.id)}
                className={`inline-flex items-center justify-center gap-2 rounded-2xl px-3.5 sm:px-4 py-2.5 text-sm font-bold transition ${
                  active
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.icon}
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Tab Body */}
      <section className="mt-6">
        {teacherTab === 'students' && <StudentManagerTab />}
        {teacherTab === 'journals' && <AllJournalsTab />}
        {teacherTab === 'questions' && <QuestionEditorTab />}
        {teacherTab === 'reports' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h3 className="text-base font-extrabold text-slate-900">
              수강생별 성장 리포트 &amp; 선생님 코멘트 작성
            </h3>
            <p className="mt-1 text-[15px] sm:text-sm leading-relaxed text-slate-500">
              수강생을 선택하면 A4 성장 리포트 화면으로 이동하여 기간별 통계를 확인하고 &lsquo;선생님의 성장 코멘트&rsquo;를 입력·저장할 수 있습니다.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {students.map((s) => {
                const count = entries.filter((e) => e.studentId === s.id).length;
                return (
                  <div
                    key={s.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-slate-900 hover:bg-white hover:shadow-sm"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-slate-900">{s.name}</span>
                        <DivisionBadge division={s.division} />
                      </div>
                      <p className="mt-1 text-sm text-slate-500">누적 {count}건 기록</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openGrowthReport(s.id)}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-50 px-3 py-2 text-xs sm:text-sm font-bold text-indigo-700 hover:bg-indigo-100"
                      >
                        <FileBarChart2 className="w-4 h-4" />
                        리포트 열기
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const url = buildPortfolioShareUrl(s.id);
                          const ok = await copyTextToClipboard(url);
                          showToast(
                            ok
                              ? `${s.name} 학생의 포트폴리오 공유 링크를 복사했습니다.`
                              : `공유 링크: ${url}`,
                            ok ? 'success' : 'info'
                          );
                        }}
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs sm:text-sm font-bold text-sky-700 hover:bg-sky-100"
                      >
                        <Share2 className="w-4 h-4" />
                        공유 링크 복사
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </main>
  );
};
