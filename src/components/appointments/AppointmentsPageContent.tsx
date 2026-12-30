import {
  Calendar,
  Clock,
  Eye,
  MoreVertical,
  Phone,
  Plus,
  Search,
  Stethoscope,
  User,
} from "lucide-react";
import { format } from "date-fns";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { BookAppointmentDialog, type AppointmentFormData, type PatientForDialog } from "@/components/patients/BookAppointmentDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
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
import { useAuth } from "@/contexts/AuthContext";
import { useAppointmentsPage } from "@/hooks/useAppointmentsPage";
import { patientService } from "@/services/api/patient";
import { toast } from "sonner";
import { useMemo, useState } from "react";
import { getCallablePhoneNumber } from "@/features/receptionist/book-appointment/utils";
import { PageLoadingState } from "@/components/loading/BrandedLoaders";

export function AppointmentsPageContent() {
  const { user } = useAuth();
  const page = useAppointmentsPage();
  const [bookingOpen, setBookingOpen] = useState(false);

  const patientProfile = useMemo<PatientForDialog | null>(() => {
    if (!page.isPatient || !page.patientId) return null;
    const fullName = String(
      (user as { full_name?: string; name?: string; first_name?: string } | null)?.full_name ??
      (user as { fullName?: string } | null)?.fullName ??
      (user as { full_name?: string; name?: string; first_name?: string } | null)?.name ??
      (user as { full_name?: string; name?: string; first_name?: string } | null)?.first_name ??
      "Patient",
    ).trim();

    return {
      id: page.patientId,
      patientCode: String(
        (user as { patient_code?: string; patientCode?: string } | null)?.patient_code ??
        (user as { patient_code?: string; patientCode?: string } | null)?.patientCode ??
        `PT-${page.patientId}`,
      ).trim(),
      firstName: fullName,
      phone: String((user as { phone?: string } | null)?.phone ?? "").trim(),
      bloodGroup: String(
        (user as { blood_group?: string; bloodGroup?: string } | null)?.blood_group ??
        (user as { blood_group?: string; bloodGroup?: string } | null)?.bloodGroup ??
        "-",
      ).trim(),
    };
  }, [page.isPatient, page.patientId, user]);

  const handlePatientBooking = async (appointmentData: AppointmentFormData) => {
    try {
      const clinicIdVal = Number(
        (user as { clinic_id?: string | number | null; clinicId?: string | number | null } | null)?.clinic_id ??
        (user as { clinic_id?: string | number | null; clinicId?: string | number | null } | null)?.clinicId ??
        sessionStorage.getItem("clinic_id") ??
        1,
      );

      let payload: unknown;
      if (appointmentData.patientPhotoFile) {
        const formData = new FormData();
        formData.append("clinic_id", String(clinicIdVal));
        formData.append("patient_id", String(appointmentData.patientId));
        formData.append("doctor_id", String(appointmentData.doctorId));
        formData.append("appointment_date", format(appointmentData.appointmentDate, "yyyy-MM-dd"));
        formData.append("appointment_time", appointmentData.appointmentTime);
        formData.append("consultation_mode", appointmentData.consultationMode);
        if (appointmentData.consultationTypeId) formData.append("consultation_type_id", String(appointmentData.consultationTypeId));
        formData.append("duration_minutes", String(appointmentData.durationMinutes || 30));
        if (appointmentData.reason.trim()) formData.append("reason", appointmentData.reason.trim());
        if (appointmentData.notes.trim()) formData.append("notes", appointmentData.notes.trim());
        formData.append("patient_photo", appointmentData.patientPhotoFile);
        payload = formData;
      } else {
        payload = {
          clinic_id: clinicIdVal,
          patient_id: Number(appointmentData.patientId),
          doctor_id: Number(appointmentData.doctorId),
          appointment_date: format(appointmentData.appointmentDate, "yyyy-MM-dd"),
          appointment_time: appointmentData.appointmentTime,
          consultation_mode: appointmentData.consultationMode,
          consultation_type_id: appointmentData.consultationTypeId || undefined,
          duration_minutes: appointmentData.durationMinutes || 30,
          reason: appointmentData.reason.trim() || null,
          notes: appointmentData.notes.trim() || null,
        };
      }

      const response = await patientService.createAppointment(payload);
      const result = await response.json();
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to book appointment");
      }
      toast.success(result?.message || "Appointment booked successfully");
      await page.refreshAppointments();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to book appointment");
      throw error;
    }
  };

  const handleCallPatient = (patientPhone?: string | null) => {
    const phoneNumber = getCallablePhoneNumber(patientPhone);
    if (!phoneNumber) {
      toast.error("Valid patient phone number not available");
      return;
    }

    window.location.href = `tel:${phoneNumber}`;
  };

  return (
    <DashboardLayout title="Appointments">
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-3">
          <Card><CardHeader><CardTitle>All Appointments</CardTitle></CardHeader><CardContent>{page.appointments.length}</CardContent></Card>
          <Card><CardHeader><CardTitle>Today's Queue</CardTitle></CardHeader><CardContent>{page.todayAppointments.length}</CardContent></Card>
          <Card><CardHeader><CardTitle>Access</CardTitle></CardHeader><CardContent>{page.isPatient ? "Self booking enabled" : page.canManageAppointments ? "Allowed" : "View only"}</CardContent></Card>
        </div>

        {page.isPatient && patientProfile ? (
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Book New Appointment</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Doctor ko name ya specialization se search karke slot book karein.
                </p>
              </div>
              <Button onClick={() => setBookingOpen(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                Book Appointment
              </Button>
            </CardHeader>
          </Card>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
            {page.dashboardFilterLabel ? (
              <p className="text-sm font-medium text-primary">Applied from dashboard: {page.dashboardFilterLabel}</p>
            ) : null}
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={page.searchQuery} onChange={(event) => page.setSearchQuery(event.target.value)} placeholder="Search patient, doctor..." className="pl-9" />
            </div>
            <Select value={page.selectedStatus} onValueChange={page.setSelectedStatus}>
              <SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="complete">Complete</SelectItem>
                <SelectItem value="cancel">Cancel</SelectItem>
              </SelectContent>
            </Select>
            <Select value={page.selectedDoctor} onValueChange={page.setSelectedDoctor}>
              <SelectTrigger><SelectValue placeholder="Doctor" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Doctors</SelectItem>
                {page.doctors.map((doctor) => <SelectItem key={doctor} value={doctor}>{doctor}</SelectItem>)}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Appointments List</CardTitle></CardHeader>
          <CardContent>
            {page.loading ? (
              <PageLoadingState
                className="py-10"
                label="Loading appointments..."
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Patient</TableHead>
                    <TableHead>Doctor</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Type</TableHead>
                    {!page.isPatient ? <TableHead className="w-[60px]" /> : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {page.appointments.map((appointment) => {
                    const statusUi = page.statusConfig[appointment.statusToken] || page.statusConfig.approved;
                    const StatusIcon = statusUi.icon;
                    return (
                      <TableRow key={appointment.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            {appointment.patient_photo_url ? (
                              <img
                                src={
                                  appointment.patient_photo_url.startsWith("http")
                                    ? appointment.patient_photo_url
                                    : `${API_ROOT}/${appointment.patient_photo_url.replace(/^\//, "")}`
                                }
                                alt={appointment.patient_name}
                                className="h-9 w-9 shrink-0 rounded-full object-cover border"
                              />
                            ) : (
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                                <User className="h-4 w-4" />
                              </div>
                            )}
                            <div>
                              <div className="font-medium">{appointment.patient_name}</div>
                              <div className="text-xs text-muted-foreground">{appointment.patient_phone}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell><div className="flex items-center gap-2"><Stethoscope className="h-4 w-4" /> {appointment.doctor_name}</div></TableCell>
                        <TableCell><div className="flex items-center gap-2"><Calendar className="h-4 w-4" /> {appointment.date}</div></TableCell>
                        <TableCell><div className="flex items-center gap-2"><Clock className="h-4 w-4" /> {appointment.time}</div></TableCell>
                        <TableCell><span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs ${statusUi.color}`}><StatusIcon className="h-3 w-3" /> {appointment.status}</span></TableCell>
                        <TableCell>{appointment.type}</TableCell>
                        {!page.isPatient ? <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {page.currentRoleName === "doctor" ? (
                                <DropdownMenuItem onClick={() => handleCallPatient(appointment.patient_phone)}><Phone className="mr-2 h-4 w-4" /> Call Patient</DropdownMenuItem>
                              ) : null}
                              <DropdownMenuItem onClick={() => page.viewPrescription(appointment)}><Eye className="mr-2 h-4 w-4" /> View Prescription</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell> : null}
                      </TableRow>
                    );
                  })}
                  {!page.appointments.length && (
                    <TableRow><TableCell colSpan={page.isPatient ? 6 : 7} className="py-10 text-center text-muted-foreground">No appointments found</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Today's Appointments</CardTitle></CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {page.todayAppointments.map((appointment) => (
              <div key={`today-${appointment.id}`} className="rounded-xl border p-4">
                <div className="flex items-center gap-2 font-medium"><User className="h-4 w-4" /> {appointment.patient_name}</div>
                <div className="mt-2 text-sm text-muted-foreground">{appointment.doctor_name}</div>
                <div className="mt-1 text-sm text-muted-foreground">{appointment.time}</div>
              </div>
            ))}
            {!page.todayAppointments.length && <p className="text-sm text-muted-foreground">No appointments for today</p>}
          </CardContent>
        </Card>
      </div>
      {patientProfile ? (
        <BookAppointmentDialog
          open={bookingOpen}
          onOpenChange={setBookingOpen}
          patient={patientProfile}
          clinicId={(user as { clinic_id?: string | number | null; clinicId?: string | number | null } | null)?.clinic_id ?? (user as { clinic_id?: string | number | null; clinicId?: string | number | null } | null)?.clinicId}
          onBook={handlePatientBooking}
        />
      ) : null}
    </DashboardLayout>
  );
}
