import React, { useState, useEffect } from "react";
import { User, SystemSettings } from "../types";
import { playSound } from "../utils/audio";
import { LogOut, Calculator, Wifi, WifiOff } from "lucide-react";

interface HeaderProps {
  currentUser: User | null;
  settings: SystemSettings;
  dbStatusMsg: string;
  onLogout: () => void;
  onOpenCalculator: () => void;
}

export default function Header({
  currentUser,
  settings,
  dbStatusMsg,
  onLogout,
  onOpenCalculator,
}: HeaderProps) {
  const [time, setTime] = useState("");

  useEffect(() => {
    const updateTime = () => {
      setTime(new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleLogoutClick = () => {
    playSound("click");
    onLogout();
  };

  const isOnline = dbStatusMsg === "متصل" || dbStatusMsg === "متزامن";

  return (
    <header className="glass flex justify-between items-center px-6 py-3 border-b border-white/10 text-white select-none gap-4">
      <div className="flex flex-col text-right">
        <span className="text-white/40 text-[10px] uppercase tracking-wider">لوحة عمليات الشركة</span>
        <span className="text-sm font-bold text-amber-500">{settings.companyName}</span>
      </div>

      <div className="flex items-center gap-4">
        {/* Real-time Clock */}
        <div className="font-mono text-xs text-white/70 bg-white/5 border border-white/10 rounded-lg px-3 py-1 text-center hidden md:block">
          {time}
        </div>

        {/* DB Status */}
        <div className="flex items-center gap-1.5 text-xs text-white/70 bg-white/5 border border-white/10 rounded-lg px-3 py-1">
          {isOnline ? (
            <Wifi size={14} className="text-green-400" />
          ) : (
            <WifiOff size={14} className="text-red-400" />
          )}
          <span className="text-[10px] font-semibold">{dbStatusMsg}</span>
        </div>

        {/* Calculator Button */}
        <button
          onClick={onOpenCalculator}
          className="p-1.5 bg-white/5 border border-white/10 hover:bg-white/10 text-amber-500 rounded-lg transition-all"
          title="افتح الآلة الحاسبة"
        >
          <Calculator size={16} />
        </button>

        {/* Logout */}
        <button
          onClick={handleLogoutClick}
          className="flex items-center gap-1.5 bg-red-500 hover:bg-red-600 text-black border-none px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all"
        >
          <LogOut size={12} />
          خروج
        </button>
      </div>
    </header>
  );
}
