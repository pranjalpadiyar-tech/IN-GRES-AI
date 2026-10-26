import {
  pgTable,
  pgEnum,
  uuid,
  text,
  varchar,
  boolean,
  timestamp,
  integer,
  doublePrecision,
  jsonb,
  uniqueIndex,
  index,
  date,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------
export const userRoleEnum = pgEnum("user_role", [
  "user",
  "researcher",
  "admin",
  "super_admin",
]);

export const userStatusEnum = pgEnum("user_status", [
  "active",
  "suspended",
  "deactivated",
]);

export const messageRoleEnum = pgEnum("message_role", [
  "user",
  "assistant",
  "system",
]);

export const documentStatusEnum = pgEnum("document_status", [
  "uploaded",
  "processing",
  "indexed",
  "failed",
]);

export const importStatusEnum = pgEnum("import_status", [
  "pending",
  "processing",
  "completed",
  "failed",
]);

export const feedbackRatingEnum = pgEnum("feedback_rating", ["up", "down"]);

// ---------------------------------------------------------------------------
// Users & Auth
// ---------------------------------------------------------------------------
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 160 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    normalizedEmail: varchar("normalized_email", { length: 255 }).notNull(),
    passwordHash: text("password_hash"),
    role: userRoleEnum("role").notNull().default("user"),
    status: userStatusEnum("status").notNull().default("active"),
    language: varchar("language", { length: 10 }).notNull().default("en"),
    institution: varchar("institution", { length: 200 }),
    emailVerified: boolean("email_verified").notNull().default(false),
    avatarSeed: varchar("avatar_seed", { length: 40 }),
    theme: varchar("theme", { length: 10 }).notNull().default("dark"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  },
  (table) => [uniqueIndex("users_normalized_email_idx").on(table.normalizedEmail)]
);

export const oauthAccounts = pgTable(
  "oauth_accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    provider: varchar("provider", { length: 40 }).notNull(),
    providerAccountId: varchar("provider_account_id", { length: 255 }).notNull(),
    email: varchar("email", { length: 255 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("oauth_provider_account_idx").on(table.provider, table.providerAccountId),
    index("oauth_user_idx").on(table.userId),
  ]
);

export const refreshSessions = pgTable(
  "refresh_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    userAgent: text("user_agent"),
    ip: varchar("ip", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (table) => [index("refresh_sessions_user_idx").on(table.userId)]
);

export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("password_reset_user_idx").on(table.userId)]
);

export const emailVerificationTokens = pgTable(
  "email_verification_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  }
);

// ---------------------------------------------------------------------------
// Conversations & Messages
// ---------------------------------------------------------------------------
export const conversations = pgTable(
  "conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull().default("New conversation"),
    pinned: boolean("pinned").notNull().default(false),
    language: varchar("language", { length: 10 }).notNull().default("en"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("conversations_user_idx").on(table.userId),
    index("conversations_updated_idx").on(table.updatedAt),
  ]
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    role: messageRoleEnum("role").notNull(),
    content: text("content").notNull(),
    citations: jsonb("citations").$type<Citation[]>().default([]),
    followUps: jsonb("follow_ups").$type<string[]>().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("messages_conversation_idx").on(table.conversationId)]
);

export type Citation = {
  title: string;
  sourceOrg: string;
  page?: number;
  url?: string;
  snippet?: string;
};

export const chatbotFeedback = pgTable(
  "chatbot_feedback",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    messageId: uuid("message_id").notNull().references(() => messages.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    rating: feedbackRatingEnum("rating").notNull(),
    comment: text("comment"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("feedback_message_idx").on(table.messageId)]
);

// ---------------------------------------------------------------------------
// Documents & RAG
// ---------------------------------------------------------------------------
export const documents = pgTable(
  "documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 255 }).notNull(),
    sourceOrg: varchar("source_org", { length: 200 }).default("User upload"),
    sourceUrl: text("source_url"),
    filename: varchar("filename", { length: 255 }).notNull(),
    mimeType: varchar("mime_type", { length: 120 }),
    sizeBytes: integer("size_bytes").default(0),
    status: documentStatusEnum("status").notNull().default("uploaded"),
    pageCount: integer("page_count").default(0),
    summary: text("summary"),
    approved: boolean("approved").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("documents_owner_idx").on(table.ownerId)]
);

