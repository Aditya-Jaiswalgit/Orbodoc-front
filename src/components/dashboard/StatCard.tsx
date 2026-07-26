import { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { ArrowUpRight, TrendingUp, TrendingDown } from 'lucide-react';
import { Link } from 'react-router-dom';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
  iconClassName?: string;
  to?: string;
}

export function StatCard({ title, value, icon, trend, className, iconClassName, to }: StatCardProps) {
  const content = (
    <>
      {to ? (
        <span className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-primary/5 transition-transform duration-500 group-hover:scale-150" />
      ) : null}
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <p className="text-sm text-muted-foreground font-medium">{title}</p>
          <p className="break-words text-2xl font-bold text-foreground sm:text-3xl">{value}</p>
          {trend && (
            <div className="flex items-center gap-1">
              {trend.isPositive ? (
                <TrendingUp className="w-4 h-4 text-success" />
              ) : (
                <TrendingDown className="w-4 h-4 text-destructive" />
              )}
              <span className={cn(
                'text-sm font-medium',
                trend.isPositive ? 'text-success' : 'text-destructive'
              )}>
                {trend.isPositive ? '+' : ''}{trend.value}%
              </span>
              <span className="text-sm text-muted-foreground">vs last week</span>
            </div>
          )}
        </div>
        <div className={cn(
          'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:rotate-3 group-hover:scale-110 sm:h-12 sm:w-12',
          iconClassName || 'bg-primary/10 text-primary'
        )}>
          {icon}
        </div>
      </div>
      {to ? (
        <span className="mt-4 flex items-center gap-1 text-xs font-semibold text-primary opacity-75 transition-all duration-200 group-hover:gap-2 group-hover:opacity-100">
          View details <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      ) : null}
    </>
  );

  const cardClassName = cn(
    'stat-card animate-slide-up min-w-0 p-4 sm:p-6',
    to && 'dashboard-kpi-card group relative block overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
    className,
  );

  return to ? (
    <Link
      to={to}
      state={{ fromDashboard: true }}
      className={cardClassName}
      aria-label={`Open ${title}`}
    >
      {content}
    </Link>
  ) : (
    <div className={cardClassName}>{content}</div>
  );
}
