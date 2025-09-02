import { z } from "zod";

export const registerSchema = z
  .object({
    email: z.string().email(),
    username: z.string().min(5),
    password: z
      .string()
      .min(6)
      .regex(/[A-Z]/, "Password is required at least one uppercase letter")
      .regex(/[a-z]/, "Password is required at least one lowercase letter")
      .regex(
        /[^A-Za-z0-9]/,
        "Password is required at least one special character"
      ),
    passwordRep: z.string(),
  })
  .refine((data) => data.password === data.passwordRep, {
    message: "Passwords do not match",
    path: ["passwordRep"],
  });

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const forgotPasswordSchema = z
  .object({
    otp: z.string().length(6),
    email: z.string().email(),
    password: z
      .string()
      .min(6)
      .regex(/[A-Z]/, "Password is required at least one uppercase letter")
      .regex(/[a-z]/, "Password is required at least one lowercase letter")
      .regex(
        /[^A-Za-z0-9]/,
        "Password is required at least one special character"
      ),
    passwordRep: z.string(),
  })
  .refine((data) => data.password === data.passwordRep, {
    message: "Passwords do not match",
    path: ["passwordRep"],
  });

export const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(100).optional(),
  phone: z
    .string()
    .min(10)
    .max(15)
    .regex(/^[0-9]+$/)
    .optional(),
  bio: z.string().max(500).optional(),
  dateOfBirth: z.string().optional(),
  gender: z.string().optional(),
  socialLinks: z.record(z.string(), z.string()).optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(6),
    newPassword: z
      .string()
      .min(6)
      .regex(/[A-Z]/, "Password is required at least one uppercase letter")
      .regex(/[a-z]/, "Password is required at least one lowercase letter")
      .regex(
        /[^A-Za-z0-9]/,
        "Password is required at least one special character"
      ),
    newPasswordRep: z.string(),
  })
  .refine((data) => data.newPassword === data.newPasswordRep, {
    message: "Passwords do not match",
    path: ["newPasswordRep"],
  });
