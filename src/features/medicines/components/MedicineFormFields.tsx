import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableDatePicker } from "@/components/ui/searchable-date-picker";
import type {
  MedicineFormData as FormData,
  MedicineFormErrors as Errors,
} from "@/features/medicines/types";

export function MedicineFormFields({
  errors,
  formData,
  onChange,
}: {
  errors: Errors;
  formData: FormData;
  onChange: (field: keyof FormData, value: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 [&_input]:h-11 [&_input]:border-slate-300 [&_input]:bg-white [&_input]:text-base sm:[&_input]:text-sm [&_label]:text-sm [&_label]:font-medium [&_label]:text-slate-700">
      <div className="col-span-1 space-y-2 sm:col-span-2">
        <Label>Medicine Name <span className="text-destructive">*</span></Label>
        <Input
          value={formData.name}
          onChange={(event) => onChange("name", event.target.value)}
          placeholder="e.g., Paracetamol 500mg"
          className={errors.name ? "border-red-500 focus:ring-red-500" : ""}
        />
        {errors.name ? <p className="mt-1 text-sm text-red-500">{errors.name}</p> : null}
      </div>

      <div className="space-y-2">
        <Label>Generic Name</Label>
        <Input
          value={formData.generic_name}
          onChange={(event) => onChange("generic_name", event.target.value)}
          placeholder="e.g., Paracetamol"
        />
      </div>

      <div className="space-y-2">
        <Label>Manufacturer <span className="text-destructive">*</span></Label>
        <Input
          value={formData.manufacturer}
          onChange={(event) => onChange("manufacturer", event.target.value)}
          placeholder="e.g., Sun Pharma"
          className={errors.manufacturer ? "border-red-500 focus:ring-red-500" : ""}
        />
        {errors.manufacturer ? <p className="mt-1 text-sm text-red-500">{errors.manufacturer}</p> : null}
      </div>

      <div className="space-y-2">
        <Label>Category <span className="text-destructive">*</span></Label>
        <Input
          value={formData.category}
          onChange={(event) => onChange("category", event.target.value)}
          placeholder="e.g., Analgesic"
          className={errors.category ? "border-red-500 focus:ring-red-500" : ""}
        />
        {errors.category ? <p className="mt-1 text-sm text-red-500">{errors.category}</p> : null}
      </div>

      <div className="space-y-2">
        <Label>Form</Label>
        <Input
          value={formData.form}
          onChange={(event) => onChange("form", event.target.value)}
          placeholder="e.g., Tablet, Capsule"
        />
      </div>

      <div className="space-y-2">
        <Label>Batch Number <span className="text-destructive">*</span></Label>
        <Input
          value={formData.batch_number}
          onChange={(event) => onChange("batch_number", event.target.value)}
          placeholder="e.g., BTH001"
          className={errors.batch_number ? "border-red-500 focus:ring-red-500" : ""}
        />
        {errors.batch_number ? <p className="mt-1 text-sm text-red-500">{errors.batch_number}</p> : null}
      </div>

      <div className="space-y-2">
        <Label>Expiry Date <span className="text-destructive">*</span></Label>
        <SearchableDatePicker
          value={formData.expiry_date}
          onValueChange={(value) => onChange("expiry_date", value)}
          placeholder="Select expiry date"
          fromYear={new Date().getFullYear() - 10}
          toYear={new Date().getFullYear() + 30}
          invalid={Boolean(errors.expiry_date)}
          className="h-11 border-slate-300 bg-white text-base sm:text-sm"
        />
        {errors.expiry_date ? <p className="mt-1 text-sm text-red-500">{errors.expiry_date}</p> : null}
      </div>

      <div className="space-y-2">
        <Label>Unit Price <span className="text-destructive">*</span></Label>
        <Input
          type="number"
          step="0.01"
          min="0.01"
          value={formData.unit_price}
          onChange={(event) => onChange("unit_price", event.target.value)}
          onKeyDown={(event) => {
            if (["-", "e", "E", "+"].includes(event.key)) {
              event.preventDefault();
            }
          }}
          placeholder="0.00"
          className={errors.unit_price ? "border-red-500 focus:ring-red-500" : ""}
        />
        {errors.unit_price ? <p className="mt-1 text-sm text-red-500">{errors.unit_price}</p> : null}
      </div>

      <div className="space-y-2">
        <Label>Stock Quantity <span className="text-destructive">*</span></Label>
        <Input
          type="number"
          min="0"
          value={formData.stock_quantity}
          onChange={(event) => onChange("stock_quantity", event.target.value)}
          placeholder="0"
          className={errors.stock_quantity ? "border-red-500 focus:ring-red-500" : ""}
        />
        {errors.stock_quantity ? <p className="mt-1 text-sm text-red-500">{errors.stock_quantity}</p> : null}
      </div>

      <div className="space-y-2">
        <Label>Reorder Level <span className="text-destructive">*</span></Label>
        <Input
          type="number"
          min="0"
          value={formData.reorder_level}
          onChange={(event) => onChange("reorder_level", event.target.value)}
          placeholder="10"
          className={errors.reorder_level ? "border-red-500 focus:ring-red-500" : ""}
        />
        {errors.reorder_level ? <p className="mt-1 text-sm text-red-500">{errors.reorder_level}</p> : null}
      </div>

      <div className="space-y-2">
        <Label>GST Percent</Label>
        <Input
          type="number"
          step="0.01"
          min="0"
          max="100"
          value={formData.gst_percent}
          onChange={(event) => onChange("gst_percent", event.target.value)}
          placeholder="12"
        />
      </div>
    </div>
  );
}
