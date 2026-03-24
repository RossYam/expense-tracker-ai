"use client";

import { useState } from "react";
import Navigation, { ActiveView } from "@/components/Navigation";
import SummaryCards from "@/components/SummaryCards";
import CategoryChart from "@/components/CategoryChart";
import MonthlyChart from "@/components/MonthlyChart";
import RecentExpenses from "@/components/RecentExpenses";
import CategoryBreakdown from "@/components/CategoryBreakdown";
import ExpenseForm from "@/components/ExpenseForm";
import ExpenseList from "@/components/ExpenseList";
import EditModal from "@/components/EditModal";
import ExportModal from "@/components/ExportModal";
import { useExpenses } from "@/hooks/useExpenses";
import { Expense } from "@/types/expense";

export default function Home() {
  const { expenses, isLoaded, addExpense, updateExpense, deleteExpense, deleteMultiple } =
    useExpenses();
  const [activeView, setActiveView] = useState<ActiveView>("dashboard");
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
          <p className="text-sm text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation
        activeView={activeView}
        onViewChange={setActiveView}
        onExport={() => setShowExportModal(true)}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Dashboard View */}
        {activeView === "dashboard" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
                <p className="text-sm text-gray-500 mt-1">Your spending overview</p>
              </div>
              <button
                onClick={() => setShowExportModal(true)}
                className="flex items-center gap-1.5 px-4 py-2.5 border border-brand-300 bg-brand-50 hover:bg-brand-100 text-brand-700 text-sm font-medium rounded-lg transition-colors shadow-sm"
              >
                Export Data
              </button>
            </div>

            <SummaryCards expenses={expenses} />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <MonthlyChart expenses={expenses} />
              <CategoryChart expenses={expenses} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <RecentExpenses
                expenses={expenses}
                onViewAll={() => setActiveView("expenses")}
              />
              <CategoryBreakdown expenses={expenses} />
            </div>
          </div>
        )}

        {/* Expenses View */}
        {activeView === "expenses" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Expenses</h1>
                <p className="text-sm text-gray-500 mt-1">
                  Manage and review all your expenses
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowExportModal(true)}
                  className="flex items-center gap-1.5 px-4 py-2.5 border border-brand-300 bg-brand-50 hover:bg-brand-100 text-brand-700 text-sm font-medium rounded-lg transition-colors shadow-sm"
                >
                  Export
                </button>
                <button
                  onClick={() => setActiveView("add")}
                  className="flex items-center gap-1.5 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
                >
                  + Add Expense
                </button>
              </div>
            </div>

            <ExpenseList
              expenses={expenses}
              onEdit={(expense) => setEditingExpense(expense)}
              onDelete={deleteExpense}
              onDeleteMultiple={deleteMultiple}
            />
          </div>
        )}

        {/* Add Expense View */}
        {activeView === "add" && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Add Expense</h1>
              <p className="text-sm text-gray-500 mt-1">Record a new expense</p>
            </div>

            <div className="max-w-lg">
              <ExpenseForm
                onSubmit={(data) => {
                  addExpense(data);
                }}
              />
            </div>
          </div>
        )}
      </main>

      {/* Edit Modal */}
      {editingExpense && (
        <EditModal
          expense={editingExpense}
          onSave={(id, data) => updateExpense(id, data)}
          onClose={() => setEditingExpense(null)}
        />
      )}

      {/* Export Modal */}
      {showExportModal && (
        <ExportModal
          expenses={expenses}
          onClose={() => setShowExportModal(false)}
        />
      )}
    </div>
  );
}
