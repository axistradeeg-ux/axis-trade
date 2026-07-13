import React from "react";
import { playSound } from "../utils/audio";
import { X, Award } from "lucide-react";

interface WelcomeGuideProps {
  onClose: () => void;
}

export default function WelcomeGuide({ onClose }: WelcomeGuideProps) {
  const playClick = () => playSound("click");

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="glass w-full max-w-2xl p-6 relative max-h-[85vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4">
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            <Award className="text-amber-500 animate-pulse" />
            أهلاً بكم في نظام AXIS TRADE المطور
          </h3>
          <button
            onClick={() => {
              playClick();
              onClose();
            }}
            className="text-white/60 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="text-white/90 space-y-4 leading-relaxed text-sm text-right">
          <p className="font-bold text-amber-400">
            📌 هذا النظام متكامل لإدارة الشركات التجارية والاستيراد والتصدير (بيع، شراء، مخزون، حسابات، تواصل داخلي).
          </p>
          <hr className="border-white/10" />

          <div>
            <h4 className="font-bold text-white text-base">📊 لوحة التحكم</h4>
            <p className="text-white/70">
              تعرض ملخصاً سريعاً عن المبيعات، المشتريات، المصاريف، الأرباح، والأصناف المنخفضة المخزون بشكل فوري.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-white text-base">🛒 البيع والشراء</h4>
            <p className="text-white/70">
              إصدار فواتير بيع وتوريد مع دعم الدفع (كاش/آجل) واختيار العميل ونوع البيع (تجزئة/جملة) والمستودع، مع دعم طباعة الفواتير أو تصديرها كرسائل واتساب.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-white text-base">📦 المخزون المتعدد</h4>
            <p className="text-white/70">
              إدارة دقيقة للأصناف وتصنيفاتها، وربطها بالمستودعات المختلفة وتتبع مستويات الحد الأدنى لتنبيه المندوبين.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-white text-base">💬 الدردشة الفورية والملفات</h4>
            <p className="text-white/70">
              نظام محادثة جماعي وفردي متطور يشبه واتساب للتواصل السريع والآمن بين موظفي الشركة، مع إمكانية إرفاق الصور والمستندات.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-white text-base">📈 تحليلات الأداء والهدف</h4>
            <p className="text-white/70">
              تحليل متطور لمبيعات المندوبين وتقرير أرباحهم وعمولاتهم وتحديد الأهداف (Targets) الشهرية ومقارنة الإنجاز عبر رسوم بيانية تفاعلية.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-white text-base">⚙️ إعدادات الصلاحيات المتقدمة</h4>
            <p className="text-white/70">
              التحكم في أدوار المستخدمين وصلاحياتهم التفصيلية (قراءة، تعديل، حذف) مع إمكانية تفعيل الوضع الليلي وتخصيص هوية الشركة البصرية.
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-white/10 pt-4 flex justify-end">
          <button
            onClick={() => {
              playClick();
              onClose();
            }}
            className="px-6 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black font-bold rounded-lg transition-all"
          >
            بدء تصفح النظام
          </button>
        </div>
      </div>
    </div>
  );
}
