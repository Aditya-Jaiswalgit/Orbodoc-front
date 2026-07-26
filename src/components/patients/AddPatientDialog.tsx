import { useEffect, useMemo, useState } from "react";
import { differenceInYears, format } from "date-fns";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, User } from "lucide-react";
import { useForm } from "react-hook-form";

import { ContactInfoSection } from "@/components/patients/add-patient/ContactInfoSection";
import { EmergencyContactSection } from "@/components/patients/add-patient/EmergencyContactSection";
import { PersonalInfoSection } from "@/components/patients/add-patient/PersonalInfoSection";
import { patientFormSchema, type PatientFormValues } from "@/components/patients/add-patient/schema";
import { useIndiaLocations } from "@/components/patients/add-patient/useIndiaLocations";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";

interface AddPatientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: PatientFormValues) => Promise<void> | void;
  editData?: PatientFormValues | null;
}

const normalizeLocationName = (value?: string | null) =>
  String(value || "")
    .trim()
    .toLowerCase();

export function AddPatientDialog({ open, onOpenChange, onSubmit, editData }: AddPatientDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dobInput, setDobInput] = useState("");
  const [selectedStateId, setSelectedStateId] = useState("");
  const defaultValues = useMemo<Partial<PatientFormValues>>(
    () => ({
      address: "",
      bloodGroup: "",
      city: "",
      email: "",
      emergencyContact: "",
      emergencyContactName: "",
      emergencyRelation: "",
      firstName: "",
      gender: undefined,
      phone: "",
      state: "",
    }),
    [],
  );

  const form = useForm<PatientFormValues>({
    resolver: zodResolver(patientFormSchema),
    defaultValues,
    mode: "onChange",
    reValidateMode: "onChange",
  });
  const { citiesLoading, indiaCities, indiaStates, setIndiaCities, statesLoading } =
    useIndiaLocations(open, selectedStateId);

  useEffect(() => {
    if (!open) {
      setSelectedStateId("");
      setIndiaCities([]);
      form.reset(defaultValues);
      setDobInput("");
      return;
    }

    const currentState = editData?.state || form.getValues("state");
    if (currentState && indiaStates.length) {
      const normalizedCurrentState = normalizeLocationName(currentState);
      const matchedState = indiaStates.find(
        (state) =>
          normalizeLocationName(state.state_name) === normalizedCurrentState ||
          normalizeLocationName(state.state_code) === normalizedCurrentState,
      );
      setSelectedStateId(matchedState ? String(matchedState.id) : "");
    }

    if (editData) {
      form.reset({ ...defaultValues, ...editData });
      setDobInput(editData.dateOfBirth ? format(new Date(editData.dateOfBirth), "dd/MM/yyyy") : "");
      return;
    }

    form.reset(defaultValues);
    setDobInput("");
  }, [defaultValues, editData, form, indiaStates, open, setIndiaCities]);

  const cityValue = form.watch("city");
  const stateValue = form.watch("state");
  const normalizedCityValue = normalizeLocationName(cityValue);
  const selectedCityId =
    indiaCities.find((city) => normalizeLocationName(city.city_name) === normalizedCityValue)?.id ?? "";
  const age = form.watch("dateOfBirth")
    ? differenceInYears(new Date(), form.watch("dateOfBirth"))
    : null;

  const handleStateChange = (stateId: string) => {
    const selectedState = indiaStates.find((state) => String(state.id) === stateId);
    setSelectedStateId(stateId);
    setIndiaCities([]);
    form.setValue("state", selectedState?.state_name || "", { shouldDirty: true, shouldValidate: true });
    form.setValue("city", "", { shouldDirty: true, shouldValidate: true });
  };

  const handleCityChange = (cityId: string) => {
    const selectedCity = indiaCities.find((city) => String(city.id) === cityId);
    form.setValue("city", selectedCity?.city_name || "", { shouldDirty: true, shouldValidate: true });
  };

  const handleSubmit = async (data: PatientFormValues) => {
    setIsSubmitting(true);
    try {
      await onSubmit(data);
      form.reset();
      setDobInput("");
      onOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  void age;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-semibold">
            <User className="h-5 w-5 text-primary" />
            {editData ? "Edit Patient" : "Add New Patient"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6" noValidate>
            <PersonalInfoSection dobInput={dobInput} form={form} setDobInput={setDobInput} />
            <ContactInfoSection
              citiesLoading={citiesLoading}
              form={form}
              handleCityChange={handleCityChange}
              handleStateChange={handleStateChange}
              indiaCities={indiaCities}
              indiaStates={indiaStates}
              selectedCityName={cityValue}
              selectedCityId={String(selectedCityId)}
              selectedStateName={stateValue}
              selectedStateId={selectedStateId}
              statesLoading={statesLoading}
            />
            <EmergencyContactSection form={form} />
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : editData ? "Update Patient" : "Add Patient"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
