# Music & Insight — 사유와 표현의 시간 (I-M-A-P 스튜디오)

I-M-A-P 스튜디오의 장기 성장 프로젝트 **&lt;Music &amp; Insight — 사유와 표현의 시간&gt;**을 위한 음악 연습 &amp; 사유 일지 웹 애플리케이션입니다.

## 주요 기능
- **대상별 쿨톤 듀얼 테마 자동 전환**
  - **초등부·중등부**: 퓨어 화이트 &amp; 연한 민트 그레이(`#F2FBF9`), 세이지 민트(`#10B981`), 코랄 피치(`#FB7185`) 기반의 밝고 명쾌한 성장 테마
  - **성인부**: 쿨 아이스 그레이(`#F4F7FA`), 딥 네이비(`#0F172A`), 슬레이트 블루(`#3B82F6`), 소프트 퍼플/민트(`#6366F1` / `#2DD4BF`) 기반의 아틀리에 테마
- **간편 PIN 인증 &amp; 선생님 관리 모드**
  - 초기 테스트 샘플 수강생 3명(`김하율` 초등, `이도현` 중등, `박서연` 성인)의 PIN은 **`1234`** 입니다.
  - 선생님 관리 모드 PIN은 **`0000`** 입니다.
  - 선생님 관리 모드 내 **질문 문항 편집** 탭에서 초등·중등부 / 성인부 Part A / 성인부 Part B 질문 문항을 자유롭게 추가·수정·순서변경·숨김·삭제할 수 있습니다.
- **개인 대시보드 &amp; 누적 성장 타임라인**
  - 누적 기록 일수, 집 vs 스튜디오 연습 비율 바, 스스로 점수(1~10점) 변화 추이 차트, 연습 포인트 &amp; 느낌 태그 Top 4, 최신 교재 진도 하이라이트
- **기간별 성장 리포트 &amp; 연주회 프로그램 노트 (A4 인쇄/PDF 저장)**
  - 연간 전체 / 최근 3개월 / 분기별 필터, 인쇄할 프로그램 노트 문장 선택, 선생님 성장 코멘트 입력·저장

## 로컬 실행 방법
```bash
npm install
npm run dev
```

## Supabase 실시간 동기화 설정 (선택)
환경변수 미설정 시 자동으로 브라우저 로컬 저장소(`localStorage`) 폴백 모드로 즉시 동작합니다.
실시간 멀티 기기 동기화를 활성화하려면:
1. Supabase 프로젝트의 SQL Editor에서 `supabase/schema.sql` 전체를 실행합니다.
2. `.env.example`을 복사해 `.env` 파일을 만들고 Supabase URL과 Anon Key를 입력합니다.
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

## 서브패스 배포 (`imap.jistag2.kr/insight`)
`vite.config.ts`에 `base: './'`가 설정되어 있어 `npm run build` 후 생성되는 `dist/` 폴더를 `https://imap.jistag2.kr/insight` 경로에 그대로 정적 배포할 수 있습니다.

