import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Course, Day, TagColor } from "@/lib/types";
import { DAYS, DAY_LABEL, TAG_COLORS } from "@/lib/types";
import { toMinutes } from "@/lib/schedule";

const TIME_OPTIONS: string[] = (() => {
  const out: string[] = [];
  for (let h = 9; h <= 18; h++) {
    for (const m of [0, 30]) {
      out.push(`${String(h).padStart(2, "0")}:${m === 0 ? "00" : "30"}`);
    }
  }
  return out;
})();

interface Props {
  initial?: Course;
  onSubmit: (c: Omit<Course, "id">) => void;
  onCancel?: () => void;
}

const empty = {
  name: "",
  professor: "",
  days: [] as Day[],
  start: "09:00",
  end: "10:30",
  room: "",
  color: 1 as TagColor,
};

export function CourseForm({ initial, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");

  useEffect(() => {
    if (initial) {
      setForm({
        name: initial.name,
        professor: initial.professor ?? "",
        days: initial.days,
        start: initial.start,
        end: initial.end,
        room: initial.room ?? "",
        color: initial.color,
      });
    }
  }, [initial]);

  const toggleDay = (d: Day) =>
    setForm((f) => ({
      ...f,
      days: f.days.includes(d) ? f.days.filter((x) => x !== d) : [...f.days, d],
    }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return setError("강의명을 입력하세요.");
    if (form.days.length === 0) return setError("요일을 하나 이상 선택하세요.");
    if (toMinutes(form.end) <= toMinutes(form.start))
      return setError("종료 시간은 시작 시간보다 늦어야 합니다.");
    setError("");
    onSubmit({
      name: form.name.trim(),
      professor: form.professor.trim() || undefined,
      days: form.days,
      start: form.start,
      end: form.end,
      room: form.room.trim() || undefined,
      color: form.color,
    });
    if (!initial) setForm(empty);
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="name">강의명 *</Label>
          <Input
            id="name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="자료구조"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="prof">교수명</Label>
          <Input
            id="prof"
            value={form.professor}
            onChange={(e) => setForm({ ...form, professor: e.target.value })}
            placeholder="김철수"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>요일 *</Label>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((d) => {
            const active = form.days.includes(d);
            return (
              <button
                type="button"
                key={d}
                onClick={() => toggleDay(d)}
                className={`h-9 w-11 rounded-md border text-sm font-medium transition ${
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
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="start">시작</Label>
          <select
            id="start"
            value={form.start}
            onChange={(e) => setForm({ ...form, start: e.target.value })}
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            {TIME_OPTIONS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="end">종료</Label>
          <select
            id="end"
            value={form.end}
            onChange={(e) => setForm({ ...form, end: e.target.value })}
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            {TIME_OPTIONS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="room">강의실</Label>
          <Input
            id="room"
            value={form.room}
            onChange={(e) => setForm({ ...form, room: e.target.value })}
            placeholder="공학관 401"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>색상 태그</Label>
        <div className="flex flex-wrap gap-2">
          {TAG_COLORS.map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setForm({ ...form, color: c })}
              className={`h-8 w-8 rounded-md border-2 transition ${
                form.color === c ? "border-foreground" : "border-transparent"
              }`}
              style={{ backgroundColor: `var(--tag-${c})` }}
              aria-label={`색상 ${c}`}
            />
          ))}
        </div>
      </div>

      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}

      <div className="flex gap-2">
        <Button type="submit">{initial ? "수정 저장" : "강의 추가"}</Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            취소
          </Button>
        )}
      </div>
    </form>
  );
}