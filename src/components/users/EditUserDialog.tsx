import { useEffect, useState } from "react";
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
import { editUserSchema } from "@/components/users/user-form/constants";
import type { EditUserValues, UserData } from "@/components/users/user-form/types";

interface EditUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: UserData | null;
  onSubmit?: (data: EditUserValues & { id: string }) => void;
}

export type { UserData };

export function EditUserDialog({ open, onOpenChange, user, onSubmit }: EditUserDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const form = useForm<EditUserValues>({
    resolver: zodResolver(editUserSchema),
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: {
      email: "",
      full_name: "",
      phone: "",
      status: "Active",
    },
  });

  useEffect(() => {
    if (!user) return;
    form.reset({
      address: user.address || "",
      blood_group: user.blood_group || "",
      consultation_fee: user.consultation_fee || "",
      date_of_birth: user.date_of_birth || "",
      department: user.department || "",
      email: user.email,
      full_name: user.full_name,
      gender: user.gender,
      phone: user.phone,
      qualification: user.qualification || "",
      specialization: user.specialization || "",
      status: user.status,
    });
  }, [form, user]);

  const handleSubmit = async (data: EditUserValues) => {
    if (!user) return;
    setIsSubmitting(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      onSubmit?.({ ...data, id: user.id });
      toast.success("User updated successfully!", {
        description: `${data.full_name}'s profile has been updated.`,
      });
      onOpenChange(false);
    } catch {
      toast.error("Failed to update user");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">Edit User</DialogTitle>
          <DialogDescription>Update {user.full_name}'s profile information.</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6" noValidate>
            <BasicUserFields control={form.control} />
            {user.role === "doctor" ? <><Separator /><DoctorFields control={form.control} /></> : null}
            {user.role === "patient" ? <><Separator /><PatientFields control={form.control} /></> : null}
            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
