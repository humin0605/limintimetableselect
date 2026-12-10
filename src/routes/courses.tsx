import { createFileRoute } from "@tanstack/react-router";
import { useState, type CSSProperties } from "react";
import { GripVertical, MousePointerClick, Pencil, Trash2 } from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/button";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { RiminMark } from "@/components/RiminMark";
import { WeekCalendar, koRange, type CalendarAnchor } from "@/components/WeekCalendar";
import {
  CourseEditor,
  courseToDraft,
  draftToCourse,
  type CourseDraft,
} from "@/components/CourseEditor";
import { useIsMobile } from "@/hooks/use-mobile";
import { useCourses, usePlans } from "@/lib/storage";
import { fmtHM, toMinutes } from "@/lib/schedule";
import { DAY_LABEL, TAG_COLORS } from "@/lib/types";
import type { Course, Day } from "@/lib/types";

export const Route = createFileRoute("/courses")({
  head: () => ({
    meta: [
      { title: "강의 후보 · 리민이의 시간표 비교하기" },
      {
        name: "description",
        content: "주간 캘린더에서 드래그로 관심 강의를 등록하고 후보 리스트를 관리하세요.",
      },
    ],
  }),
  component: CoursesPage,
});

/** 팝업 상태: 새로 만들기 / 수정하기 */
let editorSeq = 0;

interface EditorState {
  /** 팝업을 열 때마다 새 번호 → 입력창 상태 초기화 */
  seq: number;
  mode: "create" | "edit";
  courseId?: string;
  draft: CourseDraft;
  /** 캘린더의 어느 칸 옆에 팝업을 띄울지, 또는 아래 목록의 어떤 항목 옆에 띄울지 */
  anchor: CalendarAnchor | { listId: string };
}

const isCalendarAnchor = (a: EditorState["anchor"]): a is CalendarAnchor => "day" in a;

/* ------------------------------------------------------------------ */
/*  아래쪽 '등록된 강의' 목록의 한 줄 (드래그로 순서 변경)                 */
/* ------------------------------------------------------------------ */

interface SortableItemProps {
  course: Course;
  isAnchor: boolean;
  onEdit: (c: Course) => void;
  onRemove: (id: string) => void;
}

