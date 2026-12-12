export interface NavItem {
  label: string;
  href: string;
  disabled?: boolean;
  badge?: string;
}

export interface ApiError {
  message: string;
  code?: string;
  fieldErrors?: Record<string, string>;
}