import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { doctorPrescriptionService } from "@/services/api/doctor";
import type {
  Medicine,
  Patient,
  PrescriptionDetail,
  PrescriptionListItem,
} from "@/features/doctor/types/prescription";

type QueryStateArgs = {
  enabled: boolean;
};

const getRows = <T,>(result: any, keys: string[] = []): T[] => {
  for (const key of keys) {
    if (Array.isArray(result?.data?.[key])) return result.data[key];
  }
  if (Array.isArray(result?.data?.data)) return result.data.data;
  if (Array.isArray(result?.data)) return result.data;
  return [];
};

export function usePrescriptionQueries({ enabled }: QueryStateArgs) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [patientSearch, setPatientSearch] = useState("");
  const [patientSelectionInput, setPatientSelectionInput] = useState("");
  const [patientLoading, setPatientLoading] = useState(false);

  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [medicineSearch, setMedicineSearch] = useState("");
  const [medicineLoading, setMedicineLoading] = useState(false);

  const [prescriptionSearch, setPrescriptionSearch] = useState("");
  const [prescriptionList, setPrescriptionList] = useState<PrescriptionListItem[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const requestRef = useRef(0);

  const [selectedPrescriptionId, setSelectedPrescriptionId] = useState("");
  const [selectedPrescription, setSelectedPrescription] =
    useState<PrescriptionDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchPatients = useCallback(async (search: string) => {
    setPatientLoading(true);
    try {
      const params = new URLSearchParams({ limit: "50" });
      if (search.trim()) params.append("search", search.trim());
      const response = await doctorPrescriptionService.listPatients(params.toString());
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error("Failed to fetch patients");
      setPatients(getRows<Patient>(result, ["patients"]));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to fetch patients");
    } finally {
      setPatientLoading(false);
    }
  }, []);

  const fetchMedicines = useCallback(async (search: string) => {
    setMedicineLoading(true);
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (search.trim()) params.append("search", search.trim());
      const response = await doctorPrescriptionService.listMedicines(params.toString());
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error("Failed to fetch medicines");
      setMedicines(getRows<Medicine>(result, ["medicines"]));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to fetch medicines");
    } finally {
      setMedicineLoading(false);
    }
  }, []);

  const fetchPrescriptionList = useCallback(
    async (search: string, patientId?: string) => {
      const requestId = ++requestRef.current;
      setListLoading(true);
      try {
        const params = new URLSearchParams({ limit: "50" });
        if (search.trim()) params.append("search", search.trim());
        if (patientId) params.append("patient_id", patientId);
        const response = await doctorPrescriptionService.listPrescriptions(
          params.toString(),
        );
        const result = await response.json();
        if (!response.ok || !result.success) {
          throw new Error("Failed to fetch prescriptions");
        }
        if (requestId === requestRef.current) {
          setPrescriptionList(getRows<PrescriptionListItem>(result));
        }
      } catch (error) {
        if (requestId === requestRef.current) {
          toast.error(
            error instanceof Error ? error.message : "Failed to fetch prescriptions",
          );
        }
      } finally {
        if (requestId === requestRef.current) setListLoading(false);
      }
    },
    [],
  );

  const fetchPrescriptionDetails = useCallback(async (id: string) => {
    if (!id) {
      setSelectedPrescription(null);
      setSelectedPrescriptionId("");
      return;
    }

    setDetailLoading(true);
    try {
      const response = await doctorPrescriptionService.getPrescription(id);
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error("Failed to fetch prescription");
      const data = result?.data?.prescription || result?.data || null;
      setSelectedPrescription(data);
      setSelectedPrescriptionId(id);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to fetch details");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void fetchPatients("");
    void fetchMedicines("");
  }, [enabled, fetchMedicines, fetchPatients]);

  useEffect(() => {
    const timer = window.setTimeout(() => void fetchPatients(patientSearch), 300);
    return () => window.clearTimeout(timer);
  }, [patientSearch, fetchPatients]);

  useEffect(() => {
    const timer = window.setTimeout(() => void fetchMedicines(medicineSearch), 300);
    return () => window.clearTimeout(timer);
  }, [medicineSearch, fetchMedicines]);

  return {
    detailLoading,
    fetchPrescriptionDetails,
    fetchPrescriptionList,
    listLoading,
    medicineLoading,
    medicineSearch,
    medicines,
    patientLoading,
    patientSearch,
    patientSelectionInput,
    patients,
    prescriptionList,
    prescriptionSearch,
    selectedPrescription,
    selectedPrescriptionId,
    setMedicineSearch,
    setPatientSearch,
    setPatientSelectionInput,
    setSelectedPrescription,
    setSelectedPrescriptionId,
    setPrescriptionSearch,
  };
}
