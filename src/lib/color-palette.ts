import type { ColorTag } from "@/types";

export const COLOR_PALETTE: Record<ColorTag, { label: string; bg: string; text: string; border: string }> = {
  red: {
    label: "Red",
    bg: "bg-red-100/50",
    text: "text-red-700",
    border: "border-red-300",
  },
  blue: {
    label: "Blue",
    bg: "bg-blue-100/50",
    text: "text-blue-700",
    border: "border-blue-300",
  },
  green: {
    label: "Green",
    bg: "bg-green-100/50",
    text: "text-green-700",
    border: "border-green-300",
  },
  purple: {
    label: "Purple",
    bg: "bg-purple-100/50",
    text: "text-purple-700",
    border: "border-purple-300",
  },
  yellow: {
    label: "Yellow",
    bg: "bg-yellow-100/50",
    text: "text-yellow-700",
    border: "border-yellow-300",
  },
  pink: {
    label: "Pink",
    bg: "bg-pink-100/50",
    text: "text-pink-700",
    border: "border-pink-300",
  },
  orange: {
    label: "Orange",
    bg: "bg-orange-100/50",
    text: "text-orange-700",
    border: "border-orange-300",
  },
};

export const COLOR_TAGS: ColorTag[] = Object.keys(COLOR_PALETTE) as ColorTag[];

// Map custom colors to Google Calendar colorIds (1-11)
export const COLOR_TO_GOOGLE_CALENDAR_ID: Record<ColorTag, string> = {
  red: "11",      // Graphite/Tomato
  blue: "1",      // Blueberry
  green: "2",     // Sage
  purple: "3",    // Grape
  yellow: "5",    // Banana
  pink: "4",      // Flamingo
  orange: "6",    // Tangerine
};

export const GOOGLE_CALENDAR_ID_TO_COLOR: Record<string, ColorTag> = {
  "11": "red",
  "1": "blue",
  "2": "green",
  "3": "purple",
  "5": "yellow",
  "4": "pink",
  "6": "orange",
};
