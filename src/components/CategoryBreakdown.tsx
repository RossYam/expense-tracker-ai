"use client";

import { Expense, CATEGORY_COLORS, CATEGORY_ICONS } from "@/types/expense";
import { getCategorySummaries } from "@/utils/analytics";
import { formatCurrency } from "@/utils/currency";

interface CategoryBreakdownProps {
  expenses: Expense[];
}

export default function CategoryBreakdown({ expenses }: CategoryBreakdownProps) {
  const summaries = getCategorySummaries(expenses).filter((s) => s.total > 0);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
      <h3 className="text-base font-semibold text-gray-800 mb-4">
        Category Breakdown
      </h3>

      {summaries.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-32 text-gray-400">
          <p className="text-sm">No data yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {summaries.map((s) => (
            <div key={s.category}>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm">{CATEGORY_ICONS[s.category]}</span>
                  <span className="text-sm font-medium text-gray-700">
                    {s.category}
                  </span>
                  <span className="text-xs text-gray-400">({s.count})</span>
                </div>
                <span className="text-sm font-semibold text-gray-800">
                  {formatCurrency(s.total)}
                </span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-1.5">
                <div
                  className="h-1.5 rounded-full transition-all duration-500"
                  style={{
                    width: `${s.percentage}%`,
                    backgroundColor: CATEGORY_COLORS[s.category],
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
