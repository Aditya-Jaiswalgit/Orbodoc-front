import { Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AppointmentHistoryItem } from "./types";

interface ConsultationHistoryCardProps {
  history: AppointmentHistoryItem[];
  loading: boolean;
}

export function ConsultationHistoryCard(props: ConsultationHistoryCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Consultation History</CardTitle>
        <CardDescription>
          Recent appointments and consultation activity for your account
        </CardDescription>
      </CardHeader>
      <CardContent>
        {props.loading ? (
          <div className="flex items-center justify-center py-8 text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading consultation history...
          </div>
        ) : props.history.length === 0 ? (
          <div className="rounded-lg border border-dashed py-10 text-center text-muted-foreground">
            No consultation history found
          </div>
        ) : (
          <div className="space-y-3">
            {props.history.map((item) => (
              <div key={String(item.id)} className="rounded-xl border bg-muted/20 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <p className="font-medium text-foreground">{item.patient_name || "Patient"}</p>
                    <p className="text-sm text-muted-foreground">{item.reason || "Consultation"}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.appointment_date || "-"} {item.appointment_time || ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary">{item.consultation_mode || "clinic"}</Badge>
                    <Badge className="capitalize">{item.status || "pending"}</Badge>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
