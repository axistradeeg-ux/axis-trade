import React, { useState, useEffect } from "react";
import { Item, Supplier, Warehouse } from "../types";
import { playSound } from "../utils/audio";
import { Plus, Trash2, Printer, Send, Save, ArrowLeft } from "lucide-react";

interface PurchasesProps {
  inventory: Item[];
  suppliers: Supplier[];
  warehouses: Warehouse[];
  hasPermission: (perm: string) => boolean;
  onSavePurchase: (purchaseData: any) => void;
  lastPoNum: string;
}

interface PurchaseCartRow {
  index: number;
  itemText: string;
  itemId: string;
  qty: number;
  cost: number;
  category: string;
  packaging: string;
  stock: number;
}

export default function Purchases({
  inventory,
  suppliers,
  warehouses,
  hasPermission,
  onSavePurchase,
  lastPoNum,
}: PurchasesProps) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [supplier, setSupplier] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("كاش");
  const [warehouse, setWarehouse] = useState("");
  const [currency, setCurrency] = useState("EGP");

  const [cart, setCart] = useState<PurchaseCartRow[]>([]);
  const [expenses, setExpenses] = useState(0);

  // Suggestions state
  const [suggestions, setSuggestions] = useState<{ [row: number]: Item[] }>({});
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  useEffect(() => {
    // Start with 3 empty rows
    const initial: PurchaseCartRow[] = Array.from({ length: 3 }).map((_, i) => ({
      index: i,
      itemText: "",
      itemId: "",
      qty: 0,
      cost: 0,
      category: "",
      packaging: "",
      stock: 0,
    }));
    setCart(initial);
    if (warehouses.length > 0) {
      setWarehouse(warehouses[0].code);
    }
    if (suppliers.length > 0) {
      setSupplier(suppliers[0].name);
    }
  }, [warehouses, suppliers]);

  const addRow = () => {
    playSound("click");
    setCart((prev) => [
      ...prev,
      {
        index: prev.length,
        itemText: "",
        itemId: "",
        qty: 0,
        cost: 0,
        category: "",
        packaging: "",
        stock: 0,
      },
    ]);
  };

  const deleteRow = (index: number) => {
    playSound("click");
    setCart((prev) => prev.filter((r) => r.index !== index).map((r, i) => ({ ...r, index: i })));
  };

  const handleItemTextChange = (rowIdx: number, val: string) => {
    setCart((prev) =>
      prev.map((r) => (r.index === rowIdx ? { ...r, itemText: val, itemId: "" } : r))
    );

    if (!val) {
      setSuggestions((s) => ({ ...s, [rowIdx]: [] }));
      return;
    }

    const filtered = inventory.filter(
      (item) =>
        item.name.toLowerCase().includes(val.toLowerCase()) ||
        item.id.toLowerCase().includes(val.toLowerCase())
    );
    setSuggestions((s) => ({ ...s, [rowIdx]: filtered.slice(0, 10) }));
  };

  const selectSuggestion = (rowIdx: number, item: Item) => {
    playSound("click");
    setCart((prev) =>
      prev.map((r) =>
        r.index === rowIdx
          ? {
              ...r,
              itemText: item.name,
              itemId: item.id,
              cost: item.wholesale || item.retail || 0,
              category: item.category,
              packaging: item.packaging,
              stock: item.stock,
              qty: r.qty === 0 ? 1 : r.qty,
            }
          : r
      )
    );
    setSuggestions((s) => ({ ...s, [rowIdx]: [] }));
  };

  const handleQtyChange = (rowIdx: number, qty: number) => {
    setCart((prev) =>
      prev.map((r) => (r.index === rowIdx ? { ...r, qty: Math.max(0, qty) } : r))
    );
  };

  const handleCostChange = (rowIdx: number, cost: number) => {
    setCart((prev) =>
      prev.map((r) => (r.index === rowIdx ? { ...r, cost: Math.max(0, cost) } : r))
    );
  };

  const cartTotal = cart.reduce((sum, r) => sum + r.qty * r.cost, 0);
  const netTotal = cartTotal + expenses;

  const handleSave = () => {
    if (!hasPermission("create_purchases")) return alert("⚠️ لا توجد صلاحية لحفظ المشتريات");
    if (!supplier) return alert("⚠️ يرجى اختيار المورد");

    const validItems = cart.filter((r) => r.itemId && r.qty > 0);
    if (validItems.length === 0) {
      playSound("error");
      return alert("⚠️ يجب إضافة صنف واحد على الأقل بكمية صالحة");
    }

    const purchaseData = {
      supplier,
      date,
      paymentMethod,
      warehouse,
      currency,
      items: validItems.map((r) => ({
        id: r.itemId,
        name: r.itemText,
        qty: r.qty,
        cost: r.cost,
        total: r.qty * r.cost,
      })),
      expenses,
      netTotal,
    };

    onSavePurchase(purchaseData);
    setSaveSuccess(lastPoNum);
    playSound("success");
  };

  const clearForm = () => {
    playSound("click");
    if (suppliers.length > 0) setSupplier(suppliers[0].name);
    setPaymentMethod("كاش");
    setExpenses(0);
    setCart(
      Array.from({ length: 3 }).map((_, i) => ({
        index: i,
        itemText: "",
        itemId: "",
        qty: 0,
        cost: 0,
        category: "",
        packaging: "",
        stock: 0,
      }))
    );
    setSaveSuccess(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-4 border-b border-white/10 pb-4">
        <div className="flex flex-col">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            📥 توريد وبضاعة داخلة (شراء)
          </h2>
          <span className="text-xs text-white/50">تسجيل الفواتير الواردة من الموردين وتغذية رصيد المستودعات</span>
        </div>
        <div className="glass px-4 py-1.5 text-amber-400 font-bold rounded-lg border-amber-500/20">
          {saveSuccess ? `آخر فاتورة محفوظة: ${saveSuccess}` : `رقم الفاتورة التالي: ${lastPoNum}`}
        </div>
      </div>

      {/* Meta Input parameters */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-white">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-white/60">التاريخ</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="glass-input px-3 py-2 text-sm bg-black/40"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs text-white/60">المورد</label>
          <select
            value={supplier}
            onChange={(e) => setSupplier(e.target.value)}
            className="glass-input px-3 py-2 text-sm bg-black/40"
          >
            <option value="">-- اختر مورد --</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs text-white/60">طريقة الدفع</label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="glass-input px-3 py-2 text-sm bg-black/40"
          >
            <option value="كاش">كاش (نقدي)</option>
            <option value="آجل">آجل (ذمم موردين)</option>
            <option value="شيك">شيك بنكي</option>
            <option value="تحويل بنكي">تحويل بنكي</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs text-white/60">المستودع المستهدف</label>
          <select
            value={warehouse}
            onChange={(e) => setWarehouse(e.target.value)}
            className="glass-input px-3 py-2 text-sm bg-black/40"
          >
            {warehouses.map((w) => (
              <option key={w.code} value={w.code}>
                {w.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs text-white/60">العملة</label>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="glass-input px-3 py-2 text-sm bg-black/40"
          >
            <option value="EGP">جنيه مصري (EGP)</option>
            <option value="USD">دولار أمريكي (USD)</option>
            <option value="EUR">يورو (EUR)</option>
          </select>
        </div>
      </div>

      {/* POS table */}
      <div className="glass overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-white text-sm">
            <thead className="bg-white/5 text-white/50 text-xs border-b border-white/10">
              <tr>
                <th className="p-3 w-12 text-center">#</th>
                <th className="p-3">اسم الصنف</th>
                <th className="p-3">التصنيف</th>
                <th className="p-3">التعبئة</th>
                <th className="p-3 text-center">الكمية المستلمة</th>
                <th className="p-3 text-center">تكلفة الشراء</th>
                <th className="p-3 text-center">الرصيد المتاح حالياً</th>
                <th className="p-3 text-center">الإجمالي</th>
                <th className="p-3 text-center w-12"></th>
              </tr>
            </thead>
            <tbody>
              {cart.map((row) => (
                <tr key={row.index} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                  <td className="p-3 text-center text-white/40">{row.index + 1}</td>
                  <td className="p-3 relative min-w-[200px]">
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="ابحث عن الصنف..."
                        value={row.itemText}
                        onChange={(e) => handleItemTextChange(row.index, e.target.value)}
                        className="w-full glass-input px-3 py-1.5 text-xs text-white"
                      />
                      {suggestions[row.index] && suggestions[row.index].length > 0 && (
                        <div className="absolute right-0 left-0 top-full mt-1 bg-[#1a1f2e] border border-white/15 rounded-lg max-h-48 overflow-y-auto z-50 shadow-2xl">
                          {suggestions[row.index].map((item) => (
                            <div
                              key={item.id}
                              onClick={() => selectSuggestion(row.index, item)}
                              className="p-2 hover:bg-white/10 cursor-pointer text-xs flex items-center justify-between border-b border-white/5"
                            >
                              <span>
                                {item.name} <strong className="text-amber-400">({item.id})</strong>
                              </span>
                              <span className="text-white/40">
                                المتبقي: {item.stock} | تكلفة: {item.wholesale || item.retail} ج.م
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="p-3 text-white/70">{row.category}</td>
                  <td className="p-3 text-white/70">{row.packaging}</td>
                  <td className="p-3 text-center">
                    <input
                      type="number"
                      value={row.qty || ""}
                      onChange={(e) => handleQtyChange(row.index, Number(e.target.value))}
                      className="glass-input px-2 py-1 text-center w-16 text-xs"
                      min="0"
                    />
                  </td>
                  <td className="p-3 text-center">
                    <input
                      type="number"
                      value={row.cost || ""}
                      onChange={(e) => handleCostChange(row.index, Number(e.target.value))}
                      className="glass-input px-2 py-1 text-center w-24 text-xs font-mono"
                      min="0"
                    />
                  </td>
                  <td className="p-3 text-center font-semibold text-white/50">
                    {row.itemId ? `${row.stock} قطعة` : "-"}
                  </td>
                  <td className="p-3 text-center font-mono font-bold text-amber-400">
                    {(row.qty * row.cost).toFixed(2)}
                  </td>
                  <td className="p-3 text-center">
                    <button
                      onClick={() => deleteRow(row.index)}
                      className="p-1 hover:bg-red-500/20 text-red-400 rounded transition-colors"
                      title="حذف السطر"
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

      <button onClick={addRow} className="glass-btn flex items-center gap-1.5 px-4 py-2 text-xs bg-white/10">
        <Plus size={14} />
        إضافة سطر جديد الفاتورة
      </button>

      {/* Totals & Calculations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass p-6 text-white space-y-4">
          <h3 className="font-bold border-b border-white/10 pb-2 text-sm">🧮 ملخص تكاليف التوريد</h3>

          <div className="flex justify-between items-center text-sm">
            <span className="text-white/60">إجمالي فاتورة الشراء:</span>
            <span className="font-mono font-bold">{cartTotal.toFixed(2)} {currency}</span>
          </div>

          <div className="flex justify-between items-center text-sm">
            <span className="text-white/60">مصاريف توريد إضافية (شحن/جمارك):</span>
            <input
              type="number"
              value={expenses || ""}
              onChange={(e) => setExpenses(Number(e.target.value) || 0)}
              className="glass-input px-3 py-1.5 w-32 text-left font-mono text-sm"
              min="0"
            />
          </div>

          <div className="flex justify-between items-center text-base font-bold bg-white/5 p-3 rounded-lg border border-white/10">
            <span className="text-amber-400">إجمالي المستحق الكلي للمورد:</span>
            <span className="font-mono text-xl text-amber-400">{netTotal.toFixed(2)} {currency}</span>
          </div>
        </div>

        {/* Saved Actions */}
        <div className="flex flex-col justify-end gap-3">
          <div className="flex gap-3">
            <button onClick={handleSave} className="flex-1 glass-btn py-3 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold text-sm flex items-center justify-center gap-2">
              <Save size={18} />
              حفظ وتوريد البضاعة
            </button>
            <button onClick={clearForm} className="glass-btn px-6 py-3 bg-white/10 hover:bg-white/15 text-white text-sm font-semibold">
              أمر توريد جديد
            </button>
          </div>

          {saveSuccess && (
            <div className="glass p-4 border-green-500/20 bg-green-500/5 rounded-xl space-y-2 text-center">
              <div className="text-green-400 text-xs font-bold">
                🎉 تم حفظ أمر التوريد {saveSuccess} بنجاح، وتغذية مخازن الشركة سحابياً!
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
