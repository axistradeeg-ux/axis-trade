import React, { useState, useEffect } from "react";
import { Item, Customer, Warehouse } from "../types";
import { playSound } from "../utils/audio";
import { Plus, Trash2, Printer, Send, Save, ArrowLeft, Search } from "lucide-react";

interface SalesProps {
  inventory: Item[];
  customers: Customer[];
  warehouses: Warehouse[];
  hasPermission: (perm: string) => boolean;
  onSaveInvoice: (invoiceData: any) => void;
  lastInvoiceNum: string;
}

interface CartRow {
  index: number;
  itemText: string;
  itemId: string;
  qty: number;
  price: number;
  category: string;
  packaging: string;
  stock: number;
  image: string;
}

export default function Sales({
  inventory,
  customers,
  warehouses,
  hasPermission,
  onSaveInvoice,
  lastInvoiceNum,
}: SalesProps) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [customer, setCustomer] = useState("نقدي");
  const [paymentMethod, setPaymentMethod] = useState("كاش");
  const [saleType, setSaleType] = useState<"retail" | "wholesale">("retail");
  const [warehouse, setWarehouse] = useState("");
  const [currency, setCurrency] = useState("EGP");

  const [cart, setCart] = useState<CartRow[]>([]);
  const [expenses, setExpenses] = useState(0);
  const [discount, setDiscount] = useState(0);

  // Suggestions state
  const [suggestions, setSuggestions] = useState<{ [row: number]: Item[] }>({});
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  useEffect(() => {
    // Start with 3 empty rows
    const initial: CartRow[] = Array.from({ length: 3 }).map((_, i) => ({
      index: i,
      itemText: "",
      itemId: "",
      qty: 0,
      price: 0,
      category: "",
      packaging: "",
      stock: 0,
      image: "",
    }));
    setCart(initial);
    if (warehouses.length > 0) {
      setWarehouse(warehouses[0].code);
    }
  }, [warehouses]);

  const addRow = () => {
    playSound("click");
    setCart((prev) => [
      ...prev,
      {
        index: prev.length,
        itemText: "",
        itemId: "",
        qty: 0,
        price: 0,
        category: "",
        packaging: "",
        stock: 0,
        image: "",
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
        (item.name.toLowerCase().includes(val.toLowerCase()) ||
          item.id.toLowerCase().includes(val.toLowerCase())) &&
        (warehouse ? item.warehouse === warehouse : true)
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
              price: saleType === "wholesale" ? item.wholesale : item.retail,
              category: item.category,
              packaging: item.packaging,
              stock: item.stock,
              image: item.images?.[0] || "",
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

  const handlePriceChange = (rowIdx: number, price: number) => {
    setCart((prev) =>
      prev.map((r) => (r.index === rowIdx ? { ...r, price: Math.max(0, price) } : r))
    );
  };

  // Recalculate prices if sale type changes
  useEffect(() => {
    setCart((prev) =>
      prev.map((r) => {
        if (!r.itemId) return r;
        const item = inventory.find((i) => i.id === r.itemId);
        if (!item) return r;
        return {
          ...r,
          price: saleType === "wholesale" ? item.wholesale : item.retail,
        };
      })
    );
  }, [saleType, inventory]);

  const cartTotal = cart.reduce((sum, r) => sum + r.qty * r.price, 0);
  const totalWithExpenses = cartTotal + expenses;
  const netTotal = totalWithExpenses - (totalWithExpenses * discount) / 100;

  const handleSave = () => {
    if (!hasPermission("create_sales")) return alert("⚠️ لا توجد صلاحية لحفظ المبيعات");

    const validItems = cart.filter((r) => r.itemId && r.qty > 0);
    if (validItems.length === 0) {
      playSound("error");
      return alert("⚠️ يجب إضافة صنف واحد على الأقل بكمية صالحة");
    }

    // Check stock
    let stockError = false;
    validItems.forEach((r) => {
      if (r.qty > r.stock) {
        alert(`⚠️ المخزون غير كافٍ لـ "${r.itemText}" (المتاح: ${r.stock})`);
        stockError = true;
      }
    });
    if (stockError) return;

    const invoiceData = {
      customer,
      date,
      paymentMethod,
      saleType,
      warehouse,
      currency,
      items: validItems.map((r) => ({
        id: r.itemId,
        name: r.itemText,
        qty: r.qty,
        price: r.price,
        total: r.qty * r.price,
      })),
      expenses,
      discount,
      netTotal,
    };

    onSaveInvoice(invoiceData);
    setSaveSuccess(lastInvoiceNum);
    playSound("success");
  };

  const clearForm = () => {
    playSound("click");
    setCustomer("نقدي");
    setPaymentMethod("كاش");
    setSaleType("retail");
    setExpenses(0);
    setDiscount(0);
    setCart(
      Array.from({ length: 3 }).map((_, i) => ({
        index: i,
        itemText: "",
        itemId: "",
        qty: 0,
        price: 0,
        category: "",
        packaging: "",
        stock: 0,
        image: "",
      }))
    );
    setSaveSuccess(null);
  };

  const handlePrint = () => {
    if (!saveSuccess) return;
    playSound("click");
    const win = window.open("", "_blank");
    if (!win) return alert("رجاءً اسمح بالنوافذ المنبثقة");

    const rowsHtml = cart
      .filter((r) => r.itemId && r.qty > 0)
      .map(
        (r, i) => `
        <tr>
          <td>${i + 1}</td>
          <td>${r.itemText}</td>
          <td>${r.qty}</td>
          <td>${r.price.toFixed(2)}</td>
          <td>${(r.qty * r.price).toFixed(2)}</td>
        </tr>`
      )
      .join("");

    win.document.write(`
      <html dir="rtl">
        <head>
          <title>فاتورة ${saveSuccess}</title>
          <style>
            body { font-family: 'Segoe UI', sans-serif; direction: rtl; padding: 20px; color: #333; }
            .header { text-align: center; border-bottom: 2px solid #1b2a4a; padding-bottom: 10px; margin-bottom: 20px; }
            h2 { color: #1b2a4a; margin: 0 0 5px 0; }
            .info { display: flex; justify-content: space-between; margin-bottom: 20px; font-size: 14px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th, td { border: 1px solid #ccc; padding: 8px; text-align: center; }
            th { background: #1b2a4a; color: #fff; }
            .total-box { background: #f1f5f9; padding: 15px; border-radius: 8px; margin-top: 10px; font-weight: bold; font-size: 16px; text-align: left; }
            .footer { text-align: center; font-size: 11px; color: #777; margin-top: 40px; border-top: 1px solid #eee; padding-top: 10px; }
          </style>
        </head>
        <body onload="window.print()">
          <div class="header">
            <h2>لوحة إدارة الفواتير الموحدة</h2>
            <p>فاتورة مبيعات رقم: ${saveSuccess}</p>
          </div>
          <div class="info">
            <div>التاريخ: ${date}</div>
            <div>العميل: ${customer}</div>
            <div>طريقة الدفع: ${paymentMethod}</div>
          </div>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>الصنف</th>
                <th>الكمية</th>
                <th>السعر</th>
                <th>الإجمالي</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
          <div class="total-box">
            الصافي المطلوب: ${netTotal.toFixed(2)} ${currency}
          </div>
          <div class="footer">
            شكراً لتعاملكم معنا. تم إنشاء الفاتورة بواسطة AXIS TRADE.
          </div>
        </body>
      </html>
    `);
    win.document.close();
  };

  const handleShareWhatsApp = () => {
    if (!saveSuccess) return;
    playSound("click");
    const textItems = cart
      .filter((r) => r.itemId && r.qty > 0)
      .map((r) => `- ${r.itemText} | كمية: ${r.qty} | سعر: ${r.price}`)
      .join("\n");

    const message = `🧾 *فاتورة مبيعات رقم ${saveSuccess}*\n📅 التاريخ: ${date}\n👤 العميل: ${customer}\n💰 طريقة الدفع: ${paymentMethod}\n\n*الأصناف:*\n${textItems}\n\n💵 *الصافي الإجمالي:* ${netTotal.toFixed(2)} ${currency}\n\n*شكراً لتعاملكم معنا!*`;

    const custObj = customers.find((c) => c.name === customer);
    const phone = custObj ? custObj.phone : "";
    const url = `https://api.whatsapp.com/send?phone=${phone.replace(/\D/g, "") || "20"}&text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-4 border-b border-white/10 pb-4">
        <div className="flex flex-col">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            🛒 واجهة البيع المباشر (POS)
          </h2>
          <span className="text-xs text-white/50">قم بملء حقول الفاتورة واختيار البضائع المباعة للعملاء</span>
        </div>
        <div className="glass px-4 py-1.5 text-amber-400 font-bold rounded-lg border-amber-500/20">
          {saveSuccess ? `آخر فاتورة محفوظة: ${saveSuccess}` : `رقم الفاتورة التالي: ${lastInvoiceNum}`}
        </div>
      </div>

      {/* Invoice Meta inputs */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4 text-white">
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
          <label className="text-xs text-white/60">العميل</label>
          <select
            value={customer}
            onChange={(e) => setCustomer(e.target.value)}
            className="glass-input px-3 py-2 text-sm bg-black/40"
          >
            <option value="نقدي">نقدي (كاش)</option>
            {customers.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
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
            <option value="آجل">آجل (ذمم عملاء)</option>
            <option value="بطاقة ائتمان">بطاقة ائتمان</option>
            <option value="تحويل بنكي">تحويل بنكي</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs text-white/60">نوع البيع</label>
          <select
            value={saleType}
            onChange={(e) => setSaleType(e.target.value as any)}
            className="glass-input px-3 py-2 text-sm bg-black/40"
          >
            <option value="retail">تجزئة</option>
            <option value="wholesale">جملة</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs text-white/60">المستودع المصدر</label>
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

      {/* POS Table */}
      <div className="glass overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-white text-sm">
            <thead className="bg-white/5 text-white/50 text-xs border-b border-white/10">
              <tr>
                <th className="p-3 w-12 text-center">#</th>
                <th className="p-3">اسم الصنف</th>
                <th className="p-3">التصنيف</th>
                <th className="p-3">التعبئة</th>
                <th className="p-3 text-center">الكمية</th>
                <th className="p-3 text-center">السعر</th>
                <th className="p-3 text-center">المستودع المتاح</th>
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
                                المتبقي: {item.stock} | {saleType === "wholesale" ? item.wholesale : item.retail} ج.م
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
                      value={row.price || ""}
                      onChange={(e) => handlePriceChange(row.index, Number(e.target.value))}
                      className="glass-input px-2 py-1 text-center w-24 text-xs font-mono"
                      min="0"
                    />
                  </td>
                  <td className="p-3 text-center font-semibold text-white/50">
                    {row.itemId ? `${row.stock} قطعة` : "-"}
                  </td>
                  <td className="p-3 text-center font-mono font-bold text-amber-400">
                    {(row.qty * row.price).toFixed(2)}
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
          <h3 className="font-bold border-b border-white/10 pb-2 text-sm">🧮 ملخص تكاليف الفاتورة والخصومات</h3>
          
          <div className="flex justify-between items-center text-sm">
            <span className="text-white/60">إجمالي سلة البضائع:</span>
            <span className="font-mono font-bold">{cartTotal.toFixed(2)} {currency}</span>
          </div>

          <div className="flex justify-between items-center text-sm">
            <span className="text-white/60">المصاريف الإضافية (مثل شحن/نقل):</span>
            <input
              type="number"
              value={expenses || ""}
              onChange={(e) => setExpenses(Number(e.target.value) || 0)}
              className="glass-input px-3 py-1.5 w-32 text-left font-mono text-sm"
              min="0"
            />
          </div>

          <div className="flex justify-between items-center text-sm">
            <span className="text-white/60">نسبة الخصم المسموح بها (%):</span>
            <input
              type="number"
              value={discount || ""}
              onChange={(e) => setDiscount(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
              className="glass-input px-3 py-1.5 w-24 text-left font-mono text-sm"
              min="0"
              max="100"
            />
          </div>

          <div className="flex justify-between items-center text-base font-bold bg-white/5 p-3 rounded-lg border border-white/10">
            <span className="text-amber-400">الصافي الإجمالي المطلوب سداده:</span>
            <span className="font-mono text-xl text-amber-400">{netTotal.toFixed(2)} {currency}</span>
          </div>
        </div>

        {/* Invoice Saved Actions */}
        <div className="flex flex-col justify-end gap-3">
          <div className="flex gap-3">
            <button onClick={handleSave} className="flex-1 glass-btn py-3 bg-green-500 hover:bg-green-600 text-black border-none font-bold text-sm flex items-center justify-center gap-2">
              <Save size={18} />
              حفظ الفاتورة الحالية
            </button>
            <button onClick={clearForm} className="glass-btn px-6 py-3 bg-white/10 hover:bg-white/15 text-white text-sm font-semibold">
              فاتورة جديدة
            </button>
          </div>

          {saveSuccess && (
            <div className="glass p-4 border-green-500/20 bg-green-500/5 rounded-xl space-y-3">
              <div className="text-green-400 text-xs font-bold flex items-center gap-1.5">
                🎉 تم حفظ الفاتورة {saveSuccess} بنجاح ومزامنتها سحابياً!
              </div>
              <div className="flex gap-2">
                <button onClick={handlePrint} className="flex-1 glass-btn py-2 text-xs bg-amber-500 text-black border-none font-bold flex items-center justify-center gap-1.5">
                  <Printer size={14} />
                  طباعة الإيصال
                </button>
                <button onClick={handleShareWhatsApp} className="flex-1 glass-btn py-2 text-xs bg-green-600 hover:bg-green-700 font-bold flex items-center justify-center gap-1.5">
                  <Send size={14} />
                  مشاركة عبر واتساب
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
