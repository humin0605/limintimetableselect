# 수강신청 시간표 비교 웹앱 플랜

## 개요

대학생이 수강신청 전 여러 시간표 후보(최대 5개)를 만들어 비교할 수 있는 웹앱. 강의 후보를 등록하고, 각 시간표 안(A~E)에 담아 요일 x 시간 그리드로 확인하며, 시간 충돌을 즉시 감지합니다. 데이터는 브라우저 localStorage에 저장.

## 화면 구성

### 1. 상단 네비게이션

- 로고/타이틀 "리민이의 시간표 비교하기"
- 탭: **강의 후보** / **시간표 만들기** / **비교하기**

### 2. 강의 후보 페이지 (`/courses`)

- 좌측(모바일: 상단): 강의 추가 폼
  - 강의명, 교수명(선택), 요일(월~금 다중선택 칩), 시작시간, 종료시간, 강의실, 색상 태그(8종 팔레트)
- 우측(모바일: 하단): 등록된 강의 후보 리스트
  - 각 카드에 색상 바 + 정보 + 수정/삭제 버튼

### 3. 시간표 만들기 페이지 (`/plans`)

- 상단: A~E 탭 (없으면 "+ 새 시간표 만들기", 최대 5개)
- 각 탭 안 좌측: 강의 후보 목록(체크박스로 담기/빼기)
- 우측: 월금 x 시간(예: 09:00 ~ 18:00, 30분 단위) 그리드 시각화
  - 담긴 강의가 색상 블록으로 표시, 강의명·강의실 노출
  - 충돌 시 해당 블록 빨간 테두리 + 상단 경고 배너 "시간 충돌: OOO ↔ XXX"
- 시간표 이름 편집(기본 A안/B안...), 시간표 삭제

### 4. 비교하기 페이지 (`/compare`)

- 모든 시간표(최대 5개)를 나란히 축소된 그리드로 표시
- 모바일: 좌우 스와이프로 전환(캐러셀), 데스크톱: 가로 나열
- 각 시간표 하단에 총 학점(강의 수), 충돌 여부 뱃지

## 디자인

- 컬러 비율: 화이트 70% / 블랙 25% / 블루 #1447ff 5% (CTA·활성탭·강조에만)
- 모던·미니멀. 넉넉한 여백, 얇은 보더, 라운드 md
- 색상 태그 팔레트 8종은 파스텔 계열로 별도 정의(강의 구분용)
- 반응형: 모바일에서 그리드는 가로 스크롤 + 요일 헤더 sticky

## 기술 구조

### 라우팅 (TanStack Start)

- `src/routes/index.tsx` — 랜딩(간단한 소개 + 시작하기 CTA → /courses)
- `src/routes/courses.tsx` — 강의 후보 관리
- `src/routes/plans.tsx` — 시간표 안 만들기
- `src/routes/compare.tsx` — 비교 뷰
- `src/routes/__root.tsx` — 공통 헤더/네비, 메타 업데이트

### 상태/저장 (`src/lib/storage.ts`, `src/hooks/`)

- localStorage 키: `tt.courses`, `tt.plans`
- 타입:
  - `Course { id, name, professor?, days: ('MON'..'FRI')[], start: 'HH:mm', end: 'HH:mm', room?, color }`
  - `Plan { id, name, courseIds: string[] }`
- `useCourses()`, `usePlans()` 훅으로 CRUD + 자동 persist

### 유틸 (`src/lib/schedule.ts`)

- `toMinutes(hhmm)`, `overlaps(a,b)`, `detectConflicts(plan, courses)` → 충돌 쌍 목록
- 그리드 렌더용 슬롯 계산

### 컴포넌트

- `CourseForm`, `CourseList`, `CourseCard`
- `PlanTabs`, `PlanEditor`, `CoursePicker`
- `TimetableGrid` (재사용: 편집·비교 모두), `ConflictBanner`
- `ColorSwatch`, 공용 shadcn(Button, Input, Select, Tabs, Checkbox, Dialog)

### 디자인 토큰 (`src/styles.css`)

- `--primary: oklch(...for #1447ff)` 및 foreground 화이트
- 강의 태그용 8색 토큰 `--tag-1..8`

## 범위 외 (추후)

- 계정/클라우드 동기화, 학교 강의 데이터 크롤링, PDF/이미지 내보내기, 학점 자동 합산(요청 시 추가)