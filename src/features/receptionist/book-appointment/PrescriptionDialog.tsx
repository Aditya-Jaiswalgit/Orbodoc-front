import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { Camera, ClipboardPlus, Check, Eye, FlaskConical, ImageIcon, Maximize2, Pencil, Pill, Plus, RotateCcw, Trash2, ZoomIn, ZoomOut } from "lucide-react";
import { API_ROOT } from "@/config/api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/ui/popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type {
  Appointment,
  LabTestDraft,
  MedicineItem,
  MedicineOption,
  Prescription,
} from "./types";
import { cleanDisplayName, formatDisplayDate } from "./utils";

type FormErrors = Record<string, string>;

const RequiredMark = () => <span className="text-red-500">*</span>;

const FieldError = ({ message }: { message?: string }) =>
  message ? <p className="text-xs font-medium text-red-600">{message}</p> : null;

type PrescriptionDialogProps = {
  prescriptionModalOpen: boolean;
  setPrescriptionModalOpen: (open: boolean) => void;
  editingPrescriptionId: string | null;
  selectedAppointment?: Appointment | null;
  prescriptionData: Prescription;
  setPrescriptionData: Dispatch<SetStateAction<Prescription>>;
  addMedicineRow: () => void;
  editingMedicineRow: number | null;
  setEditingMedicineRow: (index: number | null) => void;
  removeMedicineItem: (index: number) => void;
  medicineSuggestRow: number | null;
  setMedicineSuggestRow: (index: number | null) => void;
  updateMedicineItemField: (
    index: number,
    field: keyof MedicineItem,
    value: string | number,
  ) => void;
  medicineCatalog: MedicineOption[];
  getMedicineSuggestions: (query: string) => MedicineOption[];
  computeAutoQty: (frequency: string, duration: string) => number;
  selectedLabTests: LabTestDraft[];
  showLabTestForm: boolean;
  setShowLabTestForm: (open: boolean) => void;
  editingLabTestIndex: number | null;
  labTestInputName: string;
  setLabTestInputName: (value: string) => void;
  filteredLabTestCatalog: LabTestDraft[];
  cancelLabTestForm: () => void;
  addLabTestDraft: () => void;
  openEditLabTestDraft: (index: number) => void;
  removeLabTestDraft: (index: number) => void;
  submitPrescription: () => void | Promise<void>;
  prescriptionLoading: boolean;
  patientPhotoFile?: File | null;
  setPatientPhotoFile?: (file: File | null) => void;
  clinicalSlot?: React.ReactNode;
};

