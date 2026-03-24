"use client";

import { TrendingUp, Calendar, Tag, Receipt } from "lucide-react";
import { Expense, CATEGORY_COLORS } from "@/types/expense";
import {
  getTotalSpending,
  getMonthlySpending,
  getTopCategory,
} from "@/utils/analytics";
import { formatCurrency } from "@/utils/currency";

interface SummaryCardsProps {
  expenses: Expense[];
}

export default function SummaryCards({ expenses }: SummaryCardsProps) {
  const now = new Date();
  const total = getTotalSpending(expenses);
  const monthly = getMonthlySpending(expenses, now.getFullYear(), now.getMonth());
  const topCat = getTopCategory(expenses);

  const cards = [
    {
      title: "Total Spending",
      value: formatCurrency(total),
      sub: `${expenses.length} expense${expenses.length !== 1 ? "s" : ""}`,
      icon: <Receipt size={20} />,
      color: "bg-brand-500",
      lightBg: "bg-brand-50",
      textColor: "text-brand-700",
    },
    {
      title: "This Month",
      value: formatCurrency(monthly),
      sub: new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(now),
      icon: <Calendar size={20} />,
      color: "bg-emerald-500",
      lightBg: "bg-emerald-50",
      textColor: "text-emerald-700",
    },
    {
      title: "Top Category",
      value: topCat ?? "—",
      sub: topCat
        ? `${expenses.filter((e) => e.category === topCat).length} transactions`
        : "No expenses yet",
      icon: <Tag size={20} />,
      color: topCat ? `bg-[${CATEGORY_COLORS[topCat]}]` : "bg-gray-400",
      lightBg: "bg-orange-50",
      textColor: "text-orange-700",
      isCategory: true,
      category: topCat,
    },
    {
      title: "Avg per Expense",
      value: expenses.length > 0 ? formatCurrency(total / expenses.length) : "$0.00",
      sub: "average transaction",
      icon: <TrendingUp size={20} />,
      color: "bg-violet-500",
      lightBg: "bg-violet-50",
      textColor: "text-violet-700",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => (
        <div
          key={card.title}
          className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-shadow"
        >
          <div className="flex items-start justify-between mb-3">
            <p className="text-sm font-medium text-gray-500">{card.title}</p>
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center text-white ${
                card.isCategory && card.category
                  ? ""
                  : card.color
              }`}
              style={
                card.isCategory && card.category
                  ? { backgroundColor: CATEGORY_COLORS[card.category!] }
                  : {}
              }
            >
              {card.icon}
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-900 mb-1 truncate">{card.value}</p>
          <p className="text-xs text-gray-400">{card.sub}</p>
        </div>
      ))}
    </div>
  );
}
