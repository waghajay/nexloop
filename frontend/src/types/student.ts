// TODO: confirm schema — provisional interfaces aligned with backend/apps/dashboard/api.py
// and api-contracts.md where documented.

export interface StudentDashboardData {
  profile: {
    name: string;
    email: string;
    email_verified: boolean;
  };
  application: {
    id?: number;
    status: string;
    program: string;
    domain?: string;
    start_date: string | null;
    end_date: string | null;
    whatsapp_group_url?: string | null;
  } | null;
  payments: {
    first_installment: {
      status: string;
      amount: string;
      paid_at?: string | null;
    };
    second_installment: {
      status: string;
      amount: string;
      eligible?: boolean;
    };
  };
  documents: {
    offer_letter: {
      available: boolean;
      document_id: string | null;
      issue_date?: string | null;
    };
    certificate: {
      available: boolean;
      document_id: string | null;
      issue_date?: string | null;
    };
  };
  unread_notifications: number;
}

export interface StudentNotification {
  id: number;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface PaymentHistoryItem {
  id: number;
  installment_type: "first" | "second" | string;
  amount: string | number;
  status: "pending" | "completed" | "failed" | string;
  razorpay_payment_id: string | null;
  created_at: string;
}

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

export interface PaymentVerifyResponse {
  message: string;
  application_status: string;
}

export interface StudentProfileUpdateInput {
  mobile_number?: string;
  current_year?: number;
  current_semester?: number;
}

// TODO: confirm schema — /students/application/ is not yet mounted in backend/config/api.py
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
  status: string;
  created_at: string;
  updated_at: string;
}

// TODO: confirm schema — provisional enrollment summary
export interface StudentEnrollment {
  application_id: number;
  program_title: string;
  status: string;
  enrolled_at: string | null;
}

// TODO: awaiting backend endpoint — /payments/second-eligibility/ is not in OpenAPI spec
export interface SecondInstallmentEligibility {
  eligible: boolean;
  amount: number;
  campaign_published: boolean;
  already_paid: boolean;
}
