/**
 * export.ts
 * -----------------------------------------------------------------------
 * Generic tabular export helpers used by report.controller.ts for
 * ?format=csv / xlsx / pdf on every report endpoint. Kept generic
 * (array-of-objects in, buffer out) so any report shape can be exported
 * without writing a bespoke exporter per report type.
 */
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';

export function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escape = (value: unknown) => {
    const str = value === null || value === undefined ? '' : String(value);
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const lines = [headers.join(','), ...rows.map((row) => headers.map((h) => escape(row[h])).join(','))];
  return lines.join('\n');
}

export async function toExcelBuffer(rows: Record<string, unknown>[], sheetName = 'Report'): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName);

  if (rows.length > 0) {
    const headers = Object.keys(rows[0]);
    sheet.columns = headers.map((h) => ({ header: h, key: h, width: Math.max(14, h.length + 2) }));
    sheet.getRow(1).font = { bold: true };
    rows.forEach((row) => sheet.addRow(row));
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

export async function toPdfBuffer(title: string, rows: Record<string, unknown>[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: 'A4', layout: 'landscape' });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(16).text(title, { align: 'center' });
    doc.moveDown();

    if (rows.length === 0) {
      doc.fontSize(11).text('No records found for the selected range.');
      doc.end();
      return;
    }

    const headers = Object.keys(rows[0]);
    const colWidth = (doc.page.width - 80) / headers.length;

    doc.fontSize(9).font('Helvetica-Bold');
    headers.forEach((h, i) => doc.text(h, 40 + i * colWidth, doc.y, { width: colWidth, continued: i < headers.length - 1 }));
    doc.moveDown(0.5);
    doc.font('Helvetica');

    rows.forEach((row) => {
      const y = doc.y;
      headers.forEach((h, i) => {
        const value = row[h] === null || row[h] === undefined ? '' : String(row[h]);
        doc.text(value, 40 + i * colWidth, y, { width: colWidth, continued: i < headers.length - 1 });
      });
      doc.moveDown(0.4);
      if (doc.y > doc.page.height - 60) doc.addPage({ margin: 40, size: 'A4', layout: 'landscape' });
    });

    doc.end();
  });
}
