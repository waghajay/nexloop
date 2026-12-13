import { z } from "zod";

// ---------- Primitives ----------

export const emailSchema = z
  .string({ required_error: "Email is required" })
  .min(1, "Email is required")
  .email("Please enter a valid email address");

export const passwordSchema = z
  .string({ required_error: "Password is required" })
  .min(1, "Password is required")
  .min(8, "Password must be at least 8 characters")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/[0-9]/, "Password must contain at least one number")
  .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character");

export const mobileSchema = z
  .string({ required_error: "Mobile number is required" })
  .min(1, "Mobile number is required")
  .regex(/^\+91[6-9]\d{9}$/, "Please enter a valid Indian mobile number (+91XXXXXXXXXX)");

export const nameSchema = z
  .string({ required_error: "This field is required" })
  .min(1, "This field is required")
  .min(2, "Must be at least 2 characters")
  .max(50, "Must be less than 50 characters");

// ---------- Auth ----------

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string({ required_error: "Password is required" })
    .min(1, "Password is required"),
});

export type LoginFormData = z.infer<typeof loginSchema>;

export const registrationSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z
      .string({ required_error: "Please confirm your password" })
      .min(1, "Please confirm your password"),
    firstName: nameSchema,
    lastName: nameSchema,
    mobileNumber: mobileSchema,
    collegeId: z
      .string({ required_error: "Please select a college" })
      .min(1, "Please select a college"),
    degree: z
      .string({ required_error: "Please select your degree" })
      .min(1, "Please select your degree"),
    branch: z
      .string({ required_error: "Please enter your branch" })
      .min(1, "Please enter your branch"),
    currentYear: z
      .string({ required_error: "Year is required" })
      .min(1, "Year is required")
      .refine((v) => {
        const n = Number(v);
        return Number.isInteger(n) && n >= 1 && n <= 5;
      }, "Year must be between 1 and 5"),
    currentSemester: z
      .string({ required_error: "Semester is required" })
      .min(1, "Semester is required")
      .refine((v) => {
        const n = Number(v);
        return Number.isInteger(n) && n >= 1 && n <= 10;
      }, "Semester must be between 1 and 10"),
    graduationYear: z
      .string({ required_error: "Graduation year is required" })
      .min(1, "Graduation year is required")
      .refine((v) => {
        const n = Number(v);
        return Number.isInteger(n) && n >= 2025 && n <= 2032;
      }, "Graduation year must be between 2025 and 2032"),
    internshipProgramId: z
      .string({ required_error: "Please select an internship program" })
      .min(1, "Please select an internship program"),
    referralCode: z
      .string()
      .max(32, "Referral code is too long")
      .optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type RegistrationFormData = z.infer<typeof registrationSchema>;

// ---------- Email verification ----------

export const verifyEmailSchema = z.object({
  token: z.string().min(1, "Verification token is required"),
});

export type VerifyEmailFormData = z.infer<typeof verifyEmailSchema>;

// ---------- Password recovery ----------

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "Token is required"),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string({ required_error: "Current password is required" })
      .min(1, "Current password is required"),
    newPassword: passwordSchema,
    confirmPassword: z
      .string({ required_error: "Please confirm your password" })
      .min(1, "Please confirm your password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;

// ---------- Profile ----------

export const profileUpdateSchema = z.object({
  mobileNumber: mobileSchema.optional().or(z.literal("")),
  currentYear: z.string().optional(),
  currentSemester: z.string().optional(),
});

export type ProfileUpdateFormData = z.infer<typeof profileUpdateSchema>;

// ---------- Document verification ----------

export const documentVerificationSchema = z.object({
  documentId: z
    .string({ required_error: "Document ID is required" })
    .min(1, "Document ID is required")
    .max(64, "Invalid verification ID"),
  documentType: z.enum(["offer_letter", "completion_certificate"], {
    required_error: "Please select a document type",
  }),
});

export type DocumentVerificationFormData = z.infer<typeof documentVerificationSchema>;

// ---------- Admin ----------

export const collegeSchema = z.object({
  name: z
    .string({ required_error: "College name is required" })
    .min(1, "College name is required")
    .min(3, "College name must be at least 3 characters"),
  code: z
    .string({ required_error: "College code is required" })
    .min(1, "College code is required")
    .min(2, "College code must be at least 2 characters"),
  city: z.string({ required_error: "City is required" }).min(1, "City is required"),
  state: z.string({ required_error: "State is required" }).min(1, "State is required"),
});

export type CollegeFormData = z.infer<typeof collegeSchema>;

export const internshipProgramSchema = z.object({
  title: z
    .string({ required_error: "Program title is required" })
    .min(1, "Program title is required")
    .min(5, "Title must be at least 5 characters"),
  description: z
    .string({ required_error: "Description is required" })
    .min(1, "Description is required")
    .min(20, "Description must be at least 20 characters"),
  domain: z.string({ required_error: "Domain is required" }).min(1, "Domain is required"),
  firstInstallment: z
    .string({ required_error: "First installment is required" })
    .min(1, "First installment is required"),
  secondInstallment: z
    .string({ required_error: "Second installment is required" })
    .min(1, "Second installment is required"),
  durationWeeks: z
    .string({ required_error: "Duration is required" })
    .min(1, "Duration is required")
    .refine((v) => {
      const n = Number(v);
      return Number.isInteger(n) && n >= 4 && n <= 52;
    }, "Duration must be between 4 and 52 weeks"),
  isPublished: z.boolean().default(false),
});

export type InternshipProgramFormData = z.infer<typeof internshipProgramSchema>;

export const campaignSchema = z.object({
  title: z
    .string({ required_error: "Campaign title is required" })
    .min(1, "Campaign title is required")
    .min(5, "Title must be at least 5 characters"),
  description: z
    .string({ required_error: "Description is required" })
    .min(1, "Description is required")
    .min(10, "Description must be at least 10 characters"),
});

export type CampaignFormData = z.infer<typeof campaignSchema>;