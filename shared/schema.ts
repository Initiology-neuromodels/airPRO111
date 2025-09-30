import { sql } from "drizzle-orm";
import { pgTable, text, varchar, json, timestamp, boolean, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  apiKey: text("api_key"),
  role: text("role").notNull().default("user"), // user, admin
  isActive: boolean("is_active").default(true),
  plan: text("plan").default("free"), // free, basic, pro, premium
  planActivatedAt: timestamp("plan_activated_at"),
  planExpiresAt: timestamp("plan_expires_at"),
  trialEndsAt: timestamp("trial_ends_at"), // Дата окончания 3-дневного триального периода
  isAccountFrozen: boolean("is_account_frozen").default(false),
  assistantAccessRestricted: boolean("assistant_access_restricted").default(false),
  settings: json("settings").$type<{
    defaultModel?: string;
    autoSave?: boolean;
    darkMode?: boolean;
  }>().default({}),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const assistants = pgTable("assistants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  openaiAssistantId: text("openai_assistant_id"),
  name: text("name").notNull(),
  description: text("description"),
  instructions: text("instructions"),
  systemPrompt: text("system_prompt"),
  model: text("model").notNull().default("gpt-4o"),
  temperature: real("temperature").default(0.7),
  tools: json("tools").$type<Array<{ type: string; enabled: boolean }>>().default([]),
  files: json("files").$type<Array<{ id: string; name: string; path: string }>>().default([]),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const conversations = pgTable("conversations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  assistantId: varchar("assistant_id").references(() => assistants.id).notNull(),
  openaiThreadId: text("openai_thread_id"),
  title: text("title"),
  messages: json("messages").$type<Array<{
    id: string;
    role: "user" | "assistant" | "system";
    content: string;
    timestamp: string;
  }>>().default([]),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const googleDocsDocuments = pgTable("google_docs_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  assistantId: varchar("assistant_id").references(() => assistants.id).notNull(),
  title: varchar("title").notNull(),
  url: varchar("url").notNull(),
  content: text("content"),
  status: varchar("status").notNull().default("completed"), // completed, error
  processedAt: timestamp("processed_at"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const integrations = pgTable("integrations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  type: text("type").notNull(), // telegram, vk, whatsapp, openai
  name: text("name").notNull(),
  isActive: boolean("is_active").default(false),
  config: json("config").$type<{
    // Telegram
    botToken?: string;
    botUsername?: string;
    webhookUrl?: string;
    
    // VK
    accessToken?: string;
    groupId?: string;
    confirmationToken?: string;
    
    // WhatsApp (WhatsApp Web approach)
    sessionName?: string;
    phoneNumberId?: string;
    whatsappAccessToken?: string;
    verifyToken?: string;
    
    // OpenAI
    apiKey?: string;
    assistantId?: string;
    model?: string;
    openaiApiKey?: string;
  }>().default({}),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Таблица для автопостинга в социальные сети
export const autoposts = pgTable("autoposts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  integrationId: varchar("integration_id").references(() => integrations.id).notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  scheduledAt: timestamp("scheduled_at"),
  publishedAt: timestamp("published_at"),
  status: text("status").notNull().default("draft"), // draft, scheduled, published, failed
  isRecurring: boolean("is_recurring").default(false),
  recurringInterval: text("recurring_interval"), // daily, weekly, monthly
  recurringDays: json("recurring_days").$type<number[]>().default([]), // [1,2,3,4,5] для будних дней
  recurringTime: text("recurring_time"), // "09:00" формат времени
  lastPublished: timestamp("last_published"),
  nextScheduled: timestamp("next_scheduled"),
  failureReason: text("failure_reason"),
  metadata: json("metadata").$type<{
    mediaUrls?: string[];
    hashtags?: string[];
    mentions?: string[];
    attachments?: Array<{ type: string; url: string; name: string }>;
  }>().default({}),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const chatLogs = pgTable("chat_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  conversationId: varchar("conversation_id").references(() => conversations.id).notNull(),
  assistantId: varchar("assistant_id").references(() => assistants.id).notNull(),
  sessionId: text("session_id"), // Идентификатор сессии чата
  action: text("action").notNull(), // "message_sent", "message_received", "chat_started", "chat_ended", "pdf_exported"
  messageId: text("message_id"), // ID сообщения если действие связано с сообщением
  messageContent: text("message_content"), // Содержимое сообщения
  messageRole: text("message_role"), // "user" | "assistant" | "system"
  metadata: json("metadata").$type<{
    userAgent?: string;
    ipAddress?: string;
    model?: string;
    temperature?: number;
    tokensUsed?: number;
    responseTime?: number;
    error?: string;
  }>().default({}),
  createdAt: timestamp("created_at").defaultNow(),
});

export const plans = pgTable("plans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  displayName: text("display_name").notNull(),
  description: text("description"),
  price: real("price").notNull().default(0),
  currency: text("currency").notNull().default("RUB"),
  billingPeriod: text("billing_period").notNull().default("monthly"), // monthly, yearly, lifetime
  features: json("features").$type<{
    maxAssistants?: number;
    maxConversations?: number;
    maxFileUploads?: number;
    maxFileSize?: number; // in MB
    apiAccess?: boolean;
    prioritySupport?: boolean;
    customBranding?: boolean;
    analytics?: boolean;
  }>().default({}),
  isActive: boolean("is_active").default(true),
  isDefault: boolean("is_default").default(false),
  sortOrder: real("sort_order").default(0),
  paymentLink: text("payment_link"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const announcements = pgTable("announcements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  content: text("content").notNull(),
  type: text("type").notNull().default("info"), // info, success, warning, error
  priority: text("priority").notNull().default("normal"), // low, normal, high, urgent
  targetUsers: text("target_users").notNull().default("all"), // all, specific, role-based
  targetUserIds: json("target_user_ids").$type<string[]>().default([]),
  targetRoles: json("target_roles").$type<string[]>().default([]),
  isActive: boolean("is_active").default(true),
  isPinned: boolean("is_pinned").default(false),
  expiresAt: timestamp("expires_at"),
  publishedAt: timestamp("published_at"),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const userAnnouncements = pgTable("user_announcements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  announcementId: varchar("announcement_id").references(() => announcements.id).notNull(),
  isRead: boolean("is_read").default(false),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Таблица для уроков
export const lessons = pgTable("lessons", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  content: text("content").notNull(), // Основной контент урока в формате JSON
  category: text("category").default("general"), // Категория урока
  difficulty: text("difficulty").default("beginner"), // beginner, intermediate, advanced
  estimatedTime: text("estimated_time"), // Примерное время изучения
  tags: json("tags").$type<string[]>().default([]), // Теги для урока
  isPublished: boolean("is_published").default(false),
  sortOrder: real("sort_order").default(0),
  coverImage: text("cover_image"), // URL изображения обложки
  videoUrl: text("video_url"), // URL видео урока
  metadata: json("metadata").$type<{
    prerequisites?: string[]; // Необходимые знания
    learningObjectives?: string[]; // Цели обучения
    resources?: Array<{ title: string; url: string; type: string }>; // Дополнительные ресурсы
  }>().default({}),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Таблица для прогресса пользователей по урокам
export const userLessonProgress = pgTable("user_lesson_progress", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  lessonId: varchar("lesson_id").references(() => lessons.id).notNull(),
  isCompleted: boolean("is_completed").default(false),
  completedAt: timestamp("completed_at"),
  progress: real("progress").default(0), // Процент прохождения (0-100)
  timeSpent: real("time_spent").default(0), // Время в минутах
  lastAccessedAt: timestamp("last_accessed_at").defaultNow(),
  notes: text("notes"), // Заметки пользователя
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Таблица для редактируемого контента страниц приложения
export const siteContent = pgTable("site_content", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  pageKey: text("page_key").notNull().unique(), // Уникальный ключ страницы/секции
  elementKey: text("element_key").notNull(), // Ключ элемента на странице
  contentType: text("content_type").notNull(), // text, html, image, video, link
  content: text("content").notNull(), // Содержимое элемента
  metadata: json("metadata").$type<{
    className?: string; // CSS классы
    styles?: Record<string, string>; // Inline стили
    attributes?: Record<string, string>; // HTML атрибуты
    alt?: string; // Alt текст для изображений
    title?: string; // Заголовок элемента
  }>().default({}),
  isActive: boolean("is_active").default(true),
  version: real("version").default(1), // Версия контента для отслеживания изменений
  lastEditedBy: varchar("last_edited_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  email: true,
  password: true,
  settings: true,
});

export const loginSchema = z.object({
  email: z.string().email("Неверный формат email"),
  password: z.string().min(6, "Пароль должен содержать минимум 6 символов"),
});

export const registerSchema = z.object({
  username: z.string().min(2, "Имя пользователя должно содержать минимум 2 символа"),
  email: z.string().email("Неверный формат email"),
  password: z.string().min(6, "Пароль должен содержать минимум 6 символов"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Пароли не совпадают",
  path: ["confirmPassword"],
});

export const insertAssistantSchema = createInsertSchema(assistants).pick({
  name: true,
  description: true,
  instructions: true,
  systemPrompt: true,
  model: true,
  temperature: true,
  tools: true,
  files: true,
});

export const insertConversationSchema = createInsertSchema(conversations).pick({
  assistantId: true,
  title: true,
  messages: true,
});

export const insertGoogleDocsDocumentSchema = createInsertSchema(googleDocsDocuments).pick({
  title: true,
  url: true,
  content: true,
  status: true,
});

export const insertSessionSchema = createInsertSchema(sessions).pick({
  token: true,
  expiresAt: true,
});

export const insertIntegrationSchema = createInsertSchema(integrations).pick({
  type: true,
  name: true,
  isActive: true,
  config: true,
});

export const insertChatLogSchema = createInsertSchema(chatLogs).pick({
  conversationId: true,
  assistantId: true,
  sessionId: true,
  action: true,
  messageId: true,
  messageContent: true,
  messageRole: true,
  metadata: true,
});

export const insertPlanSchema = createInsertSchema(plans).pick({
  name: true,
  displayName: true,
  description: true,
  price: true,
  currency: true,
  billingPeriod: true,
  features: true,
  isActive: true,
  isDefault: true,
  sortOrder: true,
});

export const insertAnnouncementSchema = createInsertSchema(announcements).pick({
  title: true,
  content: true,
  type: true,
  priority: true,
  targetUsers: true,
  targetUserIds: true,
  targetRoles: true,
  isActive: true,
  isPinned: true,
  expiresAt: true,
  publishedAt: true,
});

export const insertUserAnnouncementSchema = createInsertSchema(userAnnouncements).pick({
  userId: true,
  announcementId: true,
  isRead: true,
  readAt: true,
});

export const insertLessonSchema = createInsertSchema(lessons).pick({
  title: true,
  description: true,
  content: true,
  category: true,
  difficulty: true,
  estimatedTime: true,
  tags: true,
  isPublished: true,
  sortOrder: true,
  coverImage: true,
  videoUrl: true,
  metadata: true,
});

export const insertUserLessonProgressSchema = createInsertSchema(userLessonProgress).pick({
  lessonId: true,
  isCompleted: true,
  progress: true,
  timeSpent: true,
  notes: true,
});

export const insertSiteContentSchema = createInsertSchema(siteContent).pick({
  pageKey: true,
  elementKey: true,
  contentType: true,
  content: true,
  metadata: true,
  isActive: true,
  version: true,
});

// Схемы валидации для каждого типа интеграции
export const telegramIntegrationSchema = z.object({
  type: z.literal("telegram"),
  name: z.string().min(1, "Введите название интеграции"),
  config: z.object({
    botToken: z.string().min(1, "Введите токен бота"),
    botUsername: z.string().optional().or(z.literal("")),
    assistantId: z.string().min(1, "Введите ID ассистента"),
    openaiApiKey: z.string().min(1, "Введите OpenAI API ключ"),
    webhookUrl: z.string().optional().or(z.literal("")),
  }),
});

export const vkIntegrationSchema = z.object({
  type: z.literal("vk"),
  name: z.string().min(1, "Введите название интеграции"),
  config: z.object({
    accessToken: z.string().min(1, "Введите токен доступа"),
    groupId: z.string().min(1, "Введите ID группы"),
    assistantId: z.string().min(1, "Введите ID ассистента"),
    openaiApiKey: z.string().min(1, "Введите OpenAI API ключ"),
  }),
});

export const whatsappIntegrationSchema = z.object({
  type: z.literal("whatsapp"),
  name: z.string().min(1, "Введите название интеграции"),
  config: z.object({
    sessionName: z.string().min(1, "Введите имя сессии"),
    assistantId: z.string().min(1, "Введите ID ассистента"),
    openaiApiKey: z.string().min(1, "Введите OpenAI API ключ"),
  }),
});

export const openaiIntegrationSchema = z.object({
  type: z.literal("openai"),
  name: z.string().min(1, "Введите название интеграции"),
  config: z.object({
    apiKey: z.string().min(1, "Введите API ключ OpenAI"),
    assistantId: z.string().min(1, "Введите ID ассистента"),
    model: z.string().default("gpt-4o"),
  }),
});

// Схемы для автопостинга
export const insertAutopostSchema = createInsertSchema(autoposts).pick({
  userId: true,
  integrationId: true,
  title: true,
  content: true,
  scheduledAt: true,
  isRecurring: true,
  recurringInterval: true,
  recurringDays: true,
  recurringTime: true,
  metadata: true,
});

export const createAutopostSchema = z.object({
  integrationId: z.string().min(1, "Выберите интеграцию"),
  title: z.string().min(1, "Введите заголовок"),
  content: z.string().min(1, "Введите содержание поста"),
  scheduledAt: z.string().optional(), // ISO date string
  isRecurring: z.boolean().default(false),
  recurringInterval: z.enum(["daily", "weekly", "monthly"]).optional(),
  recurringDays: z.array(z.number().min(0).max(6)).optional(), // 0-6 дни недели
  recurringTime: z.string().optional(), // "HH:MM" format
  metadata: z.object({
    mediaUrls: z.array(z.string().url()).optional(),
    hashtags: z.array(z.string()).optional(),
    mentions: z.array(z.string()).optional(),
    attachments: z.array(z.object({
      type: z.string(),
      url: z.string().url(),
      name: z.string(),
    })).optional(),
  }).optional(),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type LoginData = z.infer<typeof loginSchema>;
export type RegisterData = z.infer<typeof registerSchema>;
export type InsertAssistant = z.infer<typeof insertAssistantSchema>;
export type Assistant = typeof assistants.$inferSelect;
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type Conversation = typeof conversations.$inferSelect;
export type InsertGoogleDocsDocument = z.infer<typeof insertGoogleDocsDocumentSchema>;
export type GoogleDocsDocument = typeof googleDocsDocuments.$inferSelect;
export type InsertSession = z.infer<typeof insertSessionSchema>;
export type Session = typeof sessions.$inferSelect;
export type InsertIntegration = z.infer<typeof insertIntegrationSchema>;
export type Integration = typeof integrations.$inferSelect;
export type TelegramIntegration = z.infer<typeof telegramIntegrationSchema>;
export type VkIntegration = z.infer<typeof vkIntegrationSchema>;
export type WhatsappIntegration = z.infer<typeof whatsappIntegrationSchema>;
export type OpenaiIntegration = z.infer<typeof openaiIntegrationSchema>;
export type InsertChatLog = z.infer<typeof insertChatLogSchema>;
export type ChatLog = typeof chatLogs.$inferSelect;
export type InsertPlan = z.infer<typeof insertPlanSchema>;
export type Plan = typeof plans.$inferSelect;
export type InsertAnnouncement = z.infer<typeof insertAnnouncementSchema>;
export type Announcement = typeof announcements.$inferSelect;
export type InsertUserAnnouncement = z.infer<typeof insertUserAnnouncementSchema>;
export type UserAnnouncement = typeof userAnnouncements.$inferSelect;
export type InsertAutopost = z.infer<typeof insertAutopostSchema>;
export type Autopost = typeof autoposts.$inferSelect;
export type CreateAutopost = z.infer<typeof createAutopostSchema>;
export type InsertLesson = z.infer<typeof insertLessonSchema>;
export type Lesson = typeof lessons.$inferSelect;
export type InsertUserLessonProgress = z.infer<typeof insertUserLessonProgressSchema>;
export type UserLessonProgress = typeof userLessonProgress.$inferSelect;
export type InsertSiteContent = z.infer<typeof insertSiteContentSchema>;
export type SiteContent = typeof siteContent.$inferSelect;
