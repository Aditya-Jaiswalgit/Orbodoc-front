import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  ColumnMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Columns3 } from "lucide-react";

type BillingColumn = {
  key: string;
  label: string;
  defaultVisible: boolean;
};

export function BillingColumnSelector({
  className = "gap-2",
  columns,
  visibleColumns,
  toggleColumn,
}: {
  className?: string;
  columns: BillingColumn[];
  visibleColumns: Set<string>;
  toggleColumn: (key: string) => void;
}) {
  const otherColumns = columns.filter((column) => column.key !== "actions");
  const actionsColumn = columns.find((column) => column.key === "actions");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className={className}>
          <Columns3 className="h-4 w-4" />
          Columns
        </Button>
      </DropdownMenuTrigger>
      <ColumnMenuContent>
        <DropdownMenuLabel>Show / Hide Columns</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {otherColumns.map((column) => (
          <DropdownMenuCheckboxItem
            key={column.key}
            checked={visibleColumns.has(column.key)}
            onCheckedChange={() => toggleColumn(column.key)}
          >
            {column.label}
          </DropdownMenuCheckboxItem>
        ))}
        {actionsColumn ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem
              checked={visibleColumns.has("actions")}
              onCheckedChange={() => toggleColumn("actions")}
            >
              {actionsColumn.label}
            </DropdownMenuCheckboxItem>
          </>
        ) : null}
      </ColumnMenuContent>
    </DropdownMenu>
  );
}
