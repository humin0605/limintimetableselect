import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Pencil, Trash2, GripVertical } from "lucide-react";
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
import { CourseForm } from "@/components/CourseForm";
import { Button } from "@/components/ui/button";
import { RiminMark } from "@/components/RiminMark";
import { useCourses, usePlans } from "@/lib/storage";
import { DAY_LABEL } from "@/lib/types";
import type { Course } from "@/lib/types";

export const Route = createFileRoute("/courses")({
  head: () => ({
    meta: [
      { title: "강의 후보 · 리민이의 시간표 비교하기" },
      {
        name: "description",
        content: "관심 강의를 등록하고 시간표에 넣을 후보 리스트를 관리하세요.",
      },
    ],
  }),
  component: CoursesPage,
});

interface SortableItemProps {
  course: Course;
  editing: Course | null;
  onEdit: (c: Course) => void;
  onRemove: (id: string) => void;
}

function SortableCourseItem({ course, editing, onEdit, onRemove }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: course.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : ("auto" as React.CSSProperties["zIndex"]),
    opacity: isDragging ? 0.85 : 1,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      {...attributes}
      aria-roledescription="sortable"
      className={`flex items-start gap-2 rounded-lg border border-border bg-card p-3 transition-shadow ${
        isDragging ? "shadow-lg ring-2 ring-primary/20" : ""
      }`}
    >
      <button
        type="button"
        {...listeners}
        aria-label="순서 변경"
        className="mt-0.5 shrink-0 cursor-grab touch-none text-muted-foreground hover:text-foreground active:cursor-grabbing"
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <span
        className="mt-1 h-10 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: `var(--tag-${course.color})` }}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <p className="truncate font-semibold">{course.name}</p>
          {course.professor && (
            <p className="text-xs text-muted-foreground">{course.professor}</p>
          )}
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {course.days.map((d) => DAY_LABEL[d]).join("·")} {course.start}~{course.end}
          {course.room ? ` · ${course.room}` : ""}
        </p>
      </div>
      <div className="flex shrink-0 gap-1">
        <Button
          size="icon"
          variant="ghost"
          onClick={() => onEdit(course)}
          aria-label="수정"
        >
          <Pencil className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          onClick={() => onRemove(course.id)}
          aria-label="삭제"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </li>
  );
}

function CoursesPage() {
  const { courses, addCourse, updateCourse, removeCourse, reorderCourses } = useCourses();
  const { purgeCourse } = usePlans();
  const [editing, setEditing] = useState<Course | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: verticalListSortingStrategy,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = courses.findIndex((c) => c.id === active.id);
    const newIndex = courses.findIndex((c) => c.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    reorderCourses(arrayMove(courses, oldIndex, newIndex).map((c) => c.id));
  };

  const handleRemove = (id: string) => {
    removeCourse(id);
    purgeCourse(id);
    if (editing?.id === id) setEditing(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight sm:text-3xl">
          강의 후보 <RiminMark size={32} />
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          시간표 안에 담을 강의를 하나씩 등록하세요. 등록한 강의는 여러 시간표에서 재사용됩니다.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-muted-foreground">
            {editing ? "강의 수정" : "새 강의 추가"}
          </h2>
          <CourseForm
            initial={editing ?? undefined}
            onSubmit={(c) => {
              if (editing) {
                updateCourse(editing.id, c);
                setEditing(null);
              } else {
                addCourse(c);
              }
            }}
            onCancel={editing ? () => setEditing(null) : undefined}
          />
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-muted-foreground">
            등록된 강의 ({courses.length})
          </h2>
          {courses.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
              아직 등록된 강의가 없습니다.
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
                <ul className="space-y-2">
                  {courses.map((c) => (
                    <SortableCourseItem
                      key={c.id}
                      course={c}
                      editing={editing}
                      onEdit={setEditing}
                      onRemove={handleRemove}
                    />
                  ))}
                </ul>
              </SortableContext>
            </DndContext>
          )}
        </div>
      </div>
    </div>
  );
}
