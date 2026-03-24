import { format, parseISO, getYear, getMonth } from "date-fns";
import { Expense, Category, CATEGORIES } from "@/types/expense";
import { formatCurrency } from "./currency";

// ─── Templates ────────────────────────────────────────────────────────────────

export interface ExportTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  accentColor: string;
  bgColor: string;
  tags: string[];
  buildCSV: (expenses: Expense[]) => string;
  buildJSON: (expenses: Expense[]) => object;
  buildHTMLRows: (expenses: Expense[]) => string;
  buildHTMLHeaders: () => string;
}

export const EXPORT_TEMPLATES: ExportTemplate[] = [
  {
    id: "full",
    name: "Full Export",
    description: "Every expense with all fields. Perfect for data backup or migration.",
    icon: "📦",
    accentColor: "#6366f1",
    bgColor: "#eef2ff",
    tags: ["Backup", "Complete"],
    buildCSV: (expenses) => {
      const headers = ["Date", "Category", "Amount", "Description"];
      const rows = expenses.map((e) => [
        e.date, e.category, e.amount.toFixed(2),
        `"${e.description.replace(/"/g, '""')}"`,
      ]);
      return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    },
    buildJSON: (expenses) => ({
      exported_at: new Date().toISOString(),
      total_records: expenses.length,
      total_amount: expenses.reduce((s, e) => s + e.amount, 0),
      expenses: expenses.map((e) => ({ id: e.id, date: e.date, category: e.category, amount: e.amount, description: e.description })),
    }),
    buildHTMLHeaders: () => "<th>Date</th><th>Category</th><th>Amount</th><th>Description</th>",
    buildHTMLRows: (expenses) => expenses.map((e) =>
      `<tr><td>${format(parseISO(e.date), "MMM d, yyyy")}</td><td>${e.category}</td><td>${formatCurrency(e.amount)}</td><td>${e.description}</td></tr>`
    ).join(""),
  },
  {
    id: "tax",
    name: "Tax Report",
    description: "Grouped by category with annual totals. Ready for your accountant.",
    icon: "🧾",
    accentColor: "#f59e0b",
    bgColor: "#fffbeb",
    tags: ["Tax", "Annual", "Accounting"],
    buildCSV: (expenses) => {
      const year = expenses[0] ? getYear(parseISO(expenses[0].date)) : new Date().getFullYear();
      const byCat = CATEGORIES.map((cat) => {
        const catExpenses = expenses.filter((e) => e.category === cat);
        return { cat, total: catExpenses.reduce((s, e) => s + e.amount, 0), count: catExpenses.length };
      }).filter((r) => r.count > 0);

      const detailRows = expenses.map((e) => [
        e.date, getYear(parseISO(e.date)), e.category, e.amount.toFixed(2),
        `"${e.description.replace(/"/g, '""')}"`,
      ]);
      const summaryRows = byCat.map((r) => ["", "", `SUBTOTAL: ${r.cat}`, r.total.toFixed(2), `${r.count} transactions`]);

      return [
        `Tax Year Export — ${year}`,
        "",
        "Date,Tax Year,Category,Amount,Description",
        ...detailRows.map((r) => r.join(",")),
        "",
        "--- Category Totals ---",
        "Category,Total,Transactions",
        ...summaryRows.map((r) => `${r[2].replace("SUBTOTAL: ", "")},${r[3]},${r[4]}`),
        "",
        `GRAND TOTAL,${expenses.reduce((s, e) => s + e.amount, 0).toFixed(2)},${expenses.length} transactions`,
      ].join("\n");
    },
    buildJSON: (expenses) => {
      const byCat: Record<string, { total: number; count: number; expenses: typeof expenses }> = {};
      for (const e of expenses) {
        if (!byCat[e.category]) byCat[e.category] = { total: 0, count: 0, expenses: [] };
        byCat[e.category].total += e.amount;
        byCat[e.category].count += 1;
        byCat[e.category].expenses.push(e);
      }
      return {
        report_type: "tax",
        generated_at: new Date().toISOString(),
        grand_total: expenses.reduce((s, e) => s + e.amount, 0),
        categories: byCat,
      };
    },
    buildHTMLHeaders: () => "<th>Date</th><th>Tax Year</th><th>Category</th><th>Amount</th><th>Description</th>",
    buildHTMLRows: (expenses) => expenses.map((e) =>
      `<tr><td>${format(parseISO(e.date), "MMM d, yyyy")}</td><td>${getYear(parseISO(e.date))}</td><td>${e.category}</td><td>${formatCurrency(e.amount)}</td><td>${e.description}</td></tr>`
    ).join(""),
  },
  {
    id: "monthly",
    name: "Monthly Summary",
    description: "Month-over-month totals with trend data. Great for budget reviews.",
    icon: "📅",
    accentColor: "#3b82f6",
    bgColor: "#eff6ff",
    tags: ["Monthly", "Trends", "Budget"],
    buildCSV: (expenses) => {
      const byMonth: Record<string, { total: number; count: number }> = {};
      for (const e of expenses) {
        const key = e.date.slice(0, 7);
        if (!byMonth[key]) byMonth[key] = { total: 0, count: 0 };
        byMonth[key].total += e.amount;
        byMonth[key].count += 1;
      }
      const rows = Object.entries(byMonth).sort(([a], [b]) => a.localeCompare(b)).map(([month, { total, count }]) =>
        [month, total.toFixed(2), count.toString()]
      );
      return ["Month,Total Amount,Transaction Count", ...rows.map((r) => r.join(","))].join("\n");
    },
    buildJSON: (expenses) => {
      const byMonth: Record<string, { total: number; count: number; expenses: typeof expenses }> = {};
      for (const e of expenses) {
        const key = e.date.slice(0, 7);
        if (!byMonth[key]) byMonth[key] = { total: 0, count: 0, expenses: [] };
        byMonth[key].total += e.amount;
        byMonth[key].count += 1;
        byMonth[key].expenses.push(e);
      }
      return { report_type: "monthly_summary", generated_at: new Date().toISOString(), months: byMonth };
    },
    buildHTMLHeaders: () => "<th>Month</th><th>Total</th><th>Transactions</th><th>Avg / Transaction</th>",
    buildHTMLRows: (expenses) => {
      const byMonth: Record<string, { total: number; count: number }> = {};
      for (const e of expenses) {
        const key = e.date.slice(0, 7);
        if (!byMonth[key]) byMonth[key] = { total: 0, count: 0 };
        byMonth[key].total += e.amount;
        byMonth[key].count += 1;
      }
      return Object.entries(byMonth).sort(([a], [b]) => b.localeCompare(a)).map(([month, { total, count }]) =>
        `<tr><td>${format(parseISO(month + "-01"), "MMMM yyyy")}</td><td>${formatCurrency(total)}</td><td>${count}</td><td>${formatCurrency(total / count)}</td></tr>`
      ).join("");
    },
  },
  {
    id: "category",
    name: "Category Analysis",
    description: "Spending breakdown with percentages. Ideal for financial reviews.",
    icon: "📊",
    accentColor: "#8b5cf6",
    bgColor: "#f5f3ff",
    tags: ["Analytics", "Categories", "Insights"],
    buildCSV: (expenses) => {
      const total = expenses.reduce((s, e) => s + e.amount, 0);
      const rows = CATEGORIES.map((cat) => {
        const catExp = expenses.filter((e) => e.category === cat);
        const catTotal = catExp.reduce((s, e) => s + e.amount, 0);
        return [cat, catTotal.toFixed(2), catExp.length.toString(), total > 0 ? ((catTotal / total) * 100).toFixed(1) + "%" : "0%", catExp.length > 0 ? (catTotal / catExp.length).toFixed(2) : "0.00"];
      }).filter((r) => parseFloat(r[1]) > 0);
      return ["Category,Total,Count,% of Total,Avg per Transaction", ...rows.map((r) => r.join(","))].join("\n");
    },
    buildJSON: (expenses) => {
      const total = expenses.reduce((s, e) => s + e.amount, 0);
      return {
        report_type: "category_analysis",
        generated_at: new Date().toISOString(),
        grand_total: total,
        categories: Object.fromEntries(CATEGORIES.map((cat) => {
          const catExp = expenses.filter((e) => e.category === cat);
          const catTotal = catExp.reduce((s, e) => s + e.amount, 0);
          return [cat, { total: catTotal, count: catExp.length, percentage: total > 0 ? catTotal / total : 0, avg: catExp.length > 0 ? catTotal / catExp.length : 0 }];
        })),
      };
    },
    buildHTMLHeaders: () => "<th>Category</th><th>Total</th><th>Count</th><th>% of Total</th><th>Avg</th>",
    buildHTMLRows: (expenses) => {
      const total = expenses.reduce((s, e) => s + e.amount, 0);
      return CATEGORIES.map((cat) => {
        const catExp = expenses.filter((e) => e.category === cat);
        const catTotal = catExp.reduce((s, e) => s + e.amount, 0);
        if (catTotal === 0) return "";
        return `<tr><td>${cat}</td><td>${formatCurrency(catTotal)}</td><td>${catExp.length}</td><td>${total > 0 ? ((catTotal / total) * 100).toFixed(1) : "0"}%</td><td>${catExp.length > 0 ? formatCurrency(catTotal / catExp.length) : "$0.00"}</td></tr>`;
      }).filter(Boolean).join("");
    },
  },
  {
    id: "budget",
    name: "Budget Tracker",
    description: "Formatted for budget spreadsheets with running totals.",
    icon: "💰",
    accentColor: "#10b981",
    bgColor: "#ecfdf5",
    tags: ["Budget", "Planning", "Spreadsheet"],
    buildCSV: (expenses) => {
      let running = 0;
      const rows = [...expenses].sort((a, b) => a.date.localeCompare(b.date)).map((e) => {
        running += e.amount;
        return [e.date, e.category, e.amount.toFixed(2), running.toFixed(2), `"${e.description.replace(/"/g, '""')}"`];
      });
      return ["Date,Category,Amount,Running Total,Description", ...rows.map((r) => r.join(","))].join("\n");
    },
    buildJSON: (expenses) => {
      let running = 0;
      return {
        report_type: "budget_tracker",
        generated_at: new Date().toISOString(),
        entries: [...expenses].sort((a, b) => a.date.localeCompare(b.date)).map((e) => {
          running += e.amount;
          return { ...e, running_total: running };
        }),
      };
    },
    buildHTMLHeaders: () => "<th>Date</th><th>Category</th><th>Amount</th><th>Running Total</th><th>Description</th>",
    buildHTMLRows: (expenses) => {
      let running = 0;
      return [...expenses].sort((a, b) => a.date.localeCompare(b.date)).map((e) => {
        running += e.amount;
        return `<tr><td>${format(parseISO(e.date), "MMM d, yyyy")}</td><td>${e.category}</td><td>${formatCurrency(e.amount)}</td><td>${formatCurrency(running)}</td><td>${e.description}</td></tr>`;
      }).join("");
    },
  },
];

