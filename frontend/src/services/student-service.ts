import { api } from "@/lib/api";
import type { StudentProfile } from "@/types/auth";
import type {
  PaymentHistoryItem,
  PaymentOrder,
  PaymentVerificationRequest,
  PaymentVerifyResponse,
  SecondInstallmentEligibility,
  StudentApplication,
  StudentDashboardData,
  StudentNotification,
  StudentProfileUpdateInput,
} from "@/types/student";

/**
 * Auth headers are injected automatically by the axios interceptor in `src/lib/api.ts`.
 * Django Ninja returns response models directly (without a `{ data }` envelope).
 */
export class StudentService {
  static async getProfile(): Promise<StudentProfile> {
    const res = await api.get<StudentProfile>("/auth/student/profile/");
    return res.data;
  }

  static async updateProfile(
    data: StudentProfileUpdateInput
  ): Promise<{ message: string }> {
    const res = await api.put<{ message: string }>("/auth/student/profile/", data);
    return res.data;
  }

  static async getDashboard(): Promise<StudentDashboardData | null> {
    const res = await api.get<StudentDashboardData | { message: string }>(
      "/dashboard/student/"
    );
    if ("message" in res.data && !("profile" in res.data)) {
      return null;
    }
    return res.data as StudentDashboardData;
  }

  static async getPaymentHistory(): Promise<PaymentHistoryItem[]> {
    const res = await api.get<PaymentHistoryItem[]>("/payments/history/");
    return res.data;
  }

  static async initiateFirstInstallment(): Promise<PaymentOrder> {
    const idempotencyKey =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `first-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const res = await api.post<PaymentOrder>(
      "/payments/first-initiate/",
      {},
      { headers: { "Idempotency-Key": idempotencyKey } }
    );
    return res.data;
  }

  static async verifyFirstInstallment(
    data: PaymentVerificationRequest
  ): Promise<PaymentVerifyResponse> {
    const res = await api.post<PaymentVerifyResponse>("/payments/first-verify/", data);
    return res.data;
  }

  static async initiateSecondInstallment(): Promise<PaymentOrder> {
    const idempotencyKey =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `second-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const res = await api.post<PaymentOrder>(
      "/payments/second-initiate/",
      {},
      { headers: { "Idempotency-Key": idempotencyKey } }
    );
    return res.data;
  }

  static async verifySecondInstallment(
    data: PaymentVerificationRequest
  ): Promise<PaymentVerifyResponse> {
    const res = await api.post<PaymentVerifyResponse>("/payments/second-verify/", data);
    return res.data;
  }

  static async downloadOfferLetter(): Promise<Blob> {
    const res = await api.get<Blob>("/documents/download/offer_letter/", {
      responseType: "blob",
    });
    return res.data;
  }

  static async downloadCertificate(): Promise<Blob> {
    const res = await api.get<Blob>("/documents/download/certificate/", {
      responseType: "blob",
    });
    return res.data;
  }

  static async downloadDocumentQr(
    documentType: "offer_letter" | "certificate"
  ): Promise<Blob> {
    const res = await api.get<Blob>(`/documents/qr/${documentType}/`, {
      responseType: "blob",
    });
    return res.data;
  }

  static async downloadReceipt(paymentId: number): Promise<Blob> {
    const res = await api.get<Blob>(`/documents/receipt/${paymentId}/`, {
      responseType: "blob",
    });
    return res.data;
  }

  static async getNotifications(): Promise<StudentNotification[]> {
    const res = await api.get<StudentNotification[]>("/notifications/");
    return res.data;
  }

  static async markNotificationAsRead(
    notificationId: number
  ): Promise<{ message: string }> {
    const res = await api.post<{ message: string }>(
      `/notifications/${notificationId}/read/`,
      {}
    );
    return res.data;
  }

  // TODO: awaiting backend endpoint — not in OpenAPI spec; kept for future use.
  static async getApplication(): Promise<StudentApplication> {
    const res = await api.get<StudentApplication>("/students/application/");
    return res.data;
  }

  // TODO: awaiting backend endpoint — gate UI on dashboard.payments.second_installment.eligible instead.
  static async checkSecondInstallmentEligibility(): Promise<SecondInstallmentEligibility> {
    const res = await api.get<SecondInstallmentEligibility>(
      "/payments/second-eligibility/"
    );
    return res.data;
  }

  static async getMyReferrals(): Promise<StudentReferralOverview> {
    const res = await api.get<StudentReferralOverview>("/referrals/me/");
    return res.data;
  }
}

export interface StudentReferralItem {
  id: number;
  referred_name: string;
  status: "pending" | "qualified";
  qualified_rank: number | null;
  tier: string;
  reward_percent: string | null;
  first_installment_paid: boolean;
  second_installment_paid: boolean;
  qualified_paid_amount: string;
  reward_amount: string;
  paid_out_amount: string;
  remaining_payout_amount: string;
  payout_status: string;
  created_at: string;
  qualified_at: string | null;
}

export interface StudentReferralOverview {
  referral_code: string;
  share_url: string;
  total_referrals: number;
  qualified_referrals: number;
  incentive_unlocked: boolean;
  exclusive_tier_unlocked: boolean;
  current_tier_label: string;
  total_earned: string;
  pending_payout: string;
  paid_out: string;
  referrals: StudentReferralItem[];
}
