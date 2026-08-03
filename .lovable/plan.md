# 등록된 강의 순서 드래그 앤 듭 변경

## 목표
"등록된 강의" 목록에서 사용자가 직접 강의 카드를 드래그 앤 듭으로 순서를 바꿀 수 있게 합니다. 순서는 localStorage에 함께 저장되어 새로고침 후에도 유지됩니다.

## 변경 사항

### 1. 의존성 추가
- `@dnd-kit/core`
- `@dnd-kit/sortable`
- `@dnd-kit/utilities`

### 2. 상태/저장 로직 (`src/lib/storage.ts`)
- `useCourses` 훅에 `reorderCourses` 함수 추가
- 인자로 새로운 course id 배열을 받아 상태를 교체하고 localStorage 동기화

### 3. 강의 목록 UI (`src/routes/courses.tsx`)
- 기존 `<ul>` 내부의 정적 `<li>`를 `@dnd-kit/sortable` 기반으로 교체
- 각 강의 카드 왼쪽에 `GripVertical` 아이콘 핸들 추가
- 드래그 중인 카드는 시각적으로 띄워 표시 (그림자, 투명도)
- 드래그 종료 시 `reorderCourses`로 순서 확정
- 키보드 및 스크린리더 접근성 속성 추가 (`aria-roledescription`, `aria-label`)

### 4. 새 컴포넌트 (선택, 기존 파일 내 인라인으로도 가능)
- `SortableCourseItem`: `useSortable` 훅을 사용해 드래그 변환과 핸들을 연결

## 기술 세부

```text
DndContext
  └── SortableContext (items: courses.map(c => c.id), strategy: verticalListSortingStrategy)
        └── SortableCourseItem (course)
              ├── GripVertical handle
              └── 기존 강의 정보 + 수정/삭제 버튼
```

- `onDragEnd` 이벤트에서 `active.id`와 `over.id`를 비교해 순서를 재배열
- `CSS.Transform.toString(transform)`으로 드래그 중 위치 반영
- 모바일 터치는 `@dnd-kit`의 Pointer Sensors가 기본 지원

## 영향 범위
- `src/lib/storage.ts`: `reorderCourses` 추가
- `src/routes/courses.tsx`: 목록 렌더링 방식 변경
- `package.json`, `bun.lockb`: 의존성 추가

## 범위 외
- 시간표 안(Plan) 내부 강의 순서 변경
- 강의 후보 페이지 이외의 드래그 앤 듭 기능