export const documentChunks = pgTable(
  "document_chunks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    documentId: uuid("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
    pageNumber: integer("page_number").default(1),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("document_chunks_document_idx").on(table.documentId)]
);

export const documentProcessingJobs = pgTable(
  "document_processing_jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    documentId: uuid("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
    status: importStatusEnum("status").notNull().default("pending"),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  }
);

export const reports = pgTable(
  "reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    conversationId: uuid("conversation_id").references(() => conversations.id, { onDelete: "set null" }),
    title: varchar("title", { length: 255 }).notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("reports_user_idx").on(table.userId)]
);

// ---------------------------------------------------------------------------
// Groundwater domain data
// ---------------------------------------------------------------------------
export const groundwaterStations = pgTable(
  "groundwater_stations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    stationCode: varchar("station_code", { length: 40 }).notNull(),
    name: varchar("name", { length: 200 }).notNull(),
    state: varchar("state", { length: 100 }).notNull(),
    district: varchar("district", { length: 100 }).notNull(),
    lat: doublePrecision("lat").notNull(),
    lon: doublePrecision("lon").notNull(),
    aquiferType: varchar("aquifer_type", { length: 100 }),
    agency: varchar("agency", { length: 150 }).default("Central Ground Water Board (demo dataset)"),
  },
  (table) => [
    uniqueIndex("station_code_idx").on(table.stationCode),
    index("station_state_idx").on(table.state),
    index("station_district_idx").on(table.district),
  ]
);

export const groundwaterObservations = pgTable(
  "groundwater_observations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    stationId: uuid("station_id").notNull().references(() => groundwaterStations.id, { onDelete: "cascade" }),
    observedOn: date("observed_on").notNull(),
    waterLevelM: doublePrecision("water_level_m").notNull(),
    season: varchar("season", { length: 20 }),
    source: varchar("source", { length: 150 }).default("Demonstration dataset"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("observation_station_idx").on(table.stationId),
    index("observation_date_idx").on(table.observedOn),
  ]
);

export const groundwaterDatasets = pgTable("groundwater_datasets", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 200 }).notNull(),
  description: text("description"),
  rowCount: integer("row_count").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const datasetImportJobs = pgTable(
  "dataset_import_jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
    filename: varchar("filename", { length: 255 }).notNull(),
    format: varchar("format", { length: 20 }).notNull().default("csv"),
    status: importStatusEnum("status").notNull().default("pending"),
    totalRows: integer("total_rows").default(0),
    successRows: integer("success_rows").default(0),
    errorRows: integer("error_rows").default(0),
    errorLog: jsonb("error_log").$type<string[]>().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [index("dataset_import_user_idx").on(table.uploadedBy)]
);

// ---------------------------------------------------------------------------
// System / Admin
// ---------------------------------------------------------------------------
export const systemSettings = pgTable("system_settings", {
  id: varchar("id", { length: 20 }).primaryKey().default("singleton"),
  aiProvider: varchar("ai_provider", { length: 60 }).notNull().default("fallback-rag"),
  aiModel: varchar("ai_model", { length: 120 }).notNull().default("ingres-fallback-v1"),
  embeddingProvider: varchar("embedding_provider", { length: 60 }).notNull().default("lexical-tfidf"),
  vectorBackend: varchar("vector_backend", { length: 60 }).notNull().default("postgres-fulltext"),
  allowGoogleLogin: boolean("allow_google_login").notNull().default(false),
  allowRegistration: boolean("allow_registration").notNull().default(true),
  maintenanceMode: boolean("maintenance_mode").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedBy: uuid("updated_by"),
});

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    actorEmail: varchar("actor_email", { length: 255 }),
    action: varchar("action", { length: 100 }).notNull(),
    targetType: varchar("target_type", { length: 60 }),
    targetId: varchar("target_id", { length: 100 }),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("audit_logs_actor_idx").on(table.actorId),
    index("audit_logs_created_idx").on(table.createdAt),
  ]
);
