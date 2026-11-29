import React from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  Cloud,
  HardDrive,
  LogOut,
  Music2,
  Share2,
  ShieldCheck,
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
    isShareMode,
    syncStatus,
    goBack,
    goLanding,
    logout,
    openTeacherDashboard,
  } = useApp();

  if (isShareMode) {
    return (
      <header className="no-print sticky top-0 z-40 w-full border-b border-[var(--border-color)] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-[var(--accent-primary-text)] shadow-sm">
              <Music2 className="w-4 h-4" />
            </span>
            <div>
              <span className="block whitespace-nowrap text-[15px] sm:text-base font-bold tracking-tight text-[var(--text-primary)]">
                Music &amp; Insight
              </span>
              <p className="hidden sm:block whitespace-nowrap text-[11px] font-medium text-[var(--text-muted)]">
                I-M-A-P 스튜디오 · 개인 성장 포트폴리오
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 sm:px-3 py-1 text-xs font-semibold text-indigo-700 whitespace-nowrap">
              <Share2 className="w-3.5 h-3.5" />
              읽기 전용 공유
            </span>
            <a
              href={STUDIO_HOME_URL}
              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 whitespace-nowrap"
            >
              I-M-A-P 스튜디오
            </a>
          </div>
        </div>
      </header>
    );
  }

  const showSubViewBack =
    (auth.role === 'student' && activeView !== 'student-dashboard') ||
    (auth.role === 'teacher' && activeView !== 'teacher');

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
    <header className="no-print sticky top-0 z-40 w-full border-b border-[var(--border-color)] bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
        {/* Left: Back Arrow (sub-views) or Studio Home Link (top view) + Brand Logo */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {showSubViewBack ? (
            <button
              type="button"
              onClick={goBack}
              className="inline-flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 active:scale-95"
              aria-label="뒤로 가기"
              title="뒤로 가기"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          ) : (
            <a
              href={STUDIO_HOME_URL}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 shrink-0 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">I-M-A-P 스튜디오 홈</span>
              <span className="sm:hidden">홈</span>
            </a>
          )}

          <button
            type="button"
            onClick={goLanding}
            className="flex items-center gap-2 text-left shrink-0 group"
          >
            <span className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-[var(--accent-primary-text)] shadow-sm transition group-hover:scale-105">
              <Music2 className="w-4 h-4" />
            </span>
            <div>
              <span className="block whitespace-nowrap text-[15px] sm:text-base font-bold tracking-tight text-[var(--text-primary)]">
                Music &amp; Insight
              </span>
              <p className="hidden sm:block whitespace-nowrap text-[11px] font-medium text-[var(--text-muted)]">
                사유와 표현의 시간 · I-M-A-P 스튜디오
              </p>
            </div>
          </button>
        </div>

        {/* Right: Sync Badge + Active Session + Compact Logout / Teacher Entry */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {syncBadge}

          {auth.role === 'student' && activeStudent && (
            <>
              <div className="flex items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] px-2.5 sm:px-3 py-1 sm:py-1.5">
                <span className="whitespace-nowrap text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                  {activeStudent.name}
                </span>
                <span className="hidden sm:inline-flex">
                  <DivisionBadge division={activeStudent.division} />
                </span>
              </div>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap transition"
                title="로그아웃"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">로그아웃</span>
              </button>
            </>
          )}

          {auth.role === 'teacher' && (
            <>
              <button
                type="button"
                onClick={openTeacherDashboard}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                  activeView === 'teacher'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>선생님 관리</span>
              </button>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap transition"
                title="로그아웃"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">로그아웃</span>
              </button>
            </>
          )}

          {auth.role === 'guest' && (
            <button
              type="button"
              onClick={onOpenTeacherLogin}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-slate-800 shadow-xs whitespace-nowrap transition hover:bg-slate-900 hover:text-white hover:border-slate-900"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">선생님 입장</span>
              <span className="sm:hidden">선생님</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
