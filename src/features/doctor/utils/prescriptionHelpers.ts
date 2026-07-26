import type {
  MedicineItem,
  PrescriptionForm,
  TestItem,
} from "@/features/doctor/types/prescription";

export const createMedicine = (): MedicineItem => ({
  id: `med-${crypto.randomUUID()}`,
  medicine_id: "",
  medicine_name: "",
  dosage: "",
  frequency: "",
  duration: "",
  quantity: 1,
  instruction: "",
});

export const createTest = (): TestItem => ({
  id: `test-${crypto.randomUUID()}`,
  test_name: "",
  test_type: "",
  priority: "routine",
  instructions: "",
  price: 0,
});

export const initialPrescriptionForm = (): PrescriptionForm => ({
  patient_id: "",
  diagnosis: "",
  advice: "",
  status: "final",
  medicines: [createMedicine()],
  tests: [createTest()],
});

export const calculateAge = (dob: string | null) => {
  if (!dob) return "-";
  const birth = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const monthDiff = now.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 0 ? String(age) : "-";
};

export const isPersistedId = (id?: string | number | null) => {
  if (id === undefined || id === null) return false;
  return /^\d+$/.test(String(id));
};

export const inferTestType = (testName: string) => {
  const value = testName.trim().toLowerCase();
  if (value.includes("x-ray") || value.includes("xray")) return "X-Ray";
  if (value.includes("blood")) return "Blood";
  if (value.includes("urine")) return "Urine";
  return testName.trim() || "General";
};
