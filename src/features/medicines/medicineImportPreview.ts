import { medicineImportColumns } from "@/features/medicines/constants";
import type {
  MedicineImportPreview,
  MedicineImportPreviewRow,
} from "@/features/medicines/types";

const getDisplayValue = (value: unknown) => {
  if (value == null) return "";
  return String(value).trim();
};

export async function parseMedicineImportFile(
  file: File,
): Promise<MedicineImportPreview> {
  const XLSX = await import("xlsx");
  const workbook = XLSX.read(await file.arrayBuffer(), {
    cellDates: true,
    type: "array",
  });
  const sheetName = workbook.SheetNames[0];

  if (!sheetName) {
    throw new Error("The Excel file does not contain a worksheet");
  }

  const sheet = workbook.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    defval: "",
    header: 1,
    raw: false,
  });
  const headers = (matrix[0] || []).map(getDisplayValue);
  const missingColumns = medicineImportColumns.filter(
    (column) => !headers.includes(column),
  );

  const rows: MedicineImportPreviewRow[] = matrix
    .slice(1)
    .map((cells, index) => ({ cells, rowNumber: index + 2 }))
    .filter(({ cells }) => cells.some((cell) => getDisplayValue(cell) !== ""))
    .map(({ cells, rowNumber }) => {
      const values = Object.fromEntries(
        medicineImportColumns.map((column) => {
          const columnIndex = headers.indexOf(column);
          return [
            column,
            columnIndex >= 0 ? getDisplayValue(cells[columnIndex]) : "",
          ];
        }),
      );

      const issue = !values.name
        ? "Medicine name missing"
        : !values.batch_number
          ? "Batch number missing"
          : undefined;
      return {
        action: issue ? "skip" as const : "insert" as const,
        isValid: !issue,
        issue,
        rowNumber,
        values,
      };
    });
  const validRows = rows.filter((row) => row.isValid).length;

  return {
    headers,
    invalidRows: rows.length - validRows,
    insertRows: validRows,
    missingColumns: [...missingColumns],
    rows,
    sheetName,
    totalRows: rows.length,
    updateRows: 0,
    validRows,
  };
}
