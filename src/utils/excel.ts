import * as xlsx from "xlsx";

/**
 * Convierte un arreglo de objetos JSON en un Buffer de Excel (formato .xlsx).
 * @param data   Datos planos que se escribirán en la hoja.
 * @param sheetName  Nombre de la pestaña. Por defecto "Sheet1".
 */
export function jsonToXlsxBuffer(
  data: unknown[],
  sheetName = "Sheet1"
): Buffer {
  const worksheet = xlsx.utils.json_to_sheet(data);
  const workbook = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(workbook, worksheet, sheetName);
  return xlsx.write(workbook, { bookType: "xlsx", type: "buffer" });
}
