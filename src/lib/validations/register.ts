import { z } from "zod";
import { USER_ROLES } from "@/constants/auth";
import type { UserRole } from "@/types/auth";

const roleEnum = USER_ROLES as [UserRole, ...UserRole[]];

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .min(1, "Full name is required")
      .min(2, "Enter your full name"),
    email: z
      .string()
      .min(1, "Email is required")
      .email("Enter a valid work email address"),
    role: z.enum(roleEnum, { message: "Select your role" }),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;
