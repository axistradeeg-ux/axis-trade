import React, { useState } from "react";
import { AuditLogEntry } from "../types";
import { playSound } from "../utils/audio";
import { Search, Calendar, Shield, Trash2, SlidersHorizontal, RefreshCw } from "lucide-react";

interface AuditLogsProps {
  auditLogs: AuditLogEntry[];
  onClearLogs?: () => void;
  currentUserRole?: string;
}

export default function AuditLogs({ auditLogs = [], onClearLogs, currentUserRole }: AuditLogsProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterAction, setFilterAction] = useState("all");
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Filter logs
  const filteredLogs = auditLogs.filter((log) => {
    const matchesSearch =
      log.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase());

    if (filterAction === "all") return matchesSearch;
    if (filterAction === "delete") return matchesSearch && log.action.includes("حذف");
    if (filterAction === "edit") return matchesSearch && log.action.includes("تعديل");
    if (filterAction === "other") return matchesSearch && !log.action.includes("حذف") && !log.action.includes("تعديل");

    return matchesSearch;
  });

  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleString("ar-EG", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    } catch (e) {
      return isoString;
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white/5 p-6 rounded-2xl border border-white/10 backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Shield className="text-amber-500" size={24} />
            <h1 className="text-2xl font-bold tracking-tight text-white">
              سجل المراقبة والعمليات الإدارية
            </h1>
          </div>
          <p className="text-xs text-white/50">
            تتبع ومراقبة كافة عمليات الحذف، التعديل والتغييرات الجوهرية على الفواتير سحابياً لضمان النزاهة المالية والأمان.
          </p>
        </div>

        {/* Clear Logs Option (Owner only) */}
        {onClearLogs && (currentUserRole === "صاحب شركة" || currentUserRole === "مدير") && (
          <div className="shrink-0">
            {!showClearConfirm ? (
              <button
                onClick={() => {
                  playSound("click");
                  setShowClearConfirm(true);
                }}
                className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl text-xs font-bold flex items-center gap-2 transition-all"
              >
                <Trash2 size={14} />
                تفريغ سجل العمليات
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-red-500/10 p-2 rounded-xl border border-red-500/25">
                <span className="text-[10px] text-red-300 font-bold">تأكيد مسح السجل نهائياً؟</span>
                <button
                  onClick={() => {
                    playSound("success");
                    onClearLogs();
                    setShowClearConfirm(false);
                  }}
                  className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold rounded-lg transition-colors"
                >
                  نعم، احذف
                </button>
                <button
                  onClick={() => {
                    playSound("click");
                    setShowClearConfirm(false);
                  }}
                  className="px-2.5 py-1 bg-white/10 hover:bg-white/15 text-white text-[10px] font-bold rounded-lg transition-colors"
                >
                  إلغاء
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Filters and Controls */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Search */}
        <div className="md:col-span-8 relative">
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40">
            <Search size={16} />
          </span>
          <input
            type="text"
            placeholder="البحث بواسطة اسم المستخدم، نوع العملية، أو التفاصيل..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-4 pr-10 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-white/30 focus:outline-none focus:border-amber-500/50 focus:bg-white/10 transition-all text-right"
          />
        </div>

        {/* Filter Selection */}
        <div className="md:col-span-4 relative">
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none">
            <SlidersHorizontal size={14} />
          </span>
          <select
            value={filterAction}
            onChange={(e) => {
              playSound("click");
              setFilterAction(e.target.value);
            }}
            className="w-full pl-10 pr-10 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500/50 focus:bg-white/10 transition-all appearance-none cursor-pointer text-right font-medium"
          >
            <option value="all" className="bg-slate-900 text-white">كل العمليات</option>
            <option value="delete" className="bg-slate-900 text-white">عمليات الحذف 🗑️</option>
            <option value="edit" className="bg-slate-900 text-white">عمليات التعديل ✏️</option>
            <option value="other" className="bg-slate-900 text-white">عمليات أخرى ⚙️</option>
          </select>
        </div>
      </div>

      {/* Logs Table / List Container */}
      <div className="glass rounded-2xl border border-white/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-right">
            <thead>
              <tr className="border-b border-white/10 bg-white/5 text-[11px] font-bold text-white/70 uppercase tracking-wider">
                <th className="p-4">التاريخ والوقت</th>
                <th className="p-4">المسؤول / الموظف</th>
                <th className="p-4 text-center">نوع الإجراء</th>
                <th className="p-4">تفاصيل العملية</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs">
              {filteredLogs.length > 0 ? (
                filteredLogs.map((log, index) => {
                  const isDelete = log.action.includes("حذف");
                  const isEdit = log.action.includes("تعديل");
                  
                  return (
                    <tr
                      key={index}
                      className="hover:bg-white/5 transition-colors duration-150"
                    >
                      {/* Timestamp */}
                      <td className="p-4 text-white/80 font-mono">
                        <div className="flex items-center gap-2">
                          <Calendar size={12} className="text-white/30" />
                          <span>{formatDate(log.timestamp)}</span>
                        </div>
                      </td>

                      {/* User Badge */}
                      <td className="p-4 font-bold text-amber-400">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center font-extrabold text-[10px]">
                            {log.user.charAt(0).toUpperCase()}
                          </div>
                          <span>{log.user}</span>
                        </div>
                      </td>

                      {/* Action Type Tag */}
                      <td className="p-4 text-center">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${
                            isDelete
                              ? "bg-red-500/10 text-red-400 border-red-500/20"
                              : isEdit
                              ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                              : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                          }`}
                        >
                          {isDelete ? "🗑️ " : isEdit ? "✏️ " : "⚙️ "}
                          {log.action}
                        </span>
                      </td>

                      {/* Details Text */}
                      <td className="p-4 text-white/90 leading-relaxed font-medium">
                        <div className="bg-white/5 px-3 py-2 rounded-xl border border-white/5 font-sans">
                          {log.details}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={4} className="p-12 text-center text-white/40">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Shield className="text-white/10" size={40} />
                      <p className="font-semibold text-sm">لا توجد سجلات مطابقة للفلاتر الحالية</p>
                      <p className="text-[11px] text-white/30">كافة الإجراءات المراقبة ستظهر هنا بمجرد حدوثها.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
