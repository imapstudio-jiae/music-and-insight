import React, { useState } from 'react';
import { ArrowRight, KeyRound, Lock, Music2, ShieldCheck, Sparkles, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface LandingPageProps {
  onOpenTeacherLogin: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onOpenTeacherLogin }) => {
  const { students, loginAsStudent } = useApp();
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [shaking, setShaking] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedPin = pin.trim();

    if (!trimmedName || trimmedPin.length !== 4) {
      setError('이름 또는 PIN 번호를 다시 확인해 주세요.');
      setShaking(true);
      window.setTimeout(() => setShaking(false), 350);
      return;
    }

    const matched = students.find(
      (s) => s.name.trim() === trimmedName && s.pin === trimmedPin
    );

    if (!matched) {
      setError('이름 또는 PIN 번호를 다시 확인해 주세요.');
      setShaking(true);
      window.setTimeout(() => setShaking(false), 350);
      return;
    }

    setError('');
    loginAsStudent(matched.id);
  };

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Brand & App Introduction */}
      <section className="relative w-full overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-sm">
        <div className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-gradient-to-br from-emerald-100/70 via-sky-100/60 to-indigo-100/70 blur-2xl" />
        <div className="relative max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-slate-700">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            <span>I-M-A-P 스튜디오 성장 프로젝트</span>
          </div>
          <h1 className="mt-3.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Music &amp; Insight — 사유와 표현의 시간
          </h1>
          <p className="mt-3 text-[15px] sm:text-base leading-relaxed text-slate-600">
            집에서의 혼자 연습과 스튜디오의 레슨을 하나의 흐름으로 연결합니다.
            오늘의 손끝 감각과 마음의 발견을 기록하고, 나만의 성장 리포트를 완성해 보세요.
          </p>
        </div>
      </section>

      {/* Student Private Login Card + Teacher Entry */}
      <section className="mx-auto mt-6 max-w-md w-full">
        <div
          className={`rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm ${
            shaking ? 'animate-shake' : ''
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-xs">
              <Music2 className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                수강생 성장 일지 입장
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                본인 이름과 4자리 PIN 번호를 입력해 주세요.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="student-login-name"
                className="flex items-center gap-1.5 text-sm font-bold text-slate-700 mb-1.5"
              >
                <User className="w-4 h-4 text-slate-400" />
                <span>이름</span>
              </label>
              <input
                id="student-login-name"
                type="text"
                autoComplete="off"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="수강생 이름을 입력하세요"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-base sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-900 focus:outline-none transition"
              />
            </div>

            <div>
              <label
                htmlFor="student-login-pin"
                className="flex items-center gap-1.5 text-sm font-bold text-slate-700 mb-1.5"
              >
                <KeyRound className="w-4 h-4 text-slate-400" />
                <span>4자리 PIN 번호</span>
              </label>
              <input
                id="student-login-pin"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                  if (error) setError('');
                }}
                placeholder="숫자 4자리"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-base sm:text-sm font-mono tracking-[0.35em] text-slate-900 placeholder:tracking-normal placeholder:font-sans placeholder:text-slate-400 focus:bg-white focus:border-slate-900 focus:outline-none transition"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-600"
              >
                <Lock className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3.5 text-base font-bold text-white shadow-sm hover:bg-slate-800 active:scale-[0.99] transition"
            >
              <span>입장하기</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5 flex items-center justify-between gap-3">
            <span className="text-xs sm:text-sm text-slate-500">
              강사 · 스튜디오 관리자이신가요?
            </span>
            <button
              type="button"
              onClick={onOpenTeacherLogin}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-800 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition shrink-0"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>선생님 입장</span>
            </button>
          </div>
        </div>
      </section>
    </main>
  );
};
