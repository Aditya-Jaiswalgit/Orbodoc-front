import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Calendar,
  Edit,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  User,
  WalletCards,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface PatientForDialog {
  id: string;
  firstName: string;
  patientCode: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  bloodGroup: string;
  address: string;
  city?: string;
  emergencyContact: string;
  state?: string;
  status: "Active" | "Inactive";
  registrationDate: string;
  lastVisit: string;
  totalVisits: number;
}

interface PatientDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient: PatientForDialog | null;
  onEdit: (patient: PatientForDialog) => void;
  loading?: boolean;
  billingSummary?: {
    treatment_bills_count?: number;
    treatment_total_amount?: number;
    treatment_paid?: number;
    treatment_due?: number;
    medicine_bills_count?: number;
    medicine_total_amount?: number;
    medicine_paid?: number;
    medicine_due?: number;
    grand_total_amount?: number;
    total_bills?: number;
    total_paid?: number;
    total_due?: number;
  } | null;
}

export function PatientDetailsDialog({
  open,
  onOpenChange,
  patient,
  onEdit,
  loading = false,
  billingSummary,
}: PatientDetailsDialogProps) {
  if (!patient && !loading) return null;

  const personalFields: DetailField[] = [
    { label: "Full Name", value: patient?.firstName },
    { label: "Date of Birth", value: formatPatientDate(patient?.dateOfBirth) },
    { label: "Blood Group", value: patient?.bloodGroup },
  ];
  const contactFields: DetailField[] = [
    { label: "Phone", value: patient?.phone, icon: <Phone className="h-3.5 w-3.5" /> },
    { label: "Email", value: patient?.email, icon: <Mail className="h-3.5 w-3.5" /> },
    { label: "Address", value: patient?.address, icon: <MapPin className="h-3.5 w-3.5" /> },
    { label: "City", value: patient?.city, icon: <MapPin className="h-3.5 w-3.5" /> },
    { label: "State", value: patient?.state, icon: <MapPin className="h-3.5 w-3.5" /> },
  ];
  const visitFields: DetailField[] = [
    { label: "Registration Date", value: patient?.registrationDate },
    { label: "Last Visit", value: patient?.lastVisit },
    { label: "Total Visits", value: patient?.totalVisits },
  ];
  const emergencyFields: DetailField[] = [
    { label: "Contact", value: patient?.emergencyContact, icon: <Phone className="h-3.5 w-3.5" /> },
  ];
  const billingFields: DetailField[] = billingSummary
    ? [
        { label: "Treatment Bill", value: formatMoney(billingSummary.treatment_total_amount) },
        { label: "Medicine Bill", value: formatMoney(billingSummary.medicine_total_amount) },
        { label: "Grand Total", value: formatMoney(billingSummary.grand_total_amount), emphasize: true },
        { label: "Treatment Due", value: formatMoney(billingSummary.treatment_due) },
        { label: "Medicine Due", value: formatMoney(billingSummary.medicine_due) },
        { label: "Total Due", value: formatMoney(billingSummary.total_due), emphasize: true },
      ]
    : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] max-w-5xl flex-col gap-0 overflow-hidden border-primary/10 bg-background/95 p-0 shadow-2xl backdrop-blur-xl">
        <DialogHeader className="shrink-0 border-b border-primary/10 bg-gradient-to-br from-primary/15 via-primary/[0.06] to-transparent px-4 py-5 text-left sm:px-6">
          <div className="flex flex-col gap-4 pr-8 sm:flex-row sm:items-center sm:justify-between">
            <DialogTitle className="flex min-w-0 items-center gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 shadow-sm ring-1 ring-primary/15">
                <span className="text-xl font-bold text-primary">
                  {loading ? "--" : patient?.firstName?.trim().charAt(0).toUpperCase() || "P"}
                </span>
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-xl font-bold tracking-tight sm:text-2xl">
                  {loading ? "Loading patient..." : patient?.firstName}
                </h2>
                {hasData(patient?.patientCode) ? (
                  <p className="mt-0.5 text-sm font-medium text-muted-foreground">
                    {patient?.patientCode}
                  </p>
                ) : null}
              </div>
            </DialogTitle>
            <div className="flex items-center gap-2 sm:shrink-0">
              {!loading && hasData(patient?.status) ? (
                <Badge
                  className={cn(
                    "rounded-full px-3 py-1 shadow-sm",
                    patient?.status === "Active"
                      ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-100",
                  )}
                >
                  {patient?.status}
                </Badge>
              ) : null}
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl bg-background/80 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
                disabled={loading || !patient}
                onClick={() => patient && onEdit(patient)}
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit Information
              </Button>
            </div>
          </div>
          <DialogDescription className="sr-only">
            Patient profile, contact, visit and billing information.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-4 [scrollbar-width:thin] sm:p-6">
          {loading ? (
            <PatientDetailsSkeleton />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <DetailSection title="Personal Details" icon={<User className="h-4 w-4" />} fields={personalFields} delay={0} />
              <DetailSection title="Contact Information" icon={<Phone className="h-4 w-4" />} fields={contactFields} delay={70} />
              <DetailSection title="Visit Information" icon={<Calendar className="h-4 w-4" />} fields={visitFields} delay={140} />
              <DetailSection title="Emergency Contact" icon={<ShieldAlert className="h-4 w-4" />} fields={emergencyFields} delay={210} />
              <DetailSection
                title="Billing Summary"
                icon={<WalletCards className="h-4 w-4" />}
                fields={billingFields}
                delay={280}
                className="md:col-span-2"
                fieldGridClassName="sm:grid-cols-2"
              />
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

type DetailField = {
  label: string;
  value?: string | number | null;
  icon?: React.ReactNode;
  emphasize?: boolean;
};

function hasData(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized !== "" && normalized !== "-" && normalized !== "—" && normalized !== "null" && normalized !== "undefined";
  }
  return true;
}

function formatPatientDate(value?: string | null) {
  if (!hasData(value)) return null;
  const date = new Date(value as string);
  return Number.isNaN(date.getTime()) ? value : format(date, "PPP");
}

function formatMoney(value?: number | null) {
  if (value === null || value === undefined) return null;
  const amount = Number(value);
  return !Number.isFinite(amount) || amount === 0 ? null : `₹${amount.toFixed(2)}`;
}

function DetailSection({
  title,
  icon,
  fields,
  delay,
  className,
  fieldGridClassName,
}: {
  title: string;
  icon: React.ReactNode;
  fields: DetailField[];
  delay: number;
  className?: string;
  fieldGridClassName?: string;
}) {
  const visibleFields = fields.filter((field) => hasData(field.value));
  if (visibleFields.length === 0) return null;

  return (
    <Card
      className={cn(
        "group animate-in fade-in slide-in-from-bottom-3 overflow-hidden border-border/60 bg-card/80 shadow-sm duration-500 hover:-translate-y-0.5 hover:border-primary/20 hover:shadow-lg",
        className,
      )}
      style={{ animationDelay: `${delay}ms`, animationFillMode: "both" }}
    >
      <CardHeader className="border-b border-border/50 bg-gradient-to-r from-primary/[0.07] to-transparent px-4 py-3.5">
        <CardTitle className="flex items-center gap-2.5 text-sm font-bold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110">
            {icon}
          </span>
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className={cn("grid gap-2 p-4", fieldGridClassName)}>
        {visibleFields.map((field) => <InfoRow key={field.label} {...field} />)}
      </CardContent>
    </Card>
  );
}

function PatientDetailsSkeleton() {
  return (
    <div className="grid animate-pulse grid-cols-1 gap-4 md:grid-cols-2">
      {[0, 1, 2, 3].map((item) => (
        <div key={item} className="h-44 rounded-2xl border bg-muted/40" />
      ))}
    </div>
  );
}

function InfoRow({ label, value, icon, emphasize }: DetailField) {
  if (!hasData(value)) return null;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] items-center gap-3 rounded-xl bg-muted/30 px-3 py-2.5 transition-colors hover:bg-primary/[0.06]">
      <span className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
        {icon ? <span className="shrink-0 text-primary/70">{icon}</span> : null}
        <span className="truncate">{label}</span>
      </span>
      <span className={cn("break-words text-right text-sm font-semibold", emphasize && "text-primary")}>
        {value}
      </span>
    </div>
  );
}