function SortableCourseItem({ course, isAnchor, onEdit, onRemove }: SortableItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: course.id,
  });

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : "auto",
    opacity: isDragging ? 0.85 : 1,
  };

  const editButton = (
    <Button size="icon" variant="ghost" onClick={() => onEdit(course)} aria-label="수정">
      <Pencil className="h-4 w-4" />
    </Button>
  );

  return (
    <li
      ref={setNodeRef}
      style={style}
      {...attributes}
      aria-roledescription="sortable"
      className={`flex items-center gap-2 rounded-lg border border-border bg-card p-2.5 transition-shadow ${
        isDragging ? "shadow-lg ring-2 ring-primary/20" : ""
      }`}
    >
      <button
        type="button"
        {...listeners}
        aria-label="순서 변경"
        className="shrink-0 cursor-grab touch-none text-muted-foreground hover:text-foreground active:cursor-grabbing"
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <span
        className="h-9 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: `var(--tag-${course.color})` }}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <p className="truncate font-semibold">{course.name}</p>
          {course.professor && <p className="text-xs text-muted-foreground">{course.professor}</p>}
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {course.days.map((d) => DAY_LABEL[d]).join("·")}{" "}
          {koRange(toMinutes(course.start), toMinutes(course.end))}
          {course.room ? ` · ${course.room}` : ""}
        </p>
      </div>
      <div className="flex shrink-0 gap-1">
        {isAnchor ? <PopoverAnchor asChild>{editButton}</PopoverAnchor> : editButton}
        <Button size="icon" variant="ghost" onClick={() => onRemove(course.id)} aria-label="삭제">
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/*  페이지                                                              */
/* ------------------------------------------------------------------ */

function CoursesPage() {
  const { courses, addCourse, updateCourse, removeCourse, reorderCourses } = useCourses();
  const { purgeCourse } = usePlans();
  const [editor, setEditor] = useState<EditorState | null>(null);
  const isMobile = useIsMobile(); // 좁은 화면에서는 팝업을 옆이 아닌 아래에 띄움

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const close = () => setEditor(null);

  // 캘린더에서 드래그로 시간대를 고르면 → 새 강의 팝업
  const handleSelectRange = (day: Day, start: number, end: number) => {
    setEditor({
      seq: ++editorSeq,
      mode: "create",
      draft: {
        name: "",
        professor: "",
        room: "",
        days: [day],
        start: fmtHM(start),
        end: fmtHM(end),
        // 후보마다 색이 다르게 자동 배정 (팝업에서 바꿀 수 있음)
        color: TAG_COLORS[courses.length % TAG_COLORS.length],
      },
      anchor: { day, start, end },
    });
  };

  // 캘린더의 강의 블록을 누르면 → 수정 팝업
  const handleCourseClick = (course: Course, day: Day) => {
    setEditor({
      seq: ++editorSeq,
      mode: "edit",
      courseId: course.id,
      draft: courseToDraft(course),
      anchor: { day, start: toMinutes(course.start), end: toMinutes(course.end) },
    });
  };

  // 목록의 연필 버튼 → 수정 팝업 (목록 옆에 표시)
  const handleListEdit = (course: Course) => {
    setEditor({
      seq: ++editorSeq,
      mode: "edit",
      courseId: course.id,
      draft: courseToDraft(course),
      anchor: { listId: course.id },
    });
  };

  const handleRemove = (id: string) => {
    removeCourse(id);
    purgeCourse(id);
    if (editor?.courseId === id) close();
  };

  const handleSave = () => {
    if (!editor) return;
    const data = draftToCourse(editor.draft);
    if (editor.mode === "edit" && editor.courseId) updateCourse(editor.courseId, data);
    else addCourse(data); // 같은 요일·시간대에 겹쳐도 그대로 추가 (후보 목록이므로 허용)
    close();
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = courses.findIndex((c) => c.id === active.id);
    const newIndex = courses.findIndex((c) => c.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    reorderCourses(arrayMove(courses, oldIndex, newIndex).map((c) => c.id));
  };

  const calendarAnchor = editor && isCalendarAnchor(editor.anchor) ? editor.anchor : null;
  const listAnchorId = editor && !isCalendarAnchor(editor.anchor) ? editor.anchor.listId : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight sm:text-3xl">
          강의 후보 <RiminMark size={32} />
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          캘린더에서 강의 시간을 드래그하면 새 강의를 추가할 수 있어요. 같은 시간대에 여러 후보를
          겹쳐 등록해도 괜찮아요.
        </p>
      </div>

      <Popover
        open={editor !== null}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <MousePointerClick className="h-3.5 w-3.5 shrink-0" />
            <span>
              <span className="hidden sm:inline">마우스로 시간대를 드래그</span>
              <span className="sm:hidden">원하는 시간 칸을 탭</span>해서 추가하고, 등록된 강의를
              누르면 수정할 수 있어요.
            </span>
          </p>
          <WeekCalendar
            courses={courses}
            hiddenCourseId={editor?.mode === "edit" ? editor.courseId : null}
            draft={editor?.draft ?? null}
            anchor={calendarAnchor}
            onSelectRange={handleSelectRange}
            onCourseClick={handleCourseClick}
          />
        </div>

        <section className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold text-muted-foreground">
              등록된 강의 ({courses.length})
            </h2>
            {courses.length > 1 && (
              <p className="text-xs text-muted-foreground">
                왼쪽 손잡이를 끌어 순서를 바꿀 수 있어요.
              </p>
            )}
          </div>
          {courses.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
              아직 등록된 강의가 없습니다. 위 캘린더에서 시간을 드래그해 보세요.
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={courses.map((c) => c.id)}
                strategy={verticalListSortingStrategy}
              >
                <ul className="grid gap-2 md:grid-cols-2">
                  {courses.map((c) => (
                    <SortableCourseItem
                      key={c.id}
                      course={c}
                      isAnchor={listAnchorId === c.id}
                      onEdit={handleListEdit}
                      onRemove={handleRemove}
                    />
                  ))}
                </ul>
              </SortableContext>
            </DndContext>
          )}
        </section>

        {editor && (
          <PopoverContent
            side={calendarAnchor && !isMobile ? "right" : "bottom"}
            align={calendarAnchor ? (isMobile ? "center" : "start") : "end"}
            sideOffset={8}
            collisionPadding={12}
            onOpenAutoFocus={(e) => e.preventDefault()}
            className="w-[min(22rem,calc(100vw-1.5rem))] rounded-xl p-4 shadow-xl"
          >
            <CourseEditor
              key={editor.seq}
              mode={editor.mode}
              value={editor.draft}
              onChange={(draft) => setEditor((prev) => (prev ? { ...prev, draft } : prev))}
              onSave={handleSave}
              onCancel={close}
              onDelete={
                editor.mode === "edit" && editor.courseId
                  ? () => handleRemove(editor.courseId!)
                  : undefined
              }
            />
          </PopoverContent>
        )}
      </Popover>
    </div>
  );
}
