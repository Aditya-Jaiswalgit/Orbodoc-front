import {
  Download,
  Edit,
  Loader2,
  MessageCircle,
  FileText,
  Printer,
  Share2,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { PrescriptionDetail } from "@/features/doctor/types/prescription";
import { InlineLoadingState } from "@/components/loading/BrandedLoaders";
import { ReferPatientDialog } from "@/components/patients/ReferPatientDialog";
import { useState } from "react";

type PrescriptionDetailsCardProps = {
  detailLoading: boolean;
  onDeleteRequest: (itemId: string) => void;
  onDownloadPDF: () => void;
  onEdit: () => void;
  onPrint: () => void;
  onShare: () => void;
  pdfLoading: boolean;
  printLoading: boolean;
  recipientPhone: string;
  recipientPhoneError: string;
  selectedPrescription: PrescriptionDetail | null;
  selectedPrescriptionId: string;
  setRecipientPhone: (value: string) => void;
  setWhatsAppMessage: (value: string) => void;
  whatsAppMessage: string;
  whatsappLoading: boolean;
};

export function PrescriptionDetailsCard({
  detailLoading,
  onDeleteRequest,
  onDownloadPDF,
  onEdit,
  onPrint,
  onShare,
  pdfLoading,
  printLoading,
  recipientPhone,
  recipientPhoneError,
  selectedPrescription,
  selectedPrescriptionId,
  setRecipientPhone,
  setWhatsAppMessage,
  whatsAppMessage,
  whatsappLoading,
}: PrescriptionDetailsCardProps) {
  const [referOpen, setReferOpen] = useState(false);
  return (
    <>
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg">Prescription Details</CardTitle>
        <div className="flex items-center gap-2">
          {selectedPrescriptionId && (
            <>
              <Button variant="outline" size="sm" onClick={onEdit}>
                <Edit className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={onDownloadPDF} disabled={pdfLoading}>
                {pdfLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              </Button>
              <Button variant="outline" size="sm" onClick={onPrint} disabled={printLoading}>
                {printLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />}
              </Button>
            </>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {detailLoading ? (
          <InlineLoadingState
            icon={<FileText className="h-4 w-4 text-primary" />}
            label="Loading details..."
          />
        ) : !selectedPrescription ? (
          <p className="text-sm text-muted-foreground">
            Select a prescription from history to see details and share on WhatsApp.
          </p>
        ) : (
          <>
            <Badge variant="secondary">{selectedPrescription.status}</Badge>

            <div className="space-y-2 rounded-md border p-3 text-sm">
              {selectedPrescription.symptoms && (
                <p>
                  <span className="font-semibold">Symptoms:</span> {selectedPrescription.symptoms}
                </p>
              )}
              {selectedPrescription.diagnosis && (
                <p>
                  <span className="font-semibold">Diagnosis:</span> {selectedPrescription.diagnosis}
                </p>
              )}
              {selectedPrescription.overall_prescription && (
                <p>
                  <span className="font-semibold">Plan:</span> {selectedPrescription.overall_prescription}
                </p>
              )}
              {selectedPrescription.advice && (
                <p>
                  <span className="font-semibold">Advice:</span> {selectedPrescription.advice}
                </p>
              )}
              {selectedPrescription.follow_up_date && (
                <p>
                  <span className="font-semibold">Follow-up:</span> {selectedPrescription.follow_up_date}
                </p>
              )}
            </div>

            {!!selectedPrescription.items?.length && (
              <div className="space-y-2">
                <p className="text-sm font-semibold">Medicines</p>
                <div className="overflow-x-auto rounded-md border">
                  <div className="text-sm">
                    {selectedPrescription.items?.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-start justify-between border-b p-2 last:border-b-0"
                      >
                        <div className="flex-1">
                          <p className="font-medium">{item.medicine_name}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.dosage} | {item.frequency} | {item.duration}
                          </p>
                          {item.instruction && (
                            <p className="text-xs text-muted-foreground">{item.instruction}</p>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => onDeleteRequest(String(item.id))}
                        >
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2 border-t pt-4">
              <Label className="text-sm">Recipient Phone</Label>
              <Input
                id="prescription-recipient-phone"
                type="tel"
                placeholder="Enter 10-digit mobile number"
                value={recipientPhone}
                aria-invalid={Boolean(recipientPhoneError)}
                onChange={(event) => setRecipientPhone(event.target.value)}
              />
              {recipientPhoneError ? (
                <p className="text-sm text-destructive">
                  {recipientPhoneError}
                </p>
              ) : null}
              <Textarea
                rows={2}
                placeholder="Optional WhatsApp custom message"
                value={whatsAppMessage}
                onChange={(event) => setWhatsAppMessage(event.target.value)}
              />
              <Button
                onClick={onShare}
                disabled={!selectedPrescriptionId || whatsappLoading}
                className="w-full gap-2"
              >
                {whatsappLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <MessageCircle className="h-4 w-4" />
                )}
                Send on WhatsApp
              </Button>
              {selectedPrescription?.patient_id ? (
                <Button
                  type="button"
                  permissionIgnore
                  variant="outline"
                  onClick={() => setReferOpen(true)}
                  className="w-full gap-2 border-teal-200 bg-teal-50/60 text-teal-700 hover:bg-teal-100"
                >
                  <Share2 className="h-4 w-4" />
                  Refer Patient with Rx #{selectedPrescription.id}
                </Button>
              ) : null}
            </div>
          </>
        )}
      </CardContent>
    </Card>
    <ReferPatientDialog
      open={referOpen}
      onOpenChange={setReferOpen}
      patient={
        selectedPrescription?.patient_id
          ? {
              id: selectedPrescription.patient_id,
              name: selectedPrescription.patient_name,
              appointmentId: selectedPrescription.appointment_id || null,
              prescriptionId: selectedPrescription.id,
            }
          : null
      }
    />
    </>
  );
}
