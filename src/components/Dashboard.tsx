import React from "react";
import { Item, SaleInvoice, PurchaseOrder, Expense, Customer } from "../types";
import { playSound } from "../utils/audio";
import { TrendingUp, Calendar, AlertTriangle, Coins, Sparkles, FileSpreadsheet, ArrowUpRight } from "lucide-react";

interface DashboardProps {
  salesLog: SaleInvoice[];
  purchasesLog: PurchaseOrder[];
  expenses: Expense[];
  inventory: Item[];
  customers: Customer[];
  hasPermission: (perm: string) => boolean;
  onNavigate: (page: string) => void;
  onExportSales: () => void;
}

export default function Dashboard({
  salesLog,
  purchasesLog,
  expenses,
  inventory,
  customers,
  hasPermission,
  onNavigate,
  onExportSales,
}: DashboardProps) {
  // Aggregate calculations
  const totalSales = salesLog.reduce((sum, s) => sum + (s.total || 0), 0);
  const totalPurchases = purchasesLog.reduce((sum, p) => sum + (p.total || 0), 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const netProfit = totalSales - totalPurchases - totalExpenses;

  const lowStockItems = inventory.filter((item) => item.stock <= item.minStock);

  // Top Selling Items
  const itemSummary: { [name: string]: { total: number; qty: number } } = {};
  salesLog.forEach((s) => {
    if (!itemSummary[s.item]) {
      itemSummary[s.item] = { total: 0, qty: 0 };
    }
    itemSummary[s.item].total += s.total || 0;
    itemSummary[s.item].qty += s.qty || 0;
  });

  const topItems = Object.keys(itemSummary)
    .map((name) => ({ name, ...itemSummary[name] }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  const handleTileClick = (page: string) => {
    playSound("click");
    onNavigate(page);
  };

  return (
    <div className="space-y-6 text-white text-right">
      {/* Top Welcome Title */}
      <div className="flex justify-between items-center flex-wrap gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-1.5">
            <Sparkles className="text-amber-500 animate-pulse" />
            لوحة الإدارة والتحكم الشاملة
          </h2>
          <span className="text-xs text-white/50">أهلاً بك مجدداً في نظام إدارة المبيعات والمستودعات المتكامل</span>
        </div>
        <button
          onClick={() => {
            playSound("click");
            onExportSales();
          }}
          className="glass-btn px-4 py-2 bg-green-600 hover:bg-green-700 font-bold border-none text-xs flex items-center gap-2"
        >
          <FileSpreadsheet size={14} />
          تصدير المبيعات Excel
        </button>
      </div>

      {/* Numerical statistics cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div
          onClick={() => handleTileClick("sales")}
          className="glass p-5 flex flex-col justify-between hover:bg-white/5 cursor-pointer transition-all hover:scale-[1.02]"
        >
          <span className="text-white/50 text-xs tracking-wider mb-2">إجمالي المبيعات</span>
          <span className="text-xl font-bold font-mono text-amber-500">{totalSales.toFixed(2)} ج.م</span>
          <span className="mt-3 text-white/30 text-[10px] flex items-center gap-1 justify-end">
            عرض الفواتير <ArrowUpRight size={10} />
          </span>
        </div>

        <div
          onClick={() => handleTileClick("purchases")}
          className="glass p-5 flex flex-col justify-between hover:bg-white/5 cursor-pointer transition-all hover:scale-[1.02]"
        >
          <span className="text-white/50 text-xs tracking-wider mb-2">المشتريات والتوريدات</span>
          <span className="text-xl font-bold font-mono text-blue-400">{totalPurchases.toFixed(2)} ج.م</span>
          <span className="mt-3 text-white/30 text-[10px] flex items-center gap-1 justify-end">
            عرض السندات <ArrowUpRight size={10} />
          </span>
        </div>

        <div
          onClick={() => handleTileClick("expenses")}
          className="glass p-5 flex flex-col justify-between hover:bg-white/5 cursor-pointer transition-all hover:scale-[1.02]"
        >
          <span className="text-white/50 text-xs tracking-wider mb-2">المصاريف الكلية</span>
          <span className="text-xl font-bold font-mono text-red-400">{totalExpenses.toFixed(2)} ج.م</span>
          <span className="mt-3 text-white/30 text-[10px] flex items-center gap-1 justify-end">
            عرض المصاريف <ArrowUpRight size={10} />
          </span>
        </div>

        <div
          onClick={() => handleTileClick("treasury")}
          className="glass p-5 flex flex-col justify-between hover:bg-white/5 cursor-pointer transition-all hover:scale-[1.02]"
        >
          <span className="text-white/50 text-xs tracking-wider mb-2">الأرباح الصافية المقدرة</span>
          <span
            className={`text-xl font-bold font-mono ${
              netProfit >= 0 ? "text-green-400" : "text-red-400"
            }`}
          >
            {netProfit.toFixed(2)} ج.م
          </span>
          <span className="mt-3 text-white/30 text-[10px] flex items-center gap-1 justify-end">
            حالة الخزينة <ArrowUpRight size={10} />
          </span>
        </div>

        <div
          onClick={() => handleTileClick("inventory")}
          className="glass p-5 flex flex-col justify-between hover:bg-white/5 cursor-pointer transition-all hover:scale-[1.02] col-span-2 md:col-span-1"
        >
          <span className="text-white/50 text-xs tracking-wider mb-2">إجمالي أصناف البضاعة</span>
          <span className="text-xl font-bold font-mono text-white">{inventory.length} صنف</span>
          <span className="mt-3 text-white/30 text-[10px] flex items-center gap-1 justify-end">
            إدارة المخزن <ArrowUpRight size={10} />
          </span>
        </div>
      </div>

      {/* Stock warning banner */}
      {lowStockItems.length > 0 ? (
        <div className="glass p-4 border-red-500/20 bg-red-500/5 rounded-xl flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2.5 text-red-400 font-medium text-xs">
            <AlertTriangle size={18} className="animate-bounce" />
            <span>تنبيه أمان: يوجد عدد {lowStockItems.length} صنف مستواها منخفض ومشارف على النفاد!</span>
          </div>
          <button
            onClick={() => handleTileClick("inventory")}
            className="text-xs font-bold text-amber-500 hover:text-amber-400 transition-colors"
          >
            عرض الأصناف الناقصة وتوريدها ←
          </button>
        </div>
      ) : (
        <div className="glass p-4 border-green-500/20 bg-green-500/5 rounded-xl text-green-400 font-medium text-xs flex items-center gap-2.5">
          <Sparkles size={16} />
          <span>حالة المستودعات مستقرة ومؤمنة بالكامل! لا توجد أصناف منخفضة رصيد الطلب حالياً.</span>
        </div>
      )}

      {/* Top 5 Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Table top 5 items */}
        <div className="glass p-6 text-white space-y-4">
          <div className="flex justify-between items-center border-b border-white/10 pb-3">
            <h3 className="font-bold text-sm flex items-center gap-1.5">
              <TrendingUp size={16} className="text-amber-500" />
              الأصناف الأكثر مبيعاً ورواجاً
            </h3>
            <span className="text-[10px] text-white/50">أفضل 5 مبيعات</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="text-white/40 border-b border-white/10">
                <tr>
                  <th className="pb-3">اسم الصنف</th>
                  <th className="pb-3 text-center">الكمية المباعة</th>
                  <th className="pb-3 text-left">إجمالي المبيعات</th>
                </tr>
              </thead>
              <tbody>
                {topItems.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-4 text-center text-white/30">لا توجد عمليات بيع مسجلة بعد.</td>
                  </tr>
                ) : (
                  topItems.map((item, idx) => (
                    <tr key={idx} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="py-3 font-semibold text-white/95">{item.name}</td>
                      <td className="py-3 text-center font-bold text-amber-400">{item.qty} قطعة</td>
                      <td className="py-3 text-left font-mono font-bold text-green-400">
                        {item.total.toFixed(2)} ج.م
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick action shortcuts */}
        <div className="glass p-6 text-white space-y-4">
          <h3 className="font-bold text-sm border-b border-white/10 pb-3 flex items-center gap-1.5">
            <Calendar size={16} className="text-blue-500" />
            لوحة الإجراءات السريعة والمستندات
          </h3>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              onClick={() => handleTileClick("salesReturn")}
              className="p-3 text-xs bg-white/5 rounded-xl border border-white/10 text-center hover:bg-white/10 font-bold hover:text-amber-400 transition-all text-white"
            >
              🔄 مرتجع فاتورة بيع
            </button>
            <button
              onClick={() => handleTileClick("purchaseReturn")}
              className="p-3 text-xs bg-white/5 rounded-xl border border-white/10 text-center hover:bg-white/10 font-bold hover:text-amber-400 transition-all text-white"
            >
              🔄 مرتجع فاتورة شراء
            </button>
            <button
              onClick={() => handleTileClick("warehouseTransfer")}
              className="p-3 text-xs bg-white/5 rounded-xl border border-white/10 text-center hover:bg-white/10 font-bold hover:text-amber-400 transition-all text-white"
            >
              🚚 تحويل بضاعة بين المستودعات
            </button>
            <button
              onClick={() => handleTileClick("stockCount")}
              className="p-3 text-xs bg-white/5 rounded-xl border border-white/10 text-center hover:bg-white/10 font-bold hover:text-amber-400 transition-all text-white"
            >
              📋 تسوية وجرد المستودع
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
