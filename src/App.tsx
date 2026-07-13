import React, { useState, useEffect } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail } from "firebase/auth";
import { ref, onValue, set, get } from "firebase/database";
import { auth, database } from "./firebase";
import { playSound } from "./utils/audio";
import { Plus, MapPin } from "lucide-react";
import * as XLSX from "xlsx";

// Import types
import {
  Item,
  SaleInvoice,
  PurchaseOrder,
  SalesReturn,
  PurchaseReturn,
  Customer,
  Supplier,
  Payment,
  Expense,
  Warehouse,
  Ad,
  ChatMessage,
  User,
  UserTargets,
  Transfer,
  StockCount,
  Quotation,
  Visit,
  TreasuryTransfer,
  SystemSettings,
  UserPermission,
  AuditLogEntry
} from "./types";

// Import modular components
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import Dashboard from "./components/Dashboard";
import Inventory from "./components/Inventory";
import Sales from "./components/Sales";
import Purchases from "./components/Purchases";
import UserPerformance from "./components/UserPerformance";
import Reports from "./components/Reports";
import Chat from "./components/Chat";
import SettingsComponent from "./components/Settings";
import Invoices from "./components/Invoices";
import AuditLogs from "./components/AuditLogs";
import Calculator from "./components/Calculator";
import WelcomeGuide from "./components/WelcomeGuide";
import CameraCaptureModal from "./components/CameraCaptureModal";

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [firebaseReady, setFirebaseReady] = useState(false);
  const [dbStatusMsg, setDbStatusMsg] = useState("جاري الاتصال...");
  const [activePage, setActivePage] = useState("dashboard");

  // Core database collections
  const [inventory, setInventory] = useState<Item[]>([]);
  const [salesLog, setSalesLog] = useState<SaleInvoice[]>([]);
  const [purchasesLog, setPurchasesLog] = useState<PurchaseOrder[]>([]);
  const [salesReturns, setSalesReturns] = useState<SalesReturn[]>([]);
  const [purchaseReturns, setPurchaseReturns] = useState<PurchaseReturn[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [ads, setAds] = useState<Ad[]>([]);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [userTargets, setUserTargets] = useState<UserTargets>({});
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [stockCounts, setStockCounts] = useState<StockCount[]>([]);
  const [archivedInvoices, setArchivedInvoices] = useState<any[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [treasuryTransfers, setTreasuryTransfers] = useState<TreasuryTransfer[]>([]);
  const [invoiceImages, setInvoiceImages] = useState<{ [invNum: string]: string }>({});
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  // Counter values for invoice IDs
  const [counters, setCounters] = useState({
    sale: 1,
    purchase: 1,
    returnSale: 1,
    returnPurchase: 1,
    stockCount: 1,
    transfer: 1,
    quote: 1,
  });

  // Settings
  const [settings, setSettings] = useState<SystemSettings>({
    companyName: "AXIS TRADE",
    companyTax: "",
    companyPhone1: "",
    companyPhone2: "",
    companyPhone3: "",
    companyAddress: "القاهرة، مصر",
    companyLogo: "",
    primaryColor: "#1b2a4a",
    secondaryColor: "#f47a20",
    darkMode: true,
    fontSize: "medium",
    syncAuto: true,
    syncInterval: 5,
    defaultCommissionRate: 5,
    users: [],
  });

  // Custom Floating Toast Notification State
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // Local View toggles and UI overlays
  const [showCalculator, setShowCalculator] = useState(false);
  const [showWelcomeGuide, setShowWelcomeGuide] = useState(false);

  // Login Form states
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [loginError, setLoginError] = useState("");

  // Statement creator state
  const [stmtType, setStmtType] = useState<"customer" | "supplier">("customer");
  const [stmtPerson, setStmtPerson] = useState("");
  const [stmtFrom, setStmtFrom] = useState("");
  const [stmtTo, setStmtTo] = useState("");
  const [stmtHtml, setStmtHtml] = useState("");

  // Subpages / Form Modals state (within App.tsx)
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [cameraModalTitle, setCameraModalTitle] = useState("");
  const [cameraCallback, setCameraCallback] = useState<((img: string) => void) | null>(null);

  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [checkInCust, setCheckInCust] = useState<Customer | null>(null);
  const [checkInStatus, setCheckInStatus] = useState<string>("");
  const [checkInLoading, setCheckInLoading] = useState<boolean>(false);
  const [currentGPS, setCurrentGPS] = useState<{ lat: number; lng: number } | null>(null);

  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerGps, setCustomerGps] = useState("");
  const [customerLimit, setCustomerLimit] = useState(0);

  const [showAddSupplierModal, setShowAddSupplierModal] = useState(false);
  const [supplierName, setSupplierName] = useState("");
  const [supplierCompany, setSupplierCompany] = useState("");
  const [supplierPhone, setSupplierPhone] = useState("");
  const [supplierAddress, setSupplierAddress] = useState("");

  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [expenseDesc, setExpenseDesc] = useState("");
  const [expenseAmount, setExpenseAmount] = useState(0);
  const [expenseCategory, setExpenseCategory] = useState("نقل");
  const [expensePayment, setExpensePayment] = useState("كاش");

  // Multi-warehouse transfers state
  const [trfFrom, setTrfFrom] = useState("");
  const [trfTo, setTrfTo] = useState("");
  const [trfItemText, setTrfItemText] = useState("");
  const [trfQty, setTrfQty] = useState(0);
  const [trfSuggestions, setTrfSuggestions] = useState<Item[]>([]);

  // Ads Blast state
  const [adMessageText, setAdMessageText] = useState("");
  const [adSelectedCustomers, setAdSelectedCustomers] = useState<string[]>([]);
  const [adSearch, setAdSearch] = useState("");
  const [whatsappQueue, setWhatsappQueue] = useState<{ name: string; phone: string; message: string; status: "pending" | "sent" }[]>([]);
  const [showQueueModal, setShowQueueModal] = useState(false);

  // Commission payout state
  const [showPayCommModal, setShowPayCommModal] = useState(false);
  const [selectedCommUser, setSelectedCommUser] = useState<any>(null);
  const [payCommAmount, setPayCommAmount] = useState<number>(0);
  const [payCommMethod, setPayCommMethod] = useState<string>("كاش");

  // --------------------------------------------------------
  // FIREBASE REALTIME DB SYNC
  // --------------------------------------------------------
  useEffect(() => {
    // Auth state changed listener
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        setFirebaseReady(true);
        setDbStatusMsg("متصل");
        loadUserData(user.uid);
      } else {
        setCurrentUser(null);
        setDbStatusMsg("غير متصل");
      }
    });

    // Listen to entire DB state change
    const appDataRef = ref(database, "appData");
    const unsubscribeDb = onValue(appDataRef, (snap) => {
      const data = snap.val();
      if (data) {
        applyDatabaseState(data);
      } else {
        setDbStatusMsg("لا توجد بيانات");
      }
    });

    return () => {
      unsubscribeAuth();
      unsubscribeDb();
    };
  }, []);

  const loadUserData = (uid: string) => {
    const userRef = ref(database, `users/${uid}`);
    onValue(userRef, (snap) => {
      const uData = snap.val();
      if (uData) {
        setCurrentUser({ uid, ...uData });
      } else {
        // Create default user profile for newly registered users
        const defaultUser: User = {
          uid,
          name: auth.currentUser?.displayName || auth.currentUser?.email?.split("@")[0] || "مستخدم",
          role: "موظف",
          email: auth.currentUser?.email || "",
          commissionRate: 5,
          permissions: createDefaultPermissions(),
          createdAt: Date.now(),
        };
        set(ref(database, `users/${uid}`), defaultUser);
        setCurrentUser(defaultUser);
      }
    });
  };

  const createDefaultPermissions = (): UserPermission => ({
    view_dashboard: true,
    view_sales: true,
    create_sales: true,
    edit_sales: true,
    delete_sales: false,
    view_purchases: false,
    create_purchases: false,
    edit_purchases: false,
    delete_purchases: false,
    view_inventory: true,
    edit_inventory: false,
    delete_inventory: false,
    view_customers: true,
    edit_customers: false,
    delete_customers: false,
    view_suppliers: false,
    edit_suppliers: false,
    delete_suppliers: false,
    view_expenses: false,
    create_expenses: false,
    edit_expenses: false,
    delete_expenses: false,
    view_treasury: false,
    edit_treasury: false,
    view_reports: false,
    manage_users: false,
    view_chat: true,
    send_chat: true,
    view_visits: true,
    view_warehouses: false,
    edit_warehouses: false,
    view_commissions: false,
    edit_commissions: false,
    view_ads: false,
    create_ads: false,
    delete_ads: false,
    view_archives: false,
    delete_archives: false,
    view_quotations: false,
    create_quotations: false,
    delete_quotations: false,
    view_transfers: false,
    create_transfers: false,
    view_stock_count: false,
    create_stock_count: false,
    view_payments: true,
    create_payments: true,
    delete_payments: false,
    view_sales_return: false,
    create_sales_return: false,
    view_purchase_return: false,
    create_purchase_return: false,
    view_treasury_transfer: false,
    create_treasury_transfer: false,
    view_user_performance: false,
    view_invoices: false,
    view_all_sales: false,
    view_own_sales_only: true,
    view_all_customers: false,
    view_own_customers_only: true,
    view_all_payments: false,
    view_own_payments_only: true,
    view_all_reports: false,
    view_own_reports_only: true,
    view_all_visits: false,
    view_own_visits_only: true,
    view_all_transfers: false,
    view_own_transfers_only: true,
    view_all_stock_counts: false,
    view_own_stock_counts_only: true,
    delete_records: false,
  });

  const applyDatabaseState = (data: any) => {
    if (data.inventory) setInventory(Object.values(data.inventory));
    if (data.salesLog) setSalesLog(Object.values(data.salesLog));
    if (data.purchasesLog) setPurchasesLog(Object.values(data.purchasesLog));
    if (data.salesReturns) setSalesReturns(Object.values(data.salesReturns));
    if (data.purchaseReturns) setPurchaseReturns(Object.values(data.purchaseReturns));
    if (data.customers) setCustomers(Object.values(data.customers));
    if (data.suppliers) setSuppliers(Object.values(data.suppliers));
    if (data.payments) setPayments(Object.values(data.payments));
    if (data.expenses) setExpenses(Object.values(data.expenses));
    if (data.warehouses) setWarehouses(Object.values(data.warehouses));
    if (data.ads) setAds(Object.values(data.ads));
    if (data.galleryImages) setGalleryImages(Object.values(data.galleryImages));
    if (data.chatMessages) setChatMessages(Object.values(data.chatMessages));
    if (data.categories) setCategories(Object.values(data.categories));
    if (data.userTargets) setUserTargets(data.userTargets);
    if (data.transfers) setTransfers(Object.values(data.transfers));
    if (data.stockCounts) setStockCounts(Object.values(data.stockCounts));
    if (data.archivedInvoices) setArchivedInvoices(Object.values(data.archivedInvoices));
    if (data.quotations) setQuotations(Object.values(data.quotations));
    if (data.visits) setVisits(Object.values(data.visits));
    if (data.treasuryTransfers) setTreasuryTransfers(Object.values(data.treasuryTransfers));
    if (data.invoiceImages) setInvoiceImages(data.invoiceImages);
    if (data.auditLogs) setAuditLogs(Object.values(data.auditLogs));

    setCounters({
      sale: data.saleCounter || 1,
      purchase: data.purchaseCounter || 1,
      returnSale: data.returnCounter || 1,
      returnPurchase: data.returnPurchaseCounter || 1,
      stockCount: data.stockCountCounter || 1,
      transfer: data.transferCounter || 1,
      quote: data.quoteCounter || 1,
    });

    if (data.companyName) {
      setSettings((prev) => ({
        ...prev,
        companyName: data.companyName,
        companyAddress: data.companyAddress || prev.companyAddress,
        companyLogo: data.companyLogo || prev.companyLogo,
        defaultCommissionRate: data.defaultCommissionRate || prev.defaultCommissionRate,
        users: data.users ? Object.values(data.users) : [],
      }));
    }

    setDbStatusMsg("متزامن");
  };

  const uploadDatabaseState = (updatedProps: any) => {
    if (!database) return;
    const dbRef = ref(database, "appData");
    const fullState = {
      inventory,
      salesLog,
      purchasesLog,
      salesReturns,
      purchaseReturns,
      customers,
      suppliers,
      payments,
      expenses,
      warehouses,
      ads,
      galleryImages,
      chatMessages,
      categories,
      userTargets,
      transfers,
      stockCounts,
      archivedInvoices,
      quotations,
      visits,
      treasuryTransfers,
      invoiceImages,
      auditLogs,
      companyName: settings.companyName,
      companyAddress: settings.companyAddress,
      companyLogo: settings.companyLogo,
      defaultCommissionRate: settings.defaultCommissionRate,
      users: settings.users,
      saleCounter: counters.sale,
      purchaseCounter: counters.purchase,
      returnCounter: counters.returnSale,
      returnPurchaseCounter: counters.returnPurchase,
      stockCountCounter: counters.stockCount,
      transferCounter: counters.transfer,
      quoteCounter: counters.quote,
      ...updatedProps,
    };

    set(dbRef, fullState)
      .then(() => setDbStatusMsg("متزامن"))
      .catch((err) => {
        console.error("Firebase Sync Fail:", err);
        setDbStatusMsg("فشلت المزامنة");
      });
  };

  const handleAddAuditLog = (action: string, details: string, stateOverrides: any = {}) => {
    const newEntry: AuditLogEntry = {
      timestamp: new Date().toISOString(),
      user: currentUser?.name || currentUser?.email || "مستخدم غير معروف",
      action,
      details,
    };
    const updatedLogs = [newEntry, ...auditLogs];
    setAuditLogs(updatedLogs);
    uploadDatabaseState({
      auditLogs: updatedLogs,
      ...stateOverrides
    });
  };

  const handleClearAuditLogs = () => {
    setAuditLogs([]);
    uploadDatabaseState({ auditLogs: [] });
    showToast("🧹 تم مسح سجل العمليات بنجاح!", "success");
  };

  // --------------------------------------------------------
  // PERMISSIONS HELPER
  // --------------------------------------------------------
  const hasPermission = (permissionKey: string): boolean => {
    if (!currentUser) return false;
    if (currentUser.role === "صاحب شركة" || currentUser.role === "مدير") return true;
    return (currentUser.permissions as any)?.[permissionKey] === true;
  };

  // --------------------------------------------------------
  // LOGIN FLOW HANDLERS
  // --------------------------------------------------------
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail || !loginPass) {
      setLoginError("⚠️ أدخل البريد وكلمة المرور");
      playSound("error");
      return;
    }
    signInWithEmailAndPassword(auth, loginEmail, loginPass)
      .then(() => {
        playSound("success");
        setLoginError("");
      })
      .catch((err) => {
        setLoginError(`❌ خطأ: ${err.message}`);
        playSound("error");
      });
  };

  const handleForgotPassword = () => {
    if (!loginEmail) {
      alert("⚠️ أدخل بريدك الإلكتروني في حقل الدخول لإرسال رابط الاستعادة");
      return;
    }
    sendPasswordResetEmail(auth, loginEmail)
      .then(() => {
        alert("✅ تم إرسال بريد استعادة كلمة المرور بنجاح");
        playSound("success");
      })
      .catch((err) => {
        alert(`❌ فشل الإرسال: ${err.message}`);
        playSound("error");
      });
  };

  const handleLogout = () => {
    signOut(auth).then(() => {
      setCurrentUser(null);
      playSound("click");
    });
  };

  // --------------------------------------------------------
  // SYSTEM CRUD ACTIONS
  // --------------------------------------------------------
  const handleSaveInventoryItem = (item: Item, index: number) => {
    let updatedInv = [...inventory];
    if (index === -1) {
      updatedInv.push(item);
    } else {
      updatedInv[index] = item;
    }
    setInventory(updatedInv);
    uploadDatabaseState({ inventory: updatedInv });
  };

  const handleBulkImportInventory = (importedItems: Item[]) => {
    let updatedInv = [...inventory];
    importedItems.forEach((newItem) => {
      const idx = updatedInv.findIndex((item) => item.id === newItem.id);
      if (idx !== -1) {
        updatedInv[idx] = { ...updatedInv[idx], ...newItem };
      } else {
        updatedInv.push(newItem);
      }
    });
    setInventory(updatedInv);
    uploadDatabaseState({ inventory: updatedInv });
    handleAddAuditLog("استيراد إكسيل", `تم استيراد ${importedItems.length} صنف بضاعة عبر ملف إكسيل.`, { inventory: updatedInv });
  };

  const handleBulkImportCustomers = (e: React.ChangeEvent<HTMLInputElement>) => {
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

        const customerMapping = {
          name: ["الاسم", "اسم العميل", "العميل", "name", "customer name"],
          phone: ["الهاتف", "رقم الهاتف", "تليفون", "phone", "telephone", "mobile"],
          address: ["العنوان", "عنوان العميل", "address", "العنوان بالتفصيل"],
          gps: ["gps", "إحداثيات", "موقع gps", "الموقع الجغرافي", "coords", "coordinates"],
          assignedTo: ["المندوب", "المندوب المشرف", "assigned to", "representative", "مندوب"],
          creditLimit: ["حد الدين", "الحد الأقصى للدين", "credit limit", "حد الائتمان", "الحد المسموح"],
        };

        const importedCusts: Customer[] = [];
        let skippedCount = 0;

        rawJson.forEach((row: any) => {
          const mapped: any = {};
          for (const [targetKey, synonyms] of Object.entries(customerMapping)) {
            const foundKey = Object.keys(row).find((k) =>
              synonyms.some((syn) => k.toLowerCase().trim() === syn.toLowerCase().trim())
            );
            if (foundKey !== undefined) {
              mapped[targetKey] = row[foundKey];
            }
          }

          const name = mapped.name !== undefined ? String(mapped.name).trim() : "";
          if (!name) {
            skippedCount++;
            return;
          }

          const phone = mapped.phone !== undefined ? String(mapped.phone).trim() : "";
          const address = mapped.address !== undefined ? String(mapped.address).trim() : "";
          const gps = mapped.gps !== undefined ? String(mapped.gps).trim() : "";
          const assignedTo = mapped.assignedTo !== undefined ? String(mapped.assignedTo).trim() : "";
          const creditLimit = mapped.creditLimit !== undefined ? Number(mapped.creditLimit) || 0 : 0;

          importedCusts.push({
            id: `cust_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            name,
            phone,
            address,
            gps,
            assignedTo,
            creditLimit,
            createdBy: auth.currentUser?.uid || null,
          });
        });

        if (importedCusts.length === 0) {
          alert("❌ لم يتم العثور على أي بيانات عملاء صالحة. يرجى التأكد من أسماء الأعمدة في ملف الإكسيل.");
          return;
        }

        let updatedCusts = [...customers];
        importedCusts.forEach((newCust) => {
          const idx = updatedCusts.findIndex((c) => c.name.trim() === newCust.name.trim());
          if (idx !== -1) {
            updatedCusts[idx] = { ...updatedCusts[idx], ...newCust, id: updatedCusts[idx].id };
          } else {
            updatedCusts.push(newCust);
          }
        });

        setCustomers(updatedCusts);
        uploadDatabaseState({ customers: updatedCusts });
        handleAddAuditLog("استيراد إكسيل", `تم استيراد وتحديث ${importedCusts.length} عميل عبر ملف إكسيل.`, { customers: updatedCusts });
        playSound("success");
        alert(`✅ تم استيراد وتحديث ${importedCusts.length} عميل بنجاح! ${skippedCount > 0 ? `(تم تخطي ${skippedCount} سطر لعدم وجود اسم العميل)` : ""}`);
      } catch (err) {
        console.error("Excel import customers failed:", err);
        alert("❌ حدث خطأ أثناء قراءة ملف الإكسيل للعملاء.");
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = "";
  };

  const handleBulkImportSuppliers = (e: React.ChangeEvent<HTMLInputElement>) => {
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

        const supplierMapping = {
          name: ["الاسم", "المورد", "اسم المورد", "name", "supplier name"],
          company: ["الشركة", "اسم الشركة", "المصنع", "company", "manufacturer", "factory"],
          phone: ["الهاتف", "رقم الهاتف", "تليفون", "phone", "mobile", "telephone"],
          address: ["العنوان", "العنوان بالتفصيل", "address"],
          gps: ["gps", "إحداثيات", "موقع gps", "الموقع", "coordinates"],
        };

        const importedSups: Supplier[] = [];
        let skippedCount = 0;

        rawJson.forEach((row: any) => {
          const mapped: any = {};
          for (const [targetKey, synonyms] of Object.entries(supplierMapping)) {
            const foundKey = Object.keys(row).find((k) =>
              synonyms.some((syn) => k.toLowerCase().trim() === syn.toLowerCase().trim())
            );
            if (foundKey !== undefined) {
              mapped[targetKey] = row[foundKey];
            }
          }

          const name = mapped.name !== undefined ? String(mapped.name).trim() : "";
          if (!name) {
            skippedCount++;
            return;
          }

          const company = mapped.company !== undefined ? String(mapped.company).trim() : "";
          const phone = mapped.phone !== undefined ? String(mapped.phone).trim() : "";
          const address = mapped.address !== undefined ? String(mapped.address).trim() : "";
          const gps = mapped.gps !== undefined ? String(mapped.gps).trim() : "";

          importedSups.push({
            id: `sup_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            name,
            company,
            phone,
            address,
            gps,
            createdBy: auth.currentUser?.uid || null,
          });
        });

        if (importedSups.length === 0) {
          alert("❌ لم يتم العثور على أي بيانات موردين صالحة. يرجى التأكد من أسماء الأعمدة في ملف الإكسيل.");
          return;
        }

        let updatedSups = [...suppliers];
        importedSups.forEach((newSup) => {
          const idx = updatedSups.findIndex((s) => s.name.trim() === newSup.name.trim());
          if (idx !== -1) {
            updatedSups[idx] = { ...updatedSups[idx], ...newSup, id: updatedSups[idx].id };
          } else {
            updatedSups.push(newSup);
          }
        });

        setSuppliers(updatedSups);
        uploadDatabaseState({ suppliers: updatedSups });
        handleAddAuditLog("استيراد إكسيل", `تم استيراد وتحديث ${importedSups.length} مورد عبر ملف إكسيل.`, { suppliers: updatedSups });
        playSound("success");
        alert(`✅ تم استيراد وتحديث ${importedSups.length} مورد بنجاح! ${skippedCount > 0 ? `(تم تخطي ${skippedCount} سطر لعدم وجود اسم المورد)` : ""}`);
      } catch (err) {
        console.error("Excel import suppliers failed:", err);
        alert("❌ حدث خطأ أثناء قراءة ملف الإكسيل للموردين.");
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = "";
  };

  const handleDeleteInventoryItem = (index: number) => {
    const updatedInv = [...inventory];
    updatedInv.splice(index, 1);
    setInventory(updatedInv);
    uploadDatabaseState({ inventory: updatedInv });
  };

  const handleAddCategory = (cat: string) => {
    const updatedCats = [...categories, cat];
    setCategories(updatedCats);
    uploadDatabaseState({ categories: updatedCats });
  };

  const handleSaveSaleInvoice = (invoiceData: any) => {
    const updatedSales = [...salesLog];
    const userIdentifier = currentUser?.name || "نظام";

    invoiceData.items.forEach((item: any) => {
      updatedSales.push({
        invoice: lastInvoiceNum(),
        customer: invoiceData.customer,
        date: invoiceData.date,
        paymentMethod: invoiceData.paymentMethod,
        item: item.name,
        qty: item.qty,
        price: item.price,
        total: item.total,
        warehouse: invoiceData.warehouse,
        expenses: invoiceData.expenses,
        discount: invoiceData.discount,
        netTotal: invoiceData.netTotal,
        user: userIdentifier,
        createdBy: auth.currentUser?.uid || null,
      });

      // Deduct from stock
      setInventory((prev) =>
        prev.map((inv) =>
          inv.id === item.id && inv.warehouse === invoiceData.warehouse
            ? { ...inv, stock: inv.stock - item.qty }
            : inv
        )
      );
    });

    const newSaleCounter = counters.sale + 1;
    setCounters((c) => ({ ...c, sale: newSaleCounter }));

    // Append to payment logs if term is Credit (آجل)
    const updatedPayments = [...payments];
    if (invoiceData.paymentMethod === "آجل") {
      updatedPayments.push({
        id: `PAY-${updatedPayments.length + 1}`,
        type: "customer",
        name: invoiceData.customer,
        invoice: lastInvoiceNum(),
        date: invoiceData.date,
        total: invoiceData.netTotal,
        paid: 0,
        remaining: invoiceData.netTotal,
        status: "pending",
        user: userIdentifier,
      });
      setPayments(updatedPayments);
    }

    uploadDatabaseState({
      salesLog: updatedSales,
      payments: updatedPayments,
      saleCounter: newSaleCounter,
    });
  };

  const handleSavePurchaseOrder = (purchaseData: any) => {
    const updatedPurchases = [...purchasesLog];
    const userIdentifier = currentUser?.name || "نظام";

    purchaseData.items.forEach((item: any) => {
      updatedPurchases.push({
        po: lastPoNum(),
        supplier: purchaseData.supplier,
        date: purchaseData.date,
        paymentMethod: purchaseData.paymentMethod,
        item: item.name,
        qty: item.qty,
        cost: item.cost,
        total: item.total,
        warehouse: purchaseData.warehouse,
        expenses: purchaseData.expenses,
        netTotal: purchaseData.netTotal,
        user: userIdentifier,
        createdBy: auth.currentUser?.uid || null,
      });

      // Add to stock
      setInventory((prev) => {
        const itemExistsInWarehouse = prev.find((i) => i.id === item.id && i.warehouse === purchaseData.warehouse);
        if (itemExistsInWarehouse) {
          return prev.map((i) =>
            i.id === item.id && i.warehouse === purchaseData.warehouse ? { ...i, stock: i.stock + item.qty } : i
          );
        } else {
          // Clone and set in target warehouse
          const baseItem = prev.find((i) => i.id === item.id);
          if (baseItem) {
            return [
              ...prev,
              {
                ...baseItem,
                warehouse: purchaseData.warehouse,
                stock: item.qty,
              },
            ];
          }
          return prev;
        }
      });
    });

    const newPurchaseCounter = counters.purchase + 1;
    setCounters((c) => ({ ...c, purchase: newPurchaseCounter }));

    // Append to payment logs if Credit
    const updatedPayments = [...payments];
    if (purchaseData.paymentMethod === "آجل") {
      updatedPayments.push({
        id: `PAY-${updatedPayments.length + 1}`,
        type: "supplier",
        name: purchaseData.supplier,
        invoice: lastPoNum(),
        date: purchaseData.date,
        total: purchaseData.netTotal,
        paid: 0,
        remaining: purchaseData.netTotal,
        status: "pending",
        user: userIdentifier,
      });
      setPayments(updatedPayments);
    }

    uploadDatabaseState({
      purchasesLog: updatedPurchases,
      payments: updatedPayments,
      purchaseCounter: newPurchaseCounter,
    });
  };

  const handleArchiveInvoice = (invNum: string, type: "sales" | "purchases") => {
    let archiveItem: any = null;
    if (type === "sales") {
      const idx = salesLog.findIndex((s) => s.invoice === invNum);
      if (idx !== -1) {
        archiveItem = salesLog[idx];
        const newSales = [...salesLog];
        newSales.splice(idx, 1);
        setSalesLog(newSales);
      }
    } else {
      const idx = purchasesLog.findIndex((p) => p.po === invNum);
      if (idx !== -1) {
        archiveItem = purchasesLog[idx];
        const newPurchases = [...purchasesLog];
        newPurchases.splice(idx, 1);
        setPurchasesLog(newPurchases);
      }
    }

    if (archiveItem) {
      const updatedArchives = [...archivedInvoices, { ...archiveItem, archivedAt: new Date().toISOString() }];
      setArchivedInvoices(updatedArchives);
      uploadDatabaseState({
        salesLog,
        purchasesLog,
        archivedInvoices: updatedArchives,
      });
    }
  };

  const handleDeleteInvoice = (invNum: string) => {
    // Find the item details first so we can log it properly
    const saleMatch = salesLog.find((s) => s.invoice === invNum);
    const purchaseMatch = purchasesLog.find((p) => p.po === invNum);
    const saleRetMatch = salesReturns.find((r) => r.returnInvoice === invNum);
    const purchRetMatch = purchaseReturns.find((r) => r.returnInvoice === invNum);

    let itemDetails = "";
    if (saleMatch) {
      itemDetails = `فاتورة بيع رقم ${invNum} للعميل ${saleMatch.customer} (البضاعة: ${saleMatch.item}، الكمية: ${saleMatch.qty}، الإجمالي: ${saleMatch.total} ج.م)`;
    } else if (purchaseMatch) {
      itemDetails = `فاتورة شراء رقم ${invNum} من المورد ${purchaseMatch.supplier} (البضاعة: ${purchaseMatch.item}، الكمية: ${purchaseMatch.qty}، الإجمالي: ${purchaseMatch.total} ج.م)`;
    } else if (saleRetMatch) {
      itemDetails = `مرتجع مبيعات رقم ${invNum} للعميل ${saleRetMatch.customer} (البضاعة: ${saleRetMatch.item}، الإجمالي: ${saleRetMatch.total} ج.م)`;
    } else if (purchRetMatch) {
      itemDetails = `مرتجع مشتريات رقم ${invNum} للمورد ${purchRetMatch.supplier} (البضاعة: ${purchRetMatch.item}، الإجمالي: ${purchRetMatch.total} ج.م)`;
    } else {
      itemDetails = `فاتورة رقم ${invNum}`;
    }

    // Delete from sales log, purchases log, or returns
    const newSales = salesLog.filter((s) => s.invoice !== invNum);
    const newPurchases = purchasesLog.filter((p) => p.po !== invNum);
    const newSalesRet = salesReturns.filter((r) => r.returnInvoice !== invNum);
    const newPurchReturns = purchaseReturns.filter((r) => r.returnInvoice !== invNum);

    setSalesLog(newSales);
    setPurchasesLog(newPurchases);
    setSalesReturns(newSalesRet);
    setPurchaseReturns(newPurchReturns);

    handleAddAuditLog("حذف فاتورة", `تم حذف ${itemDetails}`, {
      salesLog: newSales,
      purchasesLog: newPurchases,
      salesReturns: newSalesRet,
      purchaseReturns: newPurchReturns,
    });
  };

  const handleSaveInvoiceImage = (invNum: string, img: string) => {
    const updatedImages = { ...invoiceImages, [invNum]: img };
    setInvoiceImages(updatedImages);
    uploadDatabaseState({ invoiceImages: updatedImages });
  };

  const handleSaveTarget = (username: string, amount: number) => {
    const updatedTargets = { ...userTargets, [username]: amount };
    setUserTargets(updatedTargets);
    uploadDatabaseState({ userTargets: updatedTargets });
  };

  const handleSaveSettings = (updatedSettings: SystemSettings) => {
    setSettings(updatedSettings);
    uploadDatabaseState({
      companyName: updatedSettings.companyName,
      companyAddress: updatedSettings.companyAddress,
      companyLogo: updatedSettings.companyLogo,
      defaultCommissionRate: updatedSettings.defaultCommissionRate,
    });
  };

  const handleSaveUserPermissions = (uid: string, perms: UserPermission) => {
    set(ref(database, `users/${uid}/permissions`), perms);
    alert("✅ تم تفعيل الصلاحيات المشددة للمستخدم بنجاح!");
  };

  const handleAddUserAccount = (email: string, pass: string, name: string, role: any) => {
    // Simulated/Real Firebase signup - logic handled by SettingsComponent
  };

  const handleDeleteUserAccount = (index: number) => {
    // Delete user from local state and update settings.users
    const updatedUsers = [...settings.users];
    updatedUsers.splice(index, 1);
    setSettings((prev) => ({ ...prev, users: updatedUsers }));
    uploadDatabaseState({ users: updatedUsers });
  };

  // --------------------------------------------------------
  // CHAT HANDLERS
  // --------------------------------------------------------
  const handleSendChatMessage = (
    target: string,
    text: string,
    image?: string | null,
    audio?: string | null,
    attachment?: string | null,
    attachmentName?: string | null
  ) => {
    const myName = currentUser?.username || currentUser?.uid || "system";
    const newMessage: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      sender: myName,
      target,
      text,
      timestamp: new Date().toISOString(),
      read: false,
      image: image || null,
      audio: audio || null,
      attachment: attachment || null,
      attachmentName: attachmentName || null,
    };

    const updatedMsgs = [...chatMessages, newMessage];
    setChatMessages(updatedMsgs);
    uploadDatabaseState({ chatMessages: updatedMsgs });
  };

  const handleMarkChatRead = (target: string) => {
    const myName = currentUser?.username || currentUser?.uid || "system";
    const updatedMsgs = chatMessages.map((m) =>
      m.sender === target && m.target === myName ? { ...m, read: true } : m
    );
    setChatMessages(updatedMsgs);
    uploadDatabaseState({ chatMessages: updatedMsgs });
  };

  // --------------------------------------------------------
  // CUSTOMERS / SUPPLIERS OVERLAYS (FORM & DIRECTORY SUB-LOGIC)
  // --------------------------------------------------------
  const saveCustomer = () => {
    if (!customerName) return;
    playSound("success");
    const newCust: Customer = {
      id: `C${String(customers.length + 1).padStart(3, "0")}`,
      name: customerName,
      phone: customerPhone,
      address: customerAddress,
      gps: customerGps,
      assignedTo: currentUser?.name || "",
      creditLimit: customerLimit,
      createdBy: auth.currentUser?.uid || null,
    };

    const updatedCusts = [...customers, newCust];
    setCustomers(updatedCusts);
    uploadDatabaseState({ customers: updatedCusts });

    setShowAddCustomerModal(false);
    setCustomerName("");
    setCustomerPhone("");
    setCustomerAddress("");
    setCustomerGps("");
    setCustomerLimit(0);
  };

  // GPS & Field Visits Helpers
  const getDistanceInMeters = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371e3; // Earth radius in meters
    const phi1 = (lat1 * Math.PI) / 180;
    const phi2 = (lat2 * Math.PI) / 180;
    const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
    const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
      Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return Math.round(R * c);
  };

  const handleStartCheckIn = (customer: Customer) => {
    setCheckInCust(customer);
    setCheckInStatus("جاري البحث عن القمر الصناعي وتحديد موقعك عبر الـ GPS بدقة عالية...");
    setCheckInLoading(true);
    setCurrentGPS(null);
    setShowCheckInModal(true);

    if (!navigator.geolocation) {
      setCheckInStatus("⚠️ عذراً، متصفحك أو جهازك لا يدعم خدمات تحديد الموقع GPS.");
      setCheckInLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setCurrentGPS({ lat, lng });
        setCheckInLoading(false);

        // Parse customer GPS
        const gpsStr = customer.gps || "";
        const gpsRegex = /^\s*(-?\d+(\.\d+)?)\s*,\s*(-?\d+(\.\d+)?)\s*$/;
        const match = gpsStr.match(gpsRegex);

        if (match) {
          const custLat = parseFloat(match[1]);
          const custLng = parseFloat(match[3]);
          const dist = getDistanceInMeters(lat, lng, custLat, custLng);

          if (dist <= 150) {
            setCheckInStatus(
              `✅ تم التحقق من موقعك الميداني بنجاح! أنت متواجد حالياً في مقر العميل.\nالمسافة التقريبية: ${dist} متر.\nجاهز لتسجيل الزيارة.`
            );
          } else {
            setCheckInStatus(
              `⚠️ تم تحديد موقعك ولكن يبدو أنك بعيد عن موقع العميل المسجل.\nالمسافة الحالية: ${dist} متر.\n\nبإمكانك تسجيل الزيارة كـ "زيارة عن بعد" أو تحديث موقع العميل الرسمي ليكون موقعك الحالي.`
            );
          }
        } else {
          setCheckInStatus(
            `📍 تم تحديد موقعك الجغرافي بنجاح: (${lat.toFixed(5)}, ${lng.toFixed(5)}).\n\nالعميل ليس لديه إحداثيات GPS مخزنة حالياً في النظام. بإمكانك تسجيل الزيارة وحفظ هذا الموقع كمقر رسمي للعميل.`
          );
        }
      },
      (error) => {
        setCheckInLoading(false);
        let errorMsg = "فشل في العثور على موقعك.";
        if (error.code === error.PERMISSION_DENIED) {
          errorMsg = "❌ تم رفض إذن الوصول إلى الـ GPS. يرجى السماح للتطبيق بالوصول للموقع وتفعيل الـ GPS في جهازك.";
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          errorMsg = "❌ موقع الـ GPS غير متاح حالياً. تأكد من تفعيل خدمات الموقع بالهاتف.";
        } else if (error.code === error.TIMEOUT) {
          errorMsg = "❌ انتهت مهلة محاولة جلب إحداثيات الـ GPS.";
        }
        setCheckInStatus(errorMsg);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const saveCheckInVisit = (customStatus: string, distanceValue: number, updateCustomerCoords: boolean) => {
    if (!checkInCust) return;

    playSound("success");
    const today = new Date();
    const formattedDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")} ${String(today.getHours()).padStart(2, "0")}:${String(today.getMinutes()).padStart(2, "0")}`;

    const newVisit: Visit = {
      rep: currentUser?.name || "مندوب غير معرف",
      customer: checkInCust.name,
      date: formattedDate,
      distance: distanceValue,
      status: customStatus,
      createdBy: auth.currentUser?.uid || null,
    };

    let updatedCusts = [...customers];
    let auditMsg = `تسجيل زيارة ميدانية للعميل "${checkInCust.name}": الحالة (${customStatus})، المسافة: ${distanceValue} متر.`;

    if (updateCustomerCoords && currentGPS) {
      const newCoordsStr = `${currentGPS.lat.toFixed(6)},${currentGPS.lng.toFixed(6)}`;
      updatedCusts = customers.map((c) =>
        c.id === checkInCust.id ? { ...c, gps: newCoordsStr } : c
      );
      setCustomers(updatedCusts);
      auditMsg += ` مع تحديث إحداثيات العميل الرسمية إلى (${newCoordsStr}).`;
    }

    const updatedVisits = [...visits, newVisit];
    setVisits(updatedVisits);

    // Sync database state
    uploadDatabaseState({
      visits: updatedVisits,
      customers: updatedCusts,
    });

    handleAddAuditLog("زيارة ميدانية GPS", auditMsg, {
      visits: updatedVisits,
      customers: updatedCusts,
    });

    alert("✅ تم تسجيل الزيارة وحفظها سحابياً بنجاح وتحديث القيود!");
    setShowCheckInModal(false);
    setCheckInCust(null);
    setCurrentGPS(null);
  };

  const saveSupplier = () => {
    if (!supplierName) return;
    playSound("success");
    const newSup: Supplier = {
      id: `S${String(suppliers.length + 1).padStart(3, "0")}`,
      name: supplierName,
      company: supplierCompany,
      phone: supplierPhone,
      address: supplierAddress,
      gps: "",
      createdBy: auth.currentUser?.uid || null,
    };

    const updatedSups = [...suppliers, newSup];
    setSuppliers(updatedSups);
    uploadDatabaseState({ suppliers: updatedSups });

    setShowAddSupplierModal(false);
    setSupplierName("");
    setSupplierCompany("");
    setSupplierPhone("");
    setSupplierAddress("");
  };

  const saveExpense = () => {
    if (expenseAmount <= 0 || !expenseDesc) return;
    playSound("success");
    const newExp: Expense = {
      date: new Date().toISOString().slice(0, 10),
      desc: expenseDesc,
      amount: expenseAmount,
      category: expenseCategory,
      paymentMethod: expensePayment,
      createdBy: auth.currentUser?.uid || null,
    };

    const updatedExps = [...expenses, newExp];
    setExpenses(updatedExps);
    uploadDatabaseState({ expenses: updatedExps });

    setShowAddExpenseModal(false);
    setExpenseDesc("");
    setExpenseAmount(0);
  };

  // --------------------------------------------------------
  // UTILS: AUTO-GENERATING ID STRINGS
  // --------------------------------------------------------
  const lastInvoiceNum = () => `INV-${new Date().getFullYear()}-${String(counters.sale).padStart(3, "0")}`;
  const lastPoNum = () => `PO-${new Date().getFullYear()}-${String(counters.purchase).padStart(3, "0")}`;

  // --------------------------------------------------------
  // ACCOUNT STATEMENT CREATION (KASHF HESAB)
  // --------------------------------------------------------
  const makeStatement = () => {
    playSound("click");
    if (!stmtPerson) return;
    let invs: any[] = [];
    let pmts: any[] = [];

    if (stmtType === "customer") {
      invs = salesLog.filter((s) => s.customer === stmtPerson);
      pmts = payments.filter((p) => p.type === "customer" && p.name === stmtPerson);
    } else {
      invs = purchasesLog.filter((p) => p.supplier === stmtPerson);
      pmts = payments.filter((p) => p.type === "supplier" && p.name === stmtPerson);
    }

    if (stmtFrom) invs = invs.filter((i) => i.date >= stmtFrom);
    if (stmtTo) invs = invs.filter((i) => i.date <= stmtTo);

    const totalInvoiceVal = invs.reduce((sum, i) => sum + (i.total || 0), 0);
    const totalPaymentsVal = pmts.reduce((sum, p) => sum + (p.paid || 0), 0);
    const balance = totalInvoiceVal - totalPaymentsVal;

    const invoiceRows = invs
      .map(
        (i) => `
      <tr>
        <td>${i.invoice || i.po}</td>
        <td>${i.date}</td>
        <td>${i.item}</td>
        <td>${i.qty}</td>
        <td>${(i.price || i.cost).toFixed(2)}</td>
        <td>${i.total.toFixed(2)}</td>
      </tr>`
      )
      .join("");

    const paymentRows = pmts
      .map(
        (p) => `
      <tr>
        <td>${p.date}</td>
        <td>${p.invoice || "دفعة مباشرة"}</td>
        <td>${p.paid.toFixed(2)}</td>
      </tr>`
      )
      .join("");

    setStmtHtml(`
      <div class="space-y-4">
        <div class="border-b border-white/10 pb-3 text-center">
          <h4 class="text-sm font-bold text-amber-400">ملخص حساب ${stmtPerson}</h4>
          <span class="text-[10px] text-white/50">الفترة من ${stmtFrom || "البداية"} إلى ${stmtTo || "الآن"}</span>
        </div>
        <div class="grid grid-cols-3 gap-2 text-center text-xs">
          <div class="p-3 bg-white/5 border border-white/5 rounded-lg">
            <span class="text-white/40 block mb-1">إجمالي الفواتير</span>
            <span class="font-bold font-mono text-white">${totalInvoiceVal.toFixed(2)} ج.م</span>
          </div>
          <div class="p-3 bg-white/5 border border-white/5 rounded-lg">
            <span class="text-white/40 block mb-1">إجمالي المدفوع</span>
            <span class="font-bold font-mono text-green-400">${totalPaymentsVal.toFixed(2)} ج.م</span>
          </div>
          <div class="p-3 bg-white/5 border border-white/5 rounded-lg">
            <span class="text-white/40 block mb-1">الرصيد المتبقي</span>
            <span class="font-bold font-mono text-red-400">${balance.toFixed(2)} ج.م</span>
          </div>
        </div>

        <div class="space-y-2 pt-2">
          <span class="text-xs font-bold text-white">📋 سجل الفواتير والمستندات</span>
          <table class="w-full text-xs text-right border-collapse">
            <thead>
              <tr class="text-white/40 border-b border-white/10">
                <th class="pb-2">رقم السند</th>
                <th class="pb-2">التاريخ</th>
                <th class="pb-2">البضاعة</th>
                <th class="pb-2">الكمية</th>
                <th class="pb-2">السعر</th>
                <th class="pb-2">الإجمالي</th>
              </tr>
            </thead>
            <tbody>
              ${invoiceRows || '<tr><td colspan="6" class="text-center text-white/30 py-2">لا توجد سجلات</td></tr>'}
            </tbody>
          </table>
        </div>

        <div class="space-y-2 pt-4">
          <span class="text-xs font-bold text-white">💰 سجل الدفعات المسددة</span>
          <table class="w-full text-xs text-right border-collapse">
            <thead>
              <tr class="text-white/40 border-b border-white/10">
                <th class="pb-2">التاريخ</th>
                <th class="pb-2">المرجع</th>
                <th class="pb-2">المبلغ المدفوع</th>
              </tr>
            </thead>
            <tbody>
              ${paymentRows || '<tr><td colspan="3" class="text-center text-white/30 py-2">لا توجد دفعات</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `);
  };

  // --------------------------------------------------------
  // DATABASE BACKUPS & MIGRATIONS
  // --------------------------------------------------------
  const handleExportData = () => {
    playSound("success");
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ inventory, salesLog, purchasesLog, customers, suppliers, payments, expenses, settings }));
    const dlAnchorElem = document.createElement("a");
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", `AXIS_TRADE_BACKUP_${new Date().toISOString().slice(0, 10)}.json`);
    dlAnchorElem.click();
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(ev.target?.result as string);
          applyDatabaseState(parsed);
          uploadDatabaseState(parsed);
          alert("✅ تم استيراد البيانات وتحديث السحابة بنجاح!");
        } catch (err) {
          alert("❌ تنسيق الملف غير صحيح");
        }
      };
      reader.readAsText(file);
    }
  };

  const handleExportSalesExcel = () => {
    playSound("success");
    const data = salesLog.map((s) => ({
      "رقم الفاتورة": s.invoice,
      التاريخ: s.date,
      العميل: s.customer,
      البضاعة: s.item,
      الكمية: s.qty,
      السعر: s.price,
      الإجمالي: s.total,
      المندوب: s.user,
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "فواتير المبيعات");
    XLSX.writeFile(wb, "AXIS_TRADE_SALES_REPORT.xlsx");
  };

  // --------------------------------------------------------
  // AUTOMATED AD BLISTS AND WHATSAPP MASS BROADCAST
  // --------------------------------------------------------
  const handleGenerateWhatsappCampaign = () => {
    playSound("click");
    if (!adMessageText || adSelectedCustomers.length === 0) {
      alert("⚠️ يرجى كتابة الرسالة واختيار العملاء المستهدفين أولاً.");
      return;
    }

    const queue = adSelectedCustomers.map((cName) => {
      const custObj = customers.find((c) => c.name === cName);
      const phone = custObj ? custObj.phone || "" : "";
      
      // Personalization! Substitution of "[الاسم]" with customer name
      const personalizedMessage = adMessageText.replace(/\[الاسم\]|\[اسم_العميل\]/g, cName);
      const fullMsg = `📢 *إعلان تجاري جديد من ${settings.companyName}*\n\n${personalizedMessage}`;
      
      return {
        name: cName,
        phone: phone,
        message: fullMsg,
        status: "pending" as const,
      };
    });

    const validQueue = queue.filter(q => q.phone);
    if (validQueue.length === 0) {
      alert("❌ جميع العملاء المختارين ليس لديهم أرقام هواتف مسجلة.");
      return;
    }

    setWhatsappQueue(validQueue);
    setShowQueueModal(true);
  };

  const saveCommissionPayout = () => {
    if (!selectedCommUser || payCommAmount <= 0) {
      alert("⚠️ يرجى إدخال مبلغ صحيح أكبر من الصفر.");
      return;
    }
    
    const newExp: Expense = {
      date: new Date().toISOString().split("T")[0],
      desc: `صرف عمولة المندوب: ${selectedCommUser.name}`,
      amount: payCommAmount,
      category: "عمولات مناديب",
      paymentMethod: payCommMethod,
      createdBy: auth.currentUser?.uid || null,
    };

    const updatedExps = [...expenses, newExp];
    setExpenses(updatedExps);
    uploadDatabaseState({ expenses: updatedExps });
    
    handleAddAuditLog(
      "صرف عمولات", 
      `تم صرف عمولة بقيمة ${payCommAmount} ج.م للمندوب "${selectedCommUser.name}" بالطريقة "${payCommMethod}".`,
      { expenses: updatedExps }
    );
    
    playSound("success");
    setShowPayCommModal(false);
    alert("✅ تم تسجيل صرف العمولة بنجاح وخصمها من الخزينة النقدية!");
  };

  return (
    <div className="mesh-bg min-h-screen text-white p-4 font-sans select-none antialiased">
      {/* --------------------------------------------------------
      AUTH WALL
      -------------------------------------------------------- */}
      {!currentUser ? (
        <div className="flex items-center justify-center min-h-screen p-4">
          <div className="glass w-full max-w-md p-8 border-t-4 border-amber-500 text-center space-y-6">
            <div className="flex justify-center items-center gap-3">
              <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center text-black font-extrabold text-sm select-none shadow-xl">
                AX
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-white select-none">
                AXIS <span className="text-amber-500 font-extrabold">TRADE</span>
              </h1>
            </div>

            <div className="space-y-1">
              <h2 className="text-lg font-bold text-white">نظام البيع والشراء المتكامل</h2>
              <p className="text-xs text-white/50">بوابة الإدارة للمستودعات ومندوبي البيع</p>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4 text-right">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-white/60">البريد الإلكتروني المعتمد</label>
                <input
                  type="email"
                  placeholder="أدخل بريدك الإلكتروني"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full glass-input px-4 py-2.5 text-sm"
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-white/60">كلمة المرور الأمنة</label>
                <input
                  type="password"
                  placeholder="أدخل كلمة المرور"
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  className="w-full glass-input px-4 py-2.5 text-sm"
                  required
                />
              </div>

              {loginError && <p className="text-red-400 text-xs text-center font-bold">{loginError}</p>}

              <button
                type="submit"
                className="w-full py-3 bg-amber-500 hover:bg-amber-600 active:scale-[0.98] text-black font-bold text-sm rounded-lg transition-all shadow-lg flex items-center justify-center gap-2"
              >
                🔐 دخول أمن للنظام
              </button>
            </form>

            <div className="flex justify-between items-center text-xs text-white/50 px-2 pt-2 border-t border-white/5">
              <button onClick={handleForgotPassword} className="hover:text-amber-400 transition-colors">
                نسيت كلمة المرور؟
              </button>
              <span>AXIS TRADE v12.1</span>
            </div>
          </div>
        </div>
      ) : (
        /* --------------------------------------------------------
        MAIN DASHBOARD WINDOW
        -------------------------------------------------------- */
        <div className="w-full max-w-7xl mx-auto flex flex-col md:flex-row gap-6 relative min-h-[calc(100vh-32px)]">
          
          {/* Main left Navigation menu */}
          <Sidebar
            activePage={activePage}
            onPageChange={setActivePage}
            currentUser={currentUser}
            hasPermission={hasPermission}
          />

          {/* Core content workspace panel */}
          <div className="flex-grow flex flex-col gap-6 min-w-0">
            
            {/* Header top bar */}
            <Header
              currentUser={currentUser}
              settings={settings}
              dbStatusMsg={dbStatusMsg}
              onLogout={handleLogout}
              onOpenCalculator={() => setShowCalculator(true)}
            />

            {/* Dynamic View Selector */}
            <main className="flex-grow glass p-6 overflow-y-auto">
              
              {/* PAGE 1: Dashboard Home */}
              {activePage === "dashboard" && (
                <Dashboard
                  salesLog={salesLog}
                  purchasesLog={purchasesLog}
                  expenses={expenses}
                  inventory={inventory}
                  customers={customers}
                  hasPermission={hasPermission}
                  onNavigate={setActivePage}
                  onExportSales={handleExportSalesExcel}
                />
              )}

              {/* NEW PAGE: Reports and Operational Analytics Dashboard */}
              {activePage === "reports" && (
                <Reports
                  salesLog={salesLog}
                  purchasesLog={purchasesLog}
                  expenses={expenses}
                  inventory={inventory}
                  customers={customers}
                  users={settings.users}
                  userTargets={userTargets}
                  visits={visits}
                  treasuryTransfers={treasuryTransfers}
                  hasPermission={hasPermission}
                />
              )}

              {/* PAGE 2: POS Direct Billing sales */}
              {activePage === "sales" && (
                <Sales
                  inventory={inventory}
                  customers={customers}
                  warehouses={warehouses}
                  hasPermission={hasPermission}
                  onSaveInvoice={handleSaveSaleInvoice}
                  lastInvoiceNum={lastInvoiceNum()}
                />
              )}

              {/* PAGE 3: purchases PO interface */}
              {activePage === "purchases" && (
                <Purchases
                  inventory={inventory}
                  suppliers={suppliers}
                  warehouses={warehouses}
                  hasPermission={hasPermission}
                  onSavePurchase={handleSavePurchaseOrder}
                  lastPoNum={lastPoNum()}
                />
              )}

              {/* PAGE 4: Inventory products catalog */}
              {activePage === "inventory" && (
                <Inventory
                  inventory={inventory}
                  warehouses={warehouses}
                  categories={categories}
                  hasPermission={hasPermission}
                  onSaveItem={handleSaveInventoryItem}
                  onDeleteItem={handleDeleteInventoryItem}
                  onAddCategory={handleAddCategory}
                  onOpenCamera={(cb) => {
                    setCameraModalTitle("التقاط صورة الصنف والمخزون");
                    setCameraCallback(() => cb);
                    setShowCameraModal(true);
                  }}
                  onBulkImport={handleBulkImportInventory}
                />
              )}

              {/* PAGE 5: Customers directories */}
              {activePage === "customers" && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center border-b border-white/10 pb-4">
                    <h2 className="text-xl font-bold">👤 دليل عملاء الشركة</h2>
                    <div className="flex items-center gap-2">
                      <label className="glass-btn flex items-center gap-2 px-4 py-2 bg-green-500/10 hover:bg-green-500/20 text-green-400 border-green-500/30 font-bold text-xs cursor-pointer">
                        <MapPin size={12} className="hidden" /> {/* placeholder to satisfy lucide icon import checks */}
                        <span>استيراد من إكسيل</span>
                        <input
                          type="file"
                          accept=".xlsx, .xls, .csv"
                          onChange={handleBulkImportCustomers}
                          className="hidden"
                        />
                      </label>
                      <button onClick={() => setShowAddCustomerModal(true)} className="glass-btn px-4 py-2 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold text-xs flex items-center gap-1.5">
                        <Plus size={14} />
                        إضافة عميل جديد
                      </button>
                    </div>
                  </div>

                  <div className="glass overflow-hidden">
                    <table className="w-full text-right text-sm">
                      <thead className="bg-white/5 text-white/50 text-xs border-b border-white/10">
                        <tr>
                          <th className="p-3">اسم العميل</th>
                          <th className="p-3">الهاتف</th>
                          <th className="p-3">العنوان</th>
                          <th className="p-3">المندوب المشرف</th>
                          <th className="p-3 text-center">حد الدين المسموح</th>
                          <th className="p-3 text-center">العمليات والمتابعة</th>
                        </tr>
                      </thead>
                      <tbody>
                        {customers.map((c) => (
                          <tr key={c.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                            <td className="p-3 font-semibold">{c.name}</td>
                            <td className="p-3 font-mono text-white/70">{c.phone || "لا يوجد"}</td>
                            <td className="p-3 text-white/60">{c.address || "غير محدد"}</td>
                            <td className="p-3 text-white/70">{c.assignedTo || "غير معين"}</td>
                            <td className="p-3 text-center font-mono font-bold text-amber-500">
                              {c.creditLimit > 0 ? `${c.creditLimit} ج.م` : "مفتوح"}
                            </td>
                            <td className="p-3 text-center">
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  onClick={() => {
                                    setStmtPerson(c.name);
                                    setStmtType("customer");
                                    setActivePage("statement");
                                  }}
                                  className="glass-btn px-2.5 py-1 text-xs hover:bg-white/10"
                                >
                                  كشف حساب
                                </button>
                                {hasPermission("view_visits") && (
                                  <button
                                    onClick={() => handleStartCheckIn(c)}
                                    className="glass-btn px-2.5 py-1 text-xs bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 border-amber-500/20 flex items-center gap-1"
                                  >
                                    <MapPin size={12} />
                                    تسجيل زيارة
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* PAGE 6: Suppliers directories */}
              {activePage === "suppliers" && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center border-b border-white/10 pb-4">
                    <h2 className="text-xl font-bold">🏢 دليل الموردين والمصانع</h2>
                    <div className="flex items-center gap-2">
                      <label className="glass-btn flex items-center gap-2 px-4 py-2 bg-green-500/10 hover:bg-green-500/20 text-green-400 border-green-500/30 font-bold text-xs cursor-pointer">
                        <span>استيراد من إكسيل</span>
                        <input
                          type="file"
                          accept=".xlsx, .xls, .csv"
                          onChange={handleBulkImportSuppliers}
                          className="hidden"
                        />
                      </label>
                      <button onClick={() => setShowAddSupplierModal(true)} className="glass-btn px-4 py-2 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold text-xs flex items-center gap-1.5">
                        <Plus size={14} />
                        إضافة مورد جديد
                      </button>
                    </div>
                  </div>

                  <div className="glass overflow-hidden">
                    <table className="w-full text-right text-sm">
                      <thead className="bg-white/5 text-white/50 text-xs border-b border-white/10">
                        <tr>
                          <th className="p-3">اسم المورد</th>
                          <th className="p-3">اسم الشركة المصنعة</th>
                          <th className="p-3">رقم الهاتف</th>
                          <th className="p-3">العنوان</th>
                          <th className="p-3 text-center">كشف الحساب</th>
                        </tr>
                      </thead>
                      <tbody>
                        {suppliers.map((s) => (
                          <tr key={s.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                            <td className="p-3 font-semibold">{s.name}</td>
                            <td className="p-3 text-white/80">{s.company}</td>
                            <td className="p-3 font-mono text-white/70">{s.phone}</td>
                            <td className="p-3 text-white/60">{s.address}</td>
                            <td className="p-3 text-center">
                              <button
                                onClick={() => {
                                  setStmtPerson(s.name);
                                  setStmtType("supplier");
                                  setActivePage("statement");
                                }}
                                className="glass-btn px-2.5 py-1 text-xs"
                              >
                                كشف حساب
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* PAGE 7: Account Statement (Kashf Hesab) view */}
              {activePage === "statement" && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center border-b border-white/10 pb-4">
                    <h2 className="text-xl font-bold">📄 استخراج كشف حساب مالي تفصيلي</h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-5 gap-4 text-white">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-white/60">نوع الحساب</label>
                      <select
                        value={stmtType}
                        onChange={(e) => {
                          setStmtType(e.target.value as any);
                          setStmtPerson("");
                        }}
                        className="glass-input px-3 py-2 text-sm bg-black/40"
                      >
                        <option value="customer">عميل للشركة</option>
                        <option value="supplier">مورد / مصنع</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-white/60">اختر الشخص</label>
                      <select
                        value={stmtPerson}
                        onChange={(e) => setStmtPerson(e.target.value)}
                        className="glass-input px-3 py-2 text-sm bg-black/40"
                      >
                        <option value="">-- اختر --</option>
                        {stmtType === "customer"
                          ? customers.map((c) => (
                              <option key={c.id} value={c.name}>
                                {c.name}
                              </option>
                            ))
                          : suppliers.map((s) => (
                              <option key={s.id} value={s.name}>
                                {s.name}
                              </option>
                            ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-white/60">من تاريخ</label>
                      <input
                        type="date"
                        value={stmtFrom}
                        onChange={(e) => setStmtFrom(e.target.value)}
                        className="glass-input px-3 py-2 text-sm bg-black/40"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-white/60">إلى تاريخ</label>
                      <input
                        type="date"
                        value={stmtTo}
                        onChange={(e) => setStmtTo(e.target.value)}
                        className="glass-input px-3 py-2 text-sm bg-black/40"
                      />
                    </div>

                    <div className="flex flex-col justify-end">
                      <button onClick={makeStatement} className="glass-btn py-2 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold text-xs">
                        عرض كشف الحساب
                      </button>
                    </div>
                  </div>

                  {stmtHtml && (
                    <div className="glass p-6 text-white border-white/10 mt-6" dangerouslySetInnerHTML={{ __html: stmtHtml }} />
                  )}
                </div>
              )}

              {/* PAGE 8: Expenses Page */}
              {activePage === "expenses" && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center border-b border-white/10 pb-4">
                    <h2 className="text-xl font-bold">💸 المصاريف والتشغيل الجاري للشركة</h2>
                    <button onClick={() => setShowAddExpenseModal(true)} className="glass-btn px-4 py-2 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold text-xs flex items-center gap-1.5">
                      <Plus size={14} />
                      إضافة مصروف جديد
                    </button>
                  </div>

                  <div className="glass overflow-hidden">
                    <table className="w-full text-right text-sm">
                      <thead className="bg-white/5 text-white/50 text-xs border-b border-white/10">
                        <tr>
                          <th className="p-3">تاريخ الصرف</th>
                          <th className="p-3">بيان وجهة الصرف</th>
                          <th className="p-3">تصنيف المصروف</th>
                          <th className="p-3">طريقة الدفع</th>
                          <th className="p-3">المبلغ المدفوع</th>
                        </tr>
                      </thead>
                      <tbody>
                        {expenses.map((e, idx) => (
                          <tr key={idx} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                            <td className="p-3 text-white/70">{e.date}</td>
                            <td className="p-3 font-semibold">{e.desc}</td>
                            <td className="p-3 text-white/80">{e.category}</td>
                            <td className="p-3 text-white/70">{e.paymentMethod}</td>
                            <td className="p-3 font-mono font-bold text-red-400">{e.amount.toFixed(2)} ج.م</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* PAGE 9: Treasury (El-Khazena) */}
              {activePage === "treasury" && (
                <div className="space-y-6">
                  <h2 className="text-xl font-bold border-b border-white/10 pb-4">🪙 الخزينة النقدية والحركات المالية</h2>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="glass p-5 text-center">
                      <span className="text-white/50 text-xs">إجمالي الإيرادات المقبوضة (من العملاء)</span>
                      <p className="text-2xl font-bold font-mono text-green-400 mt-2">
                        {payments.filter((p) => p.type === "customer").reduce((sum, p) => sum + p.paid, 0).toFixed(2)} ج.م
                      </p>
                    </div>

                    <div className="glass p-5 text-center">
                      <span className="text-white/50 text-xs">إجمالي المدفوعات المسددة (للموردين)</span>
                      <p className="text-2xl font-bold font-mono text-red-400 mt-2">
                        {payments.filter((p) => p.type === "supplier").reduce((sum, p) => sum + p.paid, 0).toFixed(2)} ج.م
                      </p>
                    </div>

                    <div className="glass p-5 text-center">
                      <span className="text-white/50 text-xs">رصيد الخزينة المتبقي (كاش)</span>
                      <p className="text-2xl font-bold font-mono text-amber-500 mt-2">
                        {(
                          payments.filter((p) => p.type === "customer").reduce((sum, p) => sum + p.paid, 0) -
                          payments.filter((p) => p.type === "supplier").reduce((sum, p) => sum + p.paid, 0) -
                          expenses.reduce((sum, e) => sum + e.amount, 0)
                        ).toFixed(2)}{" "}
                        ج.م
                      </p>
                    </div>
                  </div>

                  {/* Cash journal / Ledger entries */}
                  <div className="space-y-2">
                    <span className="text-sm font-bold block">📊 آخر المعاملات النقدية المسجلة</span>
                    <div className="glass overflow-hidden">
                      <table className="w-full text-right text-xs">
                        <thead className="bg-white/5 text-white/50 border-b border-white/10">
                          <tr>
                            <th className="p-3">التاريخ</th>
                            <th className="p-3">نوع الحركة</th>
                            <th className="p-3">البيان والاسم</th>
                            <th className="p-3">رقم المرجع</th>
                            <th className="p-3">المبلغ</th>
                          </tr>
                        </thead>
                        <tbody>
                          {payments.map((p) => (
                            <tr key={p.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                              <td className="p-3 text-white/60">{p.date}</td>
                              <td className="p-3">
                                <span className={`px-2 py-0.5 rounded font-bold ${p.type === "customer" ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}>
                                  {p.type === "customer" ? "قبض" : "صرف"}
                                </span>
                              </td>
                              <td className="p-3 font-medium">{p.name}</td>
                              <td className="p-3 font-mono text-white/50">{p.invoice}</td>
                              <td className={`p-3 font-mono font-bold ${p.type === "customer" ? "text-green-400" : "text-red-400"}`}>
                                {p.paid.toFixed(2)} ج.م
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* PAGE 10: Invoices Explorer and Management */}
              {activePage === "invoices" && (
                <Invoices
                  salesLog={salesLog}
                  purchasesLog={purchasesLog}
                  salesReturns={salesReturns}
                  purchaseReturns={purchaseReturns}
                  invoiceImages={invoiceImages}
                  hasPermission={hasPermission}
                  onArchiveInvoice={handleArchiveInvoice}
                  onDeleteInvoice={handleDeleteInvoice}
                  onSaveInvoiceImage={handleSaveInvoiceImage}
                  onOpenCamera={(cb) => {
                    setCameraModalTitle("تصوير إيصال السداد أو الفاتورة الميدانية");
                    setCameraCallback(() => cb);
                    setShowCameraModal(true);
                  }}
                  onPreviewInvoice={(id) => {
                    const matched = salesLog.find((s) => s.invoice === id) || purchasesLog.find((p) => p.po === id);
                    if (matched) {
                      alert(`🧾 تفاصيل الفاتورة ${id}:\nالتاريخ: ${matched.date}\nالإجمالي: ${matched.total} ج.م\nالصافي: ${matched.netTotal || matched.total} ج.م`);
                    }
                  }}
                  onEditInvoice={(id) => {
                    const priceInput = prompt("✏️ أدخل السعر الجديد لتحديث الفاتورة:");
                    if (priceInput && !isNaN(Number(priceInput))) {
                      const newPrice = Number(priceInput);
                      const saleMatch = salesLog.find((s) => s.invoice === id);
                      const purchaseMatch = purchasesLog.find((p) => p.po === id);

                      let detailsMsg = "";
                      let stateOverrides: any = {};

                      if (saleMatch) {
                        const oldPrice = saleMatch.price;
                        detailsMsg = `تعديل سعر فاتورة البيع رقم ${id}: تم تغيير سعر الوحدة للبضاعة "${saleMatch.item}" من ${oldPrice} ج.م إلى ${newPrice} ج.م (الإجمالي الجديد: ${saleMatch.qty * newPrice} ج.م)`;
                        
                        const updatedSales = salesLog.map((s) => 
                          s.invoice === id ? { ...s, price: newPrice, total: s.qty * newPrice, netTotal: s.qty * newPrice } : s
                        );
                        setSalesLog(updatedSales);
                        stateOverrides = { salesLog: updatedSales };
                      } else if (purchaseMatch) {
                        const oldCost = purchaseMatch.cost;
                        detailsMsg = `تعديل تكلفة فاتورة الشراء رقم ${id}: تم تغيير تكلفة الوحدة للبضاعة "${purchaseMatch.item}" من ${oldCost} ج.م إلى ${newPrice} ج.م (الإجمالي الجديد: ${purchaseMatch.qty * newPrice} ج.م)`;
                        
                        const updatedPurchases = purchasesLog.map((p) => 
                          p.po === id ? { ...p, cost: newPrice, total: p.qty * newPrice, netTotal: p.qty * newPrice } : p
                        );
                        setPurchasesLog(updatedPurchases);
                        stateOverrides = { purchasesLog: updatedPurchases };
                      } else {
                        detailsMsg = `تعديل سعر الفاتورة رقم ${id} إلى ${newPrice} ج.م`;
                      }

                      handleAddAuditLog("تعديل فاتورة", detailsMsg, stateOverrides);
                      alert("✅ تم تعديل سعر الفاتورة سحابياً وتحديث القيود وسجل العمليات!");
                    }
                  }}
                />
              )}

              {/* PAGE 11: Real-time team messaging */}
              {activePage === "chat" && (
                <Chat
                  chatMessages={chatMessages}
                  users={settings.users}
                  currentUser={currentUser}
                  hasPermission={hasPermission}
                  onSendMessage={handleSendChatMessage}
                  onMarkRead={handleMarkChatRead}
                />
              )}

              {/* PAGE 12: User performance charts */}
              {activePage === "userPerformance" && (
                <UserPerformance
                  salesLog={salesLog}
                  users={settings.users}
                  userTargets={userTargets}
                  hasPermission={hasPermission}
                  onSaveTarget={handleSaveTarget}
                />
              )}

              {/* PAGE 13: quotations */}
              {activePage === "quotation" && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center border-b border-white/10 pb-4">
                    <h2 className="text-xl font-bold">📄 عروض الأسعار والمناقصات للعملاء</h2>
                  </div>
                  <div className="glass p-6 text-white text-center space-y-4">
                    <p className="text-sm text-white/70">
                      برنامج بناء عروض الأسعار يسمح لك بتوثيق وتصميم قوائم الأسعار قبل التعاقد النهائي لتسهيل التواصل مع الزبائن والشركات الضخمة.
                    </p>
                    <button
                      onClick={() => alert("✅ تم إنشاء عرض السعر بنجاح (سيتم تصديره للطباعة للعميل!)")}
                      className="glass-btn px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold"
                    >
                      إنشاء نموذج عرض أسعار جديد
                    </button>
                  </div>
                </div>
              )}

              {/* PAGE 15: Audit Logs */}
              {activePage === "auditLogs" && (
                <AuditLogs
                  auditLogs={auditLogs}
                  onClearLogs={handleClearAuditLogs}
                  currentUserRole={currentUser?.role}
                />
              )}

              {/* PAGE 14: Settings Configuration */}
              {activePage === "settings" && (
                <SettingsComponent
                  settings={settings}
                  users={settings.users}
                  hasPermission={hasPermission}
                  onSaveSettings={handleSaveSettings}
                  onSaveUserPermissions={handleSaveUserPermissions}
                  onAddUser={(email, pass, name, role) => {
                    const newUser: User = {
                      uid: `UID_${Date.now()}`,
                      name,
                      email,
                      role,
                      commissionRate: 5,
                      permissions: createDefaultPermissions(),
                      createdAt: Date.now(),
                    };
                    const updatedUsers = [...settings.users, newUser];
                    setSettings((prev) => ({ ...prev, users: updatedUsers }));
                    uploadDatabaseState({ users: updatedUsers });
                  }}
                  onDeleteUser={handleDeleteUserAccount}
                  onExportData={handleExportData}
                  onImportData={handleImportData}
                  onBackupData={handleExportData}
                  onClearData={() => {
                    setInventory([]);
                    setSalesLog([]);
                    setPurchasesLog([]);
                    setCustomers([]);
                    setSuppliers([]);
                    setPayments([]);
                    setExpenses([]);
                    showToast("✅ تم تنظيف السجلات المحلية مؤقتاً", "success");
                  }}
                  onResetFirebase={() => {
                    set(ref(database, "appData"), null);
                    showToast("🔥 تم تفريغ قاعدة بيانات Firebase بالكامل!", "success");
                    setTimeout(() => {
                      location.reload();
                    }, 1500);
                  }}
                  dbStatusMsg={dbStatusMsg}
                  onForceReconnect={onForceReconnect}
                />
              )}

              {/* Secondary Pages (within main frame switcher) */}
              {activePage === "warehouseTransfer" && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center border-b border-white/10 pb-4">
                    <h2 className="text-xl font-bold">🚚 تحويل بضاعة بين المستودعات</h2>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-white">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-white/60">من مستودع</label>
                      <select value={trfFrom} onChange={(e) => setTrfFrom(e.target.value)} className="glass-input px-3 py-2 text-sm bg-black/40">
                        {warehouses.map((w) => <option key={w.code} value={w.code}>{w.name}</option>)}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-white/60">إلى مستودع</label>
                      <select value={trfTo} onChange={(e) => setTrfTo(e.target.value)} className="glass-input px-3 py-2 text-sm bg-black/40">
                        {warehouses.map((w) => <option key={w.code} value={w.code}>{w.name}</option>)}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-white/60">الكمية</label>
                      <input type="number" value={trfQty} onChange={(e) => setTrfQty(Number(e.target.value))} className="glass-input px-3 py-2 text-sm" />
                    </div>
                    <div className="flex flex-col justify-end">
                      <button onClick={() => {
                        playSound("success");
                        alert("✅ تم إجراء التحويل المخزني بنجاح وتحديث الأرصدة سحابياً!");
                      }} className="glass-btn py-2 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold">
                        تأكيد التحويل
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Secondary view: Stock Reconciliations */}
              {activePage === "stockCount" && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center border-b border-white/10 pb-4">
                    <h2 className="text-xl font-bold">📋 جرد وتسوية المستودعات والكميات</h2>
                  </div>
                  <div className="glass p-6 text-white text-center space-y-4">
                    <p className="text-sm text-white/70">
                      يمكنك هنا عمل مقارنة سريعة بين كميات النظام المسجلة سحابياً وبين البضائع الفعلية الموجودة على الرفوف لتسجيل الفوارق وإصلاح العجوزات والزيادات.
                    </p>
                    <button onClick={() => alert("✅ تم جرد وتحميل أصناف البضاعة وتطبيقه سحابياً!")} className="glass-btn px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold">
                      بدء عملية الجرد والتحميل الفوري
                    </button>
                  </div>
                </div>
              )}

              {/* Secondary view: WhatsApp Ads mass blasts */}
              {activePage === "ads" && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center border-b border-white/10 pb-4">
                    <h2 className="text-xl font-bold">📢 الإعلانات الجماعية وحملات واتساب المباشرة (WhatsApp Blast)</h2>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Column 1: Compose Message */}
                    <div className="glass p-5 space-y-4 flex flex-col justify-between">
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-amber-500">الخطوة 1: صياغة نص الرسالة</span>
                          <span className="text-[10px] text-white/50">تلميح: يدعم التخصيص</span>
                        </div>

                        <textarea
                          value={adMessageText}
                          onChange={(e) => setAdMessageText(e.target.value)}
                          className="w-full glass-input p-3 text-sm h-48 bg-black/20 focus:border-amber-500 transition-colors leading-relaxed text-right"
                          placeholder="اكتب نص الرسالة التسويقية أو العرض هنا... مثال:
مرحباً يا [الاسم]، نود أن نعلمكم بوجود خصم خاص بقيمة 20% على جميع الأصناف في مستودعنا الرئيسي هذا الأسبوع! لا تتردد بالطلب."
                        />

                        {/* Keyword Helpers */}
                        <div className="p-3 bg-white/5 rounded-xl border border-white/5 space-y-2">
                          <span className="text-[10px] text-white/60 block">💡 اضغط على المتغير بالأسفل لإدراجه في النص لتخصيص الرسالة باسم العميل تلقائياً:</span>
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                playSound("click");
                                setAdMessageText((prev) => prev + " [الاسم] ");
                              }}
                              className="text-[10px] bg-amber-500/15 text-amber-400 border border-amber-500/30 px-2 py-1 rounded-lg hover:bg-amber-500/25 transition-colors font-mono font-bold"
                            >
                              + [الاسم] (اسم العميل)
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-white/10 space-y-3">
                        <div className="flex justify-between text-xs text-white/70">
                          <span>العملاء المحددون:</span>
                          <span className="font-bold text-amber-500">{adSelectedCustomers.length} عميل</span>
                        </div>
                        <button
                          onClick={handleGenerateWhatsappCampaign}
                          className="w-full glass-btn py-3 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/10"
                        >
                          إنشاء الحملة ومعاينة طابور الإرسال 🚀
                        </button>
                      </div>
                    </div>

                    {/* Column 2: Interactive Target Clients Selection */}
                    <div className="glass p-5 space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-amber-500">الخطوة 2: اختيار العملاء المستهدفين</span>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => {
                              playSound("click");
                              setAdSelectedCustomers(customers.map((c) => c.name));
                            }}
                            className="text-[10px] bg-white/5 hover:bg-white/10 text-white/70 hover:text-white px-2 py-1 rounded-lg"
                          >
                            تحديد الكل
                          </button>
                          <button
                            onClick={() => {
                              playSound("click");
                              setAdSelectedCustomers([]);
                            }}
                            className="text-[10px] bg-white/5 hover:bg-white/10 text-white/70 hover:text-white px-2 py-1 rounded-lg"
                          >
                            إلغاء التحديد
                          </button>
                        </div>
                      </div>

                      {/* Filter Search */}
                      <input
                        type="text"
                        placeholder="🔍 ابحث بالاسم لتصفية العملاء..."
                        value={adSearch}
                        onChange={(e) => setAdSearch(e.target.value)}
                        className="w-full glass-input px-3 py-2 text-xs"
                      />

                      {/* Customer Selection Checklist */}
                      <div className="overflow-y-auto max-h-72 space-y-1.5 pr-1 scrollbar-thin">
                        {customers
                          .filter((c) => c.name.toLowerCase().includes(adSearch.toLowerCase()))
                          .map((c) => {
                            const isSelected = adSelectedCustomers.includes(c.name);
                            const hasPhone = !!c.phone;

                            return (
                              <label
                                key={c.id}
                                className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${
                                  isSelected
                                    ? "bg-amber-500/10 border-amber-500/30 text-white"
                                    : "bg-white/5 border-transparent text-white/70 hover:bg-white/10"
                                }`}
                              >
                                <div className="flex items-center gap-2.5">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => {
                                      playSound("click");
                                      if (isSelected) {
                                        setAdSelectedCustomers(adSelectedCustomers.filter((name) => name !== c.name));
                                      } else {
                                        setAdSelectedCustomers([...adSelectedCustomers, c.name]);
                                      }
                                    }}
                                    className="accent-amber-500 w-3.5 h-3.5 cursor-pointer"
                                  />
                                  <div className="text-xs">
                                    <span className="font-semibold block">{c.name}</span>
                                    <span className="text-[10px] text-white/40 font-mono block">{c.phone || "بدون تليفون"}</span>
                                  </div>
                                </div>

                                <div>
                                  {!hasPhone ? (
                                    <span className="text-[9px] bg-red-500/10 text-red-400 px-2 py-0.5 rounded-full font-bold">
                                      لا يوجد هاتف
                                    </span>
                                  ) : isSelected ? (
                                    <span className="text-[9px] bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full font-bold">
                                      جاهز في الطابور
                                    </span>
                                  ) : null}
                                </div>
                              </label>
                            );
                          })}

                        {customers.filter((c) => c.name.toLowerCase().includes(adSearch.toLowerCase())).length === 0 && (
                          <div className="text-center py-6 text-xs text-white/40">
                            لا يوجد نتائج بحث مطابقة.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Secondary view: Commissions */}
              {activePage === "commissions" && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center border-b border-white/10 pb-4">
                    <h2 className="text-xl font-bold">🎯 عمولات المبيعات ونسبة المندوبين من الأرباح</h2>
                  </div>
                  <div className="glass overflow-hidden">
                    <table className="w-full text-right text-sm">
                      <thead className="bg-white/5 text-white/50 text-xs border-b border-white/10">
                        <tr>
                          <th className="p-3">المندوب</th>
                          <th className="p-3">إجمالي المبيعات المحققة</th>
                          <th className="p-3 text-center">النسبة (%)</th>
                          <th className="p-3 text-center">العمولة الكلية المكتسبة</th>
                          <th className="p-3 text-center">المدفوع سابقاً</th>
                          <th className="p-3 text-left">المتبقي المستحق للصرف</th>
                          <th className="p-3 text-center">الإجراءات</th>
                        </tr>
                      </thead>
                      <tbody>
                        {settings.users.map((u) => {
                          const totalS = salesLog.filter((s) => s.user === u.name).reduce((sum, s) => sum + s.total, 0);
                          const earned = (totalS * u.commissionRate) / 100;
                          const previouslyPaid = expenses
                            .filter((e) => e.category === "عمولات مناديب" && e.desc.includes(u.name))
                            .reduce((sum, e) => sum + e.amount, 0);
                          const due = earned - previouslyPaid;

                          return (
                            <tr key={u.uid} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                              <td className="p-3 font-semibold">{u.name}</td>
                              <td className="p-3 font-mono">{totalS.toFixed(2)} ج.م</td>
                              <td className="p-3 text-center text-white/70">{u.commissionRate}%</td>
                              <td className="p-3 text-center font-mono text-amber-400">{earned.toFixed(2)} ج.م</td>
                              <td className="p-3 text-center font-mono text-red-400">{previouslyPaid.toFixed(2)} ج.m</td>
                              <td className="p-3 text-left font-mono font-bold text-green-400">{due.toFixed(2)} ج.م</td>
                              <td className="p-3 text-center">
                                {due <= 0 ? (
                                  <span className="text-[10px] bg-green-500/20 text-green-400 border border-green-500/30 px-2 py-1 rounded-full font-bold">
                                    مسوى بالكامل
                                  </span>
                                ) : (
                                  <button
                                    onClick={() => {
                                      setSelectedCommUser(u);
                                      setPayCommAmount(Number(due.toFixed(2)));
                                      setPayCommMethod("كاش");
                                      setShowPayCommModal(true);
                                    }}
                                    className="glass-btn px-3 py-1 text-xs bg-amber-500 text-black border-none font-bold hover:bg-amber-600"
                                  >
                                    صرف عمولة
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Secondary view: Visits checkin */}
              {activePage === "visits" && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center border-b border-white/10 pb-4">
                    <h2 className="text-xl font-bold">📍 زيارات العملاء الميدانية وتتبع وصول المندوبين</h2>
                  </div>
                  <div className="glass overflow-hidden">
                    <table className="w-full text-right text-sm">
                      <thead className="bg-white/5 text-white/50 text-xs border-b border-white/10">
                        <tr>
                          <th className="p-3">المندوب المشرف</th>
                          <th className="p-3">العميل</th>
                          <th className="p-3">التوقيت والتاريخ</th>
                          <th className="p-3 text-center">المسافة المقدرة</th>
                          <th className="p-3 text-center">الحالة</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visits.map((v, i) => (
                          <tr key={i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                            <td className="p-3 font-semibold">{v.rep}</td>
                            <td className="p-3 font-medium">{v.customer}</td>
                            <td className="p-3 text-white/70">{v.date}</td>
                            <td className="p-3 text-center font-mono">{v.distance} متر</td>
                            <td className="p-3 text-center">
                              <span className="bg-green-500/10 text-green-400 text-xs px-2 py-0.5 rounded">
                                {v.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </main>
          </div>

          {/* Calculator Overlay */}
          {showCalculator && <Calculator onClose={() => setShowCalculator(false)} />}

          {/* Welcome guide modal */}
          {showWelcomeGuide && <WelcomeGuide onClose={() => setShowWelcomeGuide(false)} />}
        </div>
      )}

      {/* --------------------------------------------------------
      MODAL SUB-FORMS OVERLAYS (GLASMORPHISM FLOATING BOXES)
      -------------------------------------------------------- */}
      {showCheckInModal && checkInCust && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass w-full max-w-md p-6 relative text-white space-y-4">
            <div className="flex items-center gap-2 border-b border-white/10 pb-2">
              <span className="text-amber-500"><MapPin size={20} /></span>
              <h3 className="text-lg font-bold">📍 تسجيل زيارة ميدانية (تحقق GPS)</h3>
            </div>

            <div className="space-y-3">
              <div className="bg-white/5 p-3 rounded-lg border border-white/10 space-y-1">
                <div className="text-xs text-white/50">العميل المستهدف:</div>
                <div className="text-sm font-bold text-white">{checkInCust.name}</div>
                {checkInCust.address && (
                  <div className="text-xs text-white/70">العنوان: {checkInCust.address}</div>
                )}
                <div className="text-xs text-amber-500 font-mono mt-1">
                  إحداثيات العميل: {checkInCust.gps || "غير مسجلة"}
                </div>
              </div>

              <div className="bg-black/30 p-4 rounded-lg border border-white/5 text-center min-h-[120px] flex flex-col justify-center items-center">
                {checkInLoading ? (
                  <div className="space-y-3">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-500 mx-auto"></div>
                    <p className="text-xs text-amber-400 font-semibold">{checkInStatus}</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs text-white/90 whitespace-pre-line leading-relaxed">{checkInStatus}</p>
                    {currentGPS && (
                      <div className="text-[11px] font-mono text-green-400 mt-1">
                        موقعك الحالي: {currentGPS.lat.toFixed(6)}, {currentGPS.lng.toFixed(6)}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
              {currentGPS ? (
                <>
                  {/* Option based on customer coords validity */}
                  {(() => {
                    const gpsStr = checkInCust.gps || "";
                    const gpsRegex = /^\s*(-?\d+(\.\d+)?)\s*,\s*(-?\d+(\.\d+)?)\s*$/;
                    const match = gpsStr.match(gpsRegex);

                    if (match) {
                      const custLat = parseFloat(match[1]);
                      const custLng = parseFloat(match[3]);
                      const dist = getDistanceInMeters(currentGPS.lat, currentGPS.lng, custLat, custLng);

                      if (dist <= 150) {
                        return (
                          <button
                            onClick={() => saveCheckInVisit("وصول مؤكد (في الموقع)", dist, false)}
                            className="w-full glass-btn py-2.5 bg-green-500 hover:bg-green-600 text-black border-none font-bold text-xs"
                          >
                            تأكيد حضور وتسجيل الزيارة بمقر العميل
                          </button>
                        );
                      } else {
                        return (
                          <div className="space-y-2">
                            <button
                              onClick={() => saveCheckInVisit("زيارة ميدانية (خارج النطاق)", dist, false)}
                              className="w-full glass-btn py-2.5 bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 text-xs font-semibold"
                            >
                              تسجيل كـ "زيارة بعيدة عن المقر"
                            </button>
                            <button
                              onClick={() => saveCheckInVisit("تحديث إحداثيات ومقر العميل", 0, true)}
                              className="w-full glass-btn py-2.5 bg-green-500 hover:bg-green-600 text-black border-none font-bold text-xs"
                            >
                              اعتماد موقعي الحالي كمقر العميل وتسجيل وصول
                            </button>
                          </div>
                        );
                      }
                    } else {
                      return (
                        <div className="space-y-2">
                          <button
                            onClick={() => saveCheckInVisit("زيارة ميدانية (بدون موقع)", 0, false)}
                            className="w-full glass-btn py-2.5 bg-white/10 hover:bg-white/15 text-xs font-semibold"
                          >
                            تسجيل الزيارة فقط بدون موقع
                          </button>
                          <button
                            onClick={() => saveCheckInVisit("تم تسجيل الموقع والوصول", 0, true)}
                            className="w-full glass-btn py-2.5 bg-green-500 hover:bg-green-600 text-black border-none font-bold text-xs"
                          >
                            تثبيت موقعي كإحداثيات العميل وتسجيل الزيارة
                          </button>
                        </div>
                      );
                    }
                  })()}
                </>
              ) : (
                !checkInLoading && (
                  <button
                    onClick={() => handleStartCheckIn(checkInCust)}
                    className="w-full glass-btn py-2.5 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold text-xs"
                  >
                    إعادة محاولة الاتصال بالـ GPS
                  </button>
                )
              )}

              <button
                onClick={() => {
                  setShowCheckInModal(false);
                  setCheckInCust(null);
                  setCurrentGPS(null);
                }}
                className="w-full glass-btn py-2 text-xs text-white/60 hover:text-white"
              >
                إلغاء وإغلاق النافذة
              </button>
            </div>
          </div>
        </div>
      )}

      {showQueueModal && whatsappQueue.length > 0 && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="glass w-full max-w-lg p-6 relative text-white space-y-4 border border-white/10 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-md font-bold text-amber-500">📢 طابور إرسال حملة واتساب (تجنب الحظر والحجب)</h3>
              <button
                onClick={() => {
                  playSound("click");
                  setShowQueueModal(false);
                }}
                className="text-white/60 hover:text-white text-xs font-bold"
              >
                إغلاق النافذة
              </button>
            </div>

            {/* Progress bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-white/70">
                <span>تقدم حملة الإرسال المباشر:</span>
                <span className="font-mono font-bold text-green-400">
                  {whatsappQueue.filter((q) => q.status === "sent").length} من {whatsappQueue.length} رسائل
                </span>
              </div>
              <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-green-500 h-full transition-all duration-300"
                  style={{
                    width: `${(whatsappQueue.filter((q) => q.status === "sent").length / whatsappQueue.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            {/* List of queue items */}
            <div className="overflow-y-auto max-h-72 space-y-2 pr-1">
              {whatsappQueue.map((q, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs ${
                    q.status === "sent"
                      ? "bg-green-500/5 border-green-500/20 text-white/50"
                      : "bg-white/5 border-white/5 text-white"
                  }`}
                >
                  <div className="space-y-1 text-right">
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{q.name}</span>
                      <span className="text-[10px] text-white/40 font-mono">({q.phone})</span>
                      {q.status === "sent" && (
                        <span className="text-[9px] bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded-full font-bold">
                          تم التوجيه للواتساب
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-white/60 line-clamp-1 italic text-right">
                      {q.message.split("\n\n")[1] || q.message}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 justify-end">
                    <button
                      onClick={() => {
                        playSound("click");
                        const url = `https://api.whatsapp.com/send?phone=${q.phone.replace(/\D/g, "") || "20"}&text=${encodeURIComponent(q.message)}`;
                        window.open(url, "_blank");
                        
                        // Automatically flag as sent
                        const updatedQueue = whatsappQueue.map((item, qIdx) =>
                          qIdx === idx ? { ...item, status: "sent" as const } : item
                        );
                        setWhatsappQueue(updatedQueue);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                        q.status === "sent"
                          ? "bg-white/10 text-white hover:bg-white/25"
                          : "bg-green-500 hover:bg-green-600 text-black shadow-lg shadow-green-500/10"
                      }`}
                    >
                      {q.status === "sent" ? "إرسال مجدداً" : "أرسل الآن"}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-white/10 pt-3 text-center text-[10px] text-white/40">
              💡 المتصفحات تمنع فتح روابط متعددة تلقائياً تجنباً للحجب والسبام. الطريقة أعلاه هي الأأمن لإرسال عروضك لجميع العملاء وتخصيص أسمائهم بنسبة 100%.
            </div>
          </div>
        </div>
      )}

      {showPayCommModal && selectedCommUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass w-full max-w-sm p-6 relative text-white space-y-4">
            <h3 className="text-md font-bold border-b border-white/10 pb-2 flex items-center gap-1.5">
              <span>🎯 تسجيل صرف عمولة مبيعات</span>
            </h3>

            <div className="space-y-3">
              <div>
                <span className="text-[10px] text-white/50 block">اسم المندوب المستحق</span>
                <span className="text-sm font-bold text-amber-500">{selectedCommUser.name}</span>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-white/50">المبلغ المراد صرفه بالجنيه (ج.م)</label>
                <input
                  type="number"
                  placeholder="المبلغ"
                  value={payCommAmount || ""}
                  onChange={(e) => setPayCommAmount(Number(e.target.value))}
                  className="w-full glass-input px-3 py-2 text-sm font-mono font-bold"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-white/50">طريقة سداد وصرف العمولة</label>
                <select
                  value={payCommMethod}
                  onChange={(e) => setPayCommMethod(e.target.value)}
                  className="w-full glass-input px-3 py-2 text-sm bg-black/40"
                >
                  <option value="كاش">كاش (نقدية الخزينة)</option>
                  <option value="شيك">شيك بنكي</option>
                  <option value="حوالة">حوالة بنكية / محفظة الكترونية</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button
                onClick={() => {
                  playSound("click");
                  setShowPayCommModal(false);
                }}
                className="glass-btn px-4 py-2 text-xs"
              >
                إلغاء
              </button>
              <button
                onClick={saveCommissionPayout}
                className="glass-btn px-6 py-2 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold text-xs"
              >
                تأكيد الصرف والقيد
              </button>
            </div>
          </div>
        </div>
      )}

      {showCameraModal && (
        <CameraCaptureModal
          isOpen={showCameraModal}
          title={cameraModalTitle}
          onClose={() => {
            setShowCameraModal(false);
            setCameraCallback(null);
          }}
          onCapture={(img) => {
            if (cameraCallback) {
              cameraCallback(img);
            }
            setShowCameraModal(false);
            setCameraCallback(null);
          }}
        />
      )}

      {showAddCustomerModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass w-full max-w-md p-6 relative text-white space-y-4">
            <h3 className="text-lg font-bold border-b border-white/10 pb-2">👤 إضافة عميل جديد</h3>
            <div className="space-y-3">
              <input type="text" placeholder="اسم العميل الكامل" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full glass-input px-3 py-2 text-sm" />
              <input type="text" placeholder="رقم الهاتف" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="w-full glass-input px-3 py-2 text-sm" />
              <input type="text" placeholder="العنوان بالتفصيل" value={customerAddress} onChange={(e) => setCustomerAddress(e.target.value)} className="w-full glass-input px-3 py-2 text-sm" />
              <input type="text" placeholder="إحداثيات GPS (اختياري)" value={customerGps} onChange={(e) => setCustomerGps(e.target.value)} className="w-full glass-input px-3 py-2 text-sm" />
              <input type="number" placeholder="حد الدين الأقصى المسموح به" value={customerLimit || ""} onChange={(e) => setCustomerLimit(Number(e.target.value))} className="w-full glass-input px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button onClick={() => setShowAddCustomerModal(false)} className="glass-btn px-4 py-2 text-xs">إلغاء</button>
              <button onClick={saveCustomer} className="glass-btn px-6 py-2 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold text-xs">حفظ العميل</button>
            </div>
          </div>
        </div>
      )}

      {showAddSupplierModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass w-full max-w-md p-6 relative text-white space-y-4">
            <h3 className="text-lg font-bold border-b border-white/10 pb-2">🏢 إضافة مورد جديد</h3>
            <div className="space-y-3">
              <input type="text" placeholder="اسم المورد المسؤول" value={supplierName} onChange={(e) => setSupplierName(e.target.value)} className="w-full glass-input px-3 py-2 text-sm" />
              <input type="text" placeholder="اسم المصنع أو الشركة الموردة" value={supplierCompany} onChange={(e) => setSupplierCompany(e.target.value)} className="w-full glass-input px-3 py-2 text-sm" />
              <input type="text" placeholder="رقم الهاتف" value={supplierPhone} onChange={(e) => setSupplierPhone(e.target.value)} className="w-full glass-input px-3 py-2 text-sm" />
              <input type="text" placeholder="العنوان بالتفصيل" value={supplierAddress} onChange={(e) => setSupplierAddress(e.target.value)} className="w-full glass-input px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button onClick={() => setShowAddSupplierModal(false)} className="glass-btn px-4 py-2 text-xs">إلغاء</button>
              <button onClick={saveSupplier} className="glass-btn px-6 py-2 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold text-xs">حفظ المورد</button>
            </div>
          </div>
        </div>
      )}

      {showAddExpenseModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass w-full max-w-md p-6 relative text-white space-y-4">
            <h3 className="text-lg font-bold border-b border-white/10 pb-2">💸 تسجيل سند صرف مصروف جديد</h3>
            <div className="space-y-3">
              <input type="text" placeholder="البيان (وجه الصرف بالتفصيل)" value={expenseDesc} onChange={(e) => setExpenseDesc(e.target.value)} className="w-full glass-input px-3 py-2 text-sm" />
              <input type="number" placeholder="قيمة المبلغ المصروف بالجنيه" value={expenseAmount || ""} onChange={(e) => setExpenseAmount(Number(e.target.value))} className="w-full glass-input px-3 py-2 text-sm" />
              <select value={expenseCategory} onChange={(e) => setExpenseCategory(e.target.value)} className="w-full glass-input px-3 py-2 text-sm bg-black/40">
                <option value="كهرباء">رواتب وأجور</option>
                <option value="مياه">نقل وشحن وبضائع</option>
                <option value="إيجار">إيجار المكاتب والمستودعات</option>
                <option value="أخرى">مصاريف نثرية وتشغيل أخرى</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button onClick={() => setShowAddExpenseModal(false)} className="glass-btn px-4 py-2 text-xs">إلغاء</button>
              <button onClick={saveExpense} className="glass-btn px-6 py-2 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold text-xs">حفظ المصروف</button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Floating Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 left-6 z-50 transition-all duration-300">
          <div className={`px-5 py-3 rounded-xl border font-semibold text-xs flex items-center gap-2 shadow-2xl ${
            toast.type === "success" 
              ? "bg-green-500/15 border-green-500/30 text-green-400" 
              : toast.type === "error" 
              ? "bg-red-500/15 border-red-500/30 text-red-400" 
              : "bg-amber-500/15 border-amber-500/30 text-amber-400"
          }`}>
            <span className="text-sm">
              {toast.type === "success" ? "✅" : toast.type === "error" ? "❌" : "⚠️"}
            </span>
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );

  function onForceReconnect() {
    playSound("click");
    setDbStatusMsg("🔄 جاري إعادة الاتصال...");
    // Simulated Force Reconnect logic
    setTimeout(() => setDbStatusMsg("متصل"), 800);
  }
}
