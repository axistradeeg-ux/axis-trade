import React from "react";
import { User } from "../types";
import { playSound } from "../utils/audio";
import {
  LayoutDashboard,
  ShoppingCart,
  Truck,
  Boxes,
  Users,
  Building,
  TrendingUp,
  Receipt,
  MessageSquare,
  Settings,
  Archive,
  ArrowRightLeft,
  ClipboardList,
  MapPin,
  Megaphone,
  Percent,
  FileSpreadsheet,
  HandCoins,
  History,
  Coins,
  ShieldAlert
} from "lucide-react";

interface SidebarProps {
  activePage: string;
  onPageChange: (page: string) => void;
  currentUser: User | null;
  hasPermission: (perm: string) => boolean;
}

export default function Sidebar({
  activePage,
  onPageChange,
  currentUser,
  hasPermission,
}: SidebarProps) {
  const handlePageSelect = (page: string) => {
    playSound("click");
    onPageChange(page);
  };

  const navItems = [
    { id: "dashboard", label: "الرئيسية", icon: <LayoutDashboard size={16} />, perm: "view_dashboard" },
    { id: "reports", label: "التقارير والمؤشرات (KPIs)", icon: <TrendingUp size={16} />, perm: "view_reports" },
    { id: "sales", label: "البيع (POS)", icon: <ShoppingCart size={16} />, perm: "view_sales" },
    { id: "purchases", label: "الشراء والتموين", icon: <Truck size={16} />, perm: "view_purchases" },
    { id: "inventory", label: "المخزون والبضاعة", icon: <Boxes size={16} />, perm: "view_inventory" },
    { id: "customers", label: "دليل العملاء", icon: <Users size={16} />, perm: "view_customers" },
    { id: "suppliers", label: "دليل الموردين", icon: <Building size={16} />, perm: "view_suppliers" },
    { id: "paymentsCustomer", label: "مستحقات العملاء", icon: <HandCoins size={16} />, perm: "view_payments" },
    { id: "paymentsSupplier", label: "مستحقات الموردين", icon: <History size={16} />, perm: "view_payments" },
    { id: "expenses", label: "المصاريف الجارية", icon: <Coins size={16} />, perm: "view_expenses" },
    { id: "treasury", label: "الخزينة النقدية", icon: <Coins size={16} />, perm: "view_treasury" },
    { id: "treasuryTransfer", label: "ترحيل الخزينة", icon: <ArrowRightLeft size={16} />, perm: "view_treasury_transfer" },
    { id: "warehouseTransfer", label: "تحويل مخزني", icon: <ArrowRightLeft size={16} />, perm: "view_transfers" },
    { id: "stockCount", label: "جرد وتسوية", icon: <ClipboardList size={16} />, perm: "view_stock_count" },
    { id: "userPerformance", label: "تحليل الأداء", icon: <TrendingUp size={16} />, perm: "view_user_performance" },
    { id: "invoices", label: "البحث بالفواتير", icon: <Receipt size={16} />, perm: "view_invoices" },
    { id: "chat", label: "الدردشة الداخلية", icon: <MessageSquare size={16} />, perm: "view_chat" },
    { id: "quotation", label: "عرض السعر", icon: <FileSpreadsheet size={16} />, perm: "view_quotations" },
    { id: "commissions", label: "عمولات المندوبين", icon: <Percent size={16} />, perm: "view_commissions" },
    { id: "ads", label: "الإعلانات الجماعية", icon: <Megaphone size={16} />, perm: "view_ads" },
    { id: "visits", label: "زيارات الزبائن", icon: <MapPin size={16} />, perm: "view_visits" },
    { id: "archives", label: "الفواتير المؤرشفة", icon: <Archive size={16} />, perm: "view_archives" },
    { id: "auditLogs", label: "سجل العمليات الإدارية", icon: <ShieldAlert size={16} />, perm: "manage_users" },
    { id: "settings", label: "إعدادات النظام", icon: <Settings size={16} />, perm: "manage_users" },
  ];

  return (
    <div className="glass flex flex-col p-4 shrink-0 w-full md:w-64 h-full relative overflow-y-auto">
      <div className="flex items-center gap-3 mb-8 pb-4 border-b border-white/10">
        <div className="w-8 h-8 bg-gradient-to-tr from-amber-500 to-amber-600 rounded-lg flex items-center justify-center text-black font-extrabold text-xs select-none shadow-lg">
          AX
        </div>
        <h1 className="text-lg font-bold tracking-tight text-white select-none">
          AXIS <span className="text-amber-500 font-extrabold">TRADE</span>
        </h1>
      </div>

      <nav className="flex flex-col gap-1.5 flex-grow overflow-y-auto max-h-[calc(100vh-220px)] pr-0.5">
        {navItems.map((item) => {
          if (item.perm && !hasPermission(item.perm)) return null;
          const isActive = activePage === item.id;

          return (
            <button
              key={item.id}
              onClick={() => handlePageSelect(item.id)}
              className={`w-full text-right p-2.5 rounded-xl flex items-center gap-3 text-xs font-semibold transition-all duration-200 border border-transparent ${
                isActive
                  ? "bg-amber-500 text-black font-bold shadow-md border-amber-500/20"
                  : "text-white/70 hover:bg-white/5 hover:text-white"
              }`}
            >
              <span className={isActive ? "text-black" : "text-amber-500"}>
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* User profile section at the bottom */}
      {currentUser && (
        <div className="mt-auto pt-4 border-t border-white/10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-amber-500 to-amber-600 flex items-center justify-center font-bold text-sm text-black border border-white/10 overflow-hidden shrink-0">
            {currentUser.avatar ? (
              <img src={currentUser.avatar} alt="" className="w-full h-full object-cover" />
            ) : (
              currentUser.name.charAt(0).toUpperCase()
            )}
          </div>
          <div className="min-w-0 flex-grow text-right">
            <div className="text-xs font-bold text-white truncate">{currentUser.name}</div>
            <div className="text-[10px] text-white/50">{currentUser.role}</div>
          </div>
        </div>
      )}
    </div>
  );
}
