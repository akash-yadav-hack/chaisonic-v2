export * from "./calendar.type";
export * from "./email-actions.type";
export * from "./label.type";
export * from "./mail.type";
export * from "./preferences.type";
export * from "./session.type";

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error: string | null;
  pagination?: {
    page: number;
    limit: number;
    totalCount: number;
    totalPages: number;
    hasMore: boolean;
  };
}
