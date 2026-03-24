"use client";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";
import { Expense, CATEGORY_COLORS, CATEGORY_ICONS } from "@/types/expense";
import { getCategorySummaries } from "@/utils/analytics";
import { formatCurrency } from "@/utils/currency";

interface CategoryChartProps {
  expenses: Expense[];
}

interface TooltipPayload {
  name: string;
  value: number;
  payload: { category: string; total: number; percentage: number };
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3 text-sm">
      <p className="font-semibold text-gray-800">
        {CATEGORY_ICONS[item.payload.category as keyof typeof CATEGORY_ICONS]}{" "}
        {item.name}
      </p>
      <p className="text-gray-600">{formatCurrency(item.value)}</p>
      <p className="text-gray-400">{item.payload.percentage.toFixed(1)}%</p>
    </div>
  );
}

export default function CategoryChart({ expenses }: CategoryChartProps) {
  const summaries = getCategorySummaries(expenses).filter((s) => s.total > 0);

  if (summaries.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
        <h3 className="text-base font-semibold text-gray-800 mb-4">
          Spending by Category
        </h3>
        <div className="flex flex-col items-center justify-center h-48 text-gray-400">
          <div className="text-4xl mb-2">📊</div>
          <p className="text-sm">No data yet</p>
        </div>
      </div>
    );
  }

  const data = summaries.map((s) => ({
    name: s.category,
    value: s.total,
    category: s.category,
    percentage: s.percentage,
  }));

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
      <h3 className="text-base font-semibold text-gray-800 mb-4">
        Spending by Category
      </h3>
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={70}
            outerRadius={110}
            paddingAngle={3}
            dataKey="value"
          >
            {data.map((entry) => (
              <Cell
                key={entry.category}
                fill={CATEGORY_COLORS[entry.category as keyof typeof CATEGORY_COLORS]}
              />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend
            formatter={(value) =>
              `${CATEGORY_ICONS[value as keyof typeof CATEGORY_ICONS]} ${value}`
            }
            iconType="circle"
            iconSize={8}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
