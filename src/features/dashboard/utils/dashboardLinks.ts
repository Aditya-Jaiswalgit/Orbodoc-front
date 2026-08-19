const toLocalDateKey = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

export const getTodayDateKey = () => toLocalDateKey(new Date());

export const getMonthToDateRange = () => {
  const now = new Date();
  return {
    date_from: toLocalDateKey(new Date(now.getFullYear(), now.getMonth(), 1)),
    date_to: toLocalDateKey(now),
  };
};

export const getUpcomingDateRange = () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return { date_from: toLocalDateKey(tomorrow) };
};

export const getCurrentAndUpcomingDateRange = () => ({
  date_from: toLocalDateKey(new Date()),
});

export const getRecentDateRange = (days = 30) => {
  const end = new Date();
  const start = new Date(end);
  start.setDate(end.getDate() - Math.max(0, days - 1));
  return {
    date_from: toLocalDateKey(start),
    date_to: toLocalDateKey(end),
  };
};

export const getWeekToDateRange = () => {
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() - 6);
  return { date_from: toLocalDateKey(start), date_to: toLocalDateKey(now) };
};

export const buildDashboardPath = (
  path: string,
  filters: Record<string, string | number | null | undefined>,
) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== null && value !== undefined && String(value).trim()) {
      params.set(key, String(value));
    }
  });
  const query = params.toString();
  return query ? `${path}?${query}` : path;
};
