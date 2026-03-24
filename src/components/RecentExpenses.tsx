"use client";

import { ArrowRight } from "lucide-react";
import { Expense, CATEGORY_COLORS, CATEGORY_ICONS } from "@/types/expense";
import { getRecentExpenses } from "@/utils/analytics";
import { formatCurrency } from "@/utils/currency";
import { format, parseISO } from "date-fns";

interface RecentExpensesProps {
  expenses: Expense[];
  onViewAll: () => void;
}

export default function RecentExpenses({ expenses, onViewAll }: RecentExpensesProps) {
  const recent = getRecentExpenses(expenses, 5);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold text-gray-800">Recent Expenses</h3>
        <button
          onClick={onViewAll}
          className="flex items-center gap-1 text-sm text-brand-600 hover:text-brand-800 font-medium transition-colors"
        >
          View all <ArrowRight size={14} />
        </button>
      </div>

      {recent.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-32 text-gray-400">
          <div className="text-3xl mb-2">💳</div>
          <p className="text-sm">No expenses yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {recent.map((expense) => (
            <div key={expense.id} className="flex items-center gap-3 py-2">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-lg flex-shrink-0"
                style={{ backgroundColor: `${CATEGORY_COLORS[expense.category]}18` }}
              >
                {CATEGORY_ICONS[expense.category]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">
                  {expense.description || expense.category}
                </p>
                <p className="text-xs text-gray-400">
                  {format(parseISO(expense.date), "MMM d, yyyy")} · {expense.category}
                </p>
              </div>
              <span className="text-sm font-semibold text-gray-900 flex-shrink-0">
                {formatCurrency(expense.amount)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
