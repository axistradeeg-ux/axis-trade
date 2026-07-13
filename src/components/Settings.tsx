import React, { useState } from "react";
import { SystemSettings, User, UserPermission } from "../types";
import { playSound } from "../utils/audio";
import {
  Settings,
  Building,
  Users,
  Shield,
  Palette,
  Database,
  Trash2,
  Lock,
  Plus,
  Link,
  Percent,
} from "lucide-react";

interface SettingsProps {
  settings: SystemSettings;
  users: User[];
  hasPermission: (perm: string) => boolean;
  onSaveSettings: (settingsData: SystemSettings) => void;
  onSaveUserPermissions: (uid: string, perms: UserPermission) => void;
  onAddUser: (email: string, pass: string, name: string, role: any) => void;
  onDeleteUser: (index: number) => void;
  onExportData: () => void;
  onImportData: (e: any) => void;
  onBackupData: () => void;
  onClearData: () => void;
  onResetFirebase: () => void;
  dbStatusMsg: string;
  onForceReconnect: () => void;
}

const permissionTranslations: { [key: string]: string } = {
  view_dashboard: "عرض لوحة التحكم الرئيسية",
  view_sales: "عرض الفواتير والمبيعات",
  create_sales: "إنشاء فواتير مبيعات جديدة",
  edit_sales: "تعديل فواتير مبيعات",
  delete_sales: "حذف فواتير مبيعات",
  view_purchases: "عرض فواتير المشتريات",
  create_purchases: "إنشاء فواتير شراء جديدة",
  edit_purchases: "تعديل فواتير مشتريات",
  delete_purchases: "حذف فواتير مشتريات",
  view_inventory: "عرض المخزون وقائمة الأصناف",
  edit_inventory: "تعديل وإضافة أصناف المخزن",
  delete_inventory: "حذف أصناف من المخزن",
  view_customers: "عرض دليل عملاء الشركة",
  edit_customers: "تعديل بيانات وإحداثيات العملاء",
  delete_customers: "حذف عملاء من الدليل",
  view_suppliers: "عرض دليل الموردين والمصانع",
  edit_suppliers: "تعديل بيانات الموردين",
  delete_suppliers: "حذف موردين من الدليل",
  view_expenses: "عرض المصروفات والمنصرف المالي",
  create_expenses: "تسجيل سندات صرف جديدة",
  edit_expenses: "تعديل المصروفات المسجلة",
  delete_expenses: "حذف المصروفات المسجلة",
  view_treasury: "عرض الخزائن وحسابات الأرصدة",
  edit_treasury: "تعديل وتصفير حسابات الخزينة",
  view_reports: "عرض التقارير والتحليلات المالية",
  manage_users: "إدارة الموظفين والتحكم بالصلاحيات",
  view_chat: "عرض المحادثة الجماعية للشركة",
  send_chat: "إرسال رسائل في الدردشة المشتركة",
  view_visits: "عرض زيارات المندوبين وتتبع الـ GPS",
  view_warehouses: "عرض المستودعات والفروع المخزنية",
  edit_warehouses: "تعديل وإضافة مخازن جديدة",
  view_commissions: "عرض عمولات المندوبين المكتسبة",
  edit_commissions: "تعديل نسب العمولات ومكافأة الأداء",
  view_ads: "عرض شريط الإعلانات والتعميمات",
  create_ads: "إنشاء وإرسال تعميمات جماعية",
  delete_ads: "حذف التعميمات الجماعية المرسلة",
  view_archives: "عرض أرشيف الفواتير القديمة والملغاة",
  delete_archives: "حذف فواتير مؤرشفة نهائياً",
  view_quotations: "عرض وإصدار عروض الأسعار",
  create_quotations: "إنشاء عروض أسعار جديدة للعملاء",
  delete_quotations: "حذف عروض أسعار ملغاة",
  view_transfers: "عرض تحويلات البضائع بين المخازن",
  create_transfers: "تسجيل تحويل بضاعة أو تأكيد الاستلام",
  view_stock_count: "عرض جرد المخزن الميداني",
  create_stock_count: "تسجيل وتعديل عمليات جرد المخازن",
  view_payments: "عرض المقبوضات وسندات التحصيل المالي",
  create_payments: "تسجيل سندات تحصيل دفعات عملاء",
  delete_payments: "إلغاء وحذف سندات التحصيل",
  view_sales_return: "عرض مرتجعات فواتير المبيعات",
  create_sales_return: "تسجيل مرتجع مبيعات جديد للمخزن",
  view_purchase_return: "عرض مرتجعات فواتير المشتريات",
  create_purchase_return: "تسجيل مرتجع مشتريات جديد للمورد",
  view_treasury_transfer: "عرض تحويلات الأموال بين الخزائن",
  create_treasury_transfer: "تسجيل تحويل أموال داخلي بين الخزائن",
  view_user_performance: "عرض تقييم وتحليل كفاءة المندوبين",
  view_invoices: "عرض السجلات العامة للفواتير السحابية",
  view_all_sales: "رؤية كافة المبيعات المسجلة للشركة كاملة",
  view_own_sales_only: "قصر رؤية المبيعات على مبيعاتي الخاصة فقط",
  view_all_customers: "رؤية كافة عملاء الشركة بالكامل",
  view_own_customers_only: "قصر رؤية العملاء على من هم تحت إشرافي فقط",
  view_all_payments: "رؤية كافة المقبوضات المالية للشركة",
  view_own_payments_only: "قصر المقبوضات على ما قمت بتحصيله بنفسي فقط",
  view_all_reports: "رؤية كافة تقارير الأداء والأرباح للشركة",
  view_own_reports_only: "قصر تقارير الأداء على حسابي الخاص فقط",
  view_all_visits: "رؤية كافة الزيارات والـ GPS للمناديب",
  view_own_visits_only: "رؤية زياراتي الميدانية الخاصة بي فقط",
  view_all_transfers: "رؤية كافة الحركات المخزنية والتحويلات",
  view_own_transfers_only: "رؤية تحويلاتي ومستودعي الخاص فقط",
  view_all_stock_counts: "رؤية كافة حركات جرد المخازن الكلية",
  view_own_stock_counts_only: "رؤية عمليات جرد مستودعي المخصص فقط",
  delete_records: "صلاحية الحذف المطلق للسجلات والقيود الإدارية",
};

