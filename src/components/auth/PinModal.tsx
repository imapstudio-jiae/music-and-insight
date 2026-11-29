import React, { useCallback, useEffect, useState } from 'react';
import { Delete, Lock, ShieldCheck, X } from 'lucide-react';
import { DivisionBadge } from '../common/DivisionBadge';
import type { Division } from '../../types';

interface PinModalProps {
  isOpen: boolean;
  mode: 'student' | 'teacher';
  targetName: string;
  targetDivision?: Division;
  expectedPin: string;
  onSuccess: () => void;
  onClose: () => void;
}

export const PinModal: React.FC<PinModalProps> = ({
  isOpen,
  mode,
  targetName,
  targetDivision,
  expectedPin,
  onSuccess,
  onClose,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [shaking, setShaking] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setError('');
      setShaking(false);
    }
  }, [isOpen, targetName]);

  const submitPin = useCallback(
    (candidate: string) => {
      if (candidate === expectedPin) {
        onSuccess();
      } else {
        setError('PIN 번호가 일치하지 않습니다. 다시 입력해 주세요.');
        setShaking(true);
        window.setTimeout(() => {
          setShaking(false);
          setPin('');
        }, 380);
      }
    },
    [expectedPin, onSuccess]
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (pin.length >= 4) return;
      const next = pin + digit;
      setPin(next);
      setError('');
      if (next.length === 4) {
        window.setTimeout(() => submitPin(next), 90);
      }
    },
    [pin, submitPin]
  );

  const handleBackspace = useCallback(() => {
    setPin((prev) => prev.slice(0, -1));
    setError('');
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (/^[0-9]$/.test(e.key)) {
        handleDigit(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, handleBackspace, handleDigit]);

  if (!isOpen) return null;

  const keypadDigits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
                mode === 'teacher'
                  ? 'bg-slate-900 text-white'
                  : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
              }`}
            >
              {mode === 'teacher' ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <Lock className="w-5 h-5" />
              )}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">{targetName}</h2>
                {targetDivision && <DivisionBadge division={targetDivision} />}
              </div>
              <p className="text-xs text-slate-500">
                {mode === 'teacher'
                  ? '선생님 관리 모드 PIN 4자리를 입력하세요'
                  : '4자리 PIN 번호를 입력해 일지장으로 입장하세요'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 PIN Dots */}
        <div className={`mt-6 flex justify-center gap-4 ${shaking ? 'animate-shake' : ''}`}>
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < pin.length;
            return (
              <div
                key={idx}
                className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 text-xl font-bold transition-all ${
                  filled
                    ? 'border-slate-900 bg-slate-900 text-white scale-105'
                    : 'border-slate-200 bg-slate-50 text-slate-300'
                }`}
              >
                {filled ? '•' : ''}
              </div>
            );
          })}
        </div>

        {error ? (
          <p className="mt-3 text-center text-xs font-semibold text-rose-500">{error}</p>
        ) : (
          <p className="mt-3 text-center text-xs text-slate-400">
            {mode === 'teacher'
              ? '관리자 4자리 PIN을 입력해 주세요.'
              : '지정된 4자리 PIN을 입력해 주세요.'}
          </p>
        )}

        {/* Touch Keypad */}
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          {keypadDigits.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="h-12 rounded-2xl border border-slate-200 bg-slate-50 text-lg font-bold text-slate-800 transition hover:bg-slate-100 active:scale-95"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPin('')}
            className="h-12 rounded-2xl border border-slate-200 bg-white text-xs font-semibold text-slate-500 transition hover:bg-slate-50"
          >
            초기화
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-12 rounded-2xl border border-slate-200 bg-slate-50 text-lg font-bold text-slate-800 transition hover:bg-slate-100 active:scale-95"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            className="flex h-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 active:scale-95"
            aria-label="지우기"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

