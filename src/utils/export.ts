import { Expense, CATEGORY_ICONS } from "@/types/expense";
import { format, parseISO } from "date-fns";
import { formatCurrency } from "./currency";

// ─── CSV ──────────────────────────────────────────────────────────────────────

export function exportToCSV(expenses: Expense[], filename = "expenses"): void {
  const headers = ["Date", "Category", "Amount", "Description"];
  const rows = expenses.map((e) => [
    e.date,
    e.category,
    e.amount.toFixed(2),
    `"${e.description.replace(/"/g, '""')}"`,
  ]);

  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  triggerDownload(csv, `${filename}.csv`, "text/csv;charset=utf-8;");
}

// ─── JSON ─────────────────────────────────────────────────────────────────────

export function exportToJSON(expenses: Expense[], filename = "expenses"): void {
  const payload = {
    exported_at: new Date().toISOString(),
    total_records: expenses.length,
    total_amount: expenses.reduce((s, e) => s + e.amount, 0),
    expenses: expenses.map((e) => ({
      id: e.id,
      date: e.date,
      category: e.category,
      amount: e.amount,
      description: e.description,
    })),
  };

  const json = JSON.stringify(payload, null, 2);
  triggerDownload(json, `${filename}.json`, "application/json");
}

// ─── PDF (print window) ───────────────────────────────────────────────────────

export function exportToPDF(expenses: Expense[], filename = "expenses"): void {
  const totalAmount = expenses.reduce((s, e) => s + e.amount, 0);
  const generatedAt = format(new Date(), "MMMM d, yyyy 'at' h:mm a");

  const rows = expenses
    .map(
      (e) => `
      <tr>
        <td>${format(parseISO(e.date), "MMM d, yyyy")}</td>
        <td><span class="badge">${CATEGORY_ICONS[e.category]} ${e.category}</span></td>
        <td class="amount">${formatCurrency(e.amount)}</td>
        <td class="desc">${e.description || "—"}</td>
      </tr>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${filename}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #111; padding: 40px; font-size: 13px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 32px; border-bottom: 2px solid #6366f1; padding-bottom: 16px; }
    .logo { font-size: 22px; font-weight: 700; color: #4f46e5; }
    .logo span { font-size: 13px; font-weight: 400; color: #6b7280; display: block; margin-top: 2px; }
    .meta { text-align: right; color: #6b7280; font-size: 12px; line-height: 1.6; }
    .summary { display: flex; gap: 24px; margin-bottom: 28px; }
    .stat { background: #f5f3ff; border: 1px solid #e0e7ff; border-radius: 10px; padding: 14px 20px; flex: 1; }
    .stat-label { font-size: 11px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px; }
    .stat-value { font-size: 20px; font-weight: 700; color: #4f46e5; }
    table { width: 100%; border-collapse: collapse; }
    thead tr { background: #4f46e5; color: white; }
    thead th { padding: 10px 14px; text-align: left; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
    tbody tr { border-bottom: 1px solid #f1f5f9; }
    tbody tr:nth-child(even) { background: #fafafa; }
    tbody td { padding: 10px 14px; vertical-align: middle; }
    .badge { background: #ede9fe; color: #5b21b6; padding: 2px 8px; border-radius: 12px; font-size: 11px; white-space: nowrap; }
    .amount { font-weight: 600; color: #111; font-variant-numeric: tabular-nums; }
    .desc { color: #4b5563; max-width: 260px; }
    tfoot tr { background: #f5f3ff; font-weight: 700; }
    tfoot td { padding: 12px 14px; border-top: 2px solid #6366f1; }
    .footer { margin-top: 32px; color: #9ca3af; font-size: 11px; text-align: center; }
    @media print { body { padding: 20px; } }
  </style>
</head>
<body>
  <div class="header">
    <div class="logo">
      ExpenseTracker
      <span>Expense Report</span>
    </div>
    <div class="meta">
      <strong>${filename}</strong><br/>
      Generated: ${generatedAt}<br/>
      ${expenses.length} record${expenses.length !== 1 ? "s" : ""}
    </div>
  </div>

  <div class="summary">
    <div class="stat">
      <div class="stat-label">Total Records</div>
      <div class="stat-value">${expenses.length}</div>
    </div>
    <div class="stat">
      <div class="stat-label">Total Amount</div>
      <div class="stat-value">${formatCurrency(totalAmount)}</div>
    </div>
    <div class="stat">
      <div class="stat-label">Average per Expense</div>
      <div class="stat-value">${expenses.length > 0 ? formatCurrency(totalAmount / expenses.length) : "$0.00"}</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Category</th>
        <th>Amount</th>
        <th>Description</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
    <tfoot>
      <tr>
        <td colspan="2">Total (${expenses.length} records)</td>
        <td class="amount">${formatCurrency(totalAmount)}</td>
        <td></td>
      </tr>
    </tfoot>
  </table>

  <div class="footer">Generated by ExpenseTracker · ${generatedAt}</div>
  <script>window.onload = () => { window.print(); }<\/script>
</body>
</html>`;

  const printWin = window.open("", "_blank", "width=900,height=700");
  if (!printWin) return;
  printWin.document.write(html);
  printWin.document.close();
}

// ─── Internal helper ──────────────────────────────────────────────────────────

function triggerDownload(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
