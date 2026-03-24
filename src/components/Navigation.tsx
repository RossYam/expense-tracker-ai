"use client";

import { LayoutDashboard, List, PlusCircle, FileOutput } from "lucide-react";

export type ActiveView = "dashboard" | "expenses" | "add";

interface NavigationProps {
  activeView: ActiveView;
  onViewChange: (view: ActiveView) => void;
  onExport: () => void;
}

export default function Navigation({ activeView, onViewChange, onExport }: NavigationProps) {
  const navItems: { view: ActiveView; label: string; icon: React.ReactNode }[] = [
    { view: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={18} /> },
    { view: "expenses", label: "Expenses", icon: <List size={18} /> },
    { view: "add", label: "Add Expense", icon: <PlusCircle size={18} /> },
  ];

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">ET</span>
            </div>
            <span className="font-semibold text-gray-900 text-lg hidden sm:block">
              ExpenseTracker
            </span>
          </div>

          {/* Nav links */}
          <nav className="flex items-center gap-1">
            {navItems.map(({ view, label, icon }) => (
              <button
                key={view}
                onClick={() => onViewChange(view)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeView === view
                    ? "bg-brand-50 text-brand-700"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                {icon}
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </nav>

          {/* Export — opens advanced modal */}
          <button
            onClick={onExport}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-brand-600 hover:text-brand-800 hover:bg-brand-50 rounded-lg transition-colors border border-brand-200"
            title="Export Data"
          >
            <FileOutput size={18} />
            <span className="hidden sm:inline">Export</span>
          </button>
        </div>
      </div>
    </header>
  );
}
