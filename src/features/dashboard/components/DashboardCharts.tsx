import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

export type MetricChartPoint = {
  name: string;
  value: number;
  fill?: string;
};

export type AppointmentStatusChartPoint = {
  name: string;
  approved: number;
  completed: number;
  cancelled: number;
};

const defaultPalette = [
  "hsl(var(--primary))",
  "hsl(var(--success))",
  "hsl(var(--warning))",
  "hsl(var(--accent))",
  "#60a5fa",
  "#f97316",
];

const baseChartConfig = {
  value: {
    label: "Value",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig;

const appointmentStatusChartConfig = {
  approved: {
    label: "Approved",
    color: "#0ea5e9",
  },
  completed: {
    label: "Completed",
    color: "#22b573",
  },
  cancelled: {
    label: "Cancelled",
    color: "#ef476f",
  },
} satisfies ChartConfig;

export function AppointmentStatusBarChartCard({
  title,
  data,
}: {
  title: string;
  data: AppointmentStatusChartPoint[];
}) {
  const legend = [
    { label: "Approved", color: appointmentStatusChartConfig.approved.color },
    { label: "Completed", color: appointmentStatusChartConfig.completed.color },
    { label: "Cancelled", color: appointmentStatusChartConfig.cancelled.color },
  ];

  return (
    <div className="dashboard-chart-card card-elevated min-w-0 p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold text-foreground">{title}</h3>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {legend.map((item) => (
            <span key={item.label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
              {item.label}
            </span>
          ))}
        </div>
      </div>
      <ChartContainer
        config={appointmentStatusChartConfig}
        className="h-[220px] w-full min-w-0 sm:h-[260px]"
      >
        <BarChart data={data} barGap={3}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="name" tickLine={false} axisLine={false} />
          <YAxis tickLine={false} axisLine={false} width={30} allowDecimals={false} />
          <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
          <Bar dataKey="approved" fill="var(--color-approved)" radius={[5, 5, 0, 0]} />
          <Bar dataKey="completed" fill="var(--color-completed)" radius={[5, 5, 0, 0]} />
          <Bar dataKey="cancelled" fill="var(--color-cancelled)" radius={[5, 5, 0, 0]} />
        </BarChart>
      </ChartContainer>
    </div>
  );
}

export function MetricBarChartCard({
  title,
  data,
}: {
  title: string;
  data: MetricChartPoint[];
}) {
  return (
    <div className="dashboard-chart-card card-elevated min-w-0 p-4 sm:p-6">
      <h3 className="mb-4 text-lg font-semibold text-foreground">{title}</h3>
      <ChartContainer config={baseChartConfig} className="h-[220px] w-full min-w-0 sm:h-[260px]">
        <BarChart data={data}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="name" tickLine={false} axisLine={false} />
          <YAxis tickLine={false} axisLine={false} width={30} />
          <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
          <Bar dataKey="value" radius={[8, 8, 0, 0]}>
            {data.map((entry, index) => (
              <Cell
                key={`bar-${entry.name}`}
                fill={entry.fill || defaultPalette[index % defaultPalette.length]}
              />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
    </div>
  );
}

export function MetricDonutChartCard({
  title,
  data,
}: {
  title: string;
  data: MetricChartPoint[];
}) {
  return (
    <div className="dashboard-chart-card card-elevated min-w-0 p-4 sm:p-6">
      <h3 className="mb-4 text-lg font-semibold text-foreground">{title}</h3>
      <ChartContainer config={baseChartConfig} className="h-[220px] w-full min-w-0 sm:h-[260px]">
        <PieChart>
          <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={65}
            outerRadius={95}
            paddingAngle={2}
          >
            {data.map((entry, index) => (
              <Cell
                key={`pie-${entry.name}`}
                fill={entry.fill || defaultPalette[index % defaultPalette.length]}
              />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {data.map((item, index) => (
          <div
            key={`legend-${item.name}`}
            className="flex min-w-0 items-center justify-between gap-2 rounded-md bg-secondary/40 px-3 py-2 text-xs"
          >
            <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: item.fill || defaultPalette[index % defaultPalette.length] }}
              />
              <span className="truncate">{item.name}</span>
            </span>
            <span className="font-semibold text-foreground">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
