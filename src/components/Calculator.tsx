import React, { useState } from "react";
import { playSound } from "../utils/audio";
import { X, Delete } from "lucide-react";

interface CalculatorProps {
  onClose: () => void;
}

export default function Calculator({ onClose }: CalculatorProps) {
  const [expr, setExpr] = useState("");

  const playClick = () => playSound("click");

  const handleDigit = (digit: string) => {
    playClick();
    setExpr((prev) => prev + digit);
  };

  const handleOperator = (op: string) => {
    playClick();
    if (expr && !"+-*/".includes(expr.slice(-1))) {
      setExpr((prev) => prev + op);
    }
  };

  const handleClear = () => {
    playClick();
    setExpr("");
  };

  const handleBack = () => {
    playClick();
    setExpr((prev) => prev.slice(0, -1));
  };

  const handleSign = () => {
    playClick();
    if (expr.startsWith("-")) {
      setExpr((prev) => prev.slice(1));
    } else {
      setExpr((prev) => "-" + prev);
    }
  };

  const handlePercent = () => {
    playClick();
    try {
      const val = parseFloat(expr) / 100;
      setExpr(String(val));
    } catch (e) {
      // ignore
    }
  };

  const handleEquals = () => {
    playClick();
    try {
      // safe eval using standard math
      // eslint-disable-next-line no-new-func
      const result = new Function(`"use strict"; return (${expr})`)();
      setExpr(String(result));
      playSound("success");
    } catch (e) {
      playSound("error");
      setExpr("Error");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="glass w-full max-w-sm p-6 relative">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            🧮 آلة حاسبة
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

        {/* Display */}
        <div className="bg-black/40 border border-white/10 rounded-lg p-4 mb-4 text-right text-2xl font-mono text-white min-h-[60px] break-all overflow-x-auto select-all">
          {expr || "0"}
        </div>

        {/* Grid */}
        <div className="grid grid-cols-4 gap-2 text-white">
          <button
            onClick={handleClear}
            className="p-4 bg-red-500/20 hover:bg-red-500/30 text-red-400 font-bold rounded-lg transition-all"
          >
            C
          </button>
          <button
            onClick={handleBack}
            className="p-4 bg-white/5 hover:bg-white/10 rounded-lg flex items-center justify-center transition-all"
          >
            <Delete size={18} />
          </button>
          <button
            onClick={handlePercent}
            className="p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-all font-bold"
          >
            %
          </button>
          <button
            onClick={() => handleOperator("/")}
            className="p-4 bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 rounded-lg transition-all font-bold text-xl"
          >
            ÷
          </button>

          <button
            onClick={() => handleDigit("7")}
            className="p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-all text-lg font-semibold"
          >
            7
          </button>
          <button
            onClick={() => handleDigit("8")}
            className="p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-all text-lg font-semibold"
          >
            8
          </button>
          <button
            onClick={() => handleDigit("9")}
            className="p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-all text-lg font-semibold"
          >
            9
          </button>
          <button
            onClick={() => handleOperator("*")}
            className="p-4 bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 rounded-lg transition-all font-bold text-xl"
          >
            ×
          </button>

          <button
            onClick={() => handleDigit("4")}
            className="p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-all text-lg font-semibold"
          >
            4
          </button>
          <button
            onClick={() => handleDigit("5")}
            className="p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-all text-lg font-semibold"
          >
            5
          </button>
          <button
            onClick={() => handleDigit("6")}
            className="p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-all text-lg font-semibold"
          >
            6
          </button>
          <button
            onClick={() => handleOperator("-")}
            className="p-4 bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 rounded-lg transition-all font-bold text-xl"
          >
            −
          </button>

          <button
            onClick={() => handleDigit("1")}
            className="p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-all text-lg font-semibold"
          >
            1
          </button>
          <button
            onClick={() => handleDigit("2")}
            className="p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-all text-lg font-semibold"
          >
            2
          </button>
          <button
            onClick={() => handleDigit("3")}
            className="p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-all text-lg font-semibold"
          >
            3
          </button>
          <button
            onClick={() => handleOperator("+")}
            className="p-4 bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 rounded-lg transition-all font-bold text-xl"
          >
            +
          </button>

          <button
            onClick={() => handleDigit("0")}
            className="p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-all text-lg font-semibold col-span-1"
          >
            0
          </button>
          <button
            onClick={() => handleDigit(".")}
            className="p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-all text-lg font-bold"
          >
            .
          </button>
          <button
            onClick={handleSign}
            className="p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-all font-bold"
          >
            ±
          </button>
          <button
            onClick={handleEquals}
            className="p-4 bg-amber-500 hover:bg-amber-600 rounded-lg transition-all font-bold text-xl text-black"
          >
            =
          </button>
        </div>
      </div>
    </div>
  );
}