// ─── Download helpers ─────────────────────────────────────────────────────────

function triggerDownload(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export function downloadTemplateCSV(template: ExportTemplate, expenses: Expense[], filename: string) {
  triggerDownload(template.buildCSV(expenses), `${filename}.csv`, "text/csv;charset=utf-8;");
}

export function downloadTemplateJSON(template: ExportTemplate, expenses: Expense[], filename: string) {
  triggerDownload(JSON.stringify(template.buildJSON(expenses), null, 2), `${filename}.json`, "application/json");
}

export function downloadTemplatePDF(template: ExportTemplate, expenses: Expense[], filename: string) {
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${filename}</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box} body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#111;padding:40px;font-size:13px}
  .header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:28px;padding-bottom:16px;border-bottom:3px solid ${template.accentColor}}
  .logo{font-size:20px;font-weight:800;color:${template.accentColor}} .logo span{font-size:12px;font-weight:400;color:#6b7280;display:block;margin-top:3px}
  .badge{display:inline-block;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:600;background:${template.bgColor};color:${template.accentColor};margin-bottom:4px}
  .stats{display:flex;gap:16px;margin-bottom:24px}
  .stat{flex:1;background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:12px 16px}
  .stat-label{font-size:10px;color:#6b7280;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:4px}
  .stat-value{font-size:18px;font-weight:700;color:${template.accentColor}}
  table{width:100%;border-collapse:collapse} thead tr{background:${template.accentColor};color:#fff}
  thead th{padding:9px 12px;text-align:left;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em}
  tbody tr{border-bottom:1px solid #f1f5f9} tbody tr:nth-child(even){background:#fafafa}
  tbody td{padding:9px 12px;vertical-align:middle;font-size:12px}
  tfoot tr{background:${template.bgColor}} tfoot td{padding:10px 12px;border-top:2px solid ${template.accentColor};font-weight:700}
  .footer{margin-top:24px;color:#9ca3af;font-size:11px;text-align:center}
  @media print{body{padding:20px}}
</style></head><body>
<div class="header">
  <div class="logo">${template.icon} ${template.name}<span>${filename}</span></div>
  <div style="text-align:right;color:#6b7280;font-size:12px">
    <div class="badge">${template.tags.join(" · ")}</div><br/>
    Generated: ${format(new Date(), "MMMM d, yyyy 'at' h:mm a")}<br/>${expenses.length} records
  </div>
</div>
<div class="stats">
  <div class="stat"><div class="stat-label">Records</div><div class="stat-value">${expenses.length}</div></div>
  <div class="stat"><div class="stat-label">Total</div><div class="stat-value">${formatCurrency(total)}</div></div>
  <div class="stat"><div class="stat-label">Average</div><div class="stat-value">${expenses.length > 0 ? formatCurrency(total / expenses.length) : "$0.00"}</div></div>
</div>
<table><thead><tr>${template.buildHTMLHeaders()}</tr></thead>
<tbody>${template.buildHTMLRows(expenses)}</tbody>
<tfoot><tr><td colspan="2"><strong>Total</strong></td><td><strong>${formatCurrency(total)}</strong></td><td colspan="10"></td></tr></tfoot>
</table>
<div class="footer">Generated by ExpenseTracker · ${new Date().toISOString()}</div>
<script>window.onload=()=>{window.print()}<\/script></body></html>`;
  const w = window.open("", "_blank", "width=960,height=720");
  if (!w) return;
  w.document.write(html);
  w.document.close();
}
