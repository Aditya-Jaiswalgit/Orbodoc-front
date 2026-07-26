import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Printer, Download, X } from "lucide-react";
import { MedicineBill } from "@/types/medicine-bill";
import { MedicineBillPrint } from "./MedicineBillPrint";
import { useState } from "react";

interface ViewBillDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bill: MedicineBill | null;
  onPrint?: (billId: string | number) => void;
  onDownload?: (billId: string | number) => void;
}

export function ViewBillDialog({
  open,
  onOpenChange,
  bill,
  onPrint,
  onDownload,
}: ViewBillDialogProps) {
  const [showPrint, setShowPrint] = useState(false);

  if (!bill) return null;

  if (showPrint) {
    return (
      <Dialog open={true} onOpenChange={() => setShowPrint(false)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Print Bill - {bill.bill_number}</DialogTitle>
          </DialogHeader>
          <MedicineBillPrint bill={bill} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPrint(false)}>
              Close Preview
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Bill Preview - {bill.bill_number}</DialogTitle>
        </DialogHeader>

        {/* Bill Preview */}
        <div className="bg-white rounded-lg border">
          <MedicineBillPrint bill={bill} />
        </div>

        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            <X className="w-4 h-4 mr-2" />
            Close
          </Button>
          <Button variant="outline" onClick={() => setShowPrint(true)}>
            <Printer className="w-4 h-4 mr-2" />
            Print
          </Button>
          {onDownload && (
            <Button onClick={() => onDownload(bill.id)}>
              <Download className="w-4 h-4 mr-2" />
              Download PDF
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
