import { api } from "@/lib/api";

export interface VerificationResponse {
  document_id: string;
  document_type: string;
  student_name: string;
  internship_domain: string;
  issue_date: string;
  issuing_organizations: string[];
  is_valid: boolean;
  revoked?: boolean;
  revoked_reason?: string | null;
}

export interface ProgramResponse {
  id: number;
  title: string;
  slug: string;
  domain: string;
  total_fee: number;
  duration_weeks: number;
  is_published: boolean;
}

export interface ProgramDetailResponse extends ProgramResponse {
  description: string;
  first_installment: number;
  second_installment: number;
}

export interface CollegeResponse {
  id: number;
  name: string;
  code: string;
  city: string;
  state: string;
  is_active: boolean;
}

export async function fetchPrograms(): Promise<ProgramResponse[]> {
  const res = await api.get<ProgramResponse[]>("/internships/");
  return res.data;
}

export async function fetchProgramBySlug(
  slug: string
): Promise<ProgramDetailResponse> {
  const res = await api.get<ProgramDetailResponse>(
    `/internships/${encodeURIComponent(slug)}/`
  );
  return res.data;
}

export async function fetchColleges(): Promise<CollegeResponse[]> {
  const res = await api.get<CollegeResponse[]>("/colleges/");
  return res.data;
}

export async function verifyDocument(documentId: string): Promise<VerificationResponse> {
  const res = await api.get<VerificationResponse>(`/documents/verify/${documentId}/`);
  return res.data;
}

export interface CollegeRequestPayload {
  name: string;
  code?: string;
  city: string;
  state: string;
  requester_name?: string;
  requester_email?: string;
}

export async function submitCollegeRequest(
  data: CollegeRequestPayload
): Promise<{ id: number; message: string }> {
  const res = await api.post<{ id: number; message: string }>(
    "/colleges/request/",
    data
  );
  return res.data;
}