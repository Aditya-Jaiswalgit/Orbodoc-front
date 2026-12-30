import { useState } from "react";
import { format } from "date-fns";
import { DoctorAppointmentCalendar } from "@/components/appointments/DoctorAppointmentCalendar";
import { Button } from "@/components/ui/button";
import { RefreshButton } from "@/components/common/RefreshButton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  ColumnMenuContent,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Columns3,
  Download,
  FileText,
  FileUp,
  FilterX,
  LayoutGrid,
  List,
  Mail,
  MessageCircle,
  MoreVertical,
  Printer,
  Receipt,
  Share2,
  Stethoscope,
  Ticket,
  User,
  Video,
  X,
} from "lucide-react";
import { API_ROOT } from "@/config/api";
import { PAGINATION_VISIBILITY_THRESHOLD } from "@/config/pagination";
import { columnDefinitions } from "./constants";
import { cleanDisplayName, formatDisplayDate } from "./utils";

const getConsultationModeUi = (value?: string | null) => {
  const normalized = String(value || "in_person").trim().toLowerCase();
  if (normalized === "video") {
    return {
      label: "Video Call",
      icon: Video,
      className:
        "border border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-300",
    };
  }

  return {
    label: "In Person",
    icon: Building2,
    className:
      "border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  };
};

const getStatusUi = (value?: string | null) => {
  const normalized = String(value || "").trim().toLowerCase();

  if (normalized === "complete" || normalized === "completed") {
    return "border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300";
  }

  if (normalized === "pending") {
    return "border border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300";
  }

  if (
    normalized === "cancel" ||
    normalized === "cancelled" ||
    normalized === "canceled"
  ) {
    return "border border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300";
  }

  return "border border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300";
};

const getDoctorScopeLabel = (value?: string | null, clinicName?: string | null) => {
  const normalized = String(value || "").trim().toLowerCase();
  return normalized === "independent_doctor"
    ? "Independent Doctor"
    : String(clinicName || "").trim() || "Clinic Doctor";
};

export function AppointmentsSection(props: any) {
  const {
    appointmentAccess,
    prescriptionAccess,
    documentAccess,
    referralAccess,
    clinicOptions,
    appointmentClinicFilter,
    setAppointmentClinicFilter,
    selectedClinicId,
    setSelectedClinicId,
    currentRole,
    fetchAppointments,
    appointmentsLoading,
    visibleColumns,
    toggleColumnVisibility,
    appointmentSearch,
    setAppointmentSearch,
    appointmentStatusFilter,
    setAppointmentStatusFilter,
    appointmentDoctorFilter,
    setAppointmentDoctorFilter,
    doctors,
    appointmentFilterDate,
    appointmentDateRangeLabel,
    setAppointmentFilterDate,
    appointments,
    prescriptionByAppointment,
    canManageAppointmentActions,
    markAppointmentCompleted,
    cancelAppointment,
    openAddPrescription,
    openAppointmentCall,
    fetchPrescriptionByAppointment,
    printPrescription,
    downloadPrescriptionPDF,
    sharePrescriptionOnWhatsApp,
    sharePrescriptionByEmail,
    openReferWithPrescription,
    openAttachDocument,
    openViewDocuments,
    openReschedule,
    handleCheckIn,
    opdQueueAccess,
    openConsultation,
    opdConsultationAccess,
    pagination,
    pageSize,
    handlePageSizeChange,
    handlePageChange,
    totalPages,
    startItem,
    endItem,
  } = props;

  const canAttachDocument =
    typeof openAttachDocument === "function" &&
    (currentRole === "patient" || Boolean(documentAccess?.canAdd));
  const canViewDocuments =
    typeof openViewDocuments === "function" &&
    (currentRole === "patient" || Boolean(documentAccess?.canView));
  const canReferPrescription =
    typeof openReferWithPrescription === "function" &&
    currentRole !== "patient" &&
    Boolean(referralAccess?.canAdd);
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");

  return (
    <>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
            <CalendarDays className="h-6 w-6" />
            Appointments
          </h1>
          <p className="text-muted-foreground">
            Book, search patients, and view all appointments in one page
          </p>
        </div>
        {clinicOptions.length > 0 ? (
          <Select
            value={appointmentClinicFilter}
            onValueChange={setAppointmentClinicFilter}
          >
            <SelectTrigger className="clinic-select-trigger">
              <SelectValue placeholder="Filter clinic" />
            </SelectTrigger>
            <SelectContent>
              {clinicOptions.length > 1 ? (
                <SelectItem value="all">All Clinics</SelectItem>
              ) : null}
              {clinicOptions.map((clinic: any) => (
                <SelectItem key={clinic.id} value={clinic.id}>
                  {clinic.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="text-lg">All Appointments</CardTitle>
              <CardDescription>
                Book and track appointments in one page
              </CardDescription>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-start">
              <div className="inline-flex h-10 items-center rounded-lg border bg-muted/40 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={`inline-flex h-full items-center gap-1.5 rounded-md px-3 text-xs font-medium transition ${
                    viewMode === "list"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                  List
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("calendar")}
                  className={`inline-flex h-full items-center gap-1.5 rounded-md px-3 text-xs font-medium transition ${
                    viewMode === "calendar"
                      ? "bg-background text-teal-700 shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Calendar
                </button>
              </div>
              <RefreshButton onRefresh={fetchAppointments} loading={appointmentsLoading} />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-2">
                    <Columns3 className="h-4 w-4" />
                    Columns
                  </Button>
                </DropdownMenuTrigger>
                <ColumnMenuContent>
                  <DropdownMenuLabel>Show / Hide Columns</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {columnDefinitions
                    .filter(
                      (col) =>
                        currentRole !== "patient" || col.key !== "actions",
                    )
                    .map((col) => (
                    <DropdownMenuCheckboxItem
                      key={col.key}
                      checked={visibleColumns.has(col.key)}
                      onCheckedChange={() => toggleColumnVisibility(col.key)}
                    >
                      {col.label}
                    </DropdownMenuCheckboxItem>
                    ))}
                </ColumnMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Input
                placeholder="Search by patient name, patient phone, doctor name"
                value={appointmentSearch}
                onChange={(e) => setAppointmentSearch(e.target.value)}
                className={appointmentSearch ? "pr-10" : ""}
              />
              {appointmentSearch ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  onClick={() => setAppointmentSearch("")}
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>

            <div className="md:col-span-2">
              <Select
                value={appointmentStatusFilter}
                onValueChange={setAppointmentStatusFilter}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="complete">Completed</SelectItem>
                  <SelectItem value="cancel">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="md:col-span-3">
              <Select
                value={appointmentDoctorFilter}
                onValueChange={setAppointmentDoctorFilter}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Filter by doctor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Doctors</SelectItem>
                  {doctors.map((doctor: any) => (
                    <SelectItem key={String(doctor.id)} value={String(doctor.id)}>
                      {cleanDisplayName(doctor.full_name) || "Doctor"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="md:col-span-3">
              <div className="flex gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1 justify-start text-left font-normal"
                    >
                      <CalendarDays className="mr-2 h-4 w-4 shrink-0" />
                      <span className="truncate">
                        {appointmentFilterDate
                          ? format(appointmentFilterDate, "dd MMM yyyy")
                          : appointmentDateRangeLabel || "Filter by date"}
                      </span>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={appointmentFilterDate}
                      onSelect={setAppointmentFilterDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                {appointmentFilterDate || appointmentDateRangeLabel ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setAppointmentFilterDate(undefined)}
                    aria-label="Clear date filter"
                    className="shrink-0"
                  >
                    <FilterX className="h-4 w-4" />
                  </Button>
                ) : null}
              </div>
            </div>
          </div>

          {viewMode === "calendar" ? (
            <DoctorAppointmentCalendar
              appointments={appointments}
              doctors={doctors}
              canCheckIn={currentRole !== "patient" && Boolean(opdQueueAccess?.canAdd)}
              canReschedule={currentRole !== "patient" && Boolean(appointmentAccess?.canEdit)}
              canConsult={currentRole !== "patient" && Boolean(opdConsultationAccess?.canView)}
              canPrescribe={currentRole !== "patient" && Boolean(prescriptionAccess?.canAdd)}
              onCheckIn={handleCheckIn}
              onReschedule={openReschedule}
              onOpenConsultation={openConsultation}
              onOpenPrescription={(appt) => {
                const existing = prescriptionByAppointment[String(appt.id)];
                if (existing) fetchPrescriptionByAppointment(String(appt.id));
                else openAddPrescription(String(appt.id));
              }}
            />
          ) : (
          <div className="overflow-x-auto rounded-md border">
            <Table className="min-w-[900px]">
              <TableHeader>
                <TableRow className="border-b bg-muted/30 hover:bg-muted/30">
                  {visibleColumns.has("patient_name") ? (
                    <TableHead className="h-12 font-semibold text-foreground">
                      Patient Name
                    </TableHead>
                  ) : null}
                  {visibleColumns.has("patient_phone") ? (
                    <TableHead className="h-12 font-semibold text-foreground">
                      Phone No
                    </TableHead>
                  ) : null}
                  {visibleColumns.has("patient_code") ? (
                    <TableHead className="h-12 font-semibold text-foreground">
                      Patient Code
                    </TableHead>
                  ) : null}
                  {visibleColumns.has("appointment_date") ? (
                    <TableHead className="h-12 font-semibold text-foreground">
                      Date
                    </TableHead>
                  ) : null}
                  {visibleColumns.has("appointment_time") ? (
                    <TableHead className="h-12 font-semibold text-foreground">
                      Time
                    </TableHead>
                  ) : null}
                  {visibleColumns.has("consultation_mode") ? (
                    <TableHead className="h-12 font-semibold text-foreground">
                      Consultation Mode
                    </TableHead>
                  ) : null}
                  {visibleColumns.has("doctor_name") ? (
                    <TableHead className="h-12 font-semibold text-foreground">
                      Doctor Name
                    </TableHead>
                  ) : null}
                  {visibleColumns.has("clinic_name") ? (
                    <TableHead className="h-12 font-semibold text-foreground">
                      Clinic
                    </TableHead>
                  ) : null}
                  {visibleColumns.has("specialization") ? (
                    <TableHead className="h-12 font-semibold text-foreground">
                      Specialization
                    </TableHead>
                  ) : null}
                  {visibleColumns.has("status") ? (
                    <TableHead className="h-12 font-semibold text-foreground">
                      Status
                    </TableHead>
                  ) : null}
                  {visibleColumns.has("reason") ? (
                    <TableHead className="h-12 font-semibold text-foreground">
                      Reason
                    </TableHead>
                  ) : null}
                  {visibleColumns.has("notes") ? (
                    <TableHead className="h-12 font-semibold text-foreground">
                      Notes
                    </TableHead>
                  ) : null}
                  {visibleColumns.has("duration") ? (
                    <TableHead className="h-12 font-semibold text-foreground">
                      Duration
                    </TableHead>
                  ) : null}
                  {currentRole !== "patient" && visibleColumns.has("actions") ? (
                    <TableHead className="h-12 font-semibold text-foreground">
                      Action
                    </TableHead>
                  ) : null}
                  {visibleColumns.has("share") ? (
                    <TableHead className="h-12 font-semibold text-foreground">
                      Share
                    </TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>

              <TableBody>
                {appointments.map((item: any) => {
                  const prescriptionId = prescriptionByAppointment[item.id];
                  const hasPrescription = Boolean(prescriptionId);
                  const consultationModeUi = getConsultationModeUi(
                    item.consultation_mode,
                  );
                  const ConsultationModeIcon = consultationModeUi.icon;
                  const normalizedStatus = String(item.status || "")
                    .trim()
                    .toLowerCase();
                  const isCancelledAppointment =
                    normalizedStatus === "cancel" ||
                    normalizedStatus === "cancelled" ||
                    normalizedStatus === "canceled";
                  const isCompletedAppointment =
                    normalizedStatus === "complete" ||
                    normalizedStatus === "completed";
                  return (
                    <TableRow
                      key={item.id}
                      className="transition-colors hover:bg-muted/20"
                    >
                      {visibleColumns.has("patient_name") ? (
                        <TableCell>
                          <div className="flex items-center gap-2.5 font-medium text-foreground">
                            {item.patient_photo_url ? (
                              <img
                                src={
                                  item.patient_photo_url.startsWith("http")
                                    ? item.patient_photo_url
                                    : `${API_ROOT}/${item.patient_photo_url.replace(/^\//, "")}`
                                }
                                alt={item.patient_name || "Patient"}
                                className="h-8 w-8 shrink-0 rounded-full object-cover border"
                              />
                            ) : (
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                                <User className="h-4 w-4" />
                              </div>
                            )}
                            <span>
                              {cleanDisplayName(item.patient_name) || "-"}
                              {opdQueueAccess?.canView && item.token_label ? (
                                <span className="ml-2 inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                  {item.token_label}
                                </span>
                              ) : null}
                            </span>
                          </div>
                        </TableCell>
                      ) : null}
                      {visibleColumns.has("patient_phone") ? (
                        <TableCell className="text-muted-foreground">
                          {item.patient_phone || "-"}
                        </TableCell>
                      ) : null}
                      {visibleColumns.has("patient_code") ? (
                        <TableCell className="text-muted-foreground">
                          {item.patient_code || "-"}
                        </TableCell>
                      ) : null}
                      {visibleColumns.has("appointment_date") ? (
                        <TableCell>
                          {formatDisplayDate(item.appointment_date)}
                        </TableCell>
                      ) : null}
                      {visibleColumns.has("appointment_time") ? (
                        <TableCell>{item.appointment_time || "-"}</TableCell>
                      ) : null}
                      {visibleColumns.has("consultation_mode") ? (
                        <TableCell>
                          <span
                            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${consultationModeUi.className}`}
                          >
                            <ConsultationModeIcon className="h-3.5 w-3.5" />
                            {consultationModeUi.label}
                          </span>
                        </TableCell>
                      ) : null}
                      {visibleColumns.has("doctor_name") ? (
                        <TableCell>
                          <div className="font-medium text-foreground">
                            {cleanDisplayName(item.doctor_name) || "-"}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {getDoctorScopeLabel(
                              item.doctor_type,
                              item.clinic_name,
                            )}
                          </div>
                        </TableCell>
                      ) : null}
                      {visibleColumns.has("clinic_name") ? (
                        <TableCell className="text-muted-foreground">
                          {item.clinic_name || "-"}
                        </TableCell>
                      ) : null}
                      {visibleColumns.has("specialization") ? (
                        <TableCell className="text-muted-foreground">
                          {item.specialization || "-"}
                        </TableCell>
                      ) : null}
                      {visibleColumns.has("status") ? (
                        <TableCell className="capitalize">
                          <span
                            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${getStatusUi(item.status)}`}
                          >
                            {item.status || "-"}
                          </span>
                        </TableCell>
                      ) : null}
                      {visibleColumns.has("reason") ? (
                        <TableCell className="max-w-[240px]">
                          <span className="line-clamp-2 text-foreground/90">
                            {item.reason || "-"}
                          </span>
                        </TableCell>
                      ) : null}
                      {visibleColumns.has("notes") ? (
                        <TableCell className="max-w-[240px]">
                          <span className="line-clamp-2 text-foreground/90" title={item.notes || undefined}>
                            {item.notes || "-"}
                          </span>
                        </TableCell>
                      ) : null}
                      {visibleColumns.has("duration") ? (
                        <TableCell>{item.duration_minutes || "30"} min</TableCell>
                      ) : null}
                      {currentRole !== "patient" &&
                      visibleColumns.has("actions") &&
                      canManageAppointmentActions ? (
                        <TableCell>
                          {!isCancelledAppointment ? (
                            <div className="flex items-center justify-end">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {appointmentAccess.canEdit &&
                                !isCancelledAppointment &&
                                !isCompletedAppointment ? (
                                  <DropdownMenuItem
                                    onClick={() => markAppointmentCompleted(item)}
                                  >
                                    Mark Completed
                                  </DropdownMenuItem>
                                ) : null}
                                {!isCancelledAppointment &&
                                !isCompletedAppointment &&
                                currentRole !== "patient" &&
                                opdQueueAccess?.canAdd &&
                                typeof handleCheckIn === "function" &&
                                !item.token_label ? (
                                  <DropdownMenuItem
                                    onClick={() => handleCheckIn(item)}
                                  >
                                    <Ticket className="mr-2 h-4 w-4 text-sky-600" />
                                    Check In (Token)
                                  </DropdownMenuItem>
                                ) : null}
                                {!isCancelledAppointment &&
                                currentRole !== "patient" &&
                                opdConsultationAccess?.canView &&
                                typeof openConsultation === "function" ? (
                                  <DropdownMenuItem
                                    onClick={() => openConsultation(item)}
                                  >
                                    <Stethoscope className="mr-2 h-4 w-4 text-teal-600" />
                                    {isCompletedAppointment
                                      ? "View Consultation & Vitals"
                                      : "Consultation / Vitals"}
                                  </DropdownMenuItem>
                                ) : null}
                                {!isCancelledAppointment &&
                                !isCompletedAppointment &&
                                appointmentAccess.canEdit &&
                                typeof openReschedule === "function" ? (
                                  <DropdownMenuItem
                                    onClick={() => openReschedule(item)}
                                  >
                                    <CalendarDays className="mr-2 h-4 w-4 text-teal-600" />
                                    Reschedule
                                  </DropdownMenuItem>
                                ) : null}
                                {appointmentAccess.canDelete &&
                                !isCancelledAppointment &&
                                !isCompletedAppointment ? (
                                  <DropdownMenuItem
                                    onClick={() => cancelAppointment(item.id)}
                                  >
                                    Cancel Appointment
                                  </DropdownMenuItem>
                                ) : null}
                                {item.consultation_mode === "video" &&
                                !isCancelledAppointment ? (
                                  <DropdownMenuItem
                                    onClick={() => openAppointmentCall(item)}
                                  >
                                    <Video className="mr-2 h-4 w-4" />
                                    Call
                                  </DropdownMenuItem>
                                ) : null}
                                {canAttachDocument ? (
                                  <DropdownMenuItem
                                    onClick={() => openAttachDocument(item)}
                                  >
                                    <FileUp className="mr-2 h-4 w-4 text-amber-600" />
                                    Attach Document / Paper Rx
                                  </DropdownMenuItem>
                                ) : null}
                                {canViewDocuments ? (
                                  <DropdownMenuItem
                                    onClick={() => openViewDocuments(item)}
                                  >
                                    <FileText className="mr-2 h-4 w-4 text-teal-600" />
                                    View Documents
                                  </DropdownMenuItem>
                                ) : null}
                                {canReferPrescription ? (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      openReferWithPrescription(
                                        prescriptionId || "",
                                        item,
                                      )
                                    }
                                  >
                                    <Share2 className="mr-2 h-4 w-4 text-teal-600" />
                                    {hasPrescription
                                      ? "Refer / Share Prescription"
                                      : "Refer Patient"}
                                  </DropdownMenuItem>
                                ) : null}
                                {(prescriptionAccess.canAdd ||
                                  prescriptionAccess.canEdit ||
                                  prescriptionAccess.canView) &&
                                !isCancelledAppointment ? (
                                  <>
                                    {!hasPrescription &&
                                    prescriptionAccess.canAdd &&
                                    !isCompletedAppointment ? (
                                      <DropdownMenuItem
                                        onClick={() => openAddPrescription(item.id)}
                                      >
                                        <Receipt className="mr-2 h-4 w-4" />
                                        Add Prescription
                                      </DropdownMenuItem>
                                    ) : null}
                                    {(hasPrescription || isCompletedAppointment) &&
                                    (prescriptionAccess.canEdit ||
                                      prescriptionAccess.canAdd) ? (
                                      <DropdownMenuItem
                                        onClick={() =>
                                          hasPrescription
                                            ? fetchPrescriptionByAppointment(item.id)
                                            : openAddPrescription(item.id)
                                        }
                                      >
                                        <Receipt className="mr-2 h-4 w-4" />
                                        Update Prescription
                                      </DropdownMenuItem>
                                    ) : null}
                                    {hasPrescription &&
                                    prescriptionAccess.canView ? (
                                      <>
                                        <DropdownMenuItem
                                          onClick={() =>
                                            printPrescription(prescriptionId)
                                          }
                                        >
                                          <Printer className="mr-2 h-4 w-4" />
                                          Print Prescription
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                          onClick={() =>
                                            downloadPrescriptionPDF(prescriptionId)
                                          }
                                        >
                                          <Download className="mr-2 h-4 w-4" />
                                          Download PDF
                                        </DropdownMenuItem>
                              </>
                                    ) : null}
                              </>
                                ) : null}
                              </DropdownMenuContent>
                            </DropdownMenu>
                            </div>
                          ) : null}
                        </TableCell>
                      ) : null}
                      {visibleColumns.has("share") &&
                      prescriptionAccess.canView ? (
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {hasPrescription ? (
                              <>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() =>
                                    sharePrescriptionOnWhatsApp(prescriptionId, item)
                                  }
                                  title="Send to WhatsApp"
                                  aria-label="Send to WhatsApp"
                                >
                                  <MessageCircle className="h-4 w-4 text-green-600" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() =>
                                    sharePrescriptionByEmail(prescriptionId, item)
                                  }
                                  title="Send by Email"
                                  aria-label="Send by Email"
                                >
                                  <Mail className="h-4 w-4 text-blue-600" />
                                </Button>
                              </>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </div>
                        </TableCell>
                      ) : null}
                    </TableRow>
                  );
                })}

                {!appointmentsLoading && appointments.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={visibleColumns.size}
                      className="text-center text-muted-foreground"
                    >
                      No appointments found
                    </TableCell>
                  </TableRow>
                ) : null}

                {appointmentsLoading ? (
                  <TableRow>
                    <TableCell
                      colSpan={visibleColumns.size}
                      className="text-center text-muted-foreground"
                    >
                      Loading appointments...
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </div>
          )}

          {viewMode === "list" &&
          !appointmentsLoading &&
          pagination.total > PAGINATION_VISIBILITY_THRESHOLD ? (
            <div className="flex flex-col items-center justify-between gap-4 pt-4 sm:flex-row">
              <div className="text-sm text-muted-foreground">
                Showing {startItem} to {endItem} of {pagination.total} appointments
              </div>
              <div className="flex items-center gap-2">
                <Select value={pageSize} onValueChange={handlePageSizeChange}>
                  <SelectTrigger className="w-[100px]">
                    <SelectValue placeholder="5 / page" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5">5 / page</SelectItem>
                    <SelectItem value="10">10 / page</SelectItem>
                    <SelectItem value="20">20 / page</SelectItem>
                    <SelectItem value="50">50 / page</SelectItem>
                  </SelectContent>
                </Select>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => handlePageChange(1)}
                    disabled={pagination.page === 1}
                  >
                    <ChevronsLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  {(() => {
                    const pages = [];
                    const maxVisible = 5;
                    let startPage = Math.max(
                      1,
                      pagination.page - Math.floor(maxVisible / 2),
                    );
                    const endPage = Math.min(
                      totalPages,
                      startPage + maxVisible - 1,
                    );

                    if (endPage - startPage + 1 < maxVisible) {
                      startPage = Math.max(1, endPage - maxVisible + 1);
                    }

                    for (let i = startPage; i <= endPage; i += 1) {
                      pages.push(
                        <Button
                          key={i}
                          variant={pagination.page === i ? "default" : "outline"}
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handlePageChange(i)}
                        >
                          {i}
                        </Button>,
                      );
                    }

                    return pages;
                  })()}
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page === totalPages}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => handlePageChange(totalPages)}
                    disabled={pagination.page === totalPages}
                  >
                    <ChevronsRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </>
  );
}
