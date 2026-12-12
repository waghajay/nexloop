export interface AdminRecentApplication {
  id: number;
  student_name?: string;
  program?: string;
  student__user__first_name?: string;
  student__user__last_name?: string;
  internship_program__title?: string;
  status: string;
  created_at: string;
}

export interface AdminRecentPayment {
  id: number;
  student_name: string;
  installment_type: string;
  amount: string;
  status: string;
  created_at: string;
}

export interface AdminStats {
  total_students: number;
  total_applications: number;
  total_enrolled?: number;
  total_enrollments?: number;
  completed_internships?: number;
  total_revenue: string | number;
  revenue_this_month?: number;
  pending_payments?: number;
  recent_applications: AdminRecentApplication[];
  recent_payments?: AdminRecentPayment[];
}

export interface CreateCollegeInput {
  name: string;
  code: string;
  city: string;
  state: string;
  is_active?: boolean;
}

export interface CreateProgramInput {
  title: string;
  slug: string;
  description: string;
  domain: string;
  first_installment: number;
  second_installment: number;
  total_fee: number;
  duration_weeks: number;
  is_published?: boolean;
}

export interface PublishCampaignInput {
  title: string;
  description?: string;
  college_id?: number | null;
}

export interface AdminStudentItem {
  id: string;
  name: string;
  email: string;
  mobile: string;
  college: string;
  program: string;
  application_status: string;
  enrollment_status: string;
  first_payment: string;
  second_payment: string;
  created_at: string;
}

export interface AdminStudentDetail {
  id: string;
  name: string;
  email: string;
  mobile: string;
  college: string;
  degree: string;
  branch: string;
  current_year: number;
  current_semester: number;
  graduation_year: number;
  email_verified: boolean;
  program: string;
  application_status: string;
  payments: Array<{
    id: number;
    installment_type: string;
    amount: string;
    status: string;
    razorpay_payment_id: string | null;
    created_at: string;
  }>;
  created_at: string;
}

export interface AdminCollegeItem {
  id: number;
  name: string;
  code: string;
  city: string;
  state: string;
  is_active: boolean;
  student_count: number;
  created_at: string;
}

export interface AdminProgramItem {
  id: number;
  title: string;
  slug: string;
  domain: string;
  first_installment: string;
  second_installment: string;
  total_fee: string;
  duration_weeks: number;
  is_published: boolean;
  student_count: number;
  created_at: string;
}

export interface AdminApplicationItem {
  id: number;
  student_name: string;
  student_email: string;
  college: string;
  program: string;
  status: string;
  total_fee: string;
  created_at: string;
}

export interface AdminPaymentItem {
  id: number;
  student_name: string;
  student_email: string;
  application_id: number;
  installment_type: string;
  amount: string;
  status: string;
  razorpay_payment_id: string | null;
  created_at: string;
}

export interface AdminDocumentItem {
  id: number;
  document_id: string;
  document_type: string;
  student_name: string;
  student_email: string;
  program: string;
  is_valid: boolean;
  revoked_reason: string | null;
  issued_at: string;
}

export interface AdminAuditLogItem {
  id: string;
  user: string;
  action: string;
  description: string;
  ip_address: string;
  created_at: string;
}

export interface AdminAccountItem {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  admin_level: string;
  is_active: boolean;
  created_at: string;
}

export interface CreateAdminAccountInput {
  email: string;
  first_name: string;
  last_name: string;
  password: string;
  admin_level?: string;
}

export interface AdminScheduleItem {
  id: number;
  college_id: number;
  college_name: string;
  internship_program_id: number;
  program_title: string;
  start_date: string;
  end_date: string;
  max_students: number | null;
  enrolled_count: number;
  is_active: boolean;
}

export interface CreateScheduleInput {
  internship_program_id: number;
  start_date: string;
  end_date: string;
  max_students?: number | null;
}

export type AdminReportType =
  | "enrollments"
  | "payments"
  | "documents"
  | "college_summary";

export interface AdminReportPreview {
  report_type: AdminReportType;
  title: string;
  generated_at: string;
  headers: string[];
  rows: string[][];
  total: number;
  summary: Record<string, string | number>;
}
