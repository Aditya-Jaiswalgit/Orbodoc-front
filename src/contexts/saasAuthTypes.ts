export interface SaasUser {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  created_at?: string;
  updated_at?: string;
}

export interface SignupData {
  full_name: string;
  email: string;
  password: string;
  phone?: string;
}

export interface SigninData {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data?: {
    token: string;
    user: SaasUser;
  };
  errors?: Array<{
    field: string;
    message: string;
  }>;
}

export interface SaasAuthContextType {
  user: SaasUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  signup: (data: SignupData) => Promise<void>;
  signin: (data: SigninData) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
  isTokenExpired: () => boolean;
  refreshToken: () => Promise<void>;
}
