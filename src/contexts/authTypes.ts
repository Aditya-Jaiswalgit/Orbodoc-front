export type Clinic = {
  id: number;
  name?: string;
  entity_type?: string | null;
  is_primary?: number;
  logo_url?: string | null;
  logo?: string | null;
  clinic_logo_url?: string | null;
};

export type AuthContextType = {
  user: any;
  activeClinicId: number | null;
  assignedClinics: Clinic[];
  activeClinic: Clinic | undefined;
  isMultiClinic: boolean;
  permissions: Record<string, any>;
  plan: any;
  isMultiPlan: boolean;
  login: (data: any) => void;
  logout: () => void;
  switchClinic: (clinicId: number) => Promise<void>;
  refreshClinics: () => Promise<void>;
  token: string | null;
  role: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  loginStaff: (email: string, password: string) => Promise<void>;
  loginPatient: (phone: string, password: string) => Promise<void>;
  reloadFromStorage: () => void;
};
