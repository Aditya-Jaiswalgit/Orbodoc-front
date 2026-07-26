import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import {
  isTenDigitPhone,
  TEN_DIGIT_PHONE_MESSAGE,
} from "@/utils/phoneValidation";
import { doctorPrescriptionService } from "@/services/api/doctor";
import { createMedicine } from "@/features/doctor/utils/prescriptionHelpers";
import type { PrescriptionForm } from "@/features/doctor/types/prescription";

type ActionArgs = {
  fetchPrescriptionDetails: (id: string) => Promise<void>;
  openEditModal: (id: string) => Promise<void>;
  selectedPrescriptionId: string;
  selectedPrescriptionPhone?: string;
  setForm: React.Dispatch<React.SetStateAction<PrescriptionForm>>;
};

export function usePrescriptionActions(args: ActionArgs) {
  const [recipientPhone, setRecipientPhone] = useState("");
  const [recipientPhoneError, setRecipientPhoneError] = useState("");
  const [whatsAppMessage, setWhatsAppMessage] = useState("");
  const [printLoading, setPrintLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [whatsappLoading, setWhatsappLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteItemId, setDeleteItemId] = useState<string | null>(null);

  useEffect(() => {
    setRecipientPhone(args.selectedPrescriptionPhone || "");
    setRecipientPhoneError("");
  }, [args.selectedPrescriptionPhone]);

  const handlePrint = useCallback(async () => {
    if (!args.selectedPrescriptionId) return toast.error("Select a prescription first");
    setPrintLoading(true);
    try {
      const response = await doctorPrescriptionService.printPrescription(
        args.selectedPrescriptionId,
      );
      if (!response.ok) throw new Error("Failed to print prescription");
      const html = await response.text();
      const printWindow = window.open("", "_blank");
      if (!printWindow) throw new Error("Please allow popups for print");
      printWindow.document.open();
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.focus();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to print prescription");
    } finally {
      setPrintLoading(false);
    }
  }, [args.selectedPrescriptionId]);

  const handleDownloadPDF = useCallback(async () => {
    if (!args.selectedPrescriptionId) return toast.error("Select a prescription first");
    setPdfLoading(true);
    try {
      const response = await doctorPrescriptionService.downloadPrescriptionPdf(
        args.selectedPrescriptionId,
      );
      if (!response.ok) throw new Error("Failed to download PDF");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `prescription-${args.selectedPrescriptionId}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.URL.revokeObjectURL(url);
      toast.success("Prescription PDF downloaded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to download PDF");
    } finally {
      setPdfLoading(false);
    }
  }, [args.selectedPrescriptionId]);

  const handleWhatsAppShare = useCallback(async () => {
    if (!args.selectedPrescriptionId) return toast.error("Select a prescription first");
    if (!recipientPhone.trim()) {
      setRecipientPhoneError("Recipient phone is required");
      return;
    }
    if (!isTenDigitPhone(recipientPhone)) {
      setRecipientPhoneError(TEN_DIGIT_PHONE_MESSAGE);
      return;
    }
    setRecipientPhoneError("");

    setWhatsappLoading(true);
    try {
      const response = await doctorPrescriptionService.sharePrescription(
        args.selectedPrescriptionId,
        {
          message: whatsAppMessage.trim() || undefined,
          recipient_phone: recipientPhone,
        },
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to share on WhatsApp");
      }
      toast.success("Prescription shared on WhatsApp");
      if (result.data?.wa_link) {
        window.open(result.data.wa_link, "_blank", "noopener,noreferrer");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to share on WhatsApp");
    } finally {
      setWhatsappLoading(false);
    }
  }, [args.selectedPrescriptionId, recipientPhone, whatsAppMessage]);

  const handleAddMedicineItem = useCallback(async () => {
    if (!args.selectedPrescriptionId) return toast.error("Select a prescription first");
    const medicineItems: PrescriptionForm["medicines"] = [];
    args.setForm((prev) => {
      medicineItems.push(...prev.medicines.filter((item) => item.medicine_name.trim()));
      return prev;
    });
    if (medicineItems.length === 0) {
      args.setForm((prev) => ({ ...prev, medicines: [createMedicine()] }));
      return;
    }

    try {
      for (const medicine of medicineItems) {
        const response = await doctorPrescriptionService.addPrescriptionItem(
          args.selectedPrescriptionId,
          {
            dosage: medicine.dosage,
            duration: medicine.duration,
            frequency: medicine.frequency,
            instruction: medicine.instruction,
            medicine_id: medicine.medicine_id || "",
            medicine_name: medicine.medicine_name,
            quantity: medicine.quantity,
          },
        );
        const result = await response.json();
        if (!response.ok || !result.success) {
          throw new Error(result.message || "Failed to add medicine");
        }
      }
      toast.success("Medicine items added successfully");
      args.setForm((prev) => ({ ...prev, medicines: [createMedicine()] }));
      await args.fetchPrescriptionDetails(args.selectedPrescriptionId);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add medicine items");
    }
  }, [args]);

  const handleDeleteMedicineItem = useCallback(async () => {
    if (!deleteItemId || !args.selectedPrescriptionId) return;
    setDeleteLoading(true);
    try {
      const response = await doctorPrescriptionService.deletePrescriptionItem(
        args.selectedPrescriptionId,
        deleteItemId,
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to delete item");
      }
      toast.success("Medicine item deleted");
      await args.fetchPrescriptionDetails(args.selectedPrescriptionId);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete item");
    } finally {
      setDeleteLoading(false);
      setShowDeleteDialog(false);
      setDeleteItemId(null);
    }
  }, [args, deleteItemId]);

  const openByAppointmentId = useCallback(async (appointmentId: string) => {
    try {
      const response = await doctorPrescriptionService.listPrescriptions(
        `appointment_id=${encodeURIComponent(appointmentId)}&limit=50`,
      );
      const result = await response.json();
      if (!response.ok || !result.success) return;
      const rows: Array<{ appointment_id?: unknown; id?: unknown }> = Array.isArray(result?.data?.data)
        ? result.data.data
        : Array.isArray(result?.data)
          ? result.data
          : [];
      const match = rows.find(
        (row) => String(row.appointment_id) === String(appointmentId),
      );
      if (match?.id) {
        await args.fetchPrescriptionDetails(String(match.id));
        await args.openEditModal(String(match.id));
      }
    } catch {
      return;
    }
  }, [args]);

  return {
    deleteItemId,
    deleteLoading,
    handleAddMedicineItem,
    handleDeleteMedicineItem,
    handleDownloadPDF,
    handlePrint,
    handleWhatsAppShare,
    openByAppointmentId,
    pdfLoading,
    printLoading,
    recipientPhone,
    recipientPhoneError,
    setDeleteItemId,
    setRecipientPhone: (value: string) => {
      setRecipientPhoneError(
        value && !isTenDigitPhone(value)
          ? TEN_DIGIT_PHONE_MESSAGE
          : "",
      );
      setRecipientPhone(value);
    },
    setShowDeleteDialog,
    setWhatsAppMessage,
    showDeleteDialog,
    whatsAppMessage,
    whatsappLoading,
  };
}
