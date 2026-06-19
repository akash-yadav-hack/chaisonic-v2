import { desc, sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgPolicy,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// ==========================================
// ENUMS
// ==========================================

export const priorityEnum = pgEnum("priority_level", ["HIGH", "MEDIUM", "LOW"]);
export const categoryEnum = pgEnum("email_category", [
  "inbox",
  "vip",
  "newsletter",
  "archive",
  "starred",
]);

// ==========================================
// 1. CORE USER ACCOUNT & WORKSPACE LAYERS
// ==========================================

/**
 * PROFILES TABLE
 * Core identities synchronized directly from your Supabase Auth layer.
 */
export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").primaryKey(),
    email: text("email").notNull(),
    name: text("name"),
    avatarUrl: text("avatar_url"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    pgPolicy("Users can view own profile", {
      for: "select",
      to: "authenticated",
      using: sql`(select auth.uid()) = id`,
    }),
  ],
);

/**
 * USER PREFERENCES & GLOBAL TOGGLES
 * Controls threshold boundaries and opt-in settings for automated features.
 */
export const userPreferences = pgTable("user_preferences", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" })
    .unique(),

  // Global Autopilot Switches
  isAutoDraftEnabled: boolean("is_auto_draft_enabled").notNull().default(true),
  isAutoTriageEnabled: boolean("is_auto_triage_enabled").notNull().default(true),
  isAutoReplyEnabled: boolean("is_auto_reply_enabled").notNull().default(false), // Guardrail default: Off

  // Custom Time Interval Blocks
  defaultSnoozeHour: text("default_snooze_hour").notNull().default("09:00"),
  followUpReminderDays: text("follow_up_reminder_days").notNull().default("3"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/**
 * USER CUSTOM LABELS TABLE
 * Stores customized metadata tags created by the user along with styling tokens.
 */
export const userLabels = pgTable("user_labels", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  name: text("name").notNull(), // e.g., "Design Feedback"
  slug: text("slug").notNull(), // e.g., "design-feedback"
  color: text("color").notNull().default("#3b82f6"), // Hex representation for client rendering
  createdAt: timestamp("created_at").defaultNow().notNull(),
});


// ==========================================
// 2. CORSAIR INTEGRATION & LOGGING CORE
// ==========================================

export const corsairIntegrations = pgTable("corsair_integrations", {
  id: text("id").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  name: text("name").notNull(),
  config: jsonb("config").notNull().default({}),
  dek: text("dek"),
});

export const corsairAccounts = pgTable("corsair_accounts", {
  id: text("id").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  tenantId: text("tenant_id").notNull(),
  integrationId: text("integration_id")
    .notNull()
    .references(() => corsairIntegrations.id),
  config: jsonb("config").notNull().default({}),
  dek: text("dek"),
});

export const corsairEntities = pgTable(
  "corsair_entities",
  {
    id: text("id").primaryKey(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    accountId: text("account_id")
      .notNull()
      .references(() => corsairAccounts.id),
    entityId: text("entity_id").notNull(),
    entityType: text("entity_type").notNull(),
    version: text("version").notNull(),
    data: jsonb("data").notNull().default({}),
    // Metadata for mail entities: category, priority, labels, AI summaries, etc.
    metadata: jsonb("metadata").default({}),
  },
  (table) => [
    // Critical: Corsair's messages.list() filters by account_id + entity_type
    // and orders by created_at. Without this index, every call is a full table scan.
    index("corsair_entities_account_type_created_idx").on(
      table.accountId,
      table.entityType,
      table.createdAt,
    ),
    // Also needed for lookups by entity_id (messages.get, upsertByEntityId)
    index("corsair_entities_entity_id_idx").on(table.entityId),
  ],
);

export const corsairEvents = pgTable("corsair_events", {
  id: text("id").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  accountId: text("account_id")
    .notNull()
    .references(() => corsairAccounts.id),
  eventType: text("event_type").notNull(),
  payload: jsonb("payload").notNull().default({}),
  status: text("status"),
});

export const gmailAccountMappings = pgTable("gmail_account_mappings", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  email: text("email").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});


// Metadata is now stored directly in corsairEntities.metadata JSONB column
// Structure: { category, priority, labels, snoozedUntil, reminderAt, aiSummary, aiDraft, suggestedReplies, autopilotOptOut }

/**
 * THREAD LABEL ASSIGNMENTS TABLE
 * Join table for many-to-many relationship between threads and custom labels.
 */
export const threadLabelAssignments = pgTable(
  "thread_label_assignments",
  {
    threadId: text("thread_id").notNull(),
    labelId: uuid("label_id")
      .notNull()
      .references(() => userLabels.id, { onDelete: "cascade" }),
    assignedAt: timestamp("assigned_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("thread_label_idx").on(table.threadId, table.labelId),
  ],
);


// ==========================================
// 4. AUTOPILOT ENGINE AUTOMATION REGISTERS
// ==========================================

/**
 * AUTOPILOT RULES TABLE
 * Custom matching rules mapping execution behaviors to matching strings.
 */
export const autopilotRules = pgTable("autopilot_rules", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  name: text("name").notNull(), // e.g., "Archive Linear Updates"
  isActive: boolean("is_active").notNull().default(true),
  triggerType: text("trigger_type").notNull(), // "incoming_email", "no_reply_timeout"

  // Structured Configuration Match Blocks
  conditions: jsonb("conditions").notNull().default([]), // [{ "field": "from", "operator": "contains", "value": "@linear" }]
  actions: jsonb("actions").notNull().default([]), // [{ "action": "auto_archive" }]

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/**
 * AUTOPILOT EXECUTION LOGS TABLE
 * Audit tracker capturing historical records of automated processing workflows.
 */
export const autopilotExecutionLogs = pgTable("autopilot_execution_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  ruleId: uuid("rule_id")
    .references(() => autopilotRules.id, { onDelete: "set null" }),
  threadId: text("thread_id").notNull(),

  actionExecuted: text("action_executed").notNull(), // "auto_archive", "auto_reply"
  status: text("status").notNull(), // "success", "failed"
  metadata: jsonb("metadata").default({}),
  errorDetails: text("error_details"),

  executedAt: timestamp("executed_at").defaultNow().notNull(),
});


// ==========================================
// 4.5 CALENDAR & EVENT MANAGEMENT
// ==========================================


/**
 * CALENDAR PREFERENCES TABLE
 * User settings for calendar display and notifications.
 */
export const calendarPreferences = pgTable("calendar_preferences", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" })
    .unique(),

  // Display preferences
  defaultView: text("default_view").notNull().default("month"), // "day", "week", "month"
  weekStartDay: text("week_start_day").notNull().default("sunday"), // "sunday", "monday"
  timeZone: text("time_zone").notNull().default("UTC"),

  // Notification settings
  eventReminderMinutes: integer("event_reminder_minutes").default(15),
  enableNotifications: boolean("enable_notifications").default(true),

  // Visibility
  showWeekends: boolean("show_weekends").default(true),
  workingHoursStart: text("working_hours_start").default("09:00"), // HH:mm format
  workingHoursEnd: text("working_hours_end").default("18:00"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});


// ==========================================
// 5. SUPERHUMAN VELOCITY & EXTRA AI ENGINE ADDONS
// ==========================================

/**
 * USER KEYBOARD COMMAND SNIPPETS TABLE
 * Rapid macro expansion arrays that swap inline text shortcuts (e.g., ;calendly) instantly.
 */
export const userCommandSnippets = pgTable("user_command_snippets", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  shortcutTrigger: text("shortcut_trigger").notNull(), // e.g., ";calendly"
  title: text("title").notNull(),
  expandedContent: text("expanded_content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/**
 * AI USER KNOWLEDGE BASE CONTEXT
 * Feeds localized professional insights directly into your OpenRouter LLM context prompts.
 */
export const aiUserProfileContext = pgTable("ai_user_profile_context", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" })
    .unique(),
  companyName: text("company_name"),
  userRole: text("user_role"),
  customContextRules: text("custom_context_rules"), // e.g., "Keep drafts under 3 sentences."
  meetingBookingLink: text("meeting_booking_link"), // e.g., "https://cal.com/akash"
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/**
 * USER DAILY PRODUCTIVITY STATS
 * Captures historical volume trends to fuel gamified Inbox Zero counters and charts.
 */
export const userProductivityStats = pgTable("user_productivity_stats", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  date: timestamp("date").defaultNow().notNull(),
  emailsClearedCount: integer("emails_cleared_count").notNull().default(0),
  inboxZeroAchieved: boolean("inbox_zero_achieved").notNull().default(false),
  timeSavedMinutes: integer("time_saved_minutes").notNull().default(0),
});


// ==========================================
// 6. TYPE INFERENCE COMPILATION EXPORTS
// ==========================================

export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;

export type UserPreference = typeof userPreferences.$inferSelect;
export type NewUserPreference = typeof userPreferences.$inferInsert;

export type UserLabel = typeof userLabels.$inferSelect;
export type NewUserLabel = typeof userLabels.$inferInsert;

export type CorsairIntegration = typeof corsairIntegrations.$inferSelect;
export type NewCorsairIntegration = typeof corsairIntegrations.$inferInsert;

export type CorsairAccount = typeof corsairAccounts.$inferSelect;
export type NewCorsairAccount = typeof corsairAccounts.$inferInsert;

export type GmailAccountMapping = typeof gmailAccountMappings.$inferSelect;
export type NewGmailAccountMapping = typeof gmailAccountMappings.$inferInsert;

export type CorsairEntity = typeof corsairEntities.$inferSelect;
export type NewCorsairEntity = typeof corsairEntities.$inferInsert;

export type CorsairEvent = typeof corsairEvents.$inferSelect;
export type NewCorsairEvent = typeof corsairEvents.$inferInsert;


export type ThreadLabelAssignment = typeof threadLabelAssignments.$inferSelect;
export type NewThreadLabelAssignment = typeof threadLabelAssignments.$inferInsert;

export type AutopilotRule = typeof autopilotRules.$inferSelect;
export type NewAutopilotRule = typeof autopilotRules.$inferInsert;

export type AutopilotExecutionLog = typeof autopilotExecutionLogs.$inferSelect;
export type NewAutopilotExecutionLog = typeof autopilotExecutionLogs.$inferInsert;

export type UserCommandSnippet = typeof userCommandSnippets.$inferSelect;
export type NewUserCommandSnippet = typeof userCommandSnippets.$inferInsert;

export type AiUserProfileContext = typeof aiUserProfileContext.$inferSelect;
export type NewAiUserProfileContext = typeof aiUserProfileContext.$inferInsert;

export type UserProductivityStats = typeof userProductivityStats.$inferSelect;
export type NewUserProductivityStats = typeof userProductivityStats.$inferInsert;

export type CalendarPreferences = typeof calendarPreferences.$inferSelect;
export type NewCalendarPreferences = typeof calendarPreferences.$inferInsert;