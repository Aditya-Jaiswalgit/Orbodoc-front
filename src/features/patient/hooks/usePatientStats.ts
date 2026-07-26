import { useMemo } from "react";
import { endOfWeek, startOfWeek } from "date-fns";
import type { ApiPatient } from "@/features/patient/types";

const toIstDateKey = (value: string | Date) => {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
};

export const usePatientStats = (patients: ApiPatient[]) => {
  const activeCount = patients.filter((patient) => patient.is_active).length;
  const todayVisitsCount = useMemo(() => {
    const todayKey = toIstDateKey(new Date());
    return patients.filter((patient) => patient.created_at && toIstDateKey(patient.created_at) === todayKey).length;
  }, [patients]);
  const thisWeekCount = useMemo(() => {
    const now = new Date();
    const weekStartKey = toIstDateKey(startOfWeek(now, { weekStartsOn: 1 }));
    const weekEndKey = toIstDateKey(endOfWeek(now, { weekStartsOn: 1 }));
    return patients.filter((patient) => {
      if (!patient.created_at) return false;
      const createdKey = toIstDateKey(patient.created_at);
      return Boolean(createdKey && createdKey >= weekStartKey && createdKey <= weekEndKey);
    }).length;
  }, [patients]);

  return { activeCount, todayVisitsCount, thisWeekCount };
};
