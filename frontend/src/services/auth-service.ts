import { api } from "@/lib/api";
import type {
  LoginInput,
  RegisterInput,
  StudentProfile,
  TokenResponse,
  WhoAmIResponse,
} from "@/types/auth";

export async function login(input: LoginInput): Promise<TokenResponse> {
  const res = await api.post<TokenResponse>("/auth/login/", input);
  return res.data;
}

export async function register(input: RegisterInput): Promise<void> {
  await api.post("/auth/register/", input);
}

export async function verifyEmail(token: string): Promise<void> {
  await api.post("/auth/verify-email/", { token });
}

export async function resendVerification(email: string): Promise<void> {
  await api.post("/auth/resend-verification/", { email });
}

export async function whoAmI(): Promise<WhoAmIResponse> {
  const res = await api.get<WhoAmIResponse>("/auth/whoami/");
  return res.data;
}

export async function getStudentProfile(): Promise<StudentProfile> {
  const res = await api.get<StudentProfile>("/auth/student/profile/");
  return res.data;
}

export async function forgotPassword(email: string): Promise<{ message: string }> {
  const res = await api.post<{ message: string }>("/auth/forgot-password/", {
    email,
  });
  return res.data;
}

export async function resetPassword(
  token: string,
  newPassword: string
): Promise<{ message: string }> {
  const res = await api.post<{ message: string }>("/auth/reset-password/", {
    token,
    new_password: newPassword,
  });
  return res.data;
}

export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<{ message: string }> {
  const res = await api.post<{ message: string }>("/auth/change-password/", {
    current_password: currentPassword,
    new_password: newPassword,
  });
  return res.data;
}