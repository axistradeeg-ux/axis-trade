import React, { useState, useEffect, useRef } from "react";
import { ChatMessage, User } from "../types";
import { playSound } from "../utils/audio";
import {
  Send,
  Image,
  Search,
  Paperclip,
  MessageSquare,
  CheckCheck,
  Mic,
  Square,
  Volume2,
  Download,
  FileText,
  FileSpreadsheet,
  File,
  X,
  Play,
  Pause
} from "lucide-react";

interface ChatProps {
  chatMessages: ChatMessage[];
  users: User[];
  currentUser: any;
  hasPermission: (perm: string) => boolean;
  onSendMessage: (
    target: string,
    text: string,
    image?: string | null,
    audio?: string | null,
    attachment?: string | null,
    attachmentName?: string | null
  ) => void;
  onMarkRead: (target: string) => void;
}

export default function Chat({
  chatMessages,
  users,
  currentUser,
  hasPermission,
  onSendMessage,
  onMarkRead,
}: ChatProps) {
  const [activeTarget, setActiveTarget] = useState<string | null>(null);
  const [inputText, setInputText] = useState("");
  const [searchUser, setSearchUser] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Audio Recording states
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const myName = currentUser?.username || currentUser?.uid || "system";

  // Filter conversations
  const conversations = users.filter((u) => {
    const isMe = u.uid === currentUser?.uid || u.name === myName;
    const matchesSearch = u.name.toLowerCase().includes(searchUser.toLowerCase());
    return !isMe && matchesSearch;
  });

  // Calculate unread counts per user
  const getUnreadCount = (uid: string) => {
    return chatMessages.filter((m) => m.sender === uid && m.target === myName && !m.read).length;
  };

  const getLastMessage = (uid: string) => {
    const msgs = chatMessages.filter(
      (m) =>
        (m.sender === myName && m.target === uid) ||
        (m.sender === uid && m.target === myName)
    );
    if (msgs.length === 0) return null;
    return msgs[msgs.length - 1];
  };

  const handleSelectChat = (uid: string) => {
    playSound("click");
    setActiveTarget(uid);
    onMarkRead(uid);
  };

  const handleSend = () => {
    if (!hasPermission("send_chat")) return alert("⚠️ لا توجد صلاحيات للإرسال");
    if (!inputText.trim() || !activeTarget) return;

    onSendMessage(activeTarget, inputText.trim(), null, null, null, null);
    setInputText("");
    playSound("click");
  };

  // Start Voice Recording
  const startRecording = async () => {
    if (!hasPermission("send_chat")) return alert("⚠️ لا توجد صلاحيات للإرسال");
    if (!activeTarget) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64Audio = reader.result as string;
          onSendMessage(activeTarget, "🎙️ رسالة صوتية", null, base64Audio, null, null);
          playSound("success");
        };
        reader.readAsDataURL(audioBlob);

        // Stop all tracks to release mic
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
      playSound("click");
    } catch (err) {
      console.error("Microphone access error:", err);
      alert("❌ تعذر الوصول إلى الميكروفون. يرجى تفعيل إذن الميكروفون بجهازك لتسجيل رسائل صوتية.");
    }
  };

  // Stop Voice Recording
  const stopRecording = (shouldSend = true) => {
    if (timerRef.current) clearInterval(timerRef.current);
    
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      if (shouldSend) {
        mediaRecorderRef.current.stop();
      } else {
        // Cancel recording: override onstop callback
        mediaRecorderRef.current.onstop = () => {
          mediaRecorderRef.current?.stream.getTracks().forEach((track) => track.stop());
        };
        mediaRecorderRef.current.stop();
        alert("🗑️ تم إلغاء تسجيل الرسالة الصوتية.");
      }
    }
    
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  // Handle image and generic files upload
  const handleGenericFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!hasPermission("send_chat")) return alert("⚠️ لا توجد صلاحيات للإرسال");
    const file = e.target.files?.[0];
    if (!file || !activeTarget) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      if (ev.target?.result) {
        const base64Data = ev.target.result as string;
        const isImg = file.type.startsWith("image/");
        if (isImg) {
          onSendMessage(activeTarget, file.name, base64Data, null, null, null);
        } else {
          onSendMessage(activeTarget, `📎 مرفق: ${file.name}`, null, null, base64Data, file.name);
        }
        playSound("success");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, activeTarget]);

  // Filter messages for active chat
  const activeMessages = activeTarget
    ? chatMessages
        .filter(
          (m) =>
            (m.sender === myName && m.target === activeTarget) ||
            (m.sender === activeTarget && m.target === myName)
        )
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
    : [];

  const targetUserObj = users.find((u) => u.uid === activeTarget || u.name === activeTarget);

  // Helper to render attachment icon based on file name
  const renderAttachmentIcon = (filename: string) => {
    const nameLower = filename.toLowerCase();
    if (nameLower.endsWith(".xls") || nameLower.endsWith(".xlsx") || nameLower.endsWith(".csv")) {
      return <FileSpreadsheet className="text-green-400 shrink-0" size={18} />;
    }
    if (nameLower.endsWith(".pdf") || nameLower.endsWith(".doc") || nameLower.endsWith(".docx")) {
      return <FileText className="text-red-400 shrink-0" size={18} />;
    }
    return <File className="text-amber-400 shrink-0" size={18} />;
  };

  // Helper to format recording timer
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="glass overflow-hidden h-[600px] flex text-white">
      {/* Left panel: Conversations list */}
      <div className="w-80 border-l border-white/10 flex flex-col h-full bg-black/20 shrink-0">
        <div className="p-4 border-b border-white/10 space-y-3">
          <h3 className="font-bold text-sm flex items-center gap-2 text-amber-400">
            <MessageSquare size={16} />
            المراسلات الداخلية للشركة
          </h3>
          <div className="relative">
            <input
              type="text"
              placeholder="ابحث عن زميل للدردشة..."
              value={searchUser}
              onChange={(e) => setSearchUser(e.target.value)}
              className="w-full glass-input px-3 py-1.5 pr-8 text-xs text-white"
            />
            <Search className="absolute right-2.5 top-2 text-white/30" size={14} />
          </div>
        </div>

        {/* Conversations list scrollable */}
        <div className="flex-1 overflow-y-auto divide-y divide-white/5">
          {conversations.map((user) => {
            const uid = user.uid || user.name || "";
            const unread = getUnreadCount(uid);
            const lastMsg = getLastMessage(uid);
            const isActive = activeTarget === uid;

            return (
              <div
                key={uid}
                onClick={() => handleSelectChat(uid)}
                className={`p-3 flex items-center gap-3 cursor-pointer hover:bg-white/5 transition-colors ${
                  isActive ? "bg-white/10" : ""
                }`}
              >
                {/* Avatar */}
                <div className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-500 font-bold flex items-center justify-center text-sm shrink-0 overflow-hidden">
                  {user.avatar ? (
                    <img src={user.avatar} alt="" className="w-full h-full object-cover" />
                  ) : (
                    user.name.charAt(0).toUpperCase()
                  )}
                </div>

                <div className="flex-grow min-w-0">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-xs truncate text-white">{user.name}</span>
                    <span className="text-[10px] text-white/40">
                      {lastMsg
                        ? new Date(lastMsg.timestamp).toLocaleTimeString("ar-EG", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : ""}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <p className="text-xs text-white/50 truncate min-h-[16px] max-w-[150px]">
                      {lastMsg ? lastMsg.text : "لا توجد رسائل سابقة"}
                    </p>
                    {unread > 0 && (
                      <span className="bg-red-500 text-black text-[10px] font-extrabold px-1.5 py-0.5 rounded-full min-w-[18px] text-center shrink-0">
                        {unread}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right panel: Active chat window */}
      <div className="flex-grow flex flex-col h-full bg-[#0b0f19]/30 relative">
        {activeTarget && targetUserObj ? (
          <>
            {/* Header */}
            <div className="p-4 border-b border-white/10 flex items-center justify-between bg-black/10">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-amber-500/20 text-amber-400 font-bold flex items-center justify-center text-sm shrink-0 overflow-hidden border border-amber-500/30">
                  {targetUserObj.avatar ? (
                    <img src={targetUserObj.avatar} alt="" className="w-full h-full object-cover" />
                  ) : (
                    targetUserObj.name.charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <div className="font-bold text-sm text-white">{targetUserObj.name}</div>
                  <div className="text-[10px] text-white/40">{targetUserObj.role}</div>
                </div>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {activeMessages.length === 0 ? (
                <div className="text-center text-white/30 text-xs py-12">
                  بدء المحادثة الآمنة مع {targetUserObj.name}. اكتب شيئاً لبدء التواصل المباشر.
                </div>
              ) : (
                activeMessages.map((msg) => {
                  const isMine = msg.sender === myName;
                  const time = new Date(msg.timestamp).toLocaleTimeString("ar-EG", {
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col max-w-[70%] rounded-xl px-4 py-3 text-xs space-y-2 ${
                        isMine
                          ? "bg-amber-500/20 text-white self-end mr-auto rounded-tl-none border border-amber-500/10"
                          : "bg-white/5 text-white/90 self-start ml-auto rounded-tr-none border border-white/5"
                      }`}
                    >
                      {/* Text text */}
                      {msg.text && (
                        <p className="leading-relaxed break-words font-medium">{msg.text}</p>
                      )}

                      {/* Image Preview */}
                      {msg.image && (
                        <div className="relative group rounded overflow-hidden border border-white/10 bg-black/40">
                          <img
                            src={msg.image}
                            alt="مرفق"
                            className="max-h-52 w-full object-cover cursor-pointer hover:scale-[1.02] transition-transform"
                            onClick={() => window.open(msg.image!, "_blank")}
                          />
                        </div>
                      )}

                      {/* Audio voice note player */}
                      {msg.audio && (
                        <div className="flex items-center gap-2 bg-black/40 rounded-lg p-2.5 border border-white/5 min-w-[220px]">
                          <Volume2 size={16} className="text-amber-500 shrink-0 animate-pulse" />
                          <audio
                            src={msg.audio}
                            controls
                            className="w-full h-8 accent-amber-500 custom-audio-player text-white text-xs bg-transparent"
                          />
                        </div>
                      )}

                      {/* Generic File Attachment */}
                      {msg.attachment && (
                        <div className="flex items-center justify-between gap-3 bg-black/40 rounded-lg p-2.5 border border-white/10">
                          <div className="flex items-center gap-2 min-w-0">
                            {renderAttachmentIcon(msg.attachmentName || "file")}
                            <span className="text-xs text-white/90 truncate max-w-[150px] font-mono">
                              {msg.attachmentName || "ملف مرفق"}
                            </span>
                          </div>
                          <a
                            href={msg.attachment}
                            download={msg.attachmentName || "attachment"}
                            className="p-1.5 bg-amber-500/20 hover:bg-amber-500 text-amber-400 hover:text-black rounded-md transition-all cursor-pointer shrink-0"
                            title="تحميل الملف"
                          >
                            <Download size={12} />
                          </a>
                        </div>
                      )}

                      {/* Timestamp and status */}
                      <div className="flex items-center gap-1 justify-end text-[9px] text-white/40 select-none pt-1">
                        <span>{time}</span>
                        {isMine && (
                          <CheckCheck
                            size={10}
                            className={msg.read ? "text-amber-500" : "text-white/30"}
                          />
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input and Recording action area */}
            <div className="p-3 border-t border-white/10 bg-black/15 flex flex-col gap-2">
              {isRecording ? (
                // Active Voice Note recording UI overlay inside the chat bar
                <div className="flex items-center justify-between bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 animate-pulse">
                  <div className="flex items-center gap-3">
                    <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-ping shrink-0" />
                    <span className="text-xs font-bold text-white">جاري تسجيل رسالة صوتية...</span>
                    <span className="text-xs font-mono font-bold text-amber-400">[{formatTime(recordingSeconds)}]</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => stopRecording(false)}
                      className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white/70 text-xs rounded-lg transition-colors flex items-center gap-1"
                    >
                      <X size={12} />
                      إلغاء
                    </button>
                    <button
                      onClick={() => stopRecording(true)}
                      className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1"
                    >
                      <Square size={10} fill="currentColor" />
                      إيقاف وإرسال
                    </button>
                  </div>
                </div>
              ) : (
                // Standard Chat entry
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="اكتب رسالتك المباشرة هنا..."
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSend()}
                    className="flex-grow glass-input px-3.5 py-2.5 text-xs text-white"
                  />

                  {/* Attachment Button */}
                  <label
                    className="p-2.5 hover:bg-white/5 rounded-lg text-white/60 hover:text-white cursor-pointer transition-colors shrink-0"
                    title="إرفاق ملف أو مستند أو صورة"
                  >
                    <Paperclip size={18} />
                    <input
                      type="file"
                      accept="*/*"
                      onChange={handleGenericFileUpload}
                      className="hidden"
                    />
                  </label>

                  {/* Voice Recorder Button */}
                  <button
                    onClick={startRecording}
                    className="p-2.5 hover:bg-white/5 text-amber-500 hover:text-amber-400 rounded-lg transition-colors shrink-0"
                    title="تسجيل رسالة صوتية مباشرة"
                  >
                    <Mic size={18} />
                  </button>

                  <button
                    onClick={handleSend}
                    disabled={!inputText.trim()}
                    className="p-2.5 bg-amber-500 disabled:opacity-50 text-black hover:bg-amber-600 rounded-lg shrink-0 transition-colors"
                  >
                    <Send size={15} />
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-white/30 text-center p-6 gap-2">
            <MessageSquare size={36} className="text-white/20 animate-bounce" />
            <p className="text-xs font-semibold text-white/45">اختر زميلاً من القائمة الجانبية لبدء محادثة آمنة وفورية داخل الشركة.</p>
          </div>
        )}
      </div>
    </div>
  );
}
