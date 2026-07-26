import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

import { doctorPrescriptionService } from "@/services/api/doctor";
import type {
  Medicine,
  MedicineItem,
  Patient,
  PrescriptionForm,
  TestItem,
} from "@/features/doctor/types/prescription";
import {
  createMedicine,
  createTest,
  inferTestType,
  initialPrescriptionForm,
  isPersistedId,
} from "@/features/doctor/utils/prescriptionHelpers";

type FormArgs = {
  medicines: Medicine[];
  patients: Patient[];
  onDetailsRefresh: (id: string) => Promise<void>;
  onListRefresh: (patientId?: string) => Promise<void>;
  setSelectedPrescriptionId: (value: string) => void;
  setSelectedPrescription: (value: any) => void;
  setPatientSelectionInput: (value: string) => void;
};

export function usePrescriptionForm(args: FormArgs) {
  const [form, setForm] = useState<PrescriptionForm>(initialPrescriptionForm);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editingPrescriptionId, setEditingPrescriptionId] = useState<string | null>(null);

  const clinicId = sessionStorage.getItem("clinic_id") || "1";
  const doctorId = sessionStorage.getItem("doctor_id") || "";

  const selectedPatient = useMemo(
    () => args.patients.find((patient) => patient.id === form.patient_id) || null,
    [args.patients, form.patient_id],
  );

  const updateMedicine = useCallback(
    (id: string, key: keyof MedicineItem, value: string | number) => {
      setForm((prev) => ({
        ...prev,
        medicines: prev.medicines.map((item) =>
          item.id === id ? { ...item, [key]: value } : item,
        ),
      }));
    },
    [],
  );

  const updateTest = useCallback((id: string, key: keyof TestItem, value: string) => {
    setForm((prev) => ({
      ...prev,
      tests: prev.tests.map((item) => (item.id === id ? { ...item, [key]: value } : item)),
    }));
  }, []);

  const onPickMedicine = useCallback(
    (rowId: string, name: string) => {
      const selected = args.medicines.find(
        (medicine) => medicine.name.toLowerCase() === name.trim().toLowerCase(),
      );
      setForm((prev) => ({
        ...prev,
        medicines: prev.medicines.map((medicine) =>
          medicine.id === rowId
            ? {
                ...medicine,
                medicine_id: selected?.id || "",
                medicine_name: selected?.name || name,
              }
            : medicine,
        ),
      }));
    },
    [args.medicines],
  );

  const loadLabTestsForPrescription = useCallback(
    async (patientId?: string | number, appointmentId?: string | number) => {
      if (!patientId || !appointmentId) return [];
      const params = new URLSearchParams({
        appointment_id: String(appointmentId),
        limit: "100",
        patient_id: String(patientId),
      });
      const response = await doctorPrescriptionService.listLabTests(params.toString());
      const result = await response.json();
      if (!response.ok || !result.success) return [];
      const rows = Array.isArray(result?.data?.data)
        ? result.data.data
        : Array.isArray(result?.data)
          ? result.data
          : [];
      return rows.map((row: any) => ({
        id: String(row.id),
        instructions: row.description || "",
        price: Number(row.price || 0),
        priority: row.urgency || "routine",
        test_name: row.test_name || "",
        test_type: row.test_type || "",
      }));
    },
    [],
  );

  const openAddModal = useCallback(() => {
    setForm(initialPrescriptionForm());
    setEditingPrescriptionId(null);
    setIsModalOpen(true);
  }, []);

  const openEditModal = useCallback(async (prescriptionId: string) => {
    try {
      setEditLoading(true);
      const response = await doctorPrescriptionService.getPrescription(prescriptionId);
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error("Failed to fetch prescription");
      const data = result?.data?.prescription || result?.data;
      const labTests = await loadLabTestsForPrescription(data.patient_id, data.appointment_id);
      const patient = args.patients.find((item) => item.id === String(data.patient_id));
      setForm({
        advice: data.advice || "",
        appointment_id: data.appointment_id,
        clinic_id: data.clinic_id,
        diagnosis: data.diagnosis || "",
        doctor_id: data.doctor_id,
        follow_up_days: data.follow_up_days || 0,
        medicines: data.items?.length ? data.items : [createMedicine()],
        patient_id: String(data.patient_id || ""),
        status: data.status || "final",
        symptoms: data.symptoms || "",
        tests: labTests.length ? labTests : data.tests?.length ? data.tests : [createTest()],
      });
      setEditingPrescriptionId(prescriptionId);
      setIsModalOpen(true);
      args.setPatientSelectionInput(patient?.full_name || "");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load prescription");
    } finally {
      setEditLoading(false);
    }
  }, [args, loadLabTestsForPrescription]);

  const handleSavePrescription = useCallback(async () => {
    if (!form.patient_id) {
      toast.error("Please select a patient");
      return;
    }

    setSaveLoading(true);
    try {
      const payload = {
        advice: form.advice,
        appointment_id: form.appointment_id || undefined,
        clinic_id: parseInt(clinicId, 10),
        diagnosis: form.diagnosis,
        doctor_id: doctorId || form.doctor_id || undefined,
        follow_up_days: form.follow_up_days || 0,
        items: form.medicines
          .filter((item) => item.medicine_name.trim())
          .map((item) => ({
            ...(isPersistedId(item.id) ? { id: item.id } : {}),
            dosage: item.dosage,
            duration: item.duration,
            frequency: item.frequency,
            instruction: item.instruction,
            medicine_id: item.medicine_id || "",
            medicine_name: item.medicine_name,
            quantity: item.quantity,
          })),
        patient_id: form.patient_id,
        status: form.status,
        symptoms: form.symptoms || "",
        tests: form.tests
          .filter((item) => item.test_name.trim())
          .map((item) => ({
            ...(isPersistedId(item.id) ? { id: item.id } : {}),
            description: item.instructions || "",
            price: Number(item.price || 0),
            test_name: item.test_name.trim(),
            test_type: item.test_type || inferTestType(item.test_name),
            urgency: item.priority || "routine",
          })),
      };

      const response = await doctorPrescriptionService.savePrescription(
        editingPrescriptionId,
        payload,
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to save prescription");
      }

      toast.success(
        editingPrescriptionId
          ? "Prescription updated successfully"
          : "Prescription created successfully",
      );

      setIsModalOpen(false);
      const prescriptionId =
        editingPrescriptionId || result?.data?.id || result?.data?.prescription?.id;
      if (prescriptionId) {
        await args.onDetailsRefresh(String(prescriptionId));
        await args.onListRefresh(form.patient_id);
      }
      setForm(initialPrescriptionForm());
      setEditingPrescriptionId(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save prescription");
    } finally {
      setSaveLoading(false);
    }
  }, [args, clinicId, doctorId, editingPrescriptionId, form]);

  const resetFormState = useCallback(() => {
    setIsModalOpen(false);
    setEditingPrescriptionId(null);
    setForm(initialPrescriptionForm());
  }, []);

  const selectPatientByName = useCallback(
    (value: string) => {
      args.setPatientSelectionInput(value);
      const patient = args.patients.find((item) => item.full_name === value);
      if (!patient) return;
      setForm((prev) => ({ ...prev, patient_id: patient.id }));
      args.setSelectedPrescription(null);
      args.setSelectedPrescriptionId("");
    },
    [args],
  );

  return {
    editLoading,
    editingPrescriptionId,
    form,
    handleSavePrescription,
    isModalOpen,
    onPickMedicine,
    openAddModal,
    openEditModal,
    resetFormState,
    saveLoading,
    selectPatientByName,
    selectedPatient,
    setForm,
    setIsModalOpen,
    updateMedicine,
    updateTest,
  };
}
