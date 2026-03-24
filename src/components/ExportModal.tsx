"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import {
  X,
  FileText,
  FileJson,
  FileBadge,
  Download,
  ChevronRight,
  Check,
  Calendar,
  Tag,
  FileOutput,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { format, parseISO } from "date-fns";
import {
  Expense,
  Category,
  CATEGORIES,
  CATEGORY_COLORS,
  CATEGORY_ICONS,
} from "@/types/expense";
import { formatCurrency } from "@/utils/currency";
import { exportToCSV, exportToJSON, exportToPDF } from "@/utils/export";

// ─── Types ────────────────────────────────────────────────────────────────────

type ExportFormat = "csv" | "json" | "pdf";

interface ExportModalProps {
  expenses: Expense[];
  onClose: () => void;
}

const FORMAT_META: Record<
  ExportFormat,
  { label: string; ext: string; description: string; icon: React.ReactNode; color: string }
> = {
  csv: {
    label: "CSV",
    ext: ".csv",
    description: "Spreadsheet-compatible. Open in Excel, Google Sheets, or Numbers.",
    icon: <FileText size={18} />,
    color: "text-emerald-600 bg-emerald-50 border-emerald-200",
  },
  json: {
    label: "JSON",
    ext: ".json",
    description: "Structured data with metadata. Ideal for developers and apps.",
    icon: <FileJson size={18} />,
    color: "text-blue-600 bg-blue-50 border-blue-200",
  },
  pdf: {
    label: "PDF",
    ext: ".pdf",
    description: "Formatted report, ready to print or share.",
    icon: <FileBadge size={18} />,
    color: "text-rose-600 bg-rose-50 border-rose-200",
  },
};

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ExportModal({ expenses, onClose }: ExportModalProps) {
  const [format_type, setFormatType] = useState<ExportFormat>("csv");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<Set<Category>>(
    new Set(CATEGORIES)
  );
  const [filename, setFilename] = useState(
    `expenses-${new Date().toISOString().split("T")[0]}`
  );
  const [isExporting, setIsExporting] = useState(false);
  const [exported, setExported] = useState(false);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  // Filtered preview data
  const filtered = useMemo(() => {
    return expenses.filter((e) => {
      if (dateFrom && e.date < dateFrom) return false;
      if (dateTo && e.date > dateTo) return false;
      if (!selectedCategories.has(e.category)) return false;
      return true;
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [expenses, dateFrom, dateTo, selectedCategories]);

  const totalAmount = useMemo(
    () => filtered.reduce((s, e) => s + e.amount, 0),
    [filtered]
  );

  // Category toggle
  const toggleCategory = useCallback((cat: Category) => {
    setSelectedCategories((prev) => {
      const next = new Set(prev);
      next.has(cat) ? next.delete(cat) : next.add(cat);
      return next;
    });
  }, []);

  const toggleAllCategories = useCallback(() => {
    setSelectedCategories((prev) =>
      prev.size === CATEGORIES.length ? new Set() : new Set(CATEGORIES)
    );
  }, []);

  // Export handler
  async function handleExport() {
    if (filtered.length === 0) return;
    setIsExporting(true);
    setExported(false);

    // Small delay for loading state UX
    await new Promise((r) => setTimeout(r, 600));

    try {
      const name = filename.trim() || `expenses-${new Date().toISOString().split("T")[0]}`;
      if (format_type === "csv") exportToCSV(filtered, name);
      else if (format_type === "json") exportToJSON(filtered, name);
      else exportToPDF(filtered, name);

      setExported(true);
      setTimeout(() => setExported(false), 3000);
    } finally {
      setIsExporting(false);
    }
  }

  const meta = FORMAT_META[format_type];
  const allSelected = selectedCategories.size === CATEGORIES.length;
  const noneSelected = selectedCategories.size === 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative z-10 bg-white rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[92vh] animate-in">
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">
              <FileOutput size={16} className="text-white" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-gray-900">Export Data</h2>
              <p className="text-xs text-gray-400">Configure and download your expense data</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* ── Scrollable Body ── */}
        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-6">

          {/* Format selector */}
          <section>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Export Format
            </label>
            <div className="grid grid-cols-3 gap-3">
              {(["csv", "json", "pdf"] as ExportFormat[]).map((fmt) => {
                const m = FORMAT_META[fmt];
                const active = format_type === fmt;
                return (
                  <button
                    key={fmt}
                    onClick={() => setFormatType(fmt)}
                    className={`relative flex flex-col gap-2 p-4 rounded-xl border-2 text-left transition-all ${
                      active
                        ? "border-brand-500 bg-brand-50"
                        : "border-gray-200 hover:border-gray-300 bg-white"
                    }`}
                  >
                    {active && (
                      <span className="absolute top-2.5 right-2.5 w-4 h-4 bg-brand-500 rounded-full flex items-center justify-center">
                        <Check size={10} className="text-white" />
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-xs font-semibold w-fit ${m.color}`}
                    >
                      {m.icon} {m.label}
                    </span>
                    <p className="text-xs text-gray-500 leading-snug">{m.description}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Date range */}
          <section>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              <Calendar size={12} /> Date Range
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">From</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 hover:border-gray-400 transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">To</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 hover:border-gray-400 transition-colors"
                />
              </div>
            </div>
            {dateFrom && dateTo && dateFrom > dateTo && (
              <p className="mt-2 flex items-center gap-1 text-xs text-amber-600">
                <AlertCircle size={12} /> "From" date is after "To" date
              </p>
            )}
          </section>

          {/* Category filter */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                <Tag size={12} /> Categories
              </label>
              <button
                onClick={toggleAllCategories}
                className="text-xs text-brand-600 hover:text-brand-800 font-medium transition-colors"
              >
                {allSelected ? "Deselect all" : "Select all"}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {CATEGORIES.map((cat) => {
                const isSelected = selectedCategories.has(cat);
                return (
                  <button
                    key={cat}
                    onClick={() => toggleCategory(cat)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-all ${
                      isSelected
                        ? "border-transparent text-white"
                        : "border-gray-200 text-gray-500 bg-white hover:bg-gray-50"
                    }`}
                    style={
                      isSelected
                        ? { backgroundColor: CATEGORY_COLORS[cat] }
                        : {}
                    }
                  >
                    <span>{CATEGORY_ICONS[cat]}</span>
                    <span className="font-medium truncate">{cat}</span>
                  </button>
                );
              })}
            </div>
            {noneSelected && (
              <p className="mt-2 flex items-center gap-1 text-xs text-amber-600">
                <AlertCircle size={12} /> Select at least one category to export
              </p>
            )}
          </section>

          {/* Filename */}
          <section>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
              Filename
            </label>
            <div className="flex items-center gap-0 rounded-lg border border-gray-300 focus-within:ring-2 focus-within:ring-brand-500 focus-within:border-brand-500 overflow-hidden">
              <input
                type="text"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                className="flex-1 px-3 py-2.5 text-sm focus:outline-none bg-white"
                placeholder="expenses-2024-03-24"
              />
              <span className="px-3 py-2.5 bg-gray-50 border-l border-gray-300 text-sm text-gray-500 font-mono">
                {meta.ext}
              </span>
            </div>
          </section>

          {/* Preview table */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Preview
              </label>
              {/* Summary badge */}
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-brand-50 text-brand-700 rounded-full text-xs font-semibold">
                  {filtered.length} record{filtered.length !== 1 ? "s" : ""}
                </span>
                {filtered.length > 0 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full text-xs font-semibold">
                    {formatCurrency(totalAmount)}
                  </span>
                )}
              </div>
            </div>

            <div className="border border-gray-200 rounded-xl overflow-hidden">
              {filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                  <div className="text-3xl mb-2">📭</div>
                  <p className="text-sm font-medium">No records match your filters</p>
                  <p className="text-xs mt-1">Adjust the date range or category selection</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto max-h-52 overflow-y-auto">
                    <table className="w-full text-sm">
                      <thead className="sticky top-0 bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">Date</th>
                          <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Category</th>
                          <th className="text-right px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Amount</th>
                          <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Description</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {filtered.slice(0, 50).map((expense) => (
                          <tr key={expense.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-4 py-2.5 text-gray-600 whitespace-nowrap text-xs">
                              {format(parseISO(expense.date), "MMM d, yyyy")}
                            </td>
                            <td className="px-4 py-2.5">
                              <span
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium"
                                style={{
                                  backgroundColor: `${CATEGORY_COLORS[expense.category]}18`,
                                  color: CATEGORY_COLORS[expense.category],
                                }}
                              >
                                {CATEGORY_ICONS[expense.category]} {expense.category}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-right font-semibold text-gray-900 whitespace-nowrap text-xs">
                              {formatCurrency(expense.amount)}
                            </td>
                            <td className="px-4 py-2.5 text-gray-500 max-w-[180px] truncate text-xs">
                              {expense.description || <span className="italic">No description</span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {filtered.length > 50 && (
                    <div className="px-4 py-2.5 border-t border-gray-100 bg-gray-50 text-xs text-gray-400 text-center">
                      Showing first 50 of {filtered.length} records — all {filtered.length} will be exported
                    </div>
                  )}
                  {/* Total row */}
                  <div className="px-4 py-2.5 border-t border-gray-200 bg-gray-50 flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-600">
                      Total ({filtered.length} records)
                    </span>
                    <span className="text-sm font-bold text-gray-900">
                      {formatCurrency(totalAmount)}
                    </span>
                  </div>
                </>
              )}
            </div>
          </section>
        </div>

        {/* ── Footer ── */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl flex-shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2.5 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded-lg transition-colors"
          >
            Cancel
          </button>

          <button
            onClick={handleExport}
            disabled={filtered.length === 0 || isExporting || noneSelected}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm ${
              filtered.length === 0 || noneSelected
                ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                : exported
                ? "bg-emerald-500 text-white"
                : "bg-brand-600 hover:bg-brand-700 text-white"
            }`}
          >
            {isExporting ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Exporting…
              </>
            ) : exported ? (
              <>
                <Check size={15} />
                Exported!
              </>
            ) : (
              <>
                <Download size={15} />
                Export {filtered.length > 0 ? `${filtered.length} record${filtered.length !== 1 ? "s" : ""}` : ""}
                <ChevronRight size={14} className="opacity-70" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
