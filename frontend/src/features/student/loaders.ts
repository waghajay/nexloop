import { StudentService } from "@/services/student-service";
import type { StudentProfile } from "@/types/auth";
import type {
  PaymentHistoryItem,
  StudentDashboardData,
  StudentNotification,
} from "@/types/student";

export interface DashboardPageBundle {
  dashboard: StudentDashboardData | null;
  notifications: StudentNotification[];
}

export interface PaymentsPageBundle {
  dashboard: StudentDashboardData | null;
  history: PaymentHistoryItem[];
}

export async function loadStudentDashboardPage(): Promise<DashboardPageBundle> {
  const [dashboard, notifications] = await Promise.all([
    StudentService.getDashboard(),
    StudentService.getNotifications().catch(() => [] as StudentNotification[]),
  ]);
  return { dashboard, notifications };
}

export async function loadStudentPaymentsPage(): Promise<PaymentsPageBundle> {
  const [dashboard, history] = await Promise.all([
    StudentService.getDashboard().catch(() => null),
    StudentService.getPaymentHistory(),
  ]);
  return { dashboard, history };
}

export async function loadStudentCertificatesPage(): Promise<StudentDashboardData | null> {
  return StudentService.getDashboard();
}

export async function loadStudentProfilePage(): Promise<StudentProfile> {
  return StudentService.getProfile();
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
