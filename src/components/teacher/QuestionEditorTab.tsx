import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { InsightQuestion, QuestionSection } from '../../types';
import { generateId } from '../../utils/idUtils';

type EditorSubTab = QuestionSection;

export const QuestionEditorTab: React.FC = () => {
  const {
    questions,
    questionSection,
    setQuestionSection,
    updateQuestions,
    resetQuestionsToDefault,
    showToast,
  } = useApp();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editPlaceholder, setEditPlaceholder] = useState('');

  const [newText, setNewText] = useState('');
  const [newPlaceholder, setNewPlaceholder] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sectionTabs: { id: EditorSubTab; label: string; badge: string }[] = [
    { id: 'youth_core', label: '초등부·중등부 질문', badge: 'Youth' },
    { id: 'adult_part_a', label: '성인부 Part A (연주 회고)', badge: 'Adult A' },
    { id: 'adult_part_b', label: '성인부 Part B (자기 성찰)', badge: 'Adult B' },
  ];

  const sectionQuestions = useMemo(() => {
    return questions
      .filter((q) => q.section === questionSection)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [questions, questionSection]);

  const startEdit = (q: InsightQuestion) => {
    setEditingId(q.id);
    setEditText(q.questionText);
    setEditPlaceholder(q.placeholder);
  };

  const saveEdit = async (id: string) => {
    if (!editText.trim()) {
      showToast('질문 내용을 입력해 주세요.', 'error');
      return;
    }
    const next = questions.map((q) =>
      q.id === id
        ? { ...q, questionText: editText.trim(), placeholder: editPlaceholder.trim() }
        : q
    );
    await updateQuestions(next);
    setEditingId(null);
  };

  const toggleActive = async (id: string) => {
    const next = questions.map((q) =>
      q.id === id ? { ...q, isActive: !q.isActive } : q
    );
    await updateQuestions(next);
  };

  const moveQuestion = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sectionQuestions.length) return;

    const reordered = [...sectionQuestions];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const orderMap = new Map<string, number>();
    reordered.forEach((q, idx) => orderMap.set(q.id, idx + 1));

    const next = questions.map((q) =>
      orderMap.has(q.id) ? { ...q, sortOrder: orderMap.get(q.id)! } : q
    );
    await updateQuestions(next);
  };

  const deleteQuestion = async (id: string) => {
    const next = questions.filter((q) => q.id !== id);
    await updateQuestions(next);
    setConfirmDeleteId(null);
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) {
      showToast('새 질문 내용을 입력해 주세요.', 'error');
      return;
    }

    const maxOrder = sectionQuestions.reduce((m, q) => Math.max(m, q.sortOrder), 0);
    const created: InsightQuestion = {
      id: generateId('q'),
      targetGroup: questionSection === 'youth_core' ? 'youth' : 'adult',
      section: questionSection,
      questionText: newText.trim(),
      placeholder: newPlaceholder.trim() || '자유롭게 생각을 적어 보세요.',
      sortOrder: maxOrder + 1,
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    await updateQuestions([...questions, created]);
    setNewText('');
    setNewPlaceholder('');
  };

  return (
    <div className="space-y-5">
      {/* Intro & Reset */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900">
            대상별 Insight 질문 문항 편집
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            수정하거나 추가한 질문은 즉시 일지 작성 화면의 &lsquo;과정과 발견&rsquo; 블록에 반영됩니다. 과거 일지에 남긴 답변 기록은 그대로 보존됩니다.
          </p>
        </div>

        {confirmReset ? (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-bold text-rose-600">기본 문항으로 되돌릴까요?</span>
            <button
              type="button"
              onClick={() => {
                void resetQuestionsToDefault();
                setConfirmReset(false);
              }}
              className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white"
            >
              초기화 확인
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
            >
              취소
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            기본 질문으로 초기화
          </button>
        )}
      </div>

      {/* Section Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        {sectionTabs.map((tab) => {
          const active = questionSection === tab.id;
          const count = questions.filter((q) => q.section === tab.id).length;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setQuestionSection(tab.id);
                setEditingId(null);
              }}
              className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-bold transition ${
                active
                  ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Question Cards */}
      <div className="space-y-3">
        {sectionQuestions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
            이 영역에 등록된 질문이 없습니다. 아래 폼에서 새 질문을 추가해 주세요.
          </div>
        ) : (
          sectionQuestions.map((q, idx) => {
            const isEditing = editingId === q.id;
            return (
              <div
                key={q.id}
                className={`rounded-2xl border bg-white p-4 transition ${
                  q.isActive ? 'border-slate-200' : 'border-slate-200 bg-slate-50/70 opacity-70'
                }`}
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        질문 문구
                      </label>
                      <input
                        type="text"
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        입력 가이드 (Placeholder)
                      </label>
                      <input
                        type="text"
                        value={editPlaceholder}
                        onChange={(e) => setEditPlaceholder(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-700 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                      >
                        <X className="w-3.5 h-3.5" />
                        취소
                      </button>
                      <button
                        type="button"
                        onClick={() => void saveEdit(q.id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white"
                      >
                        <Check className="w-3.5 h-3.5" />
                        저장
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-slate-100 text-xs font-extrabold text-slate-700">
                          {idx + 1}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            q.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {q.isActive ? '노출 중' : '숨김'}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-bold text-slate-900">
                        {q.questionText}
                      </p>
                      {q.placeholder && (
                        <p className="mt-1 text-xs text-slate-400">
                          가이드: {q.placeholder}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => void moveQuestion(idx, -1)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                        title="위로 이동"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === sectionQuestions.length - 1}
                        onClick={() => void moveQuestion(idx, 1)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                        title="아래로 이동"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleActive(q.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                      >
                        {q.isActive ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            숨기기
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            노출
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(q)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        편집
                      </button>

                      {confirmDeleteId === q.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void deleteQuestion(q.id)}
                            className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white"
                          >
                            삭제
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-600"
                          >
                            취소
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(q.id)}
                          className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                          title="삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Add New Question Form */}
      <form
        onSubmit={handleAddQuestion}
        className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 sm:p-5 space-y-3"
      >
        <h4 className="flex items-center gap-1.5 text-sm font-extrabold text-indigo-950">
          <Plus className="w-4 h-4" />
          선택한 탭({sectionTabs.find((t) => t.id === questionSection)?.label})에 새 질문 추가
        </h4>
        <input
          type="text"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder="새 질문 문구를 입력하세요"
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
        />
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={newPlaceholder}
            onChange={(e) => setNewPlaceholder(e.target.value)}
            placeholder="입력 가이드 예시 (선택 사항)"
            className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-700 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 transition shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            질문 추가하기
          </button>
        </div>
      </form>
    </div>
  );
};

