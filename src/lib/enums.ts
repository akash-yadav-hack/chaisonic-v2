import { priorityEnum, categoryEnum } from "@/db/schema";

export type PriorityLevel = typeof priorityEnum.enumValues[number];
export type Category = typeof categoryEnum.enumValues[number];

export const PRIORITY_MAP: Record<string, PriorityLevel> = {
  high: "HIGH",
  normal: "MEDIUM",
  low: "LOW",
} as const;
