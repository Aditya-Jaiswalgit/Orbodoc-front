import {
  CheckCircle,
  Edit,
  IndianRupee,
  Mail,
  MoreVertical,
  Phone,
  Stethoscope,
  Trash2,
  XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Doctor } from "@/features/admin/doctors/types";
import { cn } from "@/lib/utils";
import { TableLoadingState } from "@/components/loading/BrandedLoaders";
import { ListPagination } from "@/components/ui/list-pagination";

type DoctorsTableCardProps = {
  doctors: Doctor[];
  loading: boolean;
  onDelete: (doctor: Doctor) => void;
  onEdit: (doctor: Doctor) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  page: number;
  pageSize: number;
  total: number;
};

export function DoctorsTableCard({
  doctors,
  loading,
  onDelete,
  onEdit,
  onPageChange,
  onPageSizeChange,
  page,
  pageSize,
  total,
}: DoctorsTableCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Stethoscope className="h-5 w-5" />
          All Doctors ({doctors.length} of {total})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <TableLoadingState label="Loading doctors..." />
        ) : (
          <>
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Doctor</TableHead>
                    <TableHead>Specialization</TableHead>
                    <TableHead className="hidden md:table-cell">Contact</TableHead>
                    <TableHead className="hidden lg:table-cell">Fee</TableHead>
                    <TableHead className="hidden lg:table-cell">Patients Today</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {doctors.map((doctor) => (
                    <TableRow key={doctor.id} className="hover:bg-muted/50">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
                            <span className="text-sm font-semibold text-emerald-600">
                              {doctor.full_name.split(" ").slice(1).map((item) => item[0]).join("") ||
                                doctor.full_name.charAt(0)}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{doctor.full_name}</p>
                            <p className="text-xs text-muted-foreground">{doctor.qualification}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                        >
                          {doctor.specialization}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <Mail className="h-3.5 w-3.5" />
                            <span className="max-w-32 truncate">{doctor.email}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <Phone className="h-3.5 w-3.5" />
                            {doctor.phone}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <div className="flex items-center gap-1 text-foreground">
                          <IndianRupee className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{doctor.consultation_fee}</span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <div className="text-center">
                          <p className="font-medium text-foreground">{doctor.patients_today}</p>
                          <p className="text-xs text-muted-foreground">
                            Total: {doctor.total_patients.toLocaleString()}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={cn(
                            doctor.availability_status === "Available"
                              ? "bg-green-100 text-green-700 hover:bg-green-100 dark:bg-green-900/30 dark:text-green-400"
                              : "bg-red-100 text-red-600 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400",
                          )}
                        >
                          {doctor.availability_status === "Available" ? (
                            <CheckCircle className="mr-1 h-3 w-3" />
                          ) : (
                            <XCircle className="mr-1 h-3 w-3" />
                          )}
                          {doctor.availability_status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem className="gap-2" onClick={() => onEdit(doctor)}>
                              <Edit className="h-4 w-4" />
                              Edit Doctor
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="gap-2 text-destructive"
                              onClick={() => onDelete(doctor)}
                            >
                              <Trash2 className="h-4 w-4" />
                              Delete Doctor
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <ListPagination
                currentPage={page}
                itemLabel="doctors"
                onPageChange={onPageChange}
                onPageSizeChange={onPageSizeChange}
                pageSize={pageSize}
                totalItems={total}
              />
            </div>

            {doctors.length === 0 && (
              <div className="py-12 text-center">
                <Stethoscope className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
                <p className="text-muted-foreground">No doctors found matching your criteria</p>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
