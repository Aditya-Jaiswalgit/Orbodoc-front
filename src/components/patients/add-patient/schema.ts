import { z } from "zod";

import {
  isOptionalTenDigitPhone,
  isTenDigitPhone,
  TEN_DIGIT_PHONE_MESSAGE,
} from "@/utils/phoneValidation";

export const patientFormSchema = z.object({
  address: z.string().max(200, "Address must be less than 200 characters").optional(),
  bloodGroup: z.string().optional(),
  city: z.string().min(2, "City is required").max(100, "City must be less than 100 characters"),
  dateOfBirth: z.date({ required_error: "Date of birth is required" }),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  emergencyContact: z.string().trim().optional().refine(isOptionalTenDigitPhone, TEN_DIGIT_PHONE_MESSAGE),
  emergencyContactName: z.string().max(100, "Emergency contact name must be less than 100 characters").optional(),
  emergencyRelation: z.string().max(50, "Emergency relation must be less than 50 characters").optional(),
  firstName: z.string().min(1, "Name is required").max(100, "Name must be less than 100 characters"),
  gender: z.enum(["Male", "Female", "Other"], { required_error: "Gender is required" }),
  phone: z.string().trim().min(1, "Phone is required").refine(isTenDigitPhone, TEN_DIGIT_PHONE_MESSAGE),
  state: z.string().min(2, "State is required").max(100, "State must be less than 100 characters"),
});

export type PatientFormValues = z.infer<typeof patientFormSchema>;

export type IndiaState = {
  id: number;
  state_code: string;
  state_name: string;
};

export type IndiaCity = {
  id: number;
  city_name: string;
};
