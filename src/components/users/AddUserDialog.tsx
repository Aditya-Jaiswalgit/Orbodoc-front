import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { BasicUserFields } from "@/components/users/user-form/BasicUserFields";
import { DoctorFields } from "@/components/users/user-form/DoctorFields";
import { PatientFields } from "@/components/users/user-form/PatientFields";
import { roleConfig, userFormSchema } from "@/components/users/user-form/constants";
import { RoleSelectionField } from "@/components/users/user-form/RoleSelectionField";
import type { UserFormValues } from "@/components/users/user-form/types";

interface AddUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit?: (data: UserFormValues) => void;
}

export function AddUserDialog({ open, onOpenChange, onSubmit }: AddUserDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: {
      address: "",
      blood_group: "",
      consultation_fee: "",
      date_of_birth: "",
      department: "",
      email: "",
      full_name: "",
      gender: undefined,
      phone: "",
      qualification: "",
      role: "receptionist",
      specialization: "",
      status: "Active",
    },
  });

  const selectedRole = form.watch("role");

  const handleSubmit = async (data: UserFormValues) => {
    setIsSubmitting(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      onSubmit?.(data);
      toast.success("User created successfully!", {
        description: `${data.full_name} has been added as ${roleConfig[data.role].label}`,
      });
      form.reset();
      onOpenChange(false);
    } catch {
      toast.error("Failed to create user");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">Add New User</DialogTitle>
          <DialogDescription>
            Create a new user account and assign their role in the system.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6" noValidate>
            <RoleSelectionField control={form.control} selectedRole={selectedRole} />
            <Separator />
            <BasicUserFields control={form.control} />
            {selectedRole === "doctor" ? <><Separator /><DoctorFields control={form.control} /></> : null}
            {selectedRole === "patient" ? <><Separator /><PatientFields control={form.control} /></> : null}
            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create User"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
