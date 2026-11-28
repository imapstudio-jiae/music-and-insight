import React from 'react';
import {
  ArrowLeft,
  Cloud,
  HardDrive,
  LogOut,
  Music2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { STUDIO_HOME_URL } from '../../constants/defaults';
import { useApp } from '../../context/AppContext';
import { DivisionBadge } from '../common/DivisionBadge';

interface HeaderProps {
  onOpenTeacherLogin: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenTeacherLogin }) => {
  const {
    auth,
    activeView,
    activeStudent,
    syncStatus,
    goLanding,
    logout,
    openTeacherDashboard,
  } = useApp();

  const syncBadge =
    syncStatus === 'supabase' ? (
      <span
        className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-medium text-emerald-700"
        title="Supabase 실시간 동기화 활성화됨"
      >
        <Cloud className="w-3.5 h-3.5" />
        실시간 동기화
      </span>
    ) : (
      <span
        className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600"
        title="환경변수 미설정 또는 오프라인으로 로컬 브라우저 저장소에서 동작 중"
      >
        <HardDrive className="w-3.5 h-3.5" />
        로컬 테스트 모드
      </span>
    );

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[var(--border-color)] bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Left: Home back link + Brand Logo */}
        <div className="flex items-center gap-3 min-w-0">
          <a
            href={STUDIO_HOME_URL}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">I-M-A-P 스튜디오 홈</span>
            <span className="sm:hidden">스튜디오 홈</span>
          </a>

          <button
            type="button"
            onClick={goLanding}
            className="flex items-center gap-2.5 text-left min-w-0 group"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-[var(--accent-primary-text)] shadow-sm transition group-hover:scale-105">
              <Music2 className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-base font-bold tracking-tight text-[var(--text-primary)]">
                  Music &amp; Insight
                </span>
                <Sparkles className="hidden sm:inline w-3.5 h-3.5 text-[var(--accent-secondary)] shrink-0" />
              </div>
              <p className="hidden sm:block truncate text-[11px] font-medium text-[var(--text-muted)]">
                사유와 표현의 시간 · I-M-A-P 스튜디오
              </p>
            </div>
          </button>
        </div>

        {/* Right: Sync Badge + Active Context + Teacher Mode */}
        <div className="flex items-center gap-2 shrink-0">
          {syncBadge}

          {auth.role === 'student' && activeStudent && (
            <div className="flex items-center gap-2 rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] pl-3 pr-1.5 py-1">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                {activeStudent.name}
              </span>
              <DivisionBadge division={activeStudent.division} />
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 border border-slate-200 hover:bg-slate-100 transition"
                title="로그아웃 및 수강생 전환"
              >
                <LogOut className="w-3 h-3" />
                <span className="hidden sm:inline">나가기</span>
              </button>
            </div>
          )}

          {auth.role === 'teacher' ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={openTeacherDashboard}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  activeView === 'teacher'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>선생님 관리 모드</span>
              </button>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">로그아웃</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenTeacherLogin}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 shadow-xs transition hover:bg-slate-900 hover:text-white hover:border-slate-900"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>선생님 관리 모드</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

