import { useEffect, useRef, useState } from "react";
import { Clock, MapPin, Palette, Trash2, User, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Course, Day, TagColor } from "@/lib/types";
import { DAYS, DAY_LABEL, TAG_COLORS } from "@/lib/types";
import { GRID_END, GRID_START, SLOT, fmtHM, toMinutes } from "@/lib/schedule";

/** 팝업에서 입력 중인 강의 (아직 저장 전) */
export interface CourseDraft {
  name: string;
  professor: string;
  room: string;
  days: Day[];
  start: string; // HH:mm
  end: string; // HH:mm
  color: TagColor;
}

export function courseToDraft(c: Course): CourseDraft {
  return {
    name: c.name,
    professor: c.professor ?? "",
    room: c.room ?? "",
    days: [...c.days],
    start: c.start,
    end: c.end,
    color: c.color,
  };
}

export function draftToCourse(d: CourseDraft): Omit<Course, "id"> {
  return {
    name: d.name.trim(),
    professor: d.professor.trim() || undefined,
    room: d.room.trim() || undefined,
    // 요일은 항상 월→금 순서로 저장
    days: DAYS.filter((x) => d.days.includes(x)),
    start: d.start,
    end: d.end,
    color: d.color,
  };
}

const START_OPTIONS: string[] = [];
const END_OPTIONS: string[] = [];
for (let m = GRID_START; m < GRID_END; m += SLOT) START_OPTIONS.push(fmtHM(m));
for (let m = GRID_START + SLOT; m <= GRID_END; m += SLOT) END_OPTIONS.push(fmtHM(m));

const selectCls =
  "h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring";
const inputCls =
  "h-9 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring";

interface Props {
  mode: "create" | "edit";
  value: CourseDraft;
  onChange: (next: CourseDraft) => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete?: () => void;
}

export function CourseEditor({ mode, value, onChange, onSave, onCancel, onDelete }: Props) {
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  // 입력 순서(Tab): 강의명 → 교수명 → 강의실 → 색상 → 시간 → 요일 → 저장
  // 데스크톱에서는 강의명 칸에 바로 커서 (모바일은 키보드가 갑자기 뜨지 않도록 생략)
  useEffect(() => {
    const coarse =
      typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
    if (!coarse) nameRef.current?.focus();
  }, []);

  const set = (patch: Partial<CourseDraft>) => {
    setError("");
    onChange({ ...value, ...patch });
  };

  const setStart = (start: string) => {
    let end = value.end;
    if (toMinutes(end) <= toMinutes(start)) {
      end = fmtHM(Math.min(toMinutes(start) + 60, GRID_END));
    }
    set({ start, end });
  };

  const toggleDay = (d: Day) =>
    set({
      days: value.days.includes(d) ? value.days.filter((x) => x !== d) : [...value.days, d],
    });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.name.trim()) {
      setError("강의명을 입력하세요.");
      nameRef.current?.focus();
      return;
    }
    if (value.days.length === 0) return setError("요일을 하나 이상 선택하세요.");
    if (toMinutes(value.end) <= toMinutes(value.start))
      return setError("종료 시간은 시작 시간보다 늦어야 합니다.");
    onSave();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-muted-foreground">
          {mode === "create" ? "새 강의 후보" : "강의 수정"}
        </span>
        <button
          type="button"
          onClick={onCancel}
          aria-label="닫기"
          className="-mr-1 grid h-7 w-7 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* 강의명 */}
      <input
        ref={nameRef}
        value={value.name}
        onChange={(e) => set({ name: e.target.value })}
        placeholder="강의명 추가"
        aria-label="강의명"
        className="w-full border-0 border-b-2 border-border bg-transparent px-0 pb-1.5 text-xl font-semibold outline-none transition-colors placeholder:font-normal placeholder:text-muted-foreground focus:border-primary"
      />

      {/* 교수명 */}
      <div className="flex items-center gap-3">
        <User className="h-4 w-4 shrink-0 text-muted-foreground" />
        <input
          value={value.professor}
          onChange={(e) => set({ professor: e.target.value })}
          placeholder="교수명 (선택)"
          aria-label="교수명"
          className={inputCls}
        />
      </div>

      {/* 강의실 */}
      <div className="flex items-center gap-3">
        <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
        <input
          value={value.room}
          onChange={(e) => set({ room: e.target.value })}
          placeholder="강의실 (선택)"
          aria-label="강의실"
          className={inputCls}
        />
      </div>

      {/* 색상: Tab 한 번으로 들어오고, ← → 방향키로 색 선택 */}
      <div className="flex items-center gap-3">
        <Palette className="h-4 w-4 shrink-0 text-muted-foreground" />
        <div
          role="radiogroup"
          aria-label="색상"
          className="flex flex-wrap gap-1.5"
          onKeyDown={(e) => {
            const i = TAG_COLORS.indexOf(value.color);
            let next = -1;
            if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % TAG_COLORS.length;
            if (e.key === "ArrowLeft" || e.key === "ArrowUp")
              next = (i - 1 + TAG_COLORS.length) % TAG_COLORS.length;
            if (next < 0) return;
            e.preventDefault();
            set({ color: TAG_COLORS[next] });
            const buttons = e.currentTarget.querySelectorAll<HTMLButtonElement>("button");
            buttons[next]?.focus();
          }}
        >
          {TAG_COLORS.map((c) => (
            <button
              type="button"
              key={c}
              role="radio"
              aria-checked={value.color === c}
              tabIndex={value.color === c ? 0 : -1}
              onClick={() => set({ color: c })}
              aria-label={`색상 ${c}`}
              className={`h-6 w-6 rounded-full border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ${
                value.color === c ? "border-foreground" : "border-transparent hover:scale-110"
              }`}
              style={{ backgroundColor: `var(--tag-${c})` }}
            />
          ))}
        </div>
      </div>

      {/* 시간 + 요일 */}
      <div className="flex gap-3">
        <Clock className="mt-2 h-4 w-4 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-center gap-1.5">
            <select
              aria-label="시작 시간"
              value={value.start}
              onChange={(e) => setStart(e.target.value)}
              className={selectCls}
            >
              {START_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <span className="text-muted-foreground">–</span>
            <select
              aria-label="종료 시간"
              value={value.end}
              onChange={(e) => set({ end: e.target.value })}
              className={selectCls}
            >
              {END_OPTIONS.map((t) => (
                <option key={t} value={t} disabled={toMinutes(t) <= toMinutes(value.start)}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-1">
            {DAYS.map((d) => {
              const active = value.days.includes(d);
              return (
                <button
                  type="button"
                  key={d}
                  onClick={() => toggleDay(d)}
                  aria-pressed={active}
                  className={`h-8 flex-1 rounded-md border text-sm font-medium transition ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-foreground hover:bg-muted"
                  }`}
                >
                  {DAY_LABEL[d]}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-muted-foreground">
            같은 시간에 수업이 있는 요일을 모두 골라주세요.
          </p>
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex items-center justify-between gap-2 pt-1">
        <div>
          {onDelete &&
            (confirmDelete ? (
              <Button type="button" variant="destructive" size="sm" onClick={onDelete}>
                정말 삭제
              </Button>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDelete(true)}
                className="gap-1 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" /> 삭제
              </Button>
            ))}
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            취소
          </Button>
          <Button type="submit" size="sm" className="rounded-full px-5">
            저장
          </Button>
        </div>
      </div>
    </form>
  );
}
