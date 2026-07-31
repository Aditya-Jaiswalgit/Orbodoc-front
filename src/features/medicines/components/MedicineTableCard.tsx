import {
  AlertTriangle,
  Calendar,
  Edit,
  MoreVertical,
  Package,
  Pill,
  Trash2,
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
import { cn } from "@/lib/utils";
import { medicineStatusStyles } from "@/features/medicines/constants";
import { formatMedicineExpiryDate } from "@/features/medicines/helpers";
import { MedicinePagination } from "@/features/medicines/components/MedicinePagination";
import { TableLoadingState } from "@/components/loading/BrandedLoaders";
import type {
  Medicine,
  MedicinePaginationState,
  MedicineVisibleColumns,
} from "@/features/medicines/types";

type MedicineTableCardProps = {
  items: Medicine[];
  loading: boolean;
  pagination: MedicinePaginationState;
  visibleColumns: MedicineVisibleColumns;
  onDelete: (medicine: Medicine) => void;
  onEdit: (medicine: Medicine) => void;
  onLimitChange: (limit: number) => void;
  onPageChange: (page: number) => void;
  onStockUpdate: (medicine: Medicine) => void;
};

export function MedicineTableCard({
  items,
  loading,
  pagination,
  visibleColumns,
  onDelete,
  onEdit,
  onLimitChange,
  onPageChange,
  onStockUpdate,
}: MedicineTableCardProps) {
  return (
    <Card className="min-w-0 overflow-hidden">
      <CardHeader className="px-4 pb-3 sm:px-6">
        <CardTitle className="flex min-w-0 items-center gap-2 text-lg">
          <Pill className="h-5 w-5" />
          All Medicines ({items.length})
        </CardTitle>
      </CardHeader>

      <CardContent className="px-3 pb-4 sm:px-6 sm:pb-6">
        {loading ? (
          <TableLoadingState label="Loading medicines..." />
        ) : (
          <>
            <div className="responsive-mobile-list space-y-3 xl:hidden">
              {items.map((medicine) => (
                <article
                  key={medicine.id}
                  className="min-w-0 rounded-lg border bg-card p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {visibleColumns.medicine && <p className="break-words font-semibold text-foreground">
                        {medicine.name}
                      </p>}
                      {visibleColumns.id && <p className="mt-1 text-xs text-muted-foreground">ID: {medicine.id}</p>}
                      {(visibleColumns.generic || visibleColumns.category) && <p className="mt-1 break-words text-xs text-muted-foreground">
                        {[visibleColumns.generic ? medicine.generic_name : null, visibleColumns.category ? medicine.category : null]
                          .filter(Boolean)
                          .join(" • ") || "Medicine details"}
                      </p>}
                    </div>
                    {visibleColumns.actions && <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-9 w-9 shrink-0"
                          aria-label={`Actions for ${medicine.name}`}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem className="gap-2" onClick={() => onEdit(medicine)}>
                          <Edit className="h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem className="gap-2" onClick={() => onStockUpdate(medicine)}>
                          <Package className="h-4 w-4" />
                          Update Stock
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="gap-2 text-destructive"
                          onClick={() => onDelete(medicine)}
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 min-[480px]:grid-cols-4">
                    {visibleColumns.unit_price && <div className="rounded-md bg-muted/45 p-3">
                      <p className="text-[11px] uppercase text-muted-foreground">Price</p>
                      <p className="mt-1 break-words text-sm font-semibold">
                        Rs {Number(medicine.unit_price).toFixed(2)}
                      </p>
                    </div>}
                    {visibleColumns.stock_qty && <div className="rounded-md bg-muted/45 p-3">
                      <p className="text-[11px] uppercase text-muted-foreground">Stock</p>
                      <p className="mt-1 text-sm font-semibold">{medicine.stock_quantity}</p>
                    </div>}
                    {visibleColumns.expiry && <div className="rounded-md bg-muted/45 p-3">
                      <p className="text-[11px] uppercase text-muted-foreground">Expiry</p>
                      <p className="mt-1 break-words text-sm font-semibold">
                        {formatMedicineExpiryDate(medicine.expiry_date)}
                      </p>
                    </div>}
                    {visibleColumns.status && <div className="rounded-md bg-muted/45 p-3">
                      <p className="text-[11px] uppercase text-muted-foreground">Status</p>
                      <Badge
                        className={cn(
                          "mt-1 max-w-full whitespace-normal text-left",
                          medicineStatusStyles[medicine.status || "In Stock"],
                        )}
                      >
                        {medicine.status || "In Stock"}
                      </Badge>
                    </div>}
                    {visibleColumns.manufacturer && <div className="rounded-md bg-muted/45 p-3"><p className="text-[11px] uppercase text-muted-foreground">Manufacturer</p><p className="mt-1 break-words text-sm font-semibold">{medicine.manufacturer || "-"}</p></div>}
                    {visibleColumns.form && <div className="rounded-md bg-muted/45 p-3"><p className="text-[11px] uppercase text-muted-foreground">Form</p><p className="mt-1 text-sm font-semibold">{medicine.form || "-"}</p></div>}
                    {visibleColumns.reorder_level && <div className="rounded-md bg-muted/45 p-3"><p className="text-[11px] uppercase text-muted-foreground">Reorder Level</p><p className="mt-1 text-sm font-semibold">{medicine.reorder_level}</p></div>}
                    {visibleColumns.batch && <div className="rounded-md bg-muted/45 p-3"><p className="text-[11px] uppercase text-muted-foreground">Batch</p><p className="mt-1 break-words text-sm font-semibold">{medicine.batch_number || "-"}</p></div>}
                    {visibleColumns.gst && <div className="rounded-md bg-muted/45 p-3"><p className="text-[11px] uppercase text-muted-foreground">GST %</p><p className="mt-1 text-sm font-semibold">{Number(medicine.gst_percent || 0)}%</p></div>}
                  </div>
                </article>
              ))}
            </div>

            <div className="responsive-desktop-table hidden max-w-full overflow-x-auto rounded-lg border xl:block">
              <Table className="min-w-[980px]">
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    {visibleColumns.id && <TableHead>ID</TableHead>}
                    {visibleColumns.medicine && <TableHead>Medicine</TableHead>}
                    {visibleColumns.generic && <TableHead>Generic</TableHead>}
                    {visibleColumns.manufacturer && <TableHead>Manufacturer</TableHead>}
                    {visibleColumns.category && <TableHead>Category</TableHead>}
                    {visibleColumns.form && <TableHead>Form</TableHead>}
                    {visibleColumns.unit_price && <TableHead>Unit Price</TableHead>}
                    {visibleColumns.stock_qty && <TableHead>Stock Qty</TableHead>}
                    {visibleColumns.reorder_level && <TableHead>Reorder Level</TableHead>}
                    {visibleColumns.batch && <TableHead>Batch</TableHead>}
                    {visibleColumns.expiry && <TableHead>Expiry</TableHead>}
                    {visibleColumns.gst && <TableHead>GST %</TableHead>}
                    {visibleColumns.status && <TableHead>Status</TableHead>}
                    {visibleColumns.actions && <TableHead className="w-12" />}
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {items.map((medicine) => (
                    <TableRow key={medicine.id} className="hover:bg-muted/50">
                      {visibleColumns.id && (
                        <TableCell className="font-medium">{medicine.id}</TableCell>
                      )}
                      {visibleColumns.medicine && (
                        <TableCell className="font-medium text-foreground">
                          {medicine.name}
                        </TableCell>
                      )}
                      {visibleColumns.generic && (
                        <TableCell>{medicine.generic_name || "-"}</TableCell>
                      )}
                      {visibleColumns.manufacturer && (
                        <TableCell>{medicine.manufacturer || "-"}</TableCell>
                      )}
                      {visibleColumns.category && (
                        <TableCell>
                          <Badge variant="outline">{medicine.category}</Badge>
                        </TableCell>
                      )}
                      {visibleColumns.form && <TableCell>{medicine.form || "-"}</TableCell>}
                      {visibleColumns.unit_price && (
                        <TableCell className="font-medium">
                          Rs {Number(medicine.unit_price).toFixed(2)}
                        </TableCell>
                      )}
                      {visibleColumns.stock_qty && (
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Package className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{medicine.stock_quantity}</span>
                            {medicine.stock_quantity <= medicine.reorder_level && (
                              <AlertTriangle className="ml-1 h-3 w-3 text-amber-500" />
                            )}
                          </div>
                        </TableCell>
                      )}
                      {visibleColumns.reorder_level && (
                        <TableCell>{medicine.reorder_level}</TableCell>
                      )}
                      {visibleColumns.batch && (
                        <TableCell>{medicine.batch_number || "-"}</TableCell>
                      )}
                      {visibleColumns.expiry && (
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm">
                            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                            {formatMedicineExpiryDate(medicine.expiry_date)}
                          </div>
                        </TableCell>
                      )}
                      {visibleColumns.gst && (
                        <TableCell>{medicine.gst_percent ?? 0}</TableCell>
                      )}
                      {visibleColumns.status && (
                        <TableCell>
                          <Badge
                            className={cn(
                              medicineStatusStyles[medicine.status || "In Stock"],
                            )}
                          >
                            {medicine.status || "In Stock"}
                          </Badge>
                        </TableCell>
                      )}
                      {visibleColumns.actions && (
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem className="gap-2" onClick={() => onEdit(medicine)}>
                                <Edit className="h-4 w-4" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="gap-2"
                                onClick={() => onStockUpdate(medicine)}
                              >
                                <Package className="h-4 w-4" />
                                Update Stock
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="gap-2 text-destructive"
                                onClick={() => onDelete(medicine)}
                              >
                                <Trash2 className="h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {items.length === 0 && (
              <div className="py-12 text-center">
                <Pill className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
                <p className="text-muted-foreground">No medicines found</p>
              </div>
            )}

            <MedicinePagination
              pagination={pagination}
              onLimitChange={onLimitChange}
              onPageChange={onPageChange}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}
