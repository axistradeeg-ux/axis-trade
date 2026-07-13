import React, { useState } from "react";
import { SaleInvoice, User, UserTargets } from "../types";
import { playSound } from "../utils/audio";
import { ChartLine, Target, Award, TrendingUp, Calendar, Clock, UserCheck } from "lucide-react";

interface UserPerformanceProps {
  salesLog: SaleInvoice[];
  users: User[];
  userTargets: UserTargets;
  hasPermission: (perm: string) => boolean;
  onSaveTarget: (username: string, amount: number) => void;
}

export default function UserPerformance({
  salesLog,
  users,
  userTargets,
  hasPermission,
  onSaveTarget,
}: UserPerformanceProps) {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [timeFilter, setTimeFilter] = useState("all");
  const [repFilter, setRepFilter] = useState("all");

  const [showTargetModal, setShowTargetModal] = useState(false);
  const [targetUser, setTargetUser] = useState("");
  const [targetAmount, setTargetAmount] = useState<number | "">("");

  // Filters logic
  const filteredSales = salesLog.filter((s) => {
    const sDate = s.date;
    const matchesFrom = fromDate ? sDate >= fromDate : true;
    const matchesTo = toDate ? sDate <= toDate : true;
    const matchesRep = repFilter !== "all" ? s.user === repFilter : true;

    let matchesTime = true;
    if (timeFilter !== "all") {
      const dateObj = s.timestamp ? new Date(s.timestamp) : new Date(s.date + "T12:00:00");
      const hour = dateObj.getHours();
      if (timeFilter === "morning") matchesTime = hour >= 6 && hour < 12;
      else if (timeFilter === "afternoon") matchesTime = hour >= 12 && hour < 18;
      else if (timeFilter === "evening") matchesTime = hour >= 18 || hour < 6;
    }

    return matchesFrom && matchesTo && matchesRep && matchesTime;
  });

  // Calculate stats per representative
  const repsSales: { [username: string]: { invoices: number; total: number; customers: Set<string> } } = {};
  
  // Populate users to ensure all reps are shown
  users.forEach((u) => {
    repsSales[u.name] = { invoices: 0, total: 0, customers: new Set() };
  });

  filteredSales.forEach((s) => {
    const rep = s.user || "غير معروف";
    if (!repsSales[rep]) {
      repsSales[rep] = { invoices: 0, total: 0, customers: new Set() };
    }
    repsSales[rep].invoices += 1;
    repsSales[rep].total += s.total || 0;
    if (s.customer) {
      repsSales[rep].customers.add(s.customer);
    }
  });

  const repSummaryList = Object.keys(repsSales).map((repName) => {
    const data = repsSales[repName];
    const user = users.find((u) => u.name === repName);
    const username = user?.uid || repName;
    const target = userTargets[username] || 0;
    const achievement = target > 0 ? (data.total / target) * 100 : 0;

    return {
      name: repName,
      username,
      invoices: data.invoices,
      total: data.total,
      avg: data.invoices > 0 ? data.total / data.invoices : 0,
      uniqueCustomersCount: data.customers.size,
      target,
      achievement,
    };
  });

  // Global summaries
  const totalSalesVal = filteredSales.reduce((sum, s) => sum + s.total, 0);
  const totalInvoicesVal = filteredSales.length;
  const repsCount = Object.keys(repsSales).length;
  const globalAvg = totalInvoicesVal > 0 ? totalSalesVal / totalInvoicesVal : 0;

  // Chart data calculations
  const maxRepTotal = Math.max(...repSummaryList.map((r) => r.total), 1);

  const handleOpenTarget = () => {
    if (!hasPermission("edit_commissions")) return alert("⚠️ لا توجد صلاحيات");
    if (users.length > 0) {
      setTargetUser(users[0].uid || "");
    }
    setTargetAmount("");
    setShowTargetModal(true);
    playSound("click");
  };

  const handleSaveTarget = () => {
    if (!targetUser || !targetAmount) return alert("⚠️ يرجى ملء الحقول");
    onSaveTarget(targetUser, Number(targetAmount));
    setShowTargetModal(false);
    playSound("success");
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <ChartLine className="text-amber-500" />
          تحليل المبيعات وتقييم الأداء للمندوبين
        </h2>
        {hasPermission("edit_commissions") && (
          <button onClick={handleOpenTarget} className="glass-btn flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold">
            <Target size={16} />
            تعيين هدف المبيعات (Target)
          </button>
        )}
      </div>

      {/* Filter Options */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-white">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-white/60">من تاريخ</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="glass-input px-3 py-2 text-sm bg-black/40"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs text-white/60">إلى تاريخ</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="glass-input px-3 py-2 text-sm bg-black/40"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs text-white/60">الفترة اليومية (الشيفت)</label>
          <select
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
            className="glass-input px-3 py-2 text-sm bg-black/40"
          >
            <option value="all">طوال اليوم</option>
            <option value="morning">الفترة الصباحية (6ص - 12م)</option>
            <option value="afternoon">بعد الظهر (12م - 6م)</option>
            <option value="evening">الفترة المسائية (6م - 12ص)</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs text-white/60">المندوب</label>
          <select
            value={repFilter}
            onChange={(e) => setRepFilter(e.target.value)}
            className="glass-input px-3 py-2 text-sm bg-black/40"
          >
            <option value="all">جميع المندوبين</option>
            {users.map((u) => (
              <option key={u.uid} value={u.name}>
                {u.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Global overview stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-white">
        <div className="glass p-4 flex flex-col items-center justify-center text-center">
          <TrendingUp className="text-amber-500 mb-1" size={24} />
          <span className="text-xs text-white/50 mb-1">إجمالي المبيعات</span>
          <span className="text-lg font-bold font-mono">{totalSalesVal.toFixed(2)} ج.م</span>
        </div>

        <div className="glass p-4 flex flex-col items-center justify-center text-center">
          <Calendar className="text-blue-500 mb-1" size={24} />
          <span className="text-xs text-white/50 mb-1">عدد الفواتير المصدرة</span>
          <span className="text-lg font-bold font-mono">{totalInvoicesVal} فاتورة</span>
        </div>

        <div className="glass p-4 flex flex-col items-center justify-center text-center">
          <UserCheck className="text-green-500 mb-1" size={24} />
          <span className="text-xs text-white/50 mb-1">المندوبين النشطين</span>
          <span className="text-lg font-bold font-mono">{repsCount} مندوب</span>
        </div>

        <div className="glass p-4 flex flex-col items-center justify-center text-center">
          <Clock className="text-purple-500 mb-1" size={24} />
          <span className="text-xs text-white/50 mb-1">المتوسط لكل فاتورة</span>
          <span className="text-lg font-bold font-mono">{globalAvg.toFixed(2)} ج.م</span>
        </div>
      </div>

      {/* Responsive Pure SVG Interactive Chart */}
      <div className="glass p-6 text-white space-y-4">
        <h3 className="font-bold text-sm">📊 مخطط المبيعات لكل مندوب</h3>
        <div className="h-64 flex items-end gap-3 md:gap-6 border-b border-l border-white/10 pb-2 px-4 pt-4">
          {repSummaryList.map((r) => {
            const pct = (r.total / maxRepTotal) * 100;
            return (
              <div key={r.name} className="flex-1 flex flex-col items-center h-full justify-end group relative">
                {/* Tooltip */}
                <div className="absolute bottom-full mb-2 bg-[#101424] text-xs px-2 py-1 rounded border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none whitespace-nowrap text-center">
                  <div>مبيعات: {r.total.toFixed(2)} ج.م</div>
                  <div>فواتير: {r.invoices}</div>
                </div>

                {/* Animated bar */}
                <div
                  style={{ height: `${Math.max(5, pct)}%` }}
                  className="w-full max-w-[40px] bg-gradient-to-t from-amber-500/30 to-amber-500 hover:to-amber-400 rounded-t-md transition-all duration-500 border border-amber-500/20"
                ></div>

                {/* Rep label */}
                <span className="text-[10px] text-white/60 mt-2 text-center max-w-[60px] truncate">
                  {r.name}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Detailed Rep list table */}
      <div className="glass overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-white text-sm">
            <thead className="bg-white/5 text-white/50 text-xs border-b border-white/10">
              <tr>
                <th className="p-4">المندوب</th>
                <th className="p-4 text-center">عدد الفواتير</th>
                <th className="p-4">إجمالي مبيعات المندوب</th>
                <th className="p-4">متوسط قيمة الفاتورة</th>
                <th className="p-4 text-center">عدد العملاء المخدومين</th>
                <th className="p-4">المستهدف (Target)</th>
                <th className="p-4 text-center">نسبة الإنجاز</th>
              </tr>
            </thead>
            <tbody>
              {repSummaryList.map((r) => {
                const isSuccess = r.achievement >= 100;
                const isWarning = r.achievement >= 70 && r.achievement < 100;

                return (
                  <tr key={r.name} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="p-4 font-bold flex items-center gap-2">
                      <Award size={14} className={isSuccess ? "text-amber-500 animate-bounce" : "text-white/40"} />
                      {r.name}
                    </td>
                    <td className="p-4 text-center">{r.invoices}</td>
                    <td className="p-4 font-mono font-bold text-amber-400">{r.total.toFixed(2)} ج.م</td>
                    <td className="p-4 font-mono text-white/70">{r.avg.toFixed(2)} ج.م</td>
                    <td className="p-4 text-center text-white/70">{r.uniqueCustomersCount} عميل</td>
                    <td className="p-4 font-mono text-white/50">
                      {r.target > 0 ? `${r.target.toFixed(2)} ج.م` : "غير محدد"}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2">
                        <span
                          className={`text-xs px-2.5 py-1 rounded font-bold ${
                            isSuccess
                              ? "bg-green-500/20 text-green-400"
                              : isWarning
                              ? "bg-amber-500/20 text-amber-400"
                              : "bg-red-500/20 text-red-400"
                          }`}
                        >
                          {r.achievement.toFixed(0)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Target setter modal */}
      {showTargetModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass w-full max-w-md p-6 relative text-white">
            <h3 className="text-lg font-bold mb-4 border-b border-white/10 pb-3 flex items-center gap-1.5">
              <Target size={18} className="text-amber-500" />
              تحديد تارجت مبيعات المندوب
            </h3>

            <div className="space-y-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs text-white/60">اختر المندوب</label>
                <select
                  value={targetUser}
                  onChange={(e) => setTargetUser(e.target.value)}
                  className="glass-input px-3 py-2 text-sm bg-black/40"
                >
                  <option value="">-- اختر مستخدم --</option>
                  {users.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs text-white/60">المبلغ المستهدف (تارجت شهري بالجنيه)</label>
                <input
                  type="number"
                  placeholder="مثال: 50000"
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value ? Number(e.target.value) : "")}
                  className="glass-input px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 border-t border-white/10 pt-4">
              <button onClick={() => setShowTargetModal(false)} className="glass-btn px-4 py-2 text-white/70">
                إلغاء
              </button>
              <button onClick={handleSaveTarget} className="glass-btn px-6 py-2 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold">
                حفظ الهدف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
