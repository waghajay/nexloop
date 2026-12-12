// Fields present on GET /api/v1/internships/ (per OpenAPI ProgramOut)
export interface ProgramSummary {
  id: number;
  title: string;
  slug: string;
  domain: string;
  total_fee: number;          // rupees, per spec (number)
  duration_weeks: number;
  is_published: boolean;
}

// Full detail. Backend endpoint GET /internships/{slug}/ not yet present in
// the OpenAPI spec — added pending backend change (see docs in repo).
export interface ProgramDetail extends ProgramSummary {
  description: string;
  first_installment: number;
  second_installment: number;
  mode?: string;
  stipend?: string;
  eligibility?: string[];
  benefits?: string[];
}