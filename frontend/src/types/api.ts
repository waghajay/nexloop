// API Response Types based on api-contracts.md

export interface ApiResponse<T> {
  data: T;
  message?: string;
  success?: boolean;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
  details?: Record<string, unknown>;
}

// Authentication Types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface ValidationError {
  field: string;
  message: string;
}

export interface ApiValidationError {
  errors: Record<string, string | string[]>;
  message: string;
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
    role: 'student' | 'admin' | 'super_admin';
  };
}

export interface RegisterRequest {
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
}

export interface RegisterResponse {
  user_id: string;
  email: string;
  message: string;
}

export interface VerifyEmailRequest {
  token: string;
}

export interface VerifyEmailResponse {
  message: string;
  can_pay_first_installment: boolean;
}

// Student Types
export interface StudentProfile {
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  mobile_number: string;
  college: {
    id: number;
    name: string;
    code: string;
  };
  degree: string;
  branch: string;
  current_year: number;
  current_semester: number;
  graduation_year: number;
  email_verified: boolean;
  email_verified_at?: string;
}

export interface StudentApplication {
  id: number;
  internship_program: {
    id: number;
    title: string;
    domain: string;
    duration_weeks: number;
  };
  college: {
    id: number;
    name: string;
  };
  status: 'pending' | 'enrolled' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
}

export interface PaymentHistoryItem {
  id: number;
  installment_type: 'first' | 'second';
  amount: string;
  status: 'pending' | 'completed' | 'failed';
  razorpay_payment_id?: string;
  created_at: string;
}

export interface StudentDashboardData {
  profile: {
    name: string;
    email: string;
    email_verified: boolean;
  };
  application: {
    status: string;
    program: string;
    start_date: string;
    end_date: string;
  };
  payments: {
    first_installment: {
      status: string;
      amount: string;
      paid_at?: string;
    };
    second_installment: {
      status: string;
      amount: string;
    };
  };
  documents: {
    offer_letter: {
      available: boolean;
      document_id: string | null;
    };
    certificate: {
      available: boolean;
      document_id: string | null;
    };
  };
  unread_notifications: number;
}

// Payment Types
export interface PaymentOrder {
  order_id: string;
  amount: number; // in paise
  currency: string;
  application_id: number;
  razorpay_key: string;
}

export interface PaymentVerificationRequest {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface SecondInstallmentEligibility {
  eligible: boolean;
  amount: number; // in paise
  campaign_published: boolean;
  already_paid: boolean;
}

// Document Verification Types
export interface DocumentVerificationResponse {
  document_id: string;
  document_type: 'offer_letter' | 'completion_certificate';
  student_name: string;
  internship_domain: string;
  issue_date: string;
  issuing_organizations: string[];
  is_valid: boolean;
  verification_id: string;
}

// Admin Types
export interface AdminDashboardStats {
  total_students: number;
  total_applications: number;
  total_enrollments: number;
  completed_internships: number;
  total_revenue: number;
  revenue_this_month: number;
  pending_payments: number;
  recent_applications: Array<{
    id: number;
    student_name: string;
    program: string;
    status: string;
    created_at: string;
  }>;
}

export interface College {
  id: number;
  name: string;
  code: string;
  city: string;
  state: string;
  is_active: boolean;
  student_count: number;
  created_at: string;
}

export interface InternshipProgram {
  id: number;
  title: string;
  domain: string;
  first_installment: string;
  second_installment: string;
  total_fee: string;
  duration_weeks: number;
  is_published: boolean;
  student_count: number;
  created_at: string;
}

// Pagination Types
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}