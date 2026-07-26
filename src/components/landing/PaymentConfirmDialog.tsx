import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { PricingCard } from "@/types/landing";

export function PaymentConfirmDialog({
  open,
  selectedPlan,
  billingCycle,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  selectedPlan: PricingCard | null;
  billingCycle: "monthly" | "yearly";
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirm Paid Plan</DialogTitle>
          <DialogDescription>
            You selected <strong>{selectedPlan?.name}</strong> plan with{" "}
            <strong>{billingCycle}</strong> billing cycle.
          </DialogDescription>
        </DialogHeader>
        <div className="rounded-lg border bg-muted p-3 text-sm">
          Amount: {billingCycle === "yearly" ? selectedPlan?.yearlyPrice : selectedPlan?.monthlyPrice}{" "}
          {billingCycle === "yearly" ? selectedPlan?.yearlyPeriod : selectedPlan?.monthlyPeriod}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={onConfirm}>Confirm & Activate</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