export default function SettingsComponent({
  settings,
  users,
  hasPermission,
  onSaveSettings,
  onSaveUserPermissions,
  onAddUser,
  onDeleteUser,
  onExportData,
  onImportData,
  onBackupData,
  onClearData,
  onResetFirebase,
  dbStatusMsg,
  onForceReconnect,
}: SettingsProps) {
  const [activeTab, setActiveTargetTab] = useState("company");

  // Inline safe confirmation states
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Company info form
  const [companyName, setCompanyName] = useState(settings.companyName);
  const [companyTax, setCompanyTax] = useState(settings.companyTax);
  const [companyPhone1, setCompanyPhone1] = useState(settings.companyPhone1);
  const [companyPhone2, setCompanyPhone2] = useState(settings.companyPhone2);
  const [companyAddress, setCompanyAddress] = useState(settings.companyAddress);
  const [companyLogo, setCompanyLogo] = useState(settings.companyLogo);

  // Appearance
  const [primaryColor, setPrimaryColor] = useState(settings.primaryColor);
  const [secondaryColor, setSecondaryColor] = useState(settings.secondaryColor);
  const [darkMode, setDarkMode] = useState(settings.darkMode);
  const [fontSize, setFontSize] = useState(settings.fontSize);

  // Users and permissions
  const [selectedUserUid, setSelectedUserUid] = useState("");
  const [userPermissions, setUserPermissions] = useState<UserPermission | null>(null);

  // Add User state
  const [addUserEmail, setAddUserEmail] = useState("");
  const [addUserPass, setAddUserPass] = useState("");
  const [addUserName, setAddUserName] = useState("");
  const [addUserRole, setAddUserRole] = useState<"موظف" | "مدير" | "صاحب شركة">("موظف");

  const [commissionRate, setCommissionRate] = useState(settings.defaultCommissionRate);

  const handleSaveSettings = () => {
    if (!hasPermission("manage_users")) return alert("⚠️ لا توجد صلاحيات لتعديل الإعدادات");

    const updated: SystemSettings = {
      ...settings,
      companyName,
      companyTax,
      companyPhone1,
      companyPhone2,
      companyAddress,
      companyLogo,
      primaryColor,
      secondaryColor,
      darkMode,
      fontSize,
      defaultCommissionRate: commissionRate,
    };

    onSaveSettings(updated);
    playSound("success");
    alert("✅ تم حفظ إعدادات النظام بنجاح ومزامنتها");
  };

  const handleSelectUserPerm = (uid: string) => {
    setSelectedUserUid(uid);
    const user = users.find((u) => u.uid === uid);
    if (user) {
      setUserPermissions(user.permissions);
    } else {
      setUserPermissions(null);
    }
  };

  const handleTogglePermission = (key: keyof UserPermission) => {
    if (!userPermissions) return;
    setUserPermissions((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        [key]: !prev[key],
      };
    });
  };

  const handleSaveUserPermissions = () => {
    if (!hasPermission("manage_users")) return alert("⚠️ لا توجد صلاحية لتعديل الصلاحيات");
    if (!selectedUserUid || !userPermissions) return alert("⚠️ يرجى اختيار موظف أولاً");

    onSaveUserPermissions(selectedUserUid, userPermissions);
    playSound("success");
    alert("✅ تم تحديث وتأمين صلاحيات الموظف بنجاح سحابياً!");
  };

  const handleAddUser = () => {
    if (!hasPermission("manage_users")) return alert("⚠️ لا توجد صلاحية لإضافة مستخدمين");
    if (!addUserEmail || !addUserPass || !addUserName) return alert("⚠️ يرجى ملء حقول الإدخال");

    onAddUser(addUserEmail, addUserPass, addUserName, addUserRole);
    setAddUserEmail("");
    setAddUserPass("");
    setAddUserName("");
    alert("✅ تم تسجيل حساب جديد للموظف ومزامنته مع النظام.");
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          setCompanyLogo(ev.target.result as string);
          playSound("click");
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-6 text-white">
      <div className="flex justify-between items-center border-b border-white/10 pb-4 flex-wrap gap-4">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Settings className="text-amber-500 animate-spin-slow" />
          لوحة الإعدادات والتحكم بالنظام
        </h2>
        <button
          onClick={handleSaveSettings}
          className="glass-btn px-6 py-2 bg-amber-500 hover:bg-amber-600 text-black font-bold border-none"
        >
          حفظ التغييرات بالكامل
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Sidebar tabs */}
        <div className="w-full md:w-64 glass p-4 space-y-1.5 shrink-0 h-fit">
          <button
            onClick={() => setActiveTargetTab("company")}
            className={`w-full text-right p-3 rounded-xl flex items-center gap-3 text-xs font-semibold transition-all ${
              activeTab === "company" ? "bg-amber-500/20 text-amber-400 font-bold" : "hover:bg-white/5"
            }`}
          >
            <Building size={16} />
            معلومات الهوية والشركة
          </button>
          <button
            onClick={() => setActiveTargetTab("users")}
            className={`w-full text-right p-3 rounded-xl flex items-center gap-3 text-xs font-semibold transition-all ${
              activeTab === "users" ? "bg-amber-500/20 text-amber-400 font-bold" : "hover:bg-white/5"
            }`}
          >
            <Users size={16} />
            إدارة حسابات الموظفين
          </button>
          <button
            onClick={() => setActiveTargetTab("permissions")}
            className={`w-full text-right p-3 rounded-xl flex items-center gap-3 text-xs font-semibold transition-all ${
              activeTab === "permissions" ? "bg-amber-500/20 text-amber-400 font-bold" : "hover:bg-white/5"
            }`}
          >
            <Lock size={16} />
            مصفوفة الصلاحيات والأمان
          </button>
          <button
            onClick={() => setActiveTargetTab("appearance")}
            className={`w-full text-right p-3 rounded-xl flex items-center gap-3 text-xs font-semibold transition-all ${
              activeTab === "appearance" ? "bg-amber-500/20 text-amber-400 font-bold" : "hover:bg-white/5"
            }`}
          >
            <Palette size={16} />
            تخصيص الواجهة والألوان
          </button>
          <button
            onClick={() => setActiveTargetTab("data")}
            className={`w-full text-right p-3 rounded-xl flex items-center gap-3 text-xs font-semibold transition-all ${
              activeTab === "data" ? "bg-amber-500/20 text-amber-400 font-bold" : "hover:bg-white/5"
            }`}
          >
            <Database size={16} />
            عمليات قواعد البيانات والنسخ
          </button>
        </div>

        {/* Tab content */}
        <div className="flex-grow glass p-6">
          {/* Tab 1: Company details */}
          {activeTab === "company" && (
            <div className="space-y-4">
              <h3 className="font-bold border-b border-white/10 pb-2 mb-4">🏛️ معلومات الشركة الرسمية والهوية</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-white/60">اسم الشركة</label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="glass-input px-3 py-2 text-sm bg-black/20"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-white/60">الرقم الضريبي والمنشأة</label>
                  <input
                    type="text"
                    value={companyTax}
                    onChange={(e) => setCompanyTax(e.target.value)}
                    className="glass-input px-3 py-2 text-sm bg-black/20"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-white/60">هاتف رئيسي 1</label>
                  <input
                    type="text"
                    value={companyPhone1}
                    onChange={(e) => setCompanyPhone1(e.target.value)}
                    className="glass-input px-3 py-2 text-sm bg-black/20"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-white/60">هاتف بديل 2</label>
                  <input
                    type="text"
                    value={companyPhone2}
                    onChange={(e) => setCompanyPhone2(e.target.value)}
                    className="glass-input px-3 py-2 text-sm bg-black/20"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-white/60">العنوان الجغرافي للشركة</label>
                <textarea
                  value={companyAddress}
                  onChange={(e) => setCompanyAddress(e.target.value)}
                  className="glass-input px-3 py-2 text-sm bg-black/20 h-20"
                />
              </div>

              {/* Logo upload */}
              <div className="flex flex-col gap-1.5 pt-2">
                <label className="text-xs text-white/60">شعار الشركة (يظهر في تقارير الطباعة والكشوفات)</label>
                <div className="flex items-center gap-4">
                  <label className="glass-btn px-4 py-2 text-xs flex items-center gap-1.5 cursor-pointer bg-white/5">
                    <Plus size={14} />
                    رفع شعار جديد
                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                  </label>
                  {companyLogo && (
                    <img src={companyLogo} alt="الشعار" className="w-16 h-16 object-contain rounded border border-white/10 p-1 bg-black/40" />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Users List & Add User */}
          {activeTab === "users" && (
            <div className="space-y-6">
              <div>
                <h3 className="font-bold border-b border-white/10 pb-2 mb-4">👥 مستخدمو وموظفو الشركة</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-sm">
                    <thead className="text-white/50 text-xs border-b border-white/10">
                      <tr>
                        <th className="p-3">اسم الموظف</th>
                        <th className="p-3">البريد الإلكتروني</th>
                        <th className="p-3 text-center">الرتبة والدور</th>
                        <th className="p-3 text-center">حذف</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u, index) => (
                        <tr key={u.uid} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                          <td className="p-3 font-semibold">{u.name}</td>
                          <td className="p-3 font-mono text-white/70">{u.email}</td>
                          <td className="p-3 text-center">
                            <span className="bg-amber-500/20 text-amber-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-500/20">
                              {u.role}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <button
                              onClick={() => onDeleteUser(index)}
                              className="p-1.5 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors"
                              title="حذف الحساب"
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Add User account */}
              <div className="border-t border-white/10 pt-4 space-y-4">
                <h4 className="font-bold text-sm">➕ تسجيل حساب موظف جديد</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="الاسم الكامل للموظف"
                    value={addUserName}
                    onChange={(e) => setAddUserName(e.target.value)}
                    className="glass-input px-3 py-2 text-sm bg-black/20"
                  />
                  <input
                    type="email"
                    placeholder="البريد الإلكتروني (سيكون اسم الدخول)"
                    value={addUserEmail}
                    onChange={(e) => setAddUserEmail(e.target.value)}
                    className="glass-input px-3 py-2 text-sm bg-black/20"
                  />
                  <input
                    type="password"
                    placeholder="كلمة المرور المؤقتة"
                    value={addUserPass}
                    onChange={(e) => setAddUserPass(e.target.value)}
                    className="glass-input px-3 py-2 text-sm bg-black/20"
                  />
                  <select
                    value={addUserRole}
                    onChange={(e) => setAddUserRole(e.target.value as any)}
                    className="glass-input px-3 py-2 text-sm bg-black/40"
                  >
                    <option value="موظف">موظف (صلاحيات محدودة)</option>
                    <option value="مدير">مدير (صلاحيات واسعة)</option>
                    <option value="صاحب شركة">صاحب شركة (صلاحيات مطلقة)</option>
                  </select>
                </div>
                <button onClick={handleAddUser} className="glass-btn px-6 py-2 bg-white/10 hover:bg-white/15 text-xs font-bold">
                  تسجيل وتفعيل الحساب سحابياً
                </button>
              </div>
            </div>
          )}

          {/* Tab 3: Detailed Permissions config */}
          {activeTab === "permissions" && (
            <div className="space-y-4">
              <h3 className="font-bold border-b border-white/10 pb-2">🛡️ مصفوفة الصلاحيات والأمان والتحكم بالوصول</h3>
              <div className="flex flex-col gap-1 mb-4">
                <label className="text-xs text-white/60">اختر الموظف لعرض أو تعديل صلاحياته المحددة</label>
                <select
                  value={selectedUserUid}
                  onChange={(e) => handleSelectUserPerm(e.target.value)}
                  className="glass-input px-3 py-2 text-sm bg-black/40 w-full"
                >
                  <option value="">-- اختر مستخدم --</option>
                  {users.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              </div>

              {userPermissions ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto p-1">
                    {Object.keys(userPermissions).map((pKey) => {
                      const typedKey = pKey as keyof UserPermission;
                      return (
                        <label
                          key={pKey}
                          className="flex items-center gap-3 p-2.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 cursor-pointer select-none transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={userPermissions[typedKey] || false}
                            onChange={() => handleTogglePermission(typedKey)}
                            className="w-4 h-4 accent-amber-500 cursor-pointer"
                          />
                          <span className="text-xs font-medium text-white/95">
                            {permissionTranslations[pKey] || pKey.replace(/_/g, " ")}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  <button
                    onClick={handleSaveUserPermissions}
                    className="glass-btn px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold text-xs"
                  >
                    حفظ وتأمين صلاحيات الموظف
                  </button>
                </div>
              ) : (
                <p className="text-xs text-white/40 text-center py-10">اختر موظفاً لعرض جدول الصلاحيات الخاص به.</p>
              )}
            </div>
          )}

          {/* Tab 4: Colors & Theme configs */}
          {activeTab === "appearance" && (
            <div className="space-y-5">
              <h3 className="font-bold border-b border-white/10 pb-2">🎨 تخصيص هوية وألوان واجهة المستخدم</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-white/60">اللون الأساسي (أزرق داكن كحلي)</label>
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="h-10 w-full bg-transparent border-none cursor-pointer"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-white/60">اللون الثانوي التميزي (برتقالي)</label>
                  <input
                    type="color"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    className="h-10 w-full bg-transparent border-none cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1 pt-2">
                <label className="text-xs text-white/60">حجم الخط الإجمالي</label>
                <select
                  value={fontSize}
                  onChange={(e) => setFontSize(e.target.value as any)}
                  className="glass-input px-3 py-2 text-sm bg-black/40"
                >
                  <option value="small">صغير (12px)</option>
                  <option value="medium">متوسط (14px)</option>
                  <option value="large">كبير (16px)</option>
                </select>
              </div>

              {/* Commission defaults */}
              <div className="flex flex-col gap-1 pt-2 border-t border-white/10">
                <label className="text-xs text-white/60 flex items-center gap-1.5 font-bold">
                  <Percent size={14} className="text-amber-400" />
                  نسبة عمولة المبيعات الافتراضية للمندوب (%)
                </label>
                <input
                  type="number"
                  value={commissionRate}
                  onChange={(e) => setCommissionRate(Number(e.target.value) || 5)}
                  className="glass-input px-3 py-2 text-sm w-48 font-mono bg-black/20"
                />
              </div>
            </div>
          )}

          {/* Tab 5: Data Management operations */}
          {activeTab === "data" && (
            <div className="space-y-6">
              <div>
                <h3 className="font-bold border-b border-white/10 pb-2 mb-3">📡 حالة وربط قاعدة البيانات</h3>
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg flex items-center justify-between flex-wrap gap-2 text-xs">
                  <span>المزامنة السحابية الفورية: <strong className="text-amber-400">{dbStatusMsg}</strong></span>
                  <div className="flex gap-2">
                    <button onClick={onForceReconnect} className="px-3 py-1 bg-white/10 hover:bg-white/15 rounded font-bold transition-all">
                      إعادة الاتصال السريع
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-bold border-b border-white/10 pb-2 text-sm">💾 عمليات التصدير والاستيراد وقواعد البيانات</h3>
                <p className="text-xs text-white/50 leading-relaxed">
                  يمكنك إجراء عمليات تصدير شاملة لجميع بيانات شركتك (العملاء، المبيعات، المخزون، الحسابات) في ملف JSON واحد للنسخ الاحتياطي وحمايتها من الضياع، مع إمكانية استعادتها لاحقاً.
                </p>

                <div className="flex gap-2 flex-wrap pt-2">
                  <button onClick={onExportData} className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors">
                    📤 تصدير بيانات النظام (JSON)
                  </button>
                  
                  <label className="px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded-lg cursor-pointer transition-colors">
                    📥 استيراد ملف البيانات
                    <input type="file" accept=".json" onChange={onImportData} className="hidden" />
                  </label>

                  <button onClick={onBackupData} className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-lg transition-colors">
                    💾 حفظ نسخة احتياطية سريعة
                  </button>
                </div>

                <div className="pt-4 border-t border-white/10 space-y-3">
                  <h4 className="font-bold text-red-400 text-xs flex items-center gap-1">
                    ⚠️ الإجراءات المدمرة (لصاحب الشركة والمدير فقط)
                  </h4>
                  <p className="text-[11px] text-white/40">
                    تنبيه: مسح البيانات سيقوم بتفريغ الجداول من جهازك الحالي محلياً فقط. إعادة تهيئة Firebase ستقوم بمسح كامل البيانات من الخادم السحابي ولدى جميع الأجهزة المرتبطة نهائياً وبلا رجعة.
                  </p>

                  <div className="flex gap-4 flex-wrap pt-1">
                    {/* Clear Local Data Button */}
                    {!showClearConfirm ? (
                      <button 
                        onClick={() => { playSound("click"); setShowClearConfirm(true); }} 
                        className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-bold rounded-lg transition-colors"
                      >
                        🧹 مسح الذاكرة المحلية المؤقتة
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 bg-red-500/10 p-2 rounded-lg border border-red-500/20">
                        <span className="text-xs text-red-300 font-bold">تأكيد مسح الذاكرة المحلية؟</span>
                        <button 
                          onClick={() => {
                            playSound("success");
                            onClearData();
                            setShowClearConfirm(false);
                          }} 
                          className="px-2.5 py-1 bg-red-500 hover:bg-red-600 text-white text-xs font-bold rounded transition-colors"
                        >
                          نعم، مسح
                        </button>
                        <button 
                          onClick={() => { playSound("click"); setShowClearConfirm(false); }} 
                          className="px-2.5 py-1 bg-white/10 hover:bg-white/15 text-white text-xs font-bold rounded transition-colors"
                        >
                          إلغاء
                        </button>
                      </div>
                    )}

                    {/* Reset Firebase Button */}
                    {!showResetConfirm ? (
                      <button 
                        onClick={() => { playSound("click"); setShowResetConfirm(true); }} 
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg transition-colors shadow-md"
                      >
                        🔥 إعادة ضبط وتفريغ خادم Firebase بالكامل
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 bg-red-600/15 p-2 rounded-lg border border-red-600/30">
                        <span className="text-xs text-red-300 font-bold">هل أنت متأكد نهائياً من تفريغ خادم Firebase بالكامل؟</span>
                        <button 
                          onClick={() => {
                            playSound("success");
                            onResetFirebase();
                            setShowResetConfirm(false);
                          }} 
                          className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded shadow transition-colors"
                        >
                          نعم، تفريغ كلي
                        </button>
                        <button 
                          onClick={() => { playSound("click"); setShowResetConfirm(false); }} 
                          className="px-2.5 py-1 bg-white/10 hover:bg-white/15 text-white text-xs font-bold rounded transition-colors"
                        >
                          إلغاء
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
