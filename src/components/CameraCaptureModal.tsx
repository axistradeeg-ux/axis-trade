import React, { useRef, useState, useEffect } from "react";
import { Camera, X, RefreshCw, AlertCircle, Sparkles, Image } from "lucide-react";
import { playSound } from "../utils/audio";

interface CameraCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (base64Img: string) => void;
  title?: string;
}

export default function CameraCaptureModal({
  isOpen,
  onClose,
  onCapture,
  title = "التقاط صورة عبر الكاميرا",
}: CameraCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("environment");
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize and start camera
  const startCamera = async () => {
    setIsLoading(true);
    setError(null);
    stopCamera();

    try {
      const constraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch((err) => {
          console.error("Video play failed:", err);
        });
      }

      // Check if multiple camera video inputs exist
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter((d) => d.kind === "videoinput");
      setHasMultipleCameras(videoDevices.length > 1);
      setIsLoading(false);
    } catch (err: any) {
      console.error("Camera access failed:", err);
      setIsLoading(false);
      
      // Provide clear guidance in Arabic
      let errorMsg = "تعذر تشغيل الكاميرا المباشرة. قد يكون بسبب رفض الصلاحيات أو أن الكاميرا مستخدمة في تطبيق آخر.";
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        errorMsg = "❌ تم رفض إذن الوصول إلى الكاميرا. يرجى تفعيل صلاحية الكاميرا لمتصفحك من إعدادات جهازك لتتمكن من تصوير السلع.";
      } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
        errorMsg = "❌ لم يتم العثور على أي كاميرا متصلة بجهازك.";
      }
      setError(errorMsg);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, facingMode]);

  const handleCapture = () => {
    if (!videoRef.current) return;

    try {
      playSound("success");
      const video = videoRef.current;
      const canvas = document.createElement("canvas");
      
      // Capture the exact video resolution for high quality!
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;

      const context = canvas.getContext("2d");
      if (context) {
        // Handle mirror effect if using front camera
        if (facingMode === "user") {
          context.translate(canvas.width, 0);
          context.scale(-1, 1);
        }
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Output high quality JPEG image
        const imgBase64 = canvas.toDataURL("image/jpeg", 0.9);
        onCapture(imgBase64);
        onClose();
      }
    } catch (err) {
      console.error("Failed to capture snapshot:", err);
      alert("⚠️ فشل التقاط الصورة من الكاميرا.");
    }
  };

  const handleToggleCamera = () => {
    playSound("click");
    setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
  };

  // Fallback image picker if camera fails
  const handleFallbackFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      if (ev.target?.result) {
        playSound("success");
        onCapture(ev.target.result as string);
        onClose();
      }
    };
    reader.readAsDataURL(file);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="glass w-full max-w-xl p-6 relative text-white space-y-4 border border-white/10 shadow-2xl">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-amber-500 animate-pulse"><Camera size={20} /></span>
            <h3 className="text-md font-bold">{title}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-white/10 rounded-lg text-white/60 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Viewfinder Area */}
        <div className="relative aspect-video rounded-xl overflow-hidden bg-black/60 border border-white/10 flex items-center justify-center">
          
          {isLoading && !error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 z-10">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-500"></div>
              <p className="text-xs text-amber-500/80 font-bold">جاري تشغيل عدسة الكاميرا بدقة عالية...</p>
            </div>
          )}

          {error ? (
            <div className="p-6 text-center space-y-4 max-w-sm">
              <AlertCircle size={36} className="text-red-400 mx-auto" />
              <p className="text-xs text-white/90 leading-relaxed whitespace-pre-line">{error}</p>
              
              {/* Fallback Option */}
              <div className="pt-2">
                <label className="glass-btn px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-black border-none font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer mx-auto">
                  <Image size={14} />
                  التقاط صورة من كاميرا الهاتف أو الألبوم
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFallbackFile}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          ) : (
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${facingMode === "user" ? "scale-x-[-1]" : ""}`}
            />
          )}

          {/* Quick status indicator */}
          {!error && !isLoading && (
            <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-md text-[10px] px-2.5 py-1 rounded-full text-green-400 border border-green-500/30 flex items-center gap-1 select-none font-semibold">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping" />
              تغذية مباشرة HD
            </div>
          )}
        </div>

        {/* Control Buttons */}
        <div className="flex items-center justify-between gap-3 pt-2">
          <div>
            {!error && hasMultipleCameras && (
              <button
                onClick={handleToggleCamera}
                className="glass-btn px-3 py-2 text-xs flex items-center gap-1.5 hover:bg-white/10 text-white/80"
                title="تبديل الكاميرا الخلفية/الأمامية"
              >
                <RefreshCw size={14} />
                تبديل الكاميرا
              </button>
            )}
          </div>

          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="glass-btn px-4 py-2 text-xs text-white/60 hover:text-white"
            >
              إلغاء
            </button>
            
            {!error && !isLoading && (
              <button
                onClick={handleCapture}
                className="glass-btn px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-black border-none font-extrabold text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
              >
                <Camera size={14} fill="currentColor" />
                التقاط الصورة الآن
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
