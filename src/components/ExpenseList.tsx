"use client";

import { useState, useMemo } from "react";
import {
  Search,
  Filter,
  Trash2,
  Edit2,
  ChevronDown,
  ChevronUp,
  X,
  CheckSquare,
  Square,
} from "lucide-react";
import { Expense, Category, CATEGORIES, CATEGORY_COLORS, CATEGORY_ICONS } from "@/types/expense";
import { filterExpenses } from "@/utils/analytics";
import { formatCurrency } from "@/utils/currency";
import { format, parseISO } from "date-fns";

interface ExpenseListProps {
  expenses: Expense[];
  onEdit: (expense: Expense) => void;
  onDelete: (id: string) => void;
  onDeleteMultiple: (ids: string[]) => void;
}

type SortField = "date" | "amount" | "category";
type SortDir = "asc" | "desc";

export default function ExpenseList({
  expenses,
  onEdit,
  onDelete,
  onDeleteMultiple,
}: ExpenseListProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<Category | "All">("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortField, setSortField] = useState<SortField>("date");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const result = filterExpenses(expenses, search, category, dateFrom, dateTo);
    return result.sort((a, b) => {
      let cmp = 0;
      if (sortField === "date") cmp = a.date.localeCompare(b.date);
      else if (sortField === "amount") cmp = a.amount - b.amount;
      else if (sortField === "category") cmp = a.category.localeCompare(b.category);
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [expenses, search, category, dateFrom, dateTo, sortField, sortDir]);

  const totalFiltered = filtered.reduce((s, e) => s + e.amount, 0);

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  }

  function SortIcon({ field }: { field: SortField }) {
    if (sortField !== field)
      return <ChevronDown size={14} className="text-gray-300" />;
    return sortDir === "asc" ? (
      <ChevronUp size={14} className="text-brand-500" />
    ) : (
      <ChevronDown size={14} className="text-brand-500" />
    );
  }

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (selected.size === filtered.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((e) => e.id)));
    }
  }

  function handleDeleteSelected() {
    onDeleteMultiple(Array.from(selected));
    setSelected(new Set());
  }

  function clearFilters() {
    setSearch("");
    setCategory("All");
    setDateFrom("");
    setDateTo("");
  }

  const hasFilters = search || category !== "All" || dateFrom || dateTo;

  return (
    <div className="space-y-4">
      {/* Search & Filter bar */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search expenses..."
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 hover:border-gray-400 transition-colors"
            />
          </div>
          <button
            onClick={() => setShowFilters((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
              showFilters || hasFilters
                ? "border-brand-400 bg-brand-50 text-brand-700"
                : "border-gray-300 text-gray-600 hover:bg-gray-50"
            }`}
          >
            <Filter size={16} />
            <span className="hidden sm:inline">Filters</span>
            {hasFilters && (
              <span className="w-2 h-2 rounded-full bg-brand-500 ml-0.5" />
            )}
          </button>
        </div>

        {showFilters && (
          <div className="mt-3 pt-3 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as Category | "All")
                }
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_ICONS[c]} {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                From
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                To
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>
        )}

        {hasFilters && (
          <button
            onClick={clearFilters}
            className="mt-2 flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 transition-colors"
          >
            <X size={12} /> Clear filters
          </button>
        )}
      </div>

      {/* Bulk actions */}
      {selected.size > 0 && (
        <div className="flex items-center justify-between bg-brand-50 border border-brand-200 rounded-xl px-4 py-3">
          <span className="text-sm font-medium text-brand-700">
            {selected.size} selected
          </span>
          <button
            onClick={handleDeleteSelected}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Trash2 size={14} /> Delete selected
          </button>
        </div>
      )}

      {/* Results info */}
      <div className="flex items-center justify-between px-1">
        <p className="text-sm text-gray-500">
          {filtered.length} expense{filtered.length !== 1 ? "s" : ""}
          {hasFilters ? " (filtered)" : ""}
        </p>
        {filtered.length > 0 && (
          <p className="text-sm font-medium text-gray-700">
            Total: {formatCurrency(totalFiltered)}
          </p>
        )}
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-12 flex flex-col items-center justify-center text-gray-400">
          <div className="text-5xl mb-3">
            {hasFilters ? "🔍" : "💳"}
          </div>
          <p className="text-base font-medium text-gray-500">
            {hasFilters ? "No expenses match your filters" : "No expenses yet"}
          </p>
          <p className="text-sm mt-1">
            {hasFilters
              ? "Try adjusting your search or filters"
              : "Add your first expense to get started"}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="w-10 px-4 py-3">
                    <button onClick={toggleSelectAll}>
                      {selected.size === filtered.length && filtered.length > 0 ? (
                        <CheckSquare size={16} className="text-brand-500" />
                      ) : (
                        <Square size={16} className="text-gray-300" />
                      )}
                    </button>
                  </th>
                  <th
                    className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide cursor-pointer hover:text-gray-700 select-none"
                    onClick={() => toggleSort("date")}
                  >
                    <span className="flex items-center gap-1">
                      Date <SortIcon field="date" />
                    </span>
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Description
                  </th>
                  <th
                    className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide cursor-pointer hover:text-gray-700 select-none"
                    onClick={() => toggleSort("category")}
                  >
                    <span className="flex items-center gap-1">
                      Category <SortIcon field="category" />
                    </span>
                  </th>
                  <th
                    className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide cursor-pointer hover:text-gray-700 select-none"
                    onClick={() => toggleSort("amount")}
                  >
                    <span className="flex items-center gap-1 justify-end">
                      Amount <SortIcon field="amount" />
                    </span>
                  </th>
                  <th className="w-20 px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((expense) => (
                  <tr
                    key={expense.id}
                    className={`hover:bg-gray-50 transition-colors ${
                      selected.has(expense.id) ? "bg-brand-50" : ""
                    }`}
                  >
                    <td className="px-4 py-3.5">
                      <button onClick={() => toggleSelect(expense.id)}>
                        {selected.has(expense.id) ? (
                          <CheckSquare size={16} className="text-brand-500" />
                        ) : (
                          <Square size={16} className="text-gray-300" />
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-gray-600 whitespace-nowrap">
                      {format(parseISO(expense.date), "MMM d, yyyy")}
                    </td>
                    <td className="px-4 py-3.5 text-sm text-gray-800 max-w-xs truncate">
                      {expense.description || (
                        <span className="text-gray-400 italic">No description</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
                        style={{
                          backgroundColor: `${CATEGORY_COLORS[expense.category]}18`,
                          color: CATEGORY_COLORS[expense.category],
                        }}
                      >
                        {CATEGORY_ICONS[expense.category]} {expense.category}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-sm font-semibold text-gray-900 text-right whitespace-nowrap">
                      {formatCurrency(expense.amount)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1 justify-end">
                        <button
                          onClick={() => onEdit(expense)}
                          className="p-1.5 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit2 size={15} />
                        </button>
                        {deleteConfirm === expense.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => {
                                onDelete(expense.id);
                                setDeleteConfirm(null);
                              }}
                              className="px-2 py-1 text-xs bg-red-500 text-white rounded font-medium hover:bg-red-600"
                            >
                              Yes
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(null)}
                              className="px-2 py-1 text-xs bg-gray-200 text-gray-700 rounded font-medium hover:bg-gray-300"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setDeleteConfirm(expense.id)}
                            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden divide-y divide-gray-100">
            {filtered.map((expense) => (
              <div
                key={expense.id}
                className={`p-4 flex items-start gap-3 ${
                  selected.has(expense.id) ? "bg-brand-50" : ""
                }`}
              >
                <button
                  onClick={() => toggleSelect(expense.id)}
                  className="mt-0.5 flex-shrink-0"
                >
                  {selected.has(expense.id) ? (
                    <CheckSquare size={16} className="text-brand-500" />
                  ) : (
                    <Square size={16} className="text-gray-300" />
                  )}
                </button>
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-base flex-shrink-0"
                  style={{ backgroundColor: `${CATEGORY_COLORS[expense.category]}18` }}
                >
                  {CATEGORY_ICONS[expense.category]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">
                    {expense.description || expense.category}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {format(parseISO(expense.date), "MMM d, yyyy")} · {expense.category}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1 flex-shrink-0">
                  <span className="text-sm font-semibold text-gray-900">
                    {formatCurrency(expense.amount)}
                  </span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => onEdit(expense)}
                      className="p-1 text-gray-400 hover:text-brand-600 rounded"
                    >
                      <Edit2 size={13} />
                    </button>
                    <button
                      onClick={() => onDelete(expense.id)}
                      className="p-1 text-gray-400 hover:text-red-500 rounded"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
