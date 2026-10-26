import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(160),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  language: z.string().trim().min(2).max(10).default("en"),
  institution: z.string().trim().max(200).optional().nullable(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional().default(true),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8).max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

export const updateMeSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  language: z.string().trim().min(2).max(10).optional(),
  institution: z.string().trim().max(200).optional().nullable(),
  theme: z.enum(["light", "dark"]).optional(),
});

export const createConversationSchema = z.object({
  title: z.string().trim().max(200).optional(),
  language: z.string().trim().max(10).optional(),
});

export const updateConversationSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  pinned: z.boolean().optional(),
});

export const chatRequestSchema = z.object({
  conversationId: z.string().uuid().optional(),
  message: z.string().trim().min(1).max(8000),
  language: z.string().trim().max(10).optional(),
});

export const feedbackSchema = z.object({
  messageId: z.string().uuid(),
  rating: z.enum(["up", "down"]),
  comment: z.string().max(1000).optional(),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(["active", "suspended", "deactivated"]),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(["user", "researcher", "admin", "super_admin"]),
});

export const adminSettingsSchema = z.object({
  allowGoogleLogin: z.boolean().optional(),
  allowRegistration: z.boolean().optional(),
  maintenanceMode: z.boolean().optional(),
});
