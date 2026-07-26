export interface MedicineBillItem {
  medicine_name?: string;
  name?: string;
  medicine_id: number;
  quantity: number;
  unit_price: number;
  discount_pct: number;
  tax_pct: number;
  total_price: number;
}

export interface MedicineBill {
  id: string | number;
  bill_number?: string;
  clinic_id: number;
  patient_id: number;
  pharmacist_id: number;
  prescription_id?: number;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  paid_amount?: number;
  payment_method?: string;
  status: string;
  notes?: string;
  items?: MedicineBillItem[];
  created_at?: string;
  updated_at?: string;
  patient_name?: string;
  patient_code?: string;
  pharmacist_name?: string;
  clinic_name?: string;
  patient_phone?: string;
}
