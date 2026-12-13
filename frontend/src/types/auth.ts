export interface LoginInput {
  email: string;
  password: string;
}

export interface TokenResponse {
  access: string;
  refresh: string;
}

export interface WhoAmIResponse {
  id: string;
  email: string;
}

export interface StudentProfile {
  email: string;
  first_name: string;
  last_name: string;
  mobile_number: string;
  college_name: string;
  degree: string;
  branch: string;
  current_year: number;
  current_semester: number;
  graduation_year: number;
  email_verified: boolean;
}

export interface RegisterInput {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  mobile_number: string;
  college_id: number;
  degree: string;
  branch: string;
  current_year: number;
  current_semester: number;
  graduation_year: number;
  internship_program_id: number;
  referral_code?: string;
}

export interface CollegeOption {
  id: number;
  name: string;
  code: string;
  city: string;
  state: string;
  is_active: boolean;
}

export interface ProgramOption {
  id: number;
  title: string;
  slug: string;
  domain: string;
  total_fee: number;
  duration_weeks: number;
  is_published: boolean;
}

export type AuthRole = "student" | "admin";