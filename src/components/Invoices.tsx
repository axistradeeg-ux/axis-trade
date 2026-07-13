import React, { useState } from "react";
import { SaleInvoice, PurchaseOrder, SalesReturn, PurchaseReturn } from "../types";
import { playSound } from "../utils/audio";
import { Search, Printer, Share2, Archive, Camera, Trash2, Edit, Plus } from "lucide-react";

interface InvoicesProps {
  salesLog: SaleInvoice[];
  purchasesLog: PurchaseOrder[];
  salesReturns: SalesReturn[];
  purchaseReturns: PurchaseReturn[];
  invoiceImages: { [invNum: string]: string };
  hasPermission: (perm: string) => boolean;
  onArchiveInvoice: (invNum: string, type: "sales" | "purchases") => void;
  onDeleteInvoice: (invNum: string) => void;
  onSaveInvoiceImage: (invNum: string, image: string) => void;
  onOpenCamera: (callback: (img: string) => void) => void;
  onPreviewInvoice: (invNum: string) => void;
  onEditInvoice: (invNum: string) => void;
}

export default function Invoices({
  salesLog,
  purchasesLog,
  salesReturns,
  purchaseReturns,
  invoiceImages,
  hasPermission,
  onArchiveInvoice,
  onDeleteInvoice,
  onSaveInvoiceImage,
  onOpenCamera,
  onPreviewInvoice,
  onEditInvoice,
}: InvoicesProps) {
  const [filterType, setFilterType] = useState("all");
  const [searchPerson, setSearchPerson] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [imageModalInv, setImageModalInv] = useState<string | null>(null);
  const [attachedImage, setAttachedImage] = useState("");
  const [deletingInvoiceId, setDeletingInvoiceId] = useState<string | null>(null);

  // Construct comprehensive list
  const allRecords: any[] = [];

  if (filterType === "all" || filterType === "sales") {
    salesLog.forEach((s) => allRecords.push({ ...s, _type: "بيع", _id: s.invoice, _person: s.customer }));
  }
  if (filterType === "all" || filterType === "purchases") {
    purchasesLog.forEach((p) => allRecords.push({ ...p, _type: "شراء", _id: p.po, _person: p.supplier }));
  }
  if (filterType === "all" || filterType === "salesReturn") {
    salesReturns.forEach((r) => allRecords.push({ ...r, _type: "مرتجع بيع", _id: r.returnInvoice, _person: r.customer }));
  }
  if (filterType === "all" || filterType === "purchaseReturn") {
    purchaseReturns.forEach((r) => allRecords.push({ ...r, _type: "مرتجع شراء", _id: r.returnInvoice, _person: r.supplier }));
  }

  // Filter records
  const filteredRecords = allRecords
    .filter((r) => {
      const matchesPerson = searchPerson ? r._person.toLowerCase().includes(searchPerson.toLowerCase()) : true;
      const matchesFrom = fromDate ? r.date >= fromDate : true;
      const matchesTo = toDate ? r.date <= toDate : true;
      return matchesPerson && matchesFrom && matchesTo;
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const handleOpenAttachImage = (invNum: string) => {
    setImageModalInv(invNum);
    setAttachedImage(invoiceImages[invNum] || "");
    playSound("click");
  };

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          setAttachedImage(ev.target.result as string);
          playSound("click");
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCameraCapture = () => {
    onOpenCamera((img) => {
      setAttachedImage(img);
    });
  };

  const handleSaveImage = () => {
    if (!imageModalInv || !attachedImage) return;
    onSaveInvoiceImage(imageModalInv, attachedImage);
    setImageModalInv(null);
    playSound("success");
    alert("✅ تم إرفاق وحفظ صورة السند/الفاتورة بنجاح!");
  };

  return (
    <div className="space-y-6 text-white">
      <div className="flex justify-between items-center border-b border-white/10 pb-4">
        <h2 className="text-xl font-bold flex items-center gap-2">
          🧾 سجل الفواتير والمستندات المالية والبحث
        </h2>
      </div>

      {/* Filter panel */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-white/60">نوع السند</label>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="glass-input px-3 py-2 text-sm bg-black/40"
          >
            <option value="all">جميع السندات</option>
            <option value="sales">فواتير مبيعات</option>
            <option value="purchases">فواتير شراء وتوريد</option>
            <option value="salesReturn">مرتجع مبيعات</option>
            <option value="purchaseReturn">مرتجع شراء</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs text-white/60">اسم العميل / المورد</label>
          <div className="relative">
            <input
              type="text"
              placeholder="اكتب للبحث..."
              value={searchPerson}
              onChange={(e) => setSearchPerson(e.target.value)}
              className="w-full glass-input px-3 py-2 text-sm pl-8"
            />
            <Search className="absolute left-2.5 top-2.5 text-white/40" size={16} />
          </div>
        </div>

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
      </div>

      {/* Records Table */}
      <div className="glass overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-white/5 text-white/50 text-xs border-b border-white/10">
              <tr>
                <th className="p-3">نوع العملية</th>
                <th className="p-3">رقم السند</th>
                <th className="p-3">التاريخ</th>
                <th className="p-3">العميل / المورد</th>
                <th className="p-3">الصنف الرئيسي</th>
                <th className="p-3 text-center">الكمية</th>
                <th className="p-3">الصافي الإجمالي</th>
                <th className="p-3 text-center">المرفقات</th>
                <th className="p-3 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-white/40">
                    لا توجد فواتير تطابق شروط التصفية الحالية.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((item) => {
                  const hasImg = invoiceImages[item._id];
                  const typeLabel = item._type;

                  return (
                    <tr key={item._id + item.item} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="p-3 font-semibold text-xs">
                        <span
                          className={`px-2 py-0.5 rounded font-bold ${
                            typeLabel === "بيع"
                              ? "bg-green-500/10 text-green-400"
                              : typeLabel === "شراء"
                              ? "bg-blue-500/10 text-blue-400"
                              : "bg-red-500/10 text-red-400"
                          }`}
                        >
                          {typeLabel}
                        </span>
                      </td>
                      <td className="p-3 font-bold text-amber-400">{item._id}</td>
                      <td className="p-3 text-white/70">{item.date}</td>
                      <td className="p-3 font-medium">{item._person}</td>
                      <td className="p-3 text-white/80">{item.item}</td>
                      <td className="p-3 text-center font-semibold">{Math.abs(item.qty)}</td>
                      <td className="p-3 font-mono font-bold text-amber-400">
                        {Math.abs(item.total).toFixed(2)} ج.م
                      </td>
                      <td className="p-3 text-center">
                        {hasImg ? (
                          <img
                            src={hasImg}
                            alt=""
                            className="w-8 h-8 rounded object-cover cursor-pointer inline-block border border-white/10"
                            onClick={() => window.open(hasImg, "_blank")}
                          />
                        ) : (
                          <span className="text-white/20 text-xs">بلا مرفق</span>
                        )}
                      </td>
                      <td className="p-3">
                        <div className="flex justify-center gap-1.5 flex-wrap">
                          <button
                            onClick={() => onPreviewInvoice(item._id)}
                            className="glass-btn px-2.5 py-1 text-[11px] bg-white/5 hover:bg-white/10"
                          >
                            عرض السند
                          </button>
                          <button
                            onClick={() => handleOpenAttachImage(item._id)}
                            className="glass-btn px-2.5 py-1 text-[11px] bg-white/5 hover:bg-white/10 flex items-center gap-1"
                          >
                            <Camera size={10} />
                            إرفاق صورة
                          </button>
                          {hasPermission("edit_sales") && (typeLabel === "بيع" || typeLabel === "شراء") && (
                            <button
                              onClick={() => onEditInvoice(item._id)}
                              className="p-1 hover:bg-white/10 text-amber-400 rounded transition-colors"
                              title="تعديل تفاصيل الفاتورة"
                            >
                              <Edit size={14} />
                            </button>
                          )}
                          {hasPermission("delete_records") && (
                            deletingInvoiceId === item._id ? (
                              <div className="flex items-center gap-1 bg-red-500/15 px-1.5 py-0.5 rounded border border-red-500/30 animate-pulse">
                                <span className="text-[9px] text-red-300 font-bold whitespace-nowrap">حذف؟</span>
                                <button
                                  onClick={() => {
                                    playSound("success");
                                    onDeleteInvoice(item._id);
                                    setDeletingInvoiceId(null);
                                  }}
                                  className="px-1.5 py-0.5 bg-red-600 hover:bg-red-700 text-white rounded text-[9px] font-bold transition-colors"
                                  title="تأكيد الحذف"
                                >
                                  نعم
                                </button>
                                <button
                                  onClick={() => { playSound("click"); setDeletingInvoiceId(null); }}
                                  className="px-1.5 py-0.5 bg-white/10 hover:bg-white/15 text-white/70 rounded text-[9px] transition-colors"
                                  title="إلغاء"
                                >
                                  لا
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => {
                                  playSound("click");
                                  setDeletingInvoiceId(item._id);
                                }}
                                className="p-1 hover:bg-red-500/20 text-red-400 rounded transition-colors"
                                title="حذف نهائي"
                              >
                                <Trash2 size={14} />
                              </button>
                            )
                          )}
                          {(typeLabel === "بيع" || typeLabel === "شراء") && (
                            <button
                              onClick={() => {
                                const tKey = typeLabel === "بيع" ? "sales" : "purchases";
                                onArchiveInvoice(item._id, tKey);
                              }}
                              className="p-1 hover:bg-white/10 text-white/60 hover:text-white rounded transition-colors"
                              title="أرشفة الفاتورة"
                            >
                              <Archive size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Attach Image modal */}
      {imageModalInv && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass w-full max-w-md p-6 relative text-white">
            <h3 className="text-lg font-bold border-b border-white/10 pb-3 mb-4">
              📷 إرفاق صورة للفاتورة {imageModalInv}
            </h3>

            <div className="space-y-4">
              <div className="flex gap-2">
                <label className="flex-1 glass-btn py-2 text-xs text-center cursor-pointer flex items-center justify-center gap-1 bg-white/5">
                  <Plus size={14} />
                  اختر من الملفات
                  <input type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />
                </label>
                <button onClick={handleCameraCapture} className="flex-1 glass-btn py-2 text-xs flex items-center justify-center gap-1 bg-white/5">
                  <Camera size={14} />
                  التقاط بالكاميرا
                </button>
              </div>

              {attachedImage && (
                <div className="flex justify-center border border-white/10 rounded-lg p-2 bg-black/20">
                  <img src={attachedImage} alt="مرفق الفاتورة" className="max-h-48 rounded object-contain" />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 mt-6 border-t border-white/10 pt-4">
              <button onClick={() => setImageModalInv(null)} className="glass-btn px-4 py-2 text-white/70">
                إلغاء
              </button>
              <button onClick={handleSaveImage} className="glass-btn px-6 py-2 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold">
                حفظ وإرفاق السند
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
