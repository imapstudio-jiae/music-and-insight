import type { Division, InsightQuestion, QuestionSection, ThemeMode } from '../types';

export const TEACHER_PIN = '0000';
export const STUDIO_HOME_URL = 'https://imap.jistage.kr';
export const DEFAULT_TEACHER_NAME = '김지애';

export const INSTRUMENT_PRESETS: string[] = [
  '통기타',
  '클래식기타',
  '일렉기타',
  '베이스',
  '드럼',
  '피아노',
  '우쿨렐레',
];

export const DIVISION_LABELS: Record<Division, string> = {
  elementary: '초등부',
  middle: '중등부',
  adult: '성인부',
};

export const QUESTION_SECTION_LABELS: Record<QuestionSection, string> = {
  youth_core: '초등부·중등부 핵심 질문',
  adult_part_a: 'Part A. 연주와 감각 회고',
  adult_part_b: 'Part B. 자기 발견과 일상 성찰',
};

export const PRACTICE_POINT_TAGS: string[] = [
  '#박자정확',
  '#운지연결',
  '#코드전환',
  '#강약표현',
  '#끊지않고끝까지',
  '#시선악보고정',
  '#손끝힘빼기',
  '#느리게연습',
];

export const MOOD_TAGS: string[] = [
  '#집중성공',
  '#뿌듯함',
  '#차분함',
  '#조금조급함',
  '#손가락아픔',
  '#자신감상승',
  '#끈기있게반복',
  '#리듬타기성공',
  '#몰입의즐거움',
  '#다음엔더잘할듯',
  '#새로운발견',
];

export const DEFAULT_INSIGHT_QUESTIONS: InsightQuestion[] = [
  // 초등부 · 중등부 (3개)
  {
    id: 'q-youth-1',
    targetGroup: 'youth',
    section: 'youth_core',
    questionText: '오늘 가장 까다로웠던 부분(마디)은 어디였고, 왜 어려웠나요?',
    placeholder: '예: 9~12마디에서 코드가 빠르게 바뀔 때 왼손 손가락이 엉켰어요.',
    sortOrder: 1,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'q-youth-2',
    targetGroup: 'youth',
    section: 'youth_core',
    questionText: '그 부분을 넘기기 위해 내가 시도해 본 방법은 무엇인가요?',
    placeholder: '예: 메트로놈을 60으로 낮추고 어려운 두 마디만 5번씩 따로 연습했어요.',
    sortOrder: 2,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'q-youth-3',
    targetGroup: 'youth',
    section: 'youth_core',
    questionText: '연습하면서 새롭게 알게 되었거나 다음엔 꼭 기억해야 할 점은?',
    placeholder: '예: 엄지손가락 힘을 빼고 넥 뒤를 가볍게 받치면 소리가 훨씬 맑게 나요.',
    sortOrder: 3,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },

  // 성인부 Part A. 연주와 감각 회고 (3개)
  {
    id: 'q-adult-a1',
    targetGroup: 'adult',
    section: 'adult_part_a',
    questionText: '오늘 연주에서 가장 집중해서 다듬은 테크닉이나 마디는 무엇인가요?',
    placeholder: '예: 아르페지오에서 멜로디 성부를 또렷하게 살리는 오른손 터치와 5~8마디 연결.',
    sortOrder: 1,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'q-adult-a2',
    targetGroup: 'adult',
    section: 'adult_part_a',
    questionText: '소리를 내면서 새롭게 발견한 신체 감각이나 해결의 실마리는 무엇인가요?',
    placeholder: '예: 왼쪽 어깨를 내리고 호흡을 내쉬면서 이동하니 포지션 전환이 한결 부드러워졌다.',
    sortOrder: 2,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'q-adult-a3',
    targetGroup: 'adult',
    section: 'adult_part_a',
    questionText: '다음 연습 때 이어가고 싶은 음악적 표현이나 목표는 무엇인가요?',
    placeholder: '예: 프레이즈 끝부분을 서두르지 않고 잔향을 끝까지 들으며 마무리하기.',
    sortOrder: 3,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },

  // 성인부 Part B. 자기 발견과 일상 성찰 (3개)
  {
    id: 'q-adult-b1',
    targetGroup: 'adult',
    section: 'adult_part_b',
    questionText: '기타를 잡기 전과 연습을 마친 후, 내 몸의 긴장도나 기분은 어떻게 달라졌나요?',
    placeholder: '예: 퇴근 직후에는 머리가 복잡했는데, 20분 정도 줄을 울리다 보니 호흡이 깊어지고 차분해졌다.',
    sortOrder: 4,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'q-adult-b2',
    targetGroup: 'adult',
    section: 'adult_part_b',
    questionText: '연습이 잘 안 풀리거나 급해질 때, 내가 평소에 자주 보이는 습관이나 반응은 무엇인가요?',
    placeholder: '예: 한 번 틀리면 템포를 줄이기보다 처음부터 빨리 다시 치려다 오히려 더 뭉치는 경향이 있다.',
    sortOrder: 5,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'q-adult-b3',
    targetGroup: 'adult',
    section: 'adult_part_b',
    questionText: '바쁜 일상에서 오늘 온전히 나만을 위해 이 시간을 쓰면서 얻은 가장 현실적인 만족감은 무엇인가요?',
    placeholder: '예: 결과와 상관없이 내 손끝의 작은 소리에만 집중할 수 있는 30분이 하루의 좋은 쉼표가 되었다.',
    sortOrder: 6,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

export function getThemeForDivision(division?: Division): ThemeMode {
  if (!division) return 'default';
  return division === 'adult' ? 'adult' : 'youth';
}

