import { format } from "date-fns";
import { CalendarIcon, FileText, Trash2, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { labTestTypes } from "@/components/patients/lab-reports/types";

type LabReportFormProps = {
  dateInput: string;
  editingId: string | null;
  fileInputRef: React.RefObject<HTMLInputElement>;
  formData: {
    testName: string;
    date: Date;
    status: "Pending" | "Processing" | "Completed";
    result: string;
    fileName: string;
    fileData: string;
  };
  onCancel: () => void;
  onDateInputChange: (value: string) => void;
  onFileUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveFile: () => void;
  onSave: () => void;
  savingReport: boolean;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
};

export function LabReportForm(props: LabReportFormProps) {
  return (
    <div className="space-y-4 rounded-lg border bg-muted/30 p-4">
      <h4 className="font-medium">{props.editingId ? "Edit Lab Report" : "New Lab Report"}</h4>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>Test Name *</Label>
          <Select value={props.formData.testName} onValueChange={(value) => props.setFormData((prev: any) => ({ ...prev, testName: value }))}>
            <SelectTrigger>
              <SelectValue placeholder="Select test" />
            </SelectTrigger>
            <SelectContent>
              {labTestTypes.map((test) => (
                <SelectItem key={test} value={test}>
                  {test}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Date *</Label>
          <Popover>
            <PopoverTrigger asChild>
              <div className="relative">
                <Input
                  type="text"
                  placeholder="DD/MM/YYYY"
                  value={props.dateInput}
                  onChange={(event) => props.onDateInputChange(event.target.value)}
                  className="pr-10"
                />
                <CalendarIcon className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" />
              </div>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={props.formData.date}
                onSelect={(date) => {
                  if (!date) return;
                  props.setFormData((prev: any) => ({ ...prev, date }));
                  props.onDateInputChange(format(date, "dd/MM/yyyy"));
                }}
                numberOfMonths={1}
                className="pointer-events-auto"
              />
            </PopoverContent>
          </Popover>
        </div>
        <div className="space-y-2">
          <Label>Status</Label>
          <Select value={props.formData.status} onValueChange={(value: "Pending" | "Processing" | "Completed") => props.setFormData((prev: any) => ({ ...prev, status: value }))}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Pending">Pending</SelectItem>
              <SelectItem value="Processing">Processing</SelectItem>
              <SelectItem value="Completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label>Result</Label>
        <Textarea
          value={props.formData.result}
          onChange={(event) => props.setFormData((prev: any) => ({ ...prev, result: event.target.value }))}
          placeholder="Enter test results..."
          rows={4}
        />
      </div>
      <div className="space-y-2">
        <Label>Upload Report File (PDF, Image - Max 5MB)</Label>
        <div className="flex items-center gap-2">
          <input
            ref={props.fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
            onChange={props.onFileUpload}
            className="hidden"
          />
          <Button type="button" variant="outline" onClick={() => props.fileInputRef.current?.click()} className="gap-2">
            <Upload className="h-4 w-4" />
            Choose File
          </Button>
          {props.formData.fileName ? (
            <div className="flex items-center gap-2 rounded-md bg-muted px-3 py-1.5">
              <FileText className="h-4 w-4 text-primary" />
              <span className="max-w-[200px] truncate text-sm">{props.formData.fileName}</span>
              <Button type="button" variant="ghost" size="icon" className="h-5 w-5" onClick={props.onRemoveFile}>
                <Trash2 className="h-3 w-3 text-destructive" />
              </Button>
            </div>
          ) : null}
        </div>
      </div>
      <div className="flex gap-2">
        <Button onClick={props.onSave} disabled={props.savingReport}>
          {props.savingReport ? "Saving..." : props.editingId ? "Update" : "Save"}
        </Button>
        <Button variant="outline" onClick={props.onCancel} disabled={props.savingReport}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
