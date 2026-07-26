export type SignInPayload = {
  email: string;
  password: string;
};

export type SignInFieldErrors = Record<string, string>;

export type SignInApiError = {
  field: string;
  message: string;
};

export type SignInApiResponse = {
  success: boolean;
  message?: string;
  token?: string;
  errors?: SignInApiError[];
};
