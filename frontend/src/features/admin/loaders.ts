import {
  fetchAdminAccounts,
  fetchAdminApplications,
  fetchAdminColleges,
  fetchAdminDocuments,
  fetchAdminPrograms,
  fetchAdminSchedules,
  fetchAdminStats,
  fetchAuditLogs,
  fetchPayments,
  fetchStudentDetail,
  fetchStudents,
} from "@/services/admin-service";
import type {
  AdminAccountItem,
  AdminApplicationItem,
  AdminAuditLogItem,
  AdminCollegeItem,
  AdminDocumentItem,
  AdminPaymentItem,
  AdminProgramItem,
  AdminScheduleItem,
  AdminStats,
  AdminStudentDetail,
  AdminStudentItem,
} from "@/types/admin";

export async function loadAdminDashboard(): Promise<AdminStats> {
  return fetchAdminStats();
}

export async function loadAdminStudents(params?: {
  search?: string;
  status?: string;
}): Promise<AdminStudentItem[]> {
  const res = await fetchStudents(params);
  return res.items;
}

export async function loadAdminStudentDetail(
  studentId: string
): Promise<AdminStudentDetail> {
  return fetchStudentDetail(studentId);
}

export async function loadAdminColleges(): Promise<AdminCollegeItem[]> {
  const res = await fetchAdminColleges();
  return res.items;
}

export async function loadAdminPrograms(): Promise<AdminProgramItem[]> {
  const res = await fetchAdminPrograms();
  return res.items;
}

export async function loadAdminApplications(params?: {
  search?: string;
  status?: string;
}): Promise<AdminApplicationItem[]> {
  const res = await fetchAdminApplications(params);
  return res.items;
}

export async function loadAdminPayments(params?: {
  status?: string;
  installment_type?: string;
}): Promise<AdminPaymentItem[]> {
  const res = await fetchPayments(params);
  return res.items;
}

export async function loadAdminDocuments(params?: {
  document_type?: string;
}): Promise<AdminDocumentItem[]> {
  const res = await fetchAdminDocuments(params);
  return res.items;
}

export async function loadAdminAuditLogs(params?: {
  action?: string;
}): Promise<AdminAuditLogItem[]> {
  const res = await fetchAuditLogs(params);
  return res.items;
}

export async function loadAdminAccounts(): Promise<AdminAccountItem[]> {
  const res = await fetchAdminAccounts();
  return res.items;
}

export async function loadAdminSchedules(
  collegeId?: number
): Promise<AdminScheduleItem[]> {
  const res = await fetchAdminSchedules(collegeId);
  return res.items;
}