export function PrescriptionDialog(props: PrescriptionDialogProps) {
  const {
    prescriptionModalOpen,
    setPrescriptionModalOpen,
    editingPrescriptionId,
    selectedAppointment,
    prescriptionData,
    setPrescriptionData,
    addMedicineRow,
    editingMedicineRow,
    setEditingMedicineRow,
    removeMedicineItem,
    medicineSuggestRow,
    setMedicineSuggestRow,
    updateMedicineItemField,
    medicineCatalog,
    getMedicineSuggestions,
    computeAutoQty,
    selectedLabTests,
    showLabTestForm,
    setShowLabTestForm,
    editingLabTestIndex,
    labTestInputName,
    setLabTestInputName,
    filteredLabTestCatalog,
    cancelLabTestForm,
    addLabTestDraft,
    openEditLabTestDraft,
    removeLabTestDraft,
    submitPrescription,
    prescriptionLoading,
  } = props;
  const [errors, setErrors] = useState<FormErrors>({});
  const [viewPhotoOpen, setViewPhotoOpen] = useState(false);
  const [photoZoom, setPhotoZoom] = useState(1);
  const [localPhotoUrl, setLocalPhotoUrl] = useState("");
  const [labTestSuggestionsOpen, setLabTestSuggestionsOpen] = useState(false);
  const [medicineSuggestionView, setMedicineSuggestionView] = useState<
    "mobile" | "desktop" | null
  >(null);

  useEffect(() => {
    if (!props.patientPhotoFile) {
      setLocalPhotoUrl("");
      return;
    }

    const objectUrl = URL.createObjectURL(props.patientPhotoFile);
    setLocalPhotoUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [props.patientPhotoFile]);

  useEffect(() => {
    setPhotoZoom(1);
  }, [viewPhotoOpen, localPhotoUrl, selectedAppointment?.patient_photo_url]);

  const savedPhotoUrl = selectedAppointment?.patient_photo_url
    ? selectedAppointment.patient_photo_url.startsWith("http")
      ? selectedAppointment.patient_photo_url
      : `${API_ROOT}/${selectedAppointment.patient_photo_url.replace(/^\//, "")}`
    : "";
  const clinicalPhotoUrl = localPhotoUrl || savedPhotoUrl;

  useEffect(() => {
    if (!prescriptionModalOpen) {
      setErrors({});
      setLabTestSuggestionsOpen(false);
      setMedicineSuggestionView(null);
    }
  }, [prescriptionModalOpen]);

  useEffect(() => {
    if (!showLabTestForm) setLabTestSuggestionsOpen(false);
  }, [showLabTestForm]);

  const clearError = (key: string) => {
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const medicineErrorKey = (index: number, field: string) =>
    `items.${index}.${field}`;

  const changeMedicineField = (
    index: number,
    field: keyof MedicineItem,
    value: string | number,
  ) => {
    updateMedicineItemField(index, field, value);
    clearError(medicineErrorKey(index, field));
  };

  const handleRemoveMedicine = (index: number) => {
    removeMedicineItem(index);
    setErrors((current) =>
      Object.fromEntries(
        Object.entries(current).filter(([key]) => !key.startsWith("items.")),
      ),
    );
  };

  const validatePrescription = () => {
    const next: FormErrors = {};
    if (!String(prescriptionData.symptoms || "").trim()) {
      next.symptoms = "Symptoms are required";
    }
    if (!String(prescriptionData.diagnosis || "").trim()) {
      next.diagnosis = "Diagnosis is required";
    }
    const followUpDays = prescriptionData.follow_up_days;
    if (followUpDays !== null && (Number.isNaN(followUpDays) || followUpDays < 0 || followUpDays > 365)) {
      next.follow_up_days = "Follow-up days must be between 0 and 365";
    }

    prescriptionData.items.forEach((item, index) => {
      if (!String(item.medicine_name || "").trim()) {
        next[medicineErrorKey(index, "medicine_name")] = "Medicine name is required";
      }
      if (!String(item.dosage || "").trim()) {
        next[medicineErrorKey(index, "dosage")] = "Dosage is required";
      }
      if (!String(item.frequency || "").trim()) {
        next[medicineErrorKey(index, "frequency")] = "Frequency is required";
      }
      if (!String(item.duration || "").trim()) {
        next[medicineErrorKey(index, "duration")] = "Duration is required";
      }
      if (!Number(item.quantity) || Number(item.quantity) < 1) {
        next[medicineErrorKey(index, "quantity")] = "Quantity must be at least 1";
      }
    });
    return next;
  };

  const handleSubmit = () => {
    const next = validatePrescription();
    setErrors(next);
    if (Object.keys(next).length > 0) {
      window.setTimeout(() => {
        document
          .querySelector<HTMLElement>('[data-prescription-form] [aria-invalid="true"]')
          ?.focus();
      }, 0);
      return;
    }
    submitPrescription();
  };

  const handleAddLabTest = () => {
    if (!String(labTestInputName || "").trim()) {
      setErrors((current) => ({ ...current, lab_test_name: "Test name is required" }));
      return;
    }
    clearError("lab_test_name");
    addLabTestDraft();
  };

  const medicineNameInput = (
    item: MedicineItem,
    index: number,
    mobile = false,
  ) => {
    const error = errors[medicineErrorKey(index, "medicine_name")];
    const suggestions = getMedicineSuggestions(item.medicine_name || "");
    const view = mobile ? "mobile" : "desktop";
    const suggestionsOpen =
      medicineSuggestRow === index && medicineSuggestionView === view;
    return (
      <Popover
        open={suggestionsOpen}
        onOpenChange={(open) => {
          if (open) {
            setMedicineSuggestionView(view);
            setMedicineSuggestRow(index);
          } else if (suggestionsOpen) {
            setMedicineSuggestionView(null);
            setMedicineSuggestRow(null);
          }
        }}
      >
        <PopoverAnchor asChild>
          <Input
            value={item.medicine_name || ""}
            onFocus={() => {
              setMedicineSuggestionView(view);
              setMedicineSuggestRow(index);
            }}
            onChange={(event) => {
              const typed = event.target.value;
              changeMedicineField(index, "medicine_name", typed);
              const exact = medicineCatalog.find(
                (medicine) =>
                  medicine.name.toLowerCase() === typed.trim().toLowerCase(),
              );
              changeMedicineField(index, "medicine_id", exact?.id || "");
              setMedicineSuggestionView(view);
              setMedicineSuggestRow(index);
            }}
            placeholder="Type to search medicine"
            className={mobile ? "h-10" : "h-9 min-w-40"}
            aria-invalid={Boolean(error)}
            autoComplete="off"
          />
        </PopoverAnchor>
        <PopoverContent
          align="start"
          side="bottom"
          sideOffset={6}
          collisionPadding={12}
          onOpenAutoFocus={(event) => event.preventDefault()}
          className="w-[var(--radix-popover-trigger-width)] min-w-56 max-w-[calc(100vw-1.5rem)] p-0"
        >
          <div className="max-h-60 overflow-y-auto py-1">
            {suggestions.length > 0 ? (
              suggestions.map((medicine) => (
                <button
                  key={`${medicine.name.toLowerCase()}-${(medicine.form || "").toLowerCase()}-${medicine.id}`}
                  type="button"
                  className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm hover:bg-teal-50 focus:bg-teal-50 focus:outline-none"
                  onClick={() => {
                    changeMedicineField(index, "medicine_name", medicine.name);
                    changeMedicineField(index, "medicine_id", medicine.id);
                    setMedicineSuggestionView(null);
                    setMedicineSuggestRow(null);
                  }}
                >
                  <span className="min-w-0 truncate font-medium text-slate-800">
                    {medicine.name}
                  </span>
                  {medicine.form ? (
                    <span className="shrink-0 text-xs text-slate-500">{medicine.form}</span>
                  ) : null}
                </button>
              ))
            ) : (
              <p className="px-3 py-4 text-center text-sm text-slate-500">
                No medicines found
              </p>
            )}
          </div>
        </PopoverContent>
      </Popover>
    );
  };

  return (
    <>
      <Dialog
      open={prescriptionModalOpen}
      onOpenChange={(open) => {
        setPrescriptionModalOpen(open);
        if (!open) setErrors({});
      }}
    >
      <DialogContent
        className="flex h-[calc(100dvh-2rem)] max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-5xl flex-col gap-0 overflow-hidden rounded-2xl border-0 p-0 shadow-2xl sm:h-auto sm:max-h-[92vh] sm:w-[calc(100vw-3rem)] sm:rounded-2xl lg:w-[calc(100vw-4rem)]"
        onPointerDownOutside={(event) => {
          const target = event.target;
          if (
            target instanceof Element &&
            (target.closest("#app-sidebar-drawer") ||
              target.closest('[aria-label="Close sidebar overlay"]'))
          ) {
            event.preventDefault();
          }
        }}
        onEscapeKeyDown={(event) => {
          if (
            document.querySelector(
              '#app-sidebar-drawer[data-state="open"]',
            )
          ) {
            event.preventDefault();
          }
        }}
      >
        <DialogHeader className="shrink-0 border-b bg-gradient-to-r from-teal-50 via-white to-cyan-50 px-3 py-3 pr-10 text-left sm:px-7 sm:py-5 sm:pr-12">
          <div className="flex items-center gap-2.5 sm:items-start sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm shadow-teal-200 sm:h-11 sm:w-11">
              <ClipboardPlus className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base text-slate-900 sm:text-2xl">
                {editingPrescriptionId ? "Update Prescription" : "Add Prescription"}
              </DialogTitle>
              <DialogDescription className="mt-1 hidden text-xs text-slate-600 sm:block sm:text-sm">
                Record clinical findings, medicines and recommended lab tests.
              </DialogDescription>
            </div>
          </div>

          {selectedAppointment && (
            <div className="mt-2 rounded-xl border border-teal-200 bg-white/80 px-2.5 py-2 sm:mt-4 sm:px-4 sm:py-3">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-semibold text-teal-700 sm:text-base">
                Prescription for {cleanDisplayName(selectedAppointment.patient_name) || "Patient"}
                </p>
                <p className="truncate text-[11px] text-slate-600 sm:text-sm">
                {cleanDisplayName(selectedAppointment.doctor_name) || "Doctor"} · {formatDisplayDate(selectedAppointment.appointment_date)}
                {selectedAppointment.appointment_time
                  ? ` at ${selectedAppointment.appointment_time}`
                  : ""}
                </p>
              </div>
              {String(selectedAppointment.notes || "").trim() ? (
                <div className="mt-3 border-t border-teal-100 pt-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Notes</p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">
                    {String(selectedAppointment.notes).trim()}
                  </p>
                </div>
              ) : null}

              <div className="mt-2 border-t border-teal-100 pt-2 sm:mt-3 sm:pt-3">
                <div className="rounded-xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-2 shadow-sm sm:rounded-2xl sm:p-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <div className="flex min-w-0 items-center gap-2.5 overflow-hidden sm:gap-4">
                      <button
                        type="button"
                        onClick={() => clinicalPhotoUrl && setViewPhotoOpen(true)}
                        disabled={!clinicalPhotoUrl}
                        className="group relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100 shadow-inner disabled:cursor-default sm:h-24 sm:w-24 sm:rounded-xl"
                        aria-label={clinicalPhotoUrl ? "Open clinical photo viewer" : "No clinical photo uploaded"}
                      >
                        {clinicalPhotoUrl ? (
                          <>
                            <img
                              src={clinicalPhotoUrl}
                              alt="Before or after treatment clinical record"
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                            />
                            <span className="absolute inset-0 grid place-items-center bg-slate-950/0 text-white opacity-0 transition group-hover:bg-slate-950/35 group-hover:opacity-100">
                              <Maximize2 className="h-5 w-5" />
                            </span>
                          </>
                        ) : (
                          <ImageIcon className="h-7 w-7 text-slate-400" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1 overflow-hidden">
                        <div className="mb-0.5 flex flex-col items-start gap-1 min-[480px]:flex-row min-[480px]:flex-wrap min-[480px]:items-center min-[480px]:gap-2 sm:mb-1.5">
                          <p className="text-xs font-bold leading-4 text-slate-900 sm:text-sm">Before / After Clinical Photo</p>
                          <span className="hidden rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-teal-700 min-[480px]:inline-flex">
                            Clinical media
                          </span>
                        </div>
                        <p className="hidden break-words text-xs leading-5 text-slate-500 sm:block">
                          Treatment progress documentation—not the patient profile picture.
                        </p>
                        <p className="max-w-[24rem] truncate text-[10px] font-medium text-slate-600 sm:mt-1 sm:text-[11px]">
                          {props.patientPhotoFile
                            ? props.patientPhotoFile.name
                            : selectedAppointment.patient_photo_url
                              ? "Clinical photo attached"
                              : "No before/after photo attached"}
                        </p>
                      </div>
                    </div>

                    <div className={`grid w-full shrink-0 gap-2 sm:flex sm:w-auto sm:items-center ${clinicalPhotoUrl ? "grid-cols-2" : "grid-cols-1"}`}>
                  {clinicalPhotoUrl ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 w-full gap-1.5 whitespace-nowrap rounded-lg border-slate-300 bg-white px-2 text-[11px] font-semibold text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 sm:h-9 sm:w-auto sm:rounded-xl sm:px-3 sm:text-xs"
                      onClick={() => setViewPhotoOpen(true)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View & Zoom
                    </Button>
                  ) : null}
                  <input
                    id="prescription-patient-photo-input"
                    type="file"
                    accept="image/png, image/jpeg, image/jpg, image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      if (file) {
                        props.setPatientPhotoFile?.(file);
                      }
                    }}
                  />
                  <label
                    htmlFor="prescription-patient-photo-input"
                    className="inline-flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-teal-600 px-2 text-[11px] font-semibold text-white shadow-sm transition-colors hover:bg-teal-700 sm:h-9 sm:w-auto sm:rounded-xl sm:px-3 sm:text-xs"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    {clinicalPhotoUrl ? "Replace Photo" : "Add Photo"}
                  </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogHeader>

        <div
          data-prescription-form
          className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-2.5 sm:space-y-5 sm:p-6"
        >
          {props.clinicalSlot}
          <section className="rounded-xl border bg-white p-3 shadow-sm sm:rounded-2xl sm:p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="prescription-follow-up">Follow-up days</Label>
                <Input
                  id="prescription-follow-up"
                  type="number"
                  min="0"
                  max="365"
                  value={prescriptionData.follow_up_days ?? ""}
                  onChange={(event) => {
                    setPrescriptionData((current) => ({
                      ...current,
                      follow_up_days: event.target.value === "" ? null : Number(event.target.value),
                    }));
                    clearError("follow_up_days");
                  }}
                  className="h-11"
                  aria-invalid={Boolean(errors.follow_up_days)}
                />
                <FieldError message={errors.follow_up_days} />
              </div>
              <div className="hidden sm:block" />

              <div className="space-y-1.5">
                <Label htmlFor="prescription-symptoms">Symptoms <RequiredMark /></Label>
                <Textarea
                  id="prescription-symptoms"
                  value={prescriptionData.symptoms}
                  onChange={(event) => {
                    setPrescriptionData((current) => ({ ...current, symptoms: event.target.value }));
                    clearError("symptoms");
                  }}
                  placeholder="Describe the patient's symptoms"
                  className="min-h-28 resize-none"
                  aria-invalid={Boolean(errors.symptoms)}
                />
                <FieldError message={errors.symptoms} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prescription-diagnosis">Diagnosis <RequiredMark /></Label>
                <Textarea
                  id="prescription-diagnosis"
                  value={prescriptionData.diagnosis}
                  onChange={(event) => {
                    setPrescriptionData((current) => ({ ...current, diagnosis: event.target.value }));
                    clearError("diagnosis");
                  }}
                  placeholder="Enter clinical diagnosis"
                  className="min-h-28 resize-none"
                  aria-invalid={Boolean(errors.diagnosis)}
                />
                <FieldError message={errors.diagnosis} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="prescription-advice">Advice</Label>
                <Textarea
                  id="prescription-advice"
                  value={prescriptionData.advice}
                  onChange={(event) =>
                    setPrescriptionData((current) => ({ ...current, advice: event.target.value }))
                  }
                  placeholder="Diet, precautions and other medical advice"
                  className="min-h-24 resize-none"
                />
              </div>
            </div>
          </section>

          <section className="rounded-xl border bg-white p-3 shadow-sm sm:rounded-2xl sm:p-5">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Pill className="h-4 w-4 text-teal-600" />
                  <h3 className="font-semibold text-slate-900">Medicine items</h3>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Complete all required fields for every added medicine.
                </p>
              </div>
              <Button type="button" size="sm" onClick={addMedicineRow} className="w-full gap-2 bg-teal-600 hover:bg-teal-700 sm:w-auto">
                <Plus className="h-4 w-4" /> Add medicine
              </Button>
            </div>

            {prescriptionData.items.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed py-10 text-center text-sm text-slate-500">
                <Pill className="mx-auto mb-2 h-7 w-7 text-slate-300" />
                No medicine items added yet
              </div>
            ) : (
              <>
                <div className="space-y-3 md:hidden">
                  {prescriptionData.items.map((item, index) => (
                    <div key={index} className="space-y-3 rounded-xl border p-3 sm:space-y-4 sm:p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-900">Medicine #{index + 1}</p>
                          <p className="text-xs text-slate-500">
                            {editingMedicineRow === index ? "Editing details" : "Tap edit to update"}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <Button type="button" variant="outline" size="icon" className="h-8 w-8" onClick={() => setEditingMedicineRow(editingMedicineRow === index ? null : index)}>
                            {editingMedicineRow === index ? <Check className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
                          </Button>
                          <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleRemoveMedicine(index)}>
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label>Medicine <RequiredMark /></Label>
                        {medicineNameInput(item, index, true)}
                        <FieldError message={errors[medicineErrorKey(index, "medicine_name")]} />
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        {(["dosage", "frequency", "duration"] as const).map((field) => (
                          <div key={field} className="space-y-1.5">
                            <Label className="capitalize">{field} <RequiredMark /></Label>
                            <Input
                              value={item[field] || ""}
                              onChange={(event) => {
                                const value = event.target.value;
                                changeMedicineField(index, field, value);
                                if (field === "frequency") changeMedicineField(index, "quantity", computeAutoQty(value, item.duration));
                                if (field === "duration") changeMedicineField(index, "quantity", computeAutoQty(item.frequency, value));
                              }}
                              placeholder={`Enter ${field}`}
                              readOnly={editingMedicineRow !== index}
                              aria-invalid={Boolean(errors[medicineErrorKey(index, field)])}
                            />
                            <FieldError message={errors[medicineErrorKey(index, field)]} />
                          </div>
                        ))}
                        <div className="space-y-1.5">
                          <Label>Quantity <RequiredMark /></Label>
                          <Input
                            type="number"
                            min="1"
                            value={item.quantity && item.quantity > 0 ? item.quantity : ""}
                            onChange={(event) => changeMedicineField(index, "quantity", event.target.value === "" ? 0 : Number(event.target.value))}
                            readOnly={editingMedicineRow !== index}
                            aria-invalid={Boolean(errors[medicineErrorKey(index, "quantity")])}
                          />
                          <FieldError message={errors[medicineErrorKey(index, "quantity")]} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hidden overflow-x-auto rounded-xl border md:block">
                  <Table className="min-w-[820px] text-sm">
                    <TableHeader className="bg-slate-50">
                      <TableRow>
                        <TableHead>Medicine <RequiredMark /></TableHead>
                        <TableHead>Dosage <RequiredMark /></TableHead>
                        <TableHead>Frequency <RequiredMark /></TableHead>
                        <TableHead>Duration <RequiredMark /></TableHead>
                        <TableHead>Qty <RequiredMark /></TableHead>
                        <TableHead className="w-20">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {prescriptionData.items.map((item, index) => (
                        <TableRow key={index} className="align-top">
                          <TableCell>
                            {medicineNameInput(item, index)}
                            <FieldError message={errors[medicineErrorKey(index, "medicine_name")]} />
                          </TableCell>
                          {(["dosage", "frequency", "duration"] as const).map((field) => (
                            <TableCell key={field}>
                              <Input
                                value={item[field] || ""}
                                onChange={(event) => {
                                  const value = event.target.value;
                                  changeMedicineField(index, field, value);
                                  if (field === "frequency") changeMedicineField(index, "quantity", computeAutoQty(value, item.duration));
                                  if (field === "duration") changeMedicineField(index, "quantity", computeAutoQty(item.frequency, value));
                                }}
                                placeholder={field}
                                readOnly={editingMedicineRow !== index}
                                className="h-9 min-w-28"
                                aria-invalid={Boolean(errors[medicineErrorKey(index, field)])}
                              />
                              <FieldError message={errors[medicineErrorKey(index, field)]} />
                            </TableCell>
                          ))}
                          <TableCell>
                            <Input
                              type="number"
                              min="1"
                              value={item.quantity && item.quantity > 0 ? item.quantity : ""}
                              onChange={(event) => changeMedicineField(index, "quantity", event.target.value === "" ? 0 : Number(event.target.value))}
                              readOnly={editingMedicineRow !== index}
                              className="h-9 w-20"
                              aria-invalid={Boolean(errors[medicineErrorKey(index, "quantity")])}
                            />
                            <FieldError message={errors[medicineErrorKey(index, "quantity")]} />
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <Button type="button" variant="outline" size="icon" className="h-8 w-8" onClick={() => setEditingMedicineRow(editingMedicineRow === index ? null : index)}>
                                {editingMedicineRow === index ? <Check className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
                              </Button>
                              <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleRemoveMedicine(index)}>
                                <Trash2 className="h-3.5 w-3.5 text-red-600" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </section>

          <section className="rounded-xl border bg-white p-3 shadow-sm sm:rounded-2xl sm:p-5">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <FlaskConical className="h-4 w-4 text-teal-600" />
                  <h3 className="font-semibold text-slate-900">Recommended lab tests</h3>
                </div>
                <p className="mt-1 text-xs text-slate-500">{selectedLabTests.length} test(s) added</p>
              </div>
              {!showLabTestForm && (
                <Button type="button" variant="outline" size="sm" className="w-full sm:w-auto" onClick={() => setShowLabTestForm(true)}>
                  <Plus className="mr-2 h-4 w-4" /> Add test
                </Button>
              )}
            </div>

            {showLabTestForm && (
              <div className="mb-4 space-y-4 rounded-xl border bg-slate-50 p-3 sm:p-4">
                <p className="text-sm font-semibold text-slate-800">
                  {editingLabTestIndex !== null ? "Update lab test" : "Add lab test"}
                </p>
                <div>
                  <div className="space-y-1.5">
                    <Label>Test name <RequiredMark /></Label>
                    <Popover
                      open={labTestSuggestionsOpen}
                      onOpenChange={setLabTestSuggestionsOpen}
                    >
                      <PopoverAnchor asChild>
                        <Input
                          value={labTestInputName}
                          onFocus={() => setLabTestSuggestionsOpen(true)}
                          onChange={(event) => {
                            setLabTestInputName(event.target.value);
                            setLabTestSuggestionsOpen(true);
                            clearError("lab_test_name");
                          }}
                          placeholder="Search inventory or enter custom test"
                          aria-invalid={Boolean(errors.lab_test_name)}
                          autoComplete="off"
                        />
                      </PopoverAnchor>
                      <PopoverContent
                        align="start"
                        side="bottom"
                        sideOffset={6}
                        collisionPadding={12}
                        onOpenAutoFocus={(event) => event.preventDefault()}
                        className="w-[var(--radix-popover-trigger-width)] min-w-64 max-w-[calc(100vw-1.5rem)] p-0"
                      >
                        <div className="max-h-60 overflow-y-auto py-1">
                          {filteredLabTestCatalog.length > 0 ? (
                            filteredLabTestCatalog.map((test, index) => (
                              <button
                                key={`${test.test_name}-${test.test_type}-${index}`}
                                type="button"
                                className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm hover:bg-teal-50 focus:bg-teal-50 focus:outline-none"
                                onClick={() => {
                                  setLabTestInputName(test.test_name);
                                  setLabTestSuggestionsOpen(false);
                                  clearError("lab_test_name");
                                }}
                              >
                                <span className="min-w-0 truncate font-medium text-slate-800">
                                  {test.test_name}
                                </span>
                              </button>
                            ))
                          ) : (
                            <p className="px-3 py-4 text-center text-sm text-slate-500">
                              No inventory test found. Type a custom test name to add it.
                            </p>
                          )}
                        </div>
                      </PopoverContent>
                    </Popover>
                    <FieldError message={errors.lab_test_name} />
                    <p className="text-xs text-slate-500">
                      Select from clinic inventory, or type a custom test name.
                    </p>
                  </div>
                </div>
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button type="button" variant="outline" size="sm" className="w-full sm:w-auto" onClick={() => { cancelLabTestForm(); clearError("lab_test_name"); }}>Cancel</Button>
                  <Button type="button" size="sm" className="w-full sm:w-auto" onClick={handleAddLabTest}>
                    {editingLabTestIndex !== null ? "Update test" : "Add test"}
                  </Button>
                </div>
              </div>
            )}

            {selectedLabTests.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed py-8 text-center text-sm text-slate-500">No lab tests recommended</div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {selectedLabTests.map((test, index) => (
                  <div key={`${test.test_name}-${test.test_type}-${index}`} className="flex items-center justify-between rounded-xl border px-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{test.test_name}</p>
                    </div>
                    <div className="flex gap-1">
                      <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditLabTestDraft(index)}><Pencil className="h-4 w-4" /></Button>
                      <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => removeLabTestDraft(index)}><Trash2 className="h-4 w-4 text-red-600" /></Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="grid shrink-0 grid-cols-2 gap-2 border-t bg-white px-3 py-3 sm:flex sm:justify-end sm:px-6 sm:py-4">
          <Button type="button" variant="outline" className="h-10 min-w-0 px-3 text-sm sm:min-w-28" onClick={() => setPrescriptionModalOpen(false)} disabled={prescriptionLoading}>
            Cancel
          </Button>
          <Button type="button" className="h-10 min-w-0 bg-teal-600 px-3 text-sm hover:bg-teal-700 sm:min-w-40" onClick={handleSubmit} disabled={prescriptionLoading}>
            {prescriptionLoading
              ? "Saving..."
              : editingPrescriptionId
                ? "Update Prescription"
                : "Save Prescription"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>

    <Dialog open={viewPhotoOpen} onOpenChange={setViewPhotoOpen}>
      <DialogContent className="flex max-h-[92vh] max-w-5xl flex-col overflow-hidden border-slate-200 p-0 sm:rounded-3xl">
        <DialogHeader className="shrink-0 border-b border-slate-200 bg-white px-5 py-4 pr-14 text-left sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pr-8 sm:pr-10">
            <div>
              <DialogTitle className="flex items-center gap-2 text-base text-slate-900 sm:text-lg">
                <ImageIcon className="h-5 w-5 text-teal-600" />
                Before / After Clinical Photo
              </DialogTitle>
              <DialogDescription className="mt-1">
                Treatment progress record for {cleanDisplayName(selectedAppointment?.patient_name) || "Patient"}
              </DialogDescription>
            </div>
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-lg"
                aria-label="Zoom out"
                disabled={photoZoom <= 0.5}
                onClick={() => setPhotoZoom((zoom) => Math.max(0.5, Number((zoom - 0.25).toFixed(2))))}
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span className="w-12 text-center text-xs font-bold tabular-nums text-slate-600">
                {Math.round(photoZoom * 100)}%
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-lg"
                aria-label="Zoom in"
                disabled={photoZoom >= 3}
                onClick={() => setPhotoZoom((zoom) => Math.min(3, Number((zoom + 0.25).toFixed(2))))}
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-lg"
                aria-label="Reset zoom"
                onClick={() => setPhotoZoom(1)}
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-auto bg-[radial-gradient(circle_at_center,#334155_0%,#0f172a_72%)] p-2 sm:p-4">
          <div className="flex h-[min(68vh,calc(92vh-11rem))] min-h-[24rem] min-w-full items-center justify-center overflow-visible">
            <img
              src={clinicalPhotoUrl}
              alt={`Before or after treatment record for ${cleanDisplayName(selectedAppointment?.patient_name) || "patient"}`}
              className="h-full w-full rounded-xl object-contain drop-shadow-2xl transition-transform duration-200"
              style={{ transform: `scale(${photoZoom})`, transformOrigin: "center" }}
              onDoubleClick={() => setPhotoZoom((zoom) => (zoom === 1 ? 2 : 1))}
            />
          </div>
        </div>
        <div className="shrink-0 border-t border-slate-200 bg-white px-5 py-3 text-center text-xs text-slate-500">
          Use the controls to inspect details. Double-click the image to toggle 100% / 200% zoom.
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}
