import {
  ALLOWED_EXCEL_TYPES,
  MAX_EXCEL_FILE_SIZE_BYTES,
  MAX_EXCEL_FILE_SIZE_MB,
} from "@/features/medicines/constants";
import type {
  MedicineFormData,
  MedicineFormErrors,
} from "@/features/medicines/types";

export const REQUIRED_FIELD_MESSAGE = "This field is required.";
export const TEN_DIGIT_PHONE_MESSAGE =
  "Mobile number must be 10 digits and start with 6, 7, 8, or 9";
export const REQUIRED_EMAIL_MESSAGE = "Email is required";
export const INVALID_EMAIL_MESSAGE = "Please enter a valid email address";
export const REQUIRED_PASSWORD_MESSAGE = "Password is required";
export const MIN_PASSWORD_LENGTH_MESSAGE = "Password must be at least 8 characters";

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const phoneDigits = (value: unknown) =>
  String(value ?? "").replace(/\D/g, "");

export const normalizePhoneInput = (value: unknown) =>
  phoneDigits(value).slice(0, 10);

export const isTenDigitPhone = (value: unknown) =>
  /^[6-9]\d{9}$/.test(phoneDigits(value));

export const isOptionalTenDigitPhone = (value: unknown) => {
  const raw = String(value ?? "").trim();
  return raw === "" || isTenDigitPhone(raw);
};

export const isValidEmail = (value: unknown) =>
  emailPattern.test(String(value ?? "").trim());

export const validateRequiredEmail = (value: unknown) => {
  const email = String(value ?? "").trim();
  if (!email) return REQUIRED_EMAIL_MESSAGE;
  if (!isValidEmail(email)) return INVALID_EMAIL_MESSAGE;
  return "";
};

export const validatePasswordLength = (value: unknown, minLength = 8) => {
  const password = String(value ?? "");
  if (!password) return REQUIRED_PASSWORD_MESSAGE;
  if (password.length < minLength) return MIN_PASSWORD_LENGTH_MESSAGE;
  return "";
};

export const validateRequiredField = (
  value: unknown,
  message = REQUIRED_FIELD_MESSAGE,
) => {
  if (!String(value ?? "").trim()) {
    return message;
  }
  return "";
};

export const normalizeValidationMessage = (message: unknown) => {
  const text = String(message ?? "").trim();
  if (!text) return "";

  const normalized = text.toLowerCase();
  if (
    normalized === "required" ||
    normalized.endsWith(" is required") ||
    normalized.endsWith(" are required") ||
    normalized === "please fill out this field." ||
    normalized === "please fill out this field"
  ) {
    return REQUIRED_FIELD_MESSAGE;
  }

  return text;
};

export const validatePositiveNumber = (
  value: unknown,
  message = "Value must be greater than 0",
) => {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    return message;
  }
  return "";
};

export const validateNonNegativeNumber = (
  value: unknown,
  message = "Please enter a valid number",
) => {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue) || numericValue < 0) {
    return message;
  }
  return "";
};

export const validateFileType = (
  file: File,
  allowedTypes: Set<string>,
  allowedExtensions: string[],
) => {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension && allowedExtensions.includes(extension)) {
    return "";
  }
  if (allowedTypes.has(file.type)) {
    return "";
  }
  return "Invalid file type";
};

export const validateFileSize = (file: File, maxBytes: number) => {
  if (file.size > maxBytes) {
    return "File is too large";
  }
  return "";
};

export const validateMatchingPassword = (
  password: unknown,
  confirmPassword: unknown,
) => {
  if (String(password ?? "") !== String(confirmPassword ?? "")) {
    return "Passwords do not match";
  }
  return "";
};

const medicineRequiredFields: Array<keyof MedicineFormData> = [
  "name",
  "manufacturer",
  "category",
  "batch_number",
  "expiry_date",
  "unit_price",
  "stock_quantity",
  "reorder_level",
];

export const validateMedicineInventoryField = (
  field: keyof MedicineFormData,
  value: string,
) => {
  if (medicineRequiredFields.includes(field)) {
    const requiredError = validateRequiredField(value);
    if (requiredError) return requiredError;
  }

  if (field === "unit_price") {
    return validatePositiveNumber(value, "Unit price must be greater than 0");
  }

  if (field === "stock_quantity") {
    return validateNonNegativeNumber(value, "Please enter a valid stock quantity");
  }

  if (field === "reorder_level") {
    return validateNonNegativeNumber(value, "Please enter a valid reorder level");
  }

  return "";
};

export const validateMedicineInventoryForm = (
  formData: MedicineFormData,
): MedicineFormErrors => {
  const errors: MedicineFormErrors = {};

  medicineRequiredFields.forEach((field) => {
    const message = validateMedicineInventoryField(field, formData[field]);
    if (message) {
      errors[field] = message;
    }
  });

  return errors;
};

export const validateMedicineExcelFile = (file: File) => {
  const typeError = validateFileType(file, ALLOWED_EXCEL_TYPES, [
    "xlsx",
    "xls",
  ]);
  if (typeError) {
    return "Only Excel files (.xlsx, .xls) are allowed";
  }

  const sizeError = validateFileSize(file, MAX_EXCEL_FILE_SIZE_BYTES);
  if (sizeError) {
    return `File size must be ${MAX_EXCEL_FILE_SIZE_MB} MB or less`;
  }

  return "";
};
