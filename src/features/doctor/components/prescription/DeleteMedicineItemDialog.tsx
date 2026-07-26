import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type DeleteMedicineItemDialogProps = {
  deleteLoading: boolean;
  onConfirm: () => void;
  onOpenChange: (value: boolean) => void;
  open: boolean;
};

export function DeleteMedicineItemDialog({
  deleteLoading,
  onConfirm,
  onOpenChange,
  open,
}: DeleteMedicineItemDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Medicine Item</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete this medicine item? This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="flex justify-end gap-2">
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={deleteLoading}
            className="bg-destructive hover:bg-destructive/90"
          >
            {deleteLoading ? "Deleting..." : "Delete"}
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
