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
