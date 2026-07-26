const AUTHORIZATION_ERROR_PATTERN =
  /\b(authentication|session|login|log in|permission|access denied)\b/i;

const VALIDATION_MESSAGE_PATTERNS = [
  /\bvalidation\b/i,
  /\bmissing (field|fields|detail|details|information)\b/i,
  /\b(required|invalid)\b/i,
  /\bmust be\b/i,
  /\bcannot be (empty|in the past|greater|less)\b/i,
  /\bat least one\b/i,
  /\bplease (enter|select|choose|add|fill|correct|fix)\b/i,
  /\bselect .+ first\b/i,
  /\bnot selected\b/i,
  /\bvalid \d+-digit\b/i,
  /\bvalid .*(phone|mobile|amount|price|quantity)\b/i,
  /\balready (exists|mapped|selected|added)\b/i,
];

const toPlainText = (value: unknown): string => {
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }

  if (
    value &&
    typeof value === "object" &&
    "props" in value &&
    typeof (value as { props?: { children?: unknown } }).props === "object"
  ) {
    return toPlainText(
      (value as { props?: { children?: unknown } }).props?.children,
    );
  }

  if (Array.isArray(value)) {
    return value.map(toPlainText).filter(Boolean).join(" ");
  }

  return "";
};

export const isValidationToastMessage = (...values: unknown[]) => {
  const message = values.map(toPlainText).filter(Boolean).join(" ").trim();
  if (!message || AUTHORIZATION_ERROR_PATTERN.test(message)) return false;
  return VALIDATION_MESSAGE_PATTERNS.some((pattern) => pattern.test(message));
};

type ToastMethod = (message: unknown, options?: unknown) => string | number;

type ToastApi = {
  error: ToastMethod;
  warning?: ToastMethod;
};

let sonnerGuardInstalled = false;

export const installValidationToastGuard = (toastApi: ToastApi) => {
  if (sonnerGuardInstalled) return;
  sonnerGuardInstalled = true;

  const guardMethod = (method: ToastMethod): ToastMethod => {
    const original = method.bind(toastApi);
    return (message, options) => {
      const description =
        options &&
        typeof options === "object" &&
        "description" in options
          ? (options as { description?: unknown }).description
          : undefined;

      if (isValidationToastMessage(message, description)) {
        return `validation-suppressed-${Date.now()}`;
      }

      return original(message, options);
    };
  };

  toastApi.error = guardMethod(toastApi.error);
  if (toastApi.warning) {
    toastApi.warning = guardMethod(toastApi.warning);
  }
};
