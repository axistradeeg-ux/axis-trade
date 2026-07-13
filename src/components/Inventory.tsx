import React, { useState } from "react";
import { Item, Warehouse } from "../types";
import { playSound } from "../utils/audio";
import { Search, Plus, Edit2, Trash2, Camera, Image, AlertTriangle, FileSpreadsheet } from "lucide-react";
import * as XLSX from "xlsx";

interface InventoryProps {
  inventory: Item[];
  warehouses: Warehouse[];
  categories: string[];
  hasPermission: (perm: string) => boolean;
  onSaveItem: (item: Item, index: number) => void;
  onDeleteItem: (index: number) => void;
  onAddCategory: (category: string) => void;
  onOpenCamera: (callback: (img: string) => void) => void;
  onBulkImport: (items: Item[]) => void;
}

export default function Inventory({
  inventory,
  warehouses,
  categories,
  hasPermission,
  onSaveItem,
  onDeleteItem,
  onAddCategory,
  onOpenCamera,
  onBulkImport,
}: InventoryProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [whFilter, setWhFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editIndex, setEditingIndex] = useState(-1);
  const [deletingIdx, setDeletingIdx] = useState<number | null>(null);

  // Form states
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [packaging, setPackaging] = useState("قطعة");
  const [warehouse, setWarehouse] = useState("");
  const [retail, setRetail] = useState<number | "">("");
  const [wholesale, setWholesale] = useState<number | "">("");
  const [stock, setStock] = useState<number | "">("");
  const [minStock, setMinStock] = useState<number>(5);
  const [itemImages, setItemImages] = useState<string[]>([]);

  const filteredInventory = inventory.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.id.toLowerCase().includes(search.toLowerCase()) ||
      item.category.toLowerCase().includes(search.toLowerCase());
    const matchesLowStock = filter === "low" ? item.stock <= item.minStock : true;
    const matchesWarehouse = whFilter ? item.warehouse === whFilter : true;
    return matchesSearch && matchesLowStock && matchesWarehouse;
  });

  const handleOpenAdd = () => {
    if (!hasPermission("edit_inventory")) return alert("⚠️ لا توجد صلاحيات");
    setEditingIndex(-1);
    setCode("");
    setName("");
    setCategory("");
    setPackaging("قطعة");
    setWarehouse(warehouses[0]?.code || "");
    setRetail("");
    setWholesale("");
    setStock("");
    setMinStock(5);
    setItemImages([]);
    setShowModal(true);
    playSound("click");
  };

  const handleOpenEdit = (item: Item, index: number) => {
    if (!hasPermission("edit_inventory")) return alert("⚠️ لا توجد صلاحيات");
    setEditingIndex(index);
    setCode(item.id);
    setName(item.name);
    setCategory(item.category);
    setPackaging(item.packaging);
    setWarehouse(item.warehouse);
    setRetail(item.retail);
    setWholesale(item.wholesale);
    setStock(item.stock);
    setMinStock(item.minStock);
    setItemImages(item.images || []);
    setShowModal(true);
    playSound("click");
  };

  const handleDelete = (index: number) => {
    if (!hasPermission("delete_inventory")) return alert("⚠️ لا توجد صلاحيات");
    if (deletingIdx === index) {
      onDeleteItem(index);
      setDeletingIdx(null);
      playSound("success");
    } else {
      setDeletingIdx(index);
      playSound("click");
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          setItemImages((prev) => [...prev, ev.target!.result as string]);
          playSound("click");
        }
      };
      reader.readAsDataURL(file as Blob);
    });
  };

  const handleCameraCapture = () => {
    onOpenCamera((img) => {
      setItemImages((prev) => [...prev, img]);
    });
  };

  const handleSave = () => {
    if (!code || !name) {
      return alert("⚠️ الكود والاسم مطلوبان");
    }
    const exists = inventory.some((item, i) => item.id === code && i !== editIndex);
    if (exists) {
      return alert("⚠️ كود الصنف مكرر بالفعل");
    }

    const item: Item = {
      id: code,
      name,
      category: category || "أخرى",
      packaging,
      warehouse,
      retail: Number(retail) || 0,
      wholesale: Number(wholesale) || 0,
      stock: Number(stock) || 0,
      minStock: Number(minStock) || 0,
      images: itemImages,
    };

    onSaveItem(item, editIndex);
    if (category && !categories.includes(category)) {
      onAddCategory(category);
    }
    setShowModal(false);
  };

  const handleExcelImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = new Uint8Array(ev.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rawJson = XLSX.utils.sheet_to_json(worksheet);

        if (rawJson.length === 0) {
          alert("⚠️ ملف إكسيل فارغ أو غير صالح.");
          return;
        }

        const itemMapping = {
          id: ["الكود", "كود", "sku", "code", "رقم الصنف", "كود الصنف"],
          name: ["الاسم", "اسم الصنف", "اسم المنتج", "الصنف", "name", "product name"],
          category: ["التصنيف", "تصنيف", "category", "نوع الصنف"],
          packaging: ["التعبئة", "تعبئة", "packaging", "نوع التعبئة", "الوحدة"],
          warehouse: ["المستودع", "مخزن", "warehouse", "كود المستودع"],
          retail: ["سعر التجزئة", "تجزئة", "سعر البيع", "retail", "retail price", "سعر"],
          wholesale: ["سعر الجملة", "جملة", "wholesale", "wholesale price"],
          stock: ["الرصيد", "الكمية", "الكمية المتوفرة", "رصيد المخزن", "stock", "quantity", "qty"],
          minStock: ["حد الطلب", "الحد الأدنى", "حد الطلب الأدنى", "min stock", "minstock"],
        };

        const importedItems: Item[] = [];
        let skippedCount = 0;

        rawJson.forEach((row: any) => {
          const mapped: any = {};
          for (const [targetKey, synonyms] of Object.entries(itemMapping)) {
            const foundKey = Object.keys(row).find((k) =>
              synonyms.some((syn) => k.toLowerCase().trim() === syn.toLowerCase().trim())
            );
            if (foundKey !== undefined) {
              mapped[targetKey] = row[foundKey];
            }
          }

          // Generate or format SKU
          let id = mapped.id !== undefined ? String(mapped.id).trim() : "";
          if (!id) {
            id = `B-${Math.floor(1000 + Math.random() * 9000)}`;
          }

          const name = mapped.name !== undefined ? String(mapped.name).trim() : "";
          if (!name) {
            skippedCount++;
            return; // Skip rows without name
          }

          const category = mapped.category !== undefined ? String(mapped.category).trim() : "أخرى";
          const packaging = mapped.packaging !== undefined ? String(mapped.packaging).trim() : "قطعة";
          const warehouse = mapped.warehouse !== undefined ? String(mapped.warehouse).trim() : (warehouses[0]?.code || "W1");
          const retail = mapped.retail !== undefined ? Number(mapped.retail) || 0 : 0;
          const wholesale = mapped.wholesale !== undefined ? Number(mapped.wholesale) || 0 : 0;
          const stock = mapped.stock !== undefined ? Number(mapped.stock) || 0 : 0;
          const minStock = mapped.minStock !== undefined ? Number(mapped.minStock) || 0 : 5;

          importedItems.push({
            id,
            name,
            category,
            packaging,
            warehouse,
            retail,
            wholesale,
            stock,
            minStock,
            images: []
          });
        });

        if (importedItems.length === 0) {
          alert("❌ لم يتم العثور على أي بيانات أصناف صالحة للاستيراد. يرجى مراجعة أعمدة ملف الإكسيل.");
          return;
        }

        onBulkImport(importedItems);
        playSound("success");
        alert(`✅ تم استيراد وتحميل ${importedItems.length} صنف بنجاح! ${skippedCount > 0 ? `(تم تخطي ${skippedCount} سطر لعدم وجود اسم صنف)` : ""}`);
      } catch (err) {
        console.error("Excel import failed:", err);
        alert("❌ حدث خطأ أثناء قراءة ملف الإكسيل. تأكد من سلامة الملف وصيغة xlsx.");
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          📦 مستودع البضاعة والمخزون
        </h2>
        {hasPermission("edit_inventory") && (
          <div className="flex items-center gap-2">
            <label className="glass-btn flex items-center gap-2 px-4 py-2 bg-green-500/10 hover:bg-green-500/20 text-green-400 border-green-500/30 font-bold text-xs cursor-pointer">
              <FileSpreadsheet size={14} />
              استيراد من إكسيل
              <input
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleExcelImport}
                className="hidden"
              />
            </label>
            <button onClick={handleOpenAdd} className="glass-btn flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold text-xs">
              <Plus size={14} />
              إضافة صنف جديد
            </button>
          </div>
        )}
      </div>

      {/* Filter and Search controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="relative">
          <input
            type="text"
            placeholder="🔍 ابحث بالاسم، الكود، أو التصنيف..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full glass-input px-4 py-2 pr-10 text-sm"
          />
          <Search className="absolute right-3 top-2.5 text-white/40" size={18} />
        </div>

        <div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="w-full glass-input px-4 py-2 text-sm text-white bg-black/40"
          >
            <option value="all">جميع الأصناف</option>
            <option value="low">المخزون المنخفض (تنبيه حد الطلب)</option>
          </select>
        </div>

        <div>
          <select
            value={whFilter}
            onChange={(e) => setWhFilter(e.target.value)}
            className="w-full glass-input px-4 py-2 text-sm text-white bg-black/40"
          >
            <option value="">جميع المستودعات</option>
            {warehouses.map((w) => (
              <option key={w.code} value={w.code}>
                {w.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="glass overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-white text-sm">
            <thead className="bg-white/5 text-white/50 text-xs border-b border-white/10">
              <tr>
                <th className="p-4">الكود</th>
                <th className="p-4">اسم الصنف</th>
                <th className="p-4">التصنيف</th>
                <th className="p-4">التعبئة</th>
                <th className="p-4">المستودع</th>
                <th className="p-4">الصور</th>
                <th className="p-4">سعر التجزئة</th>
                <th className="p-4">سعر الجملة</th>
                <th className="p-4">الرصيد المتاح</th>
                <th className="p-4">الحالة</th>
                <th className="p-4 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filteredInventory.length === 0 ? (
                <tr>
                  <td colSpan={11} className="p-8 text-center text-white/40">
                    لا توجد أصناف تطابق فلاتر البحث الحالية.
                  </td>
                </tr>
              ) : (
                filteredInventory.map((item, index) => {
                  const isLow = item.stock <= item.minStock;
                  return (
                    <tr key={item.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="p-4 font-bold text-amber-400">{item.id}</td>
                      <td className="p-4 font-medium">{item.name}</td>
                      <td className="p-4 text-white/70">{item.category}</td>
                      <td className="p-4 text-white/70">{item.packaging}</td>
                      <td className="p-4 text-white/70">
                        {warehouses.find((w) => w.code === item.warehouse)?.name || item.warehouse || "غير محدد"}
                      </td>
                      <td className="p-4">
                        <div className="flex gap-1 overflow-x-auto max-w-[120px]">
                          {item.images && item.images.length > 0 ? (
                            item.images.map((src, idx) => (
                              <img
                                key={idx}
                                src={src}
                                alt=""
                                className="w-8 h-8 rounded object-cover cursor-pointer border border-white/10"
                                onClick={() => window.open(src, "_blank")}
                              />
                            ))
                          ) : (
                            <span className="text-white/20 text-xs">لا يوجد</span>
                          )}
                        </div>
                      </td>
                      <td className="p-4 font-mono">{item.retail.toFixed(2)} ج.م</td>
                      <td className="p-4 font-mono">{item.wholesale.toFixed(2)} ج.م</td>
                      <td className="p-4 font-bold">{item.stock}</td>
                      <td className="p-4">
                        {isLow ? (
                          <span className="flex items-center gap-1 text-red-400 text-xs font-semibold bg-red-400/10 px-2 py-1 rounded">
                            <AlertTriangle size={12} />
                            منخفض
                          </span>
                        ) : (
                          <span className="text-green-400 text-xs bg-green-400/10 px-2 py-1 rounded">
                            متوفر
                          </span>
                        )}
                      </td>
                      <td className="p-4">
                        <div className="flex justify-center gap-2">
                          {hasPermission("edit_inventory") && (
                            <button
                              onClick={() => handleOpenEdit(item, inventory.indexOf(item))}
                              className="p-2 hover:bg-white/10 rounded-lg text-amber-400 transition-colors"
                              title="تعديل الصنف"
                            >
                              <Edit2 size={16} />
                            </button>
                          )}
                          {hasPermission("delete_inventory") && (
                            deletingIdx === inventory.indexOf(item) ? (
                              <div className="flex items-center gap-1.5 bg-red-500/15 px-2 py-1 rounded-lg border border-red-500/30 animate-pulse">
                                <span className="text-[10px] text-red-300 font-bold whitespace-nowrap">تأكيد؟</span>
                                <button
                                  onClick={() => handleDelete(inventory.indexOf(item))}
                                  className="px-2 py-0.5 bg-red-600 hover:bg-red-700 text-white rounded text-[10px] font-bold transition-colors"
                                  title="نعم، احذف"
                                >
                                  نعم
                                </button>
                                <button
                                  onClick={() => { playSound("click"); setDeletingIdx(null); }}
                                  className="px-2 py-0.5 bg-white/10 hover:bg-white/15 text-white/70 rounded text-[10px] transition-colors"
                                  title="إلغاء"
                                >
                                  لا
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => handleDelete(inventory.indexOf(item))}
                                className="p-2 hover:bg-red-500/20 rounded-lg text-red-400 transition-colors"
                                title="حذف الصنف"
                              >
                                <Trash2 size={16} />
                              </button>
                            )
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

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="glass w-full max-w-2xl p-6 relative max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-white mb-6 border-b border-white/10 pb-3">
              {editIndex === -1 ? "➕ إضافة صنف جديد" : "✏️ تعديل صنف"}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-white">
              <div className="flex flex-col gap-1">
                <label className="text-xs text-white/60">كود الصنف (SKU)</label>
                <input
                  type="text"
                  placeholder="B001"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  disabled={editIndex !== -1}
                  className="glass-input px-3 py-2 text-sm disabled:opacity-50"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs text-white/60">اسم الصنف</label>
                <input
                  type="text"
                  placeholder="اسم المنتج التجاري"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="glass-input px-3 py-2 text-sm"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs text-white/60">التصنيف</label>
                <input
                  type="text"
                  placeholder="اختر أو اكتب تصنيف"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  list="modalCategoryList"
                  className="glass-input px-3 py-2 text-sm"
                />
                <datalist id="modalCategoryList">
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs text-white/60">نوع التعبئة</label>
                <select
                  value={packaging}
                  onChange={(e) => setPackaging(e.target.value)}
                  className="glass-input px-3 py-2 text-sm bg-black/40"
                >
                  <option value="قطعة">قطعة</option>
                  <option value="كرتونة">كرتونة</option>
                  <option value="كيس">كيس</option>
                  <option value="صندوق">صندوق</option>
                  <option value="علبة">علبة</option>
                  <option value="أخرى">أخرى</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs text-white/60">المستودع</label>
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
                <label className="text-xs text-white/60">سعر البيع تجزئة (ج.م)</label>
                <input
                  type="number"
                  placeholder="0.00"
                  value={retail}
                  onChange={(e) => setRetail(e.target.value ? Number(e.target.value) : "")}
                  className="glass-input px-3 py-2 text-sm font-mono"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs text-white/60">سعر البيع جملة (ج.م)</label>
                <input
                  type="number"
                  placeholder="0.00"
                  value={wholesale}
                  onChange={(e) => setWholesale(e.target.value ? Number(e.target.value) : "")}
                  className="glass-input px-3 py-2 text-sm font-mono"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs text-white/60">رصيد المخزن المتوفر</label>
                <input
                  type="number"
                  placeholder="0"
                  value={stock}
                  onChange={(e) => setStock(e.target.value ? Number(e.target.value) : "")}
                  className="glass-input px-3 py-2 text-sm"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs text-white/60">حد الطلب الأدنى للتنبيه</label>
                <input
                  type="number"
                  value={minStock}
                  onChange={(e) => setMinStock(Number(e.target.value))}
                  className="glass-input px-3 py-2 text-sm"
                />
              </div>
            </div>

            {/* Images upload/capture */}
            <div className="mt-4 text-white">
              <label className="text-xs text-white/60 block mb-2">🖼️ صور المنتج</label>
              <div className="flex gap-2 flex-wrap items-center">
                <label className="glass-btn px-4 py-2 text-xs flex items-center gap-1 cursor-pointer">
                  <Image size={14} />
                  معرض الصور
                  <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
                </label>
                <button type="button" onClick={handleCameraCapture} className="glass-btn px-4 py-2 text-xs flex items-center gap-1">
                  <Camera size={14} />
                  التقاط بالكاميرا
                </button>
              </div>

              <div className="flex gap-2 flex-wrap mt-3">
                {itemImages.map((src, i) => (
                  <div key={i} className="relative group">
                    <img src={src} alt="" className="w-16 h-16 rounded object-cover border border-white/20" />
                    <button
                      type="button"
                      onClick={() => setItemImages((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute -top-1.5 -left-1.5 w-5 h-5 bg-red-500 rounded-full text-white text-[10px] font-bold flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 border-t border-white/10 pt-4">
              <button onClick={() => setShowModal(false)} className="glass-btn px-4 py-2 text-white/70">
                إلغاء
              </button>
              <button onClick={handleSave} className="glass-btn px-6 py-2 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold">
                حفظ الصنف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
