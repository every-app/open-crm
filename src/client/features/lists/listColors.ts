import type { ListColor } from "@/types/schemas/lists";

/** Each list color's dot, as the sidebar, chips and boards draw it. */
export const LIST_DOT: Record<ListColor, string> = {
  gray: "bg-zinc-400",
  blue: "bg-blue-500",
  green: "bg-emerald-500",
  amber: "bg-amber-500",
  red: "bg-red-500",
  purple: "bg-violet-500",
  pink: "bg-pink-500",
  teal: "bg-teal-500",
};

/** Each list color as a CSS color, for chips tinted with it. */
export const LIST_TONE: Record<ListColor, string> = {
  gray: "var(--color-zinc-400)",
  blue: "var(--color-blue-500)",
  green: "var(--color-emerald-500)",
  amber: "var(--color-amber-500)",
  red: "var(--color-red-500)",
  purple: "var(--color-violet-500)",
  pink: "var(--color-pink-500)",
  teal: "var(--color-teal-500)",
};

export const LIST_COLOR_LABELS: Record<ListColor, string> = {
  gray: "Gray",
  blue: "Blue",
  green: "Green",
  amber: "Amber",
  red: "Red",
  purple: "Purple",
  pink: "Pink",
  teal: "Teal",
};
