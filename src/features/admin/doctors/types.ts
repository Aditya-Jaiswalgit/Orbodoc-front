export interface ApiDoctor {
  id: string;
  email: string;
  role: string;
  full_name: string;
  phone: string;
  address: string | null;
  department: string | null;
  specialization: string;
  is_active: boolean;
  created_at: string;
}

export interface Doctor {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  specialization: string;
  qualification: string;
  consultation_fee: number;
  availability_status: "Available" | "Unavailable";
  patients_today: number;
  total_patients: number;
  experience_years: number;
  created_at: string;
}

export interface DoctorsApiResponse {
  success: boolean;
  data: ApiDoctor[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}
