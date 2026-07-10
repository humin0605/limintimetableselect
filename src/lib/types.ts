export type Day = "MON" | "TUE" | "WED" | "THU" | "FRI";
export const DAYS: Day[] = ["MON", "TUE", "WED", "THU", "FRI"];
export const DAY_LABEL: Record<Day, string> = {
  MON: "월",
  TUE: "화",
  WED: "수",
  THU: "목",
  FRI: "금",
};

export type TagColor = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export const TAG_COLORS: TagColor[] = [1, 2, 3, 4, 5, 6, 7, 8];

export interface Course {
  id: string;
  name: string;
  professor?: string;
  days: Day[];
  start: string; // HH:mm
  end: string; // HH:mm
  room?: string;
  color: TagColor;
}

export interface Plan {
  id: string;
  name: string;
  courseIds: string[];
}

export const MAX_PLANS = 5;
export const PLAN_LETTERS = ["A", "B", "C", "D", "E"];