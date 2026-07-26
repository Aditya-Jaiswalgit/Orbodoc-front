import { Calendar, CheckCircle, Clock, Stethoscope } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

type DoctorsStatsGridProps = {
  availableDoctors: number;
  avgExperience: number;
  totalDoctors: number;
  totalPatients: number;
};

export function DoctorsStatsGrid({
  availableDoctors,
  avgExperience,
  totalDoctors,
  totalPatients,
}: DoctorsStatsGridProps) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Stethoscope className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold">{totalDoctors}</p>
              <p className="text-xs text-muted-foreground">Total Doctors</p>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/30">
              <CheckCircle className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{availableDoctors}</p>
              <p className="text-xs text-muted-foreground">Available Now</p>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
              <Calendar className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{totalPatients}</p>
              <p className="text-xs text-muted-foreground">Patients Today</p>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/30">
              <Clock className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{avgExperience}</p>
              <p className="text-xs text-muted-foreground">Avg Experience (Yrs)</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
