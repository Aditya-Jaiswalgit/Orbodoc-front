import { Columns3, Search } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  ColumnMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { medicineColumnOptions } from "@/features/medicines/constants";
import type { MedicineVisibleColumns } from "@/features/medicines/types";

type MedicineFiltersCardProps = {
  categories: string[];
  searchQuery: string;
  selectedCategory: string;
  selectedStatus: string;
  visibleColumns: MedicineVisibleColumns;
  onCategoryChange: (value: string) => void;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onToggleColumn: (column: keyof MedicineVisibleColumns) => void;
};

export function MedicineFiltersCard({
  categories,
  searchQuery,
  selectedCategory,
  selectedStatus,
  visibleColumns,
  onCategoryChange,
  onSearchChange,
  onStatusChange,
  onToggleColumn,
}: MedicineFiltersCardProps) {
  return (
    <Card className="min-w-0">
      <CardContent className="p-4">
        <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_12rem_10rem_auto] xl:gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search medicines..."
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              className="pl-10"
            />
          </div>

          <Select value={selectedCategory} onValueChange={onCategoryChange}>
            <SelectTrigger className="w-full min-w-0">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedStatus} onValueChange={onStatusChange}>
            <SelectTrigger className="w-full min-w-0">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="In Stock">In Stock</SelectItem>
              <SelectItem value="Low Stock">Low Stock</SelectItem>
              <SelectItem value="Out of Stock">Out of Stock</SelectItem>
            </SelectContent>
          </Select>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="w-full gap-2">
                <Columns3 className="h-4 w-4" />
                Columns
              </Button>
            </DropdownMenuTrigger>
            <ColumnMenuContent>
              <DropdownMenuLabel>Show / Hide Columns</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {medicineColumnOptions.map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.key}
                  checked={visibleColumns[column.key]}
                  onCheckedChange={() => onToggleColumn(column.key)}
                >
                  {column.label}
                </DropdownMenuCheckboxItem>
              ))}
            </ColumnMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  );
}
