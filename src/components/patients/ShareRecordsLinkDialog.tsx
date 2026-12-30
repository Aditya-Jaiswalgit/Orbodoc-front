import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  FileText,
  Link2,
  Loader2,
  Mail,
  MessageCircle,
  Pill,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { referralService } from "@/services/api/referralService";

interface ShareRecordsLinkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientId?: number | string | null;
  patientName?: string;
}

export function ShareRecordsLinkDialog({
  open,
  onOpenChange,
  patientId,
  patientName,
}: ShareRecordsLinkDialogProps) {
  const [sharePatientDetails, setSharePatientDetails] = useState(true);
  const [shareMedicalHistory, setShareMedicalHistory] = useState(true);
  const [sharePrescriptions, setSharePrescriptions] = useState(true);
  const [expiresIn, setExpiresIn] = useState<"24h" | "7d" | "30d">("7d");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [generated, setGenerated] = useState<{
    share_url: string;
    expires_in: string;
    expires_at: string;
    wa_link: string;
    email_sent: boolean;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setSharePatientDetails(true);
    setShareMedicalHistory(true);
    setSharePrescriptions(true);
    setExpiresIn("7d");
    setRecipientEmail("");
    setGenerated(null);
    setCopied(false);
  }, [open]);

  const handleGenerate = async () => {
    if (!sharePatientDetails && !shareMedicalHistory && !sharePrescriptions) {
      toast.error("Select at least one record type to share.");
      return;
    }

    try {
      setLoading(true);
      const result = await referralService.createShareLink({
        patient_id: patientId ? Number(patientId) : undefined,
        share_patient_details: sharePatientDetails,
        share_medical_history: shareMedicalHistory,
        share_prescriptions: sharePrescriptions,
        expires_in: expiresIn,
        recipient_email: recipientEmail.trim() || undefined,
      });
      setGenerated(result);
      toast.success(
        result.email_sent
          ? "Secure link generated and emailed!"
          : "Secure share link generated!",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate share link");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!generated?.share_url) return;
    try {
      await navigator.clipboard.writeText(generated.share_url);
      setCopied(true);
      toast.success("Link copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy automatically. Please copy the link manually.");
    }
  };

  const shareOptions = [
    {
      id: "details",
      label: "Patient Details",
      desc: "Name, blood group, allergies",
      icon: UserRound,
      checked: sharePatientDetails,
      onToggle: setSharePatientDetails,
    },
    {
      id: "history",
      label: "Medical History",
      desc: "Visits & lab reports",
      icon: FileText,
      checked: shareMedicalHistory,
      onToggle: setShareMedicalHistory,
    },
    {
      id: "rx",
      label: "Prescriptions",
      desc: "Medicines & advice",
      icon: Pill,
      checked: sharePrescriptions,
      onToggle: setSharePrescriptions,
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] w-[calc(100vw-1.25rem)] max-w-xl flex-col gap-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-0 shadow-2xl [&>button]:right-4 [&>button]:top-4 [&>button]:z-20 [&>button]:flex [&>button]:h-8 [&>button]:w-8 [&>button]:items-center [&>button]:justify-center [&>button]:rounded-full [&>button]:bg-white/10 [&>button]:p-0 [&>button]:text-white [&>button]:opacity-100 [&>button]:ring-1 [&>button]:ring-white/20 hover:[&>button]:bg-white/20">
        <DialogHeader className="shrink-0 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 px-6 py-5 pr-14 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-500 text-slate-950 shadow-lg">
              <Link2 className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-white">
                Share via Secure Link
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-300">
                {patientName ? `${patientName} · ` : ""}Share read-only records with any doctor (WhatsApp, Email or Link)
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold text-slate-700">Records to Include</p>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {shareOptions.map((opt) => {
                const Icon = opt.icon;
                return (
                  <label
                    key={opt.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-2 rounded-xl border p-2.5 transition-all",
                      opt.checked
                        ? "border-teal-300 bg-teal-50/60"
                        : "border-slate-200 bg-slate-50/50",
                    )}
                  >
                    <Checkbox
                      checked={opt.checked}
                      onCheckedChange={(v) => opt.onToggle(Boolean(v))}
                      className="mt-0.5 data-[state=checked]:border-teal-600 data-[state=checked]:bg-teal-600"
                    />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 text-xs font-semibold text-slate-800">
                        <Icon className="h-3.5 w-3.5 text-teal-600" />
                        {opt.label}
                      </p>
                      <p className="text-[10px] text-slate-500">{opt.desc}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Link Expiry</Label>
              <Select value={expiresIn} onValueChange={(v) => setExpiresIn(v as "24h" | "7d" | "30d")}>
                <SelectTrigger className="h-10 rounded-xl border-slate-200 bg-slate-50/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="24h">24 Hours</SelectItem>
                  <SelectItem value="7d">7 Days</SelectItem>
                  <SelectItem value="30d">30 Days</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="flex items-center gap-1 text-xs font-semibold text-slate-700">
                <Mail className="h-3.5 w-3.5 text-teal-600" />
                Doctor Email <span className="font-normal text-slate-400">(Optional)</span>
              </Label>
              <Input
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="doctor@example.com"
                className="h-10 rounded-xl border-slate-200 bg-slate-50/60"
              />
            </div>
          </div>

          {generated ? (
            <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Read-only link ready · expires in {generated.expires_in}
              </div>
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={generated.share_url}
                  className="h-9 rounded-lg border-emerald-200 bg-white text-xs"
                />
                <Button
                  type="button"
                  permissionIgnore
                  variant="outline"
                  size="sm"
                  onClick={() => void handleCopy()}
                  className="h-9 shrink-0 gap-1.5 rounded-lg border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-100"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
              <Button
                type="button"
                permissionIgnore
                onClick={() => window.open(generated.wa_link, "_blank", "noopener,noreferrer")}
                className="h-9 w-full gap-2 rounded-xl bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                Share on WhatsApp
              </Button>
            </div>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-slate-200 bg-white px-5 py-3.5">
          <Button
            type="button"
            permissionIgnore
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-10 rounded-xl border-slate-200 px-4"
          >
            Close
          </Button>
          <Button
            type="button"
            permissionIgnore
            disabled={loading}
            onClick={() => void handleGenerate()}
            className="h-10 gap-2 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 px-5 font-semibold text-white shadow-md shadow-teal-600/20 hover:from-teal-700 hover:to-emerald-700"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
            {generated ? "Generate New Link" : "Generate Share Link"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
