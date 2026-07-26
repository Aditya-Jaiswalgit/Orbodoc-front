import { useCallback, useEffect, useMemo, useState } from "react";

import { API_ROOT } from "@/config/api";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AddUserDialog } from "@/components/users/AddUserDialog";
import { DeleteUserDialog } from "@/components/users/DeleteUserDialog";
import { EditUserDialog, type UserData } from "@/components/users/EditUserDialog";
import { toast } from "sonner";
import { specializations, transformApiDoctor } from "@/features/admin/doctors/constants";
import { DoctorsFiltersCard } from "@/features/admin/doctors/components/DoctorsFiltersCard";
import { DoctorsHeader } from "@/features/admin/doctors/components/DoctorsHeader";
import { DoctorsStatsGrid } from "@/features/admin/doctors/components/DoctorsStatsGrid";
import { DoctorsTableCard } from "@/features/admin/doctors/components/DoctorsTableCard";
import type { Doctor, DoctorsApiResponse } from "@/features/admin/doctors/types";
import { DEFAULT_PAGE_SIZE } from "@/config/pagination";

export default function DoctorsPage() {
  const token = sessionStorage.getItem("token");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSpecialization, setSelectedSpecialization] = useState("All Specializations");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [isAddDoctorOpen, setIsAddDoctorOpen] = useState(false);
  const [editDoctor, setEditDoctor] = useState<UserData | null>(null);
  const [deleteDoctor, setDeleteDoctor] = useState<{
    email: string;
    full_name: string;
    id: string;
  } | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({
    limit: DEFAULT_PAGE_SIZE,
    page: 1,
    pages: 1,
    total: 0,
  });

  const fetchDoctors = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(pagination.page),
        limit: String(pagination.limit),
      });
      const response = await fetch(`${API_ROOT}/clinic-admin/users/doctor?${params}`, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      if (!response.ok) throw new Error("Failed to fetch doctors");
      const data: DoctorsApiResponse = await response.json();
      setDoctors(data.data.map(transformApiDoctor));
      setPagination(data.pagination);
    } catch (error) {
      console.error("Error fetching doctors:", error);
      toast.error("Failed to load doctors");
    } finally {
      setLoading(false);
    }
  }, [pagination.limit, pagination.page, token]);

  useEffect(() => {
    void fetchDoctors();
  }, [fetchDoctors]);

  const filteredDoctors = useMemo(
    () =>
      doctors.filter((doctor) => {
        const matchesSearch =
          doctor.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          doctor.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
          doctor.specialization.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesSpecialization =
          selectedSpecialization === "All Specializations" ||
          doctor.specialization === selectedSpecialization;
        const matchesStatus =
          selectedStatus === "all" || doctor.availability_status === selectedStatus;
        return matchesSearch && matchesSpecialization && matchesStatus;
      }),
    [doctors, searchQuery, selectedSpecialization, selectedStatus],
  );

  const availableDoctors = useMemo(
    () => doctors.filter((item) => item.availability_status === "Available").length,
    [doctors],
  );
  const totalPatients = useMemo(
    () => doctors.reduce((sum, item) => sum + item.patients_today, 0),
    [doctors],
  );
  const avgExperience = useMemo(
    () =>
      doctors.length > 0
        ? Math.round(
            doctors.reduce((sum, item) => sum + item.experience_years, 0) / doctors.length,
          )
        : 0,
    [doctors],
  );

  const handleEditDoctor = (doctor: Doctor) => {
    setEditDoctor({
      consultation_fee: doctor.consultation_fee.toString(),
      email: doctor.email,
      full_name: doctor.full_name,
      id: doctor.id,
      phone: doctor.phone,
      qualification: doctor.qualification,
      role: "doctor",
      specialization: doctor.specialization.toLowerCase(),
      status: doctor.availability_status === "Available" ? "Active" : "Inactive",
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <DoctorsHeader onAdd={() => setIsAddDoctorOpen(true)} />
        <DoctorsStatsGrid
          availableDoctors={availableDoctors}
          avgExperience={avgExperience}
          totalDoctors={pagination.total}
          totalPatients={totalPatients}
        />
        <DoctorsFiltersCard
          searchQuery={searchQuery}
          selectedSpecialization={selectedSpecialization}
          selectedStatus={selectedStatus}
          setSearchQuery={setSearchQuery}
          setSelectedSpecialization={setSelectedSpecialization}
          setSelectedStatus={setSelectedStatus}
          specializations={specializations}
        />
        <DoctorsTableCard
          doctors={filteredDoctors}
          loading={loading}
          onDelete={(doctor) =>
            setDeleteDoctor({
              email: doctor.email,
              full_name: doctor.full_name,
              id: doctor.id,
            })
          }
          onEdit={handleEditDoctor}
          onPageChange={(page) => setPagination((prev) => ({ ...prev, page }))}
          onPageSizeChange={(limit) =>
            setPagination((prev) => ({ ...prev, limit, page: 1 }))
          }
          page={pagination.page}
          pageSize={pagination.limit}
          total={pagination.total}
        />
      </div>

      <AddUserDialog
        open={isAddDoctorOpen}
        onOpenChange={setIsAddDoctorOpen}
        onSubmit={async () => {
          setIsAddDoctorOpen(false);
          await fetchDoctors();
        }}
      />
      <EditUserDialog
        open={!!editDoctor}
        onOpenChange={(open) => !open && setEditDoctor(null)}
        user={editDoctor}
        onSubmit={async () => {
          setEditDoctor(null);
          await fetchDoctors();
        }}
      />
      <DeleteUserDialog
        open={!!deleteDoctor}
        onOpenChange={(open) => !open && setDeleteDoctor(null)}
        user={deleteDoctor}
        onConfirm={async () => {
          setDeleteDoctor(null);
          await fetchDoctors();
        }}
      />
    </DashboardLayout>
  );
}
