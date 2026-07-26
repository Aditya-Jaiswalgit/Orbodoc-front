import { format } from "date-fns";

export const cleanDisplayName = (value?: string | null) => (!value ? "" : value.replace(/\s*\(\s*(?:N\/?A)?\s*\)\s*$/i, "").trim());
export const cleanDepartment = (value?: string | null) => { if (!value) return ""; const trimmed = value.trim(); return !trimmed || /^n\/?a$/i.test(trimmed) ? "" : trimmed; };
export const formatDisplayDate = (dateValue?: string | null) => { if (!dateValue) return "-"; const date = new Date(dateValue); return Number.isNaN(date.getTime()) ? "-" : format(date, "dd MMM yyyy"); };
export const getCallablePhoneNumber = (value?: string | null) => {
  const trimmed = String(value || "").trim();
  if (!trimmed) return "";
  const normalized = trimmed.replace(/(?!^\+)[^\d]/g, "");
  const digitsOnly = normalized.replace(/\D/g, "");
  if (digitsOnly.length < 10) return "";
  return normalized.startsWith("+") ? `+${digitsOnly}` : digitsOnly;
};
