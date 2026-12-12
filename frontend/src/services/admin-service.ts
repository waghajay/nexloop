import { api } from "@/lib/api";
import type { CollegeResponse, ProgramResponse } from "@/services/public-service";
import type {
  AdminAccountItem,
  AdminApplicationItem,
  AdminAuditLogItem,
  AdminCollegeItem,
  AdminDocumentItem,
  AdminPaymentItem,
  AdminProgramItem,
  AdminReportPreview,
  AdminReportType,
  AdminScheduleItem,
  AdminStats,
  AdminStudentDetail,
  AdminStudentItem,
  CreateAdminAccountInput,
  CreateCollegeInput,
  CreateProgramInput,
  CreateScheduleInput,
  PublishCampaignInput,
} from "@/types/admin";

export interface StudentListResponse {
  items: AdminStudentItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface CollegeListResponse {
  items: AdminCollegeItem[];
  total: number;
}

export interface ProgramListResponse {
  items: AdminProgramItem[];
  total: number;
}

export interface ApplicationListResponse {
  items: AdminApplicationItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface PaymentListResponse {
  items: AdminPaymentItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface DocumentListResponse {
  items: AdminDocumentItem[];
  total: number;
}

export interface AuditLogResponse {
  items: AdminAuditLogItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface AdminAccountListResponse {
  items: AdminAccountItem[];
  total: number;
}

export async function fetchAdminStats(): Promise<AdminStats> {
  const res = await api.get<AdminStats>("/dashboard/admin/stats/");
  return res.data;
}

export async function createCollege(
  data: CreateCollegeInput
): Promise<CollegeResponse> {
  const res = await api.post<CollegeResponse>("/colleges/", data);
  return res.data;
}

export async function createProgram(
  data: CreateProgramInput
): Promise<ProgramResponse> {
  const res = await api.post<ProgramResponse>("/internships/", data);
  return res.data;
}

export async function publishCampaign(
  data: PublishCampaignInput
): Promise<{ message: string; campaign_id: number }> {
  const res = await api.post<{ message: string; campaign_id: number }>(
    "/payments/admin/campaigns/publish/",
    data
  );
  return res.data;
}

export async function fetchStudents(params?: {
  page?: number;
  page_size?: number;
  search?: string;
  status?: string;
}): Promise<StudentListResponse> {
  const res = await api.get<StudentListResponse>("/admin/students/", { params });
  return res.data;
}

export async function fetchStudentDetail(
  studentId: string
): Promise<AdminStudentDetail> {
  const res = await api.get<AdminStudentDetail>(`/admin/students/${studentId}/`);
  return res.data;
}

export async function fetchAdminColleges(params?: {
  search?: string;
  is_active?: boolean;
}): Promise<CollegeListResponse> {
  const res = await api.get<CollegeListResponse>("/admin/colleges/", { params });
  return res.data;
}

export async function fetchAdminPrograms(params?: {
  search?: string;
  is_published?: boolean;
}): Promise<ProgramListResponse> {
  const res = await api.get<ProgramListResponse>("/admin/programs/", { params });
  return res.data;
}

export async function fetchAdminApplications(params?: {
  page?: number;
  page_size?: number;
  search?: string;
  status?: string;
}): Promise<ApplicationListResponse> {
  const res = await api.get<ApplicationListResponse>("/admin/applications/", {
    params,
  });
  return res.data;
}

export async function fetchPayments(params?: {
  status?: string;
  installment_type?: string;
  page?: number;
  page_size?: number;
}): Promise<PaymentListResponse> {
  const res = await api.get<PaymentListResponse>("/admin/payments/", { params });
  return res.data;
}

export async function fetchAdminDocuments(params?: {
  document_type?: string;
  is_valid?: boolean;
}): Promise<DocumentListResponse> {
  const res = await api.get<DocumentListResponse>("/admin/documents/", {
    params,
  });
  return res.data;
}

export async function revokeAdminDocument(
  documentId: string,
  reason: string
): Promise<{ message: string; document_id: string }> {
  const res = await api.post<{ message: string; document_id: string }>(
    `/admin/documents/${encodeURIComponent(documentId)}/revoke/`,
    { reason }
  );
  return res.data;
}

export async function fetchAuditLogs(params?: {
  action?: string;
  page?: number;
  page_size?: number;
}): Promise<AuditLogResponse> {
  const res = await api.get<AuditLogResponse>("/admin/audit-logs/", { params });
  return res.data;
}

export async function fetchAdminAccounts(): Promise<AdminAccountListResponse> {
  const res = await api.get<AdminAccountListResponse>("/admin/accounts/");
  return res.data;
}

export async function createAdminAccount(
  data: CreateAdminAccountInput
): Promise<AdminAccountItem> {
  const res = await api.post<AdminAccountItem>("/admin/accounts/", data);
  return res.data;
}

export async function fetchAdminSchedules(
  collegeId?: number
): Promise<{ items: AdminScheduleItem[]; total: number }> {
  const res = await api.get<{ items: AdminScheduleItem[]; total: number }>(
    "/admin/schedules/",
    { params: collegeId ? { college_id: collegeId } : undefined }
  );
  return res.data;
}

export async function createCollegeSchedule(
  collegeId: number,
  data: CreateScheduleInput
): Promise<AdminScheduleItem> {
  const res = await api.post<AdminScheduleItem>(
    `/internships/colleges/${collegeId}/schedules/`,
    data
  );
  return res.data;
}

export interface ReportFilterParams {
  report_type: AdminReportType;
  college_id?: number;
  status?: string;
  date_from?: string;
  date_to?: string;
}

export async function previewAdminReport(
  params: ReportFilterParams
): Promise<AdminReportPreview> {
  const res = await api.get<AdminReportPreview>("/admin/reports/preview/", {
    params,
  });
  return res.data;
}

export async function exportAdminReport(
  params: ReportFilterParams & { format: "csv" | "pdf" }
): Promise<Blob> {
  const res = await api.get<Blob>("/admin/reports/export/", {
    params,
    responseType: "blob",
  });
  return res.data;
}
