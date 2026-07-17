import { useState, useEffect, useRef } from "react";
import { Message, PersonaId, LegalAnalysis, DocumentItem } from "./types";
import { personas } from "./personas";
import PersonaSelector from "./components/PersonaSelector";
import { TriThepLogo } from "./components/TriThepLogo";
import LegalAnalysisDashboard from "./components/LegalAnalysisDashboard";
import {
  Send,
  Trash2,
  RefreshCw,
  Scale,
  Brain,
  MessageSquare,
  HelpCircle,
  FolderOpen,
  FileText,
  BadgeAlert,
  MapPin,
  ExternalLink,
  MessageCircle,
  User,
  Phone,
  Smartphone,
  Download,
  Edit2,
  X,
  Info,
  Check,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  initGoogleAuth,
  googleSignIn,
  logoutGoogle,
  appendClientToSheet,
  getAccessToken,
} from "./lib/googleSheets";

export default function App() {
  const [personaId, setPersonaId] = useState<PersonaId>("legal_ai");
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Client Profile state
  const [clientProfile, setClientProfile] = useState<{ name: string; phone: string } | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [tempProfileName, setTempProfileName] = useState("");
  const [tempProfilePhone, setTempProfilePhone] = useState("");

  // Google Sheets integration state
  const [isSheetsConnected, setIsSheetsConnected] = useState(false);
  const [sheetsUserEmail, setSheetsUserEmail] = useState<string | null>(null);
  const [sheetsSyncStatus, setSheetsSyncStatus] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  const SPREADSHEET_ID = "168VwsNyeTmijZaVMmnhyvYVVEM_3bQ6Xe0qlDFYdQ0k";

  // Onboarding input states (for initial screen)
  const [onboardingName, setOnboardingName] = useState("");
  const [onboardingPhone, setOnboardingPhone] = useState("");
  const [onboardingError, setOnboardingError] = useState("");

  // PWA states
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallBtn, setShowInstallBtn] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);

  // Reference Documents for context seeding
  const [documents, setDocuments] = useState<DocumentItem[]>([]);

  // Current session's live analysis state
  const [currentAnalysis, setCurrentAnalysis] = useState<LegalAnalysis | undefined>(undefined);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Suggested Thai legal starter prompts
  const quickPrompts = [
    { text: "โดนเบี้ยวเงินกู้ยืมหลักหมื่นบาท ทวงถามทางแชตแล้วไม่ยอมคืน แต่ไม่ได้เซ็นกระดาษฟ้องได้ไหม 💸", label: "ทวงหนี้/สัญญาแชต" },
    { text: "คู่ค้าทำผิดสัญญาจะซื้อจะขายบ้านและที่ดิน เบี้ยวไม่ยอมโอนโฉนดตามกำหนด ต้องทำจดหมายทวงถามอย่างไร 🏡", label: "ผิดสัญญาจะซื้อจะขาย" },
    { text: "อยากทราบกระบวนการเก็บข้อมูลลูกค้าของบริษัทให้ถูกต้องตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล (PDPA) ค่ะ 🔒", label: "ข้อบังคับ PDPA" },
    { text: "พนักงานขโมยความลับทางการค้าไปเปิดบริษัทคู่แข่ง มีโทษและสามารถยื่นโนติสฟ้องร้องอย่างไรได้บ้าง 💼", label: "ความลับการค้า/ละเมิด" },
  ];

  const currentPersona = personas.find((p) => p.id === personaId) || personas[0];

  // Load client profile from localStorage
  useEffect(() => {
    const savedProfile = localStorage.getItem("tri_thep_client_profile");
    if (savedProfile) {
      try {
        const parsed = JSON.parse(savedProfile);
        if (parsed && parsed.name && parsed.phone) {
          setClientProfile(parsed);
          setTempProfileName(parsed.name);
          setTempProfilePhone(parsed.phone);
        }
      } catch (e) {
        console.error("Failed to load saved client profile:", e);
      }
    }
  }, []);

  // Sync / set client profile helper
  const saveClientProfile = (name: string, phone: string) => {
    const profile = { name: name.trim(), phone: phone.trim() };
    setClientProfile(profile);
    localStorage.setItem("tri_thep_client_profile", JSON.stringify(profile));
    setTempProfileName(profile.name);
    setTempProfilePhone(profile.phone);

    // If Google Sheets is connected, auto sync client profile in the background
    if (getAccessToken()) {
      syncClientProfileToSheets(profile.name, profile.phone, true);
    }
  };

  // Listen to beforeinstallprompt event for standard PWA installation
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBtn(true);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // Check if already in standalone (installed) mode
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setShowInstallBtn(false);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setDeferredPrompt(null);
        setShowInstallBtn(false);
      }
    } else {
      // Show custom install instruction dialog
      setShowInstallModal(true);
    }
  };

  // Google Sheets integration handlers
  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (user, token) => {
        setIsSheetsConnected(true);
        setSheetsUserEmail(user.email || "เชื่อมต่อแล้ว");
      },
      () => {
        setIsSheetsConnected(false);
        setSheetsUserEmail(null);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleConnectSheets = async () => {
    try {
      const res = await googleSignIn();
      if (res) {
        setIsSheetsConnected(true);
        setSheetsUserEmail(res.user.email || "เชื่อมต่อแล้ว");
        setSheetsSyncStatus("เชื่อมต่อสำเร็จ!");
        setTimeout(() => setSheetsSyncStatus(null), 5000);
        
        // Sync current profile if exists!
        if (clientProfile) {
          syncClientProfileToSheets(clientProfile.name, clientProfile.phone, true);
        }
      }
    } catch (err: any) {
      console.error("Failed to sign in:", err);
      setSheetsSyncStatus("เชื่อมต่อล้มเหลว: " + (err.message || err));
      setTimeout(() => setSheetsSyncStatus(null), 5000);
    }
  };

  const handleDisconnectSheets = async () => {
    if (window.confirm("คุณต้องการเลิกเชื่อมต่อกับ Google Sheets ใช่หรือไม่?")) {
      await logoutGoogle();
      setIsSheetsConnected(false);
      setSheetsUserEmail(null);
      setSheetsSyncStatus("เลิกเชื่อมต่อแล้ว");
      setTimeout(() => setSheetsSyncStatus(null), 3000);
    }
  };

  const syncClientProfileToSheets = async (name: string, phone: string, silent = false) => {
    if (!getAccessToken()) {
      if (!silent) {
        alert("กรุณาเชื่อมต่อ Google Sheets ก่อนเพื่อซิงค์ข้อมูล");
      }
      return false;
    }

    setIsSyncing(true);
    setSheetsSyncStatus("กำลังบันทึกข้อมูล...");
    try {
      const res = await appendClientToSheet(SPREADSHEET_ID, {
        name,
        phone,
        personaName: currentPersona.name,
      });
      setSheetsSyncStatus(res.message);
      setTimeout(() => setSheetsSyncStatus(null), 5000);
      return res.success;
    } catch (err: any) {
      console.error(err);
      setSheetsSyncStatus("เกิดข้อผิดพลาดในการบันทึก");
      setTimeout(() => setSheetsSyncStatus(null), 5000);
      return false;
    } finally {
      setIsSyncing(false);
    }
  };

  // Load reference documents from localStorage on initial render
  useEffect(() => {
    const savedDocs = localStorage.getItem("thai_legal_docs");
    if (savedDocs) {
      try {
        setDocuments(JSON.parse(savedDocs));
      } catch (e) {
        console.error("Failed to load saved reference documents:", e);
      }
    }
  }, []);

  // Sync reference documents to localStorage
  const saveDocuments = (newDocs: DocumentItem[]) => {
    setDocuments(newDocs);
    localStorage.setItem("thai_legal_docs", JSON.stringify(newDocs));
  };

  const handleAddDocument = (title: string, content: string) => {
    const newDoc: DocumentItem = {
      id: Date.now().toString(),
      title,
      content,
      createdAt: new Date().toLocaleDateString("th-TH"),
    };
    saveDocuments([...documents, newDoc]);
  };

  const handleRemoveDocument = (id: string) => {
    saveDocuments(documents.filter((doc) => doc.id !== id));
  };

  // Seed the first welcome message when the persona changes or when clientProfile is updated
  useEffect(() => {
    if (!clientProfile) return;

    const personalizedGreeting = `สวัสดีครับ คุณ ${clientProfile.name} (เบอร์โทร: ${clientProfile.phone}) ยินดีต้อนรับสู่สำนักงานกฎหมายตรีเทพพิทักษ์ทนายความ ครับ\n\nผมทนายมนต์ชัย ยินดีให้คำปรึกษาและพร้อมให้ความช่วยเหลือด้านกฎหมายอย่างเต็มความสามารถครับ ไม่ทราบว่าวันนี้คุณมีประเด็นเรื่องราวหรือข้อสัญญาใดที่ต้องการให้ผมช่วยวิเคราะห์หรือตรวจสอบความเสี่ยง สามารถพิมพ์รายละเอียดด้านล่าง หรือแนบเอกสารเพื่อเริ่มต้นการประเมินได้ทันทีเลยครับ`;

    const welcomeMsg: Message = {
      id: "welcome-" + currentPersona.id,
      role: "model",
      content: personalizedGreeting,
      timestamp: new Date().toLocaleTimeString("th-TH", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
    setMessages([welcomeMsg]);
    setCurrentAnalysis(undefined);
    setError(null);
  }, [personaId, clientProfile]);

  // Scroll to bottom whenever messages list or loading state updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || isLoading) return;

    setError(null);
    const userMessageText = textToSend.trim();
    setInputText("");

    // Create unique ID for user message
    const userMsgId = Date.now().toString();
    const newUserMessage: Message = {
      id: userMsgId,
      role: "user",
      content: userMessageText,
      timestamp: new Date().toLocaleTimeString("th-TH", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMessages((prev) => [...prev, newUserMessage]);
    setIsLoading(true);

    try {
      // Map history excluding the last user message
      const chatHistoryForAPI = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      // Call Express server-side Gemini API
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessageText,
          history: chatHistoryForAPI,
          persona: personaId,
          referenceDocuments: documents, // Pass user-specified session references!
          clientProfile: clientProfile, // Pass user's name and telephone
        }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.details || errData.error || "เกิดข้อผิดพลาดในการดึงข้อมูลจาก AI");
      }

      const data = await response.json();

      const botReply = data.reply;
      const legalAnalysis: LegalAnalysis = data.legalAnalysis;

      // Update the user message to attach the analyzed legal insights
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === userMsgId
            ? { ...msg, legalAnalysis }
            : msg
        )
      );

      // Create model message bubble
      const botMsgId = (Date.now() + 1).toString();
      const newBotMessage: Message = {
        id: botMsgId,
        role: "model",
        content: botReply,
        timestamp: new Date().toLocaleTimeString("th-TH", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setMessages((prev) => [...prev, newBotMessage]);

      // Set active analysis on the dashboard
      setCurrentAnalysis(legalAnalysis);

    } catch (err: any) {
      console.error(err);
      setError(err.message || "เกิดข้อผิดพลาดในการรับคำปรึกษาทางกฎหมาย");
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
    if (window.confirm("คุณต้องการล้างประวัติการสนทนาในห้องให้คำปรึกษานี้ใช่หรือไม่?")) {
      const greetingText = clientProfile
        ? `สวัสดีครับ คุณ ${clientProfile.name} (เบอร์โทร: ${clientProfile.phone}) ยินดีต้อนรับสู่สำนักงานกฎหมายตรีเทพพิทักษ์ทนายความ ครับ\n\nผมทนายมนต์ชัย ยินดีให้คำปรึกษาและพร้อมให้ความช่วยเหลือด้านกฎหมายอย่างเต็มความสามารถครับ ไม่ทราบว่าวันนี้คุณมีประเด็นเรื่องราวหรือข้อสัญญาใดที่ต้องการให้ผมช่วยวิเคราะห์หรือตรวจสอบความเสี่ยง สามารถพิมพ์รายละเอียดด้านล่าง หรือแนบเอกสารเพื่อเริ่มต้นการประเมินได้ทันทีเลยครับ`
        : currentPersona.welcomeMessage;

      const welcomeMsg: Message = {
        id: "welcome-reset-" + currentPersona.id,
        role: "model",
        content: greetingText,
        timestamp: new Date().toLocaleTimeString("th-TH", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setMessages([welcomeMsg]);
      setCurrentAnalysis(undefined);
      setError(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 antialiased selection:bg-indigo-500/20">
      {/* Background Corporate Accent Block */}
      <div className="absolute top-0 left-0 w-full h-[360px] bg-gradient-to-b from-indigo-900/10 via-slate-50/50 to-transparent -z-10" />

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 py-6 md:py-8 space-y-6">
        
        {/* Header Section */}
        <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between pb-4 border-b border-slate-200/80 gap-4">
          <div className="flex items-center space-x-4">
            {/* FASTLAWYER Custom TriThepLogo */}
            <TriThepLogo className="w-14 h-14 shrink-0 shadow-lg rounded-full" />
            
            <div className="text-left">
              <h1 className="text-xl md:text-2xl font-black tracking-tight text-slate-900 font-sans flex flex-wrap items-center gap-2">
                <span className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-950 bg-clip-text text-transparent">
                  สำนักงานกฎหมายตรีเทพพิทักษ์ทนายความ
                </span>
                <span className="text-[10px] font-extrabold bg-amber-500/10 text-amber-800 border border-amber-500/20 px-2.5 py-0.5 rounded-full font-mono tracking-wider">
                  FASTLAWYER
                </span>
              </h1>
              <p className="text-xs md:text-sm text-slate-500 font-sans font-medium flex flex-wrap items-center gap-1.5">
                <span className="text-indigo-700 font-bold bg-indigo-50 px-2 py-0.5 rounded-md">โดย ทนายมนต์ชัย</span>
                <span className="text-slate-300 hidden sm:inline">•</span>
                <span className="text-slate-600">ระบบให้คำปรึกษาและวิเคราะห์กฎหมายอัจฉริยะ</span>
              </p>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-2 mt-2 lg:mt-0">
            {/* Install App PWA Button */}
            <button
              onClick={handleInstallApp}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white rounded-xl text-xs font-bold transition shadow-sm hover:shadow active:scale-95 cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>ติดตั้งเป็นแอป</span>
            </button>

            {/* Client Profile Status / Edit Button */}
            {clientProfile && (
              <button
                onClick={() => {
                  setTempProfileName(clientProfile.name);
                  setTempProfilePhone(clientProfile.phone);
                  setIsProfileModalOpen(true);
                }}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold transition active:scale-95 cursor-pointer"
              >
                <User className="w-3.5 h-3.5 text-slate-500" />
                <span className="max-w-[120px] truncate">คุณ {clientProfile.name}</span>
                <Edit2 className="w-2.5 h-2.5 text-slate-400" />
              </button>
            )}

            <button
              onClick={handleClearChat}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold transition shadow-sm active:scale-95 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>เคลียร์แชต</span>
            </button>

            <span className="text-[11px] text-slate-500 font-mono bg-white px-2.5 py-1.5 rounded-xl border border-slate-200 flex items-center gap-1.5 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-green-600 animate-pulse"></span>
              ประมวลผลด่วน
            </span>
          </div>
        </header>

        {/* Google Sheets Sync Control Panel */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-white border border-slate-200/80 rounded-2xl p-3.5 gap-3.5 shadow-sm">
          <div className="flex items-center space-x-3 text-xs text-slate-700">
            <span className="p-2 bg-emerald-50 text-emerald-600 rounded-xl font-bold text-lg">📊</span>
            <div className="text-left">
              <p className="font-bold text-slate-900 font-sans">ฐานข้อมูลลูกความ Google Sheets</p>
              <p className="text-[11px] text-slate-500 max-w-[280px] sm:max-w-none truncate font-sans">
                {isSheetsConnected 
                  ? `เชื่อมต่อกับบัญชี ${sheetsUserEmail} เรียบร้อย` 
                  : "เชื่อมต่อบัญชี Google เพื่อนำเข้าข้อมูลรายชื่อผู้เข้าชมและเบอร์ติดต่อลงแผ่นงานอัตโนมัติ"}
              </p>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            {sheetsSyncStatus && (
              <span className="text-[11px] bg-indigo-50 text-indigo-700 border border-indigo-100 px-3 py-1.5 rounded-xl font-bold animate-pulse font-sans">
                {sheetsSyncStatus}
              </span>
            )}
            
            {clientProfile && isSheetsConnected && (
              <button
                onClick={() => syncClientProfileToSheets(clientProfile.name, clientProfile.phone)}
                disabled={isSyncing}
                className="flex items-center space-x-1 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition active:scale-95 disabled:opacity-50 cursor-pointer font-sans"
              >
                {isSyncing ? "กำลังบันทึก..." : "ซิงค์ข้อมูลคุณลูกความทันที"}
              </button>
            )}

            {!isSheetsConnected ? (
              <button
                onClick={handleConnectSheets}
                className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-slate-900 hover:bg-indigo-950 text-white rounded-xl text-xs font-bold transition shadow-sm active:scale-95 cursor-pointer font-sans"
              >
                <span>เชื่อมต่อ Google Sheets</span>
              </button>
            ) : (
              <button
                onClick={handleDisconnectSheets}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-100 rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer font-sans"
              >
                <span>ตัดการเชื่อมต่อ</span>
              </button>
            )}

            <a
              href="https://docs.google.com/spreadsheets/d/168VwsNyeTmijZaVMmnhyvYVVEM_3bQ6Xe0qlDFYdQ0k/edit?usp=sharing"
              target="_blank"
              referrerPolicy="no-referrer"
              className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer font-sans"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>เปิดดูไฟล์ Google Sheet</span>
            </a>
          </div>
        </div>

        {/* Persona Selector Panel */}
        {personas.length > 1 && (
          <PersonaSelector
            selectedPersonaId={personaId}
            onSelectPersona={setPersonaId}
            disabled={isLoading}
          />
        )}

        {/* Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Side: Consultation Workspace & Messages (7 Columns) */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-md overflow-hidden flex flex-col h-[650px]">
            {/* Persona Header Banner */}
            <div className={`p-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r ${currentPersona.accentColor} text-white`}>
              <div className="flex items-center space-x-3 text-left">
                <span className="text-3xl p-1.5 bg-white/10 backdrop-blur-md rounded-2xl">
                  {currentPersona.avatar}
                </span>
                <div>
                  <h2 className="font-bold text-sm tracking-wide font-sans flex items-center gap-1.5">
                    {currentPersona.name} <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-normal">{currentPersona.title}</span>
                  </h2>
                  {currentPersona.tagline && (
                    <p className="text-[11px] text-white/80 line-clamp-1 italic font-sans">{currentPersona.tagline}</p>
                  )}
                </div>
              </div>
              <div className="text-white/40">
                <MessageSquare className="w-6 h-6" />
              </div>
            </div>

            {/* Messages Stream */}
            <div className="flex-1 overflow-y-auto p-4 md:p-5 space-y-4 bg-slate-50/50">
              <AnimatePresence initial={false}>
                {messages.map((msg) => {
                  const isUser = msg.role === "user";
                  const p = isUser ? null : personas.find((per) => per.id === personaId) || personas[0];

                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${isUser ? "justify-end" : "justify-start"} space-x-2`}
                    >
                      {/* Avatar for bot */}
                      {!isUser && (
                        <span className="text-2xl h-9 w-9 bg-white rounded-xl shadow-sm border border-slate-200 flex items-center justify-center shrink-0 self-end mb-1 font-sans">
                          {p?.avatar}
                        </span>
                      )}

                      <div className="max-w-[85%] space-y-1">
                        {/* Message Bubble */}
                        <div
                          className={`p-3.5 rounded-2xl text-sm leading-relaxed text-left shadow-sm font-sans ${
                            isUser
                              ? "bg-slate-900 text-white rounded-br-none"
                              : "bg-white text-slate-800 border border-slate-100 rounded-bl-none"
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        </div>

                        {/* Analysis Quick Indicator / Timestamp */}
                        <div className={`flex items-center text-[10px] text-slate-400 font-mono ${isUser ? "justify-end" : "justify-start"} space-x-1.5 px-1`}>
                          <span>{msg.timestamp}</span>
                          {isUser && msg.legalAnalysis && (
                            <>
                              <span>•</span>
                              <span className={`font-semibold px-2 py-0.2 rounded-md ${
                                msg.legalAnalysis.riskLevel === "High"
                                  ? "text-rose-700 bg-rose-50"
                                  : msg.legalAnalysis.riskLevel === "Medium"
                                  ? "text-amber-700 bg-amber-50"
                                  : "text-emerald-700 bg-emerald-50"
                              }`}>
                                ความเสี่ยง {msg.legalAnalysis.riskLevel === "High" ? "สูง" : msg.legalAnalysis.riskLevel === "Medium" ? "ปานกลาง" : "ต่ำ"}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}

                {/* Loading State */}
                {isLoading && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex justify-start space-x-2"
                  >
                    <span className="text-2xl h-9 w-9 bg-white rounded-xl shadow-sm border border-slate-200 flex items-center justify-center shrink-0 self-end mb-1 animate-bounce font-sans">
                      {currentPersona.avatar}
                    </span>
                    <div className="max-w-[80%] bg-white text-slate-500 border border-slate-200 rounded-2xl rounded-bl-none p-3.5 shadow-sm text-xs font-sans flex items-center space-x-2 text-left">
                      <span className="flex space-x-1 shrink-0">
                        <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                        <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                        <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce"></span>
                      </span>
                      <span>
                        {currentPersona.name} กำลังศึกษารายละเอียดและข้อบังคับตามคลังข้อมูลอ้างอิงของคุณ...
                      </span>
                    </div>
                  </motion.div>
                )}

                {error && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs text-center font-semibold font-sans"
                  >
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompts Rail */}
            <div className="px-4 py-3 border-t border-slate-100 bg-white space-y-2">
              <span className="text-[10px] text-slate-400 font-mono block text-left">เลือกคำถามจำลองทางกฎหมาย:</span>
              <div className="flex space-x-2 overflow-x-auto pb-1 scrollbar-thin">
                {quickPrompts.map((qp, index) => (
                  <button
                    key={index}
                    onClick={() => handleSendMessage(qp.text)}
                    disabled={isLoading}
                    className="bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-600 px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition cursor-pointer active:scale-95 shrink-0"
                  >
                    {qp.text}
                  </button>
                ))}
              </div>
            </div>

            {/* Form Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage(inputText);
              }}
              className="p-4 border-t border-slate-100 bg-white flex items-center space-x-2"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="ระบุข้อเท็จจริง ข้อสัญญา หรือคำถามกฎหมายที่ต้องการคำปรึกษา..."
                disabled={isLoading}
                maxLength={500}
                className="flex-1 bg-slate-50 hover:bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-indigo-500 rounded-2xl px-4 py-3.5 text-sm focus:outline-none transition font-sans"
              />
              <button
                type="submit"
                disabled={isLoading || !inputText.trim()}
                className="bg-slate-900 hover:bg-slate-800 disabled:bg-slate-100 disabled:text-slate-400 text-white p-3.5 rounded-2xl transition shadow-md active:scale-95 cursor-pointer flex items-center justify-center shrink-0"
              >
                <Send className="w-5 h-5" />
              </button>
            </form>
          </div>

          {/* Right Side: Interactive Legal Dashboard & Library (5 Columns) */}
          <div className="lg:col-span-5 space-y-6">
            <LegalAnalysisDashboard
              currentAnalysis={currentAnalysis}
              documents={documents}
              onAddDocument={handleAddDocument}
              onRemoveDocument={handleRemoveDocument}
            />

            {/* Helpful Thai Legal Advice Banner */}
            <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-sm border border-slate-800 text-left relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl -mr-6 -mt-6" />
              <div className="flex items-center space-x-2 text-amber-400">
                <HelpCircle className="w-4 h-4" />
                <h4 className="text-xs font-bold font-sans uppercase tracking-wider">คำแนะนำพยานหลักฐานในการสู้คดี</h4>
              </div>
              <ul className="text-[11px] text-slate-300 space-y-2 mt-3 font-sans leading-relaxed">
                <li className="flex items-start gap-1.5">
                  <span className="text-amber-400 shrink-0">✔</span>
                  <span><strong>หลักฐานการแชต:</strong> การทวงหนี้หรือตกลงสัญญาผ่าน LINE/Facebook ที่ระบุตัวตนได้ มีผลผูกพันทางกฎหมายตาม พ.ร.บ. ธุรกรรมทางอิเล็กทรอนิกส์</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-amber-400 shrink-0">✔</span>
                  <span><strong>สลิปโอนเงิน:</strong> คือหลักฐานการส่งมอบทรัพย์สินที่เด็ดขาดที่สุด ควรจับคู่กับประวัติการคุยเสมอ</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-amber-400 shrink-0">✔</span>
                  <span><strong>การอ้างอิงเอกสาร:</strong> แนะนำให้ก๊อปปี้มาตราหรือเนื้อหาจาก NotebookLM มาใส่ในคลังเอกสารขวาบน บอทจะวิเคราะห์อย่างถูกต้องสมบูรณ์</span>
                </li>
              </ul>
            </div>
          </div>

        </div>

        {/* Contact Channels Grid */}
        <div className="pt-6 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <a
            href="https://maps.app.goo.gl/sgSUGPYJw2nW8P1c8"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center space-x-3.5 p-4 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl transition duration-200 shadow-sm hover:shadow-md group text-left active:scale-[0.98]"
          >
            <div className="p-3 bg-amber-500/10 text-amber-700 rounded-xl group-hover:bg-amber-500/20 transition duration-200">
              <MapPin className="w-5 h-5 stroke-[2]" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <span>แผนที่สำนักงาน</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 transition" />
              </h4>
              <p className="text-xs text-slate-500 truncate">สำนักกฎหมายตรีเทพพิทักษ์ทนายความ</p>
            </div>
          </a>

          <a
            href="https://lin.ee/Qbz00LP"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center space-x-3.5 p-4 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl transition duration-200 shadow-sm hover:shadow-md group text-left active:scale-[0.98]"
          >
            <div className="p-3 bg-green-500/10 text-green-700 rounded-xl group-hover:bg-green-500/20 transition duration-200">
              <MessageCircle className="w-5 h-5 stroke-[2]" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <span>ติดต่อผ่าน Line Official</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-green-600 transition" />
              </h4>
              <p className="text-xs text-slate-500 truncate">ปรึกษาด่วนกับเจ้าหน้าที่และทนายความ</p>
            </div>
          </a>
        </div>

        {/* Footer */}
        <footer className="pt-8 text-center text-xs text-slate-400 font-sans flex flex-col sm:flex-row sm:justify-between items-center gap-2 border-t border-slate-200">
          <p>Thai Legal AI System © 2026. ข้อมูลเพื่อการประกอบการตัดสินใจเบื้องต้น ไม่ใช่การให้บริการวิชาชีพทนายความในชั้นศาล</p>
          <span className="bg-slate-200/50 px-2.5 py-1 rounded-lg text-slate-500">
            Powered by Google Gemini 3.5 Flash
          </span>
        </footer>

      </div>

      {/* Onboarding Welcome & Profile Setup Modal (Full-screen) */}
      {!clientProfile && (
        <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 text-slate-800 flex flex-col"
          >
            {/* Elegant Header Banner */}
            <div className="bg-gradient-to-br from-[#0B1A30] to-[#1E3A8A] p-6 text-white text-center relative">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-amber-500/10 via-transparent to-transparent opacity-60" />
              <div className="relative flex flex-col items-center">
                <TriThepLogo className="w-20 h-20 mb-3 shadow-lg rounded-full" />
                <h3 className="text-xl font-extrabold tracking-tight font-sans text-center">
                  ยินดีต้อนรับสู่สำนักงานกฎหมายตรีเทพพิทักษ์ทนายความ
                </h3>
                <p className="text-xs text-amber-300 mt-1.5 font-medium max-w-sm">
                  ระบบวิเคราะห์กฎหมายอัจฉริยะ โดยทนายมนต์ชัย
                </p>
              </div>
            </div>

            {/* Form Fields */}
            <div className="p-6 md:p-8 space-y-5 text-left">
              <div className="space-y-2">
                <p className="text-xs text-slate-500 font-sans leading-relaxed">
                  เพื่อประสิทธิภาพสูงสุดในการวิเคราะห์และจัดหมวดหมู่คดีความ รวมถึงอำนวยความสะดวกในการจัดเก็บประวัติอย่างมีระบบและปลอดภัย กรุณาระบุชื่อของคุณและเบอร์โทรศัพท์ติดต่อเบื้องต้น เพื่อเริ่มต้นการประเมิน
                </p>
              </div>

              {onboardingError && (
                <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl font-medium flex items-center gap-2 border border-rose-100">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-ping"></span>
                  <span>{onboardingError}</span>
                </div>
              )}

              <div className="space-y-4">
                {/* Name Input */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 font-sans">
                    <User className="w-3.5 h-3.5 text-indigo-600" />
                    <span>ชื่อ - นามสกุล ของลูกความ <span className="text-rose-500">*</span></span>
                  </label>
                  <input
                    type="text"
                    value={onboardingName}
                    onChange={(e) => {
                      setOnboardingName(e.target.value);
                      setOnboardingError("");
                    }}
                    placeholder="ตัวอย่าง: คุณสมหมาย รักดี"
                    className="w-full bg-slate-50 hover:bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-4 py-3 text-sm focus:outline-none transition font-sans"
                  />
                </div>

                {/* Phone Input */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 font-sans">
                    <Phone className="w-3.5 h-3.5 text-indigo-600" />
                    <span>เบอร์โทรศัพท์สำหรับติดต่อกลับ <span className="text-rose-500">*</span></span>
                  </label>
                  <input
                    type="tel"
                    value={onboardingPhone}
                    onChange={(e) => {
                      setOnboardingPhone(e.target.value);
                      setOnboardingError("");
                    }}
                    placeholder="ตัวอย่าง: 0891234567"
                    className="w-full bg-slate-50 hover:bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-4 py-3 text-sm focus:outline-none transition font-sans"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                onClick={() => {
                  if (!onboardingName.trim()) {
                    setOnboardingError("กรุณาระบุชื่อของคุณลูกความ");
                    return;
                  }
                  if (!onboardingPhone.trim()) {
                    setOnboardingError("กรุณาระบุเบอร์โทรศัพท์ติดต่อกลับ");
                    return;
                  }
                  const digitsOnly = onboardingPhone.replace(/[^0-9]/g, "");
                  if (digitsOnly.length < 9 || digitsOnly.length > 10) {
                    setOnboardingError("กรุณาระบุเบอร์โทรศัพท์ที่ถูกต้อง (9-10 หลัก)");
                    return;
                  }
                  saveClientProfile(onboardingName, onboardingPhone);
                }}
                className="w-full py-3.5 bg-gradient-to-r from-indigo-900 to-indigo-950 hover:from-indigo-950 hover:to-slate-950 text-white rounded-xl text-sm font-bold transition shadow-md active:scale-[0.98] cursor-pointer flex items-center justify-center space-x-2 mt-4"
              >
                <span>เริ่มสนทนาและวิเคราะห์กฎหมาย</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-xl border border-slate-100 text-slate-800"
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-1.5">
                <User className="w-5 h-5 text-indigo-600" />
                <span>แก้ไขข้อมูลลูกความ</span>
              </h3>
              <button
                onClick={() => setIsProfileModalOpen(false)}
                className="p-1.5 hover:bg-slate-200 rounded-xl transition text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="p-6 space-y-4 text-left">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 font-sans">
                    <span>ชื่อ - นามสกุล <span className="text-rose-500">*</span></span>
                  </label>
                  <input
                    type="text"
                    value={tempProfileName}
                    onChange={(e) => setTempProfileName(e.target.value)}
                    className="w-full bg-slate-50 hover:bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-4 py-3 text-sm focus:outline-none transition font-sans"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 font-sans">
                    <span>เบอร์โทรศัพท์ <span className="text-rose-500">*</span></span>
                  </label>
                  <input
                    type="tel"
                    value={tempProfilePhone}
                    onChange={(e) => setTempProfilePhone(e.target.value)}
                    className="w-full bg-slate-50 hover:bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-4 py-3 text-sm focus:outline-none transition font-sans"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setIsProfileModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  onClick={() => {
                    if (!tempProfileName.trim() || !tempProfilePhone.trim()) {
                      alert("กรุณากรอกข้อมูลให้ครบถ้วน");
                      return;
                    }
                    saveClientProfile(tempProfileName, tempProfilePhone);
                    setIsProfileModalOpen(false);
                  }}
                  className="flex-1 py-3 bg-indigo-900 hover:bg-indigo-950 text-white font-bold rounded-xl text-xs transition cursor-pointer shadow-md"
                >
                  บันทึกข้อมูล
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* PWA Install Instructions Modal */}
      {showInstallModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-xl border border-slate-100 text-slate-800"
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-1.5">
                <Smartphone className="w-5 h-5 text-amber-500" />
                <span>วิธีติดตั้งแอพพลิเคชั่นบนเครื่องของคุณ</span>
              </h3>
              <button
                onClick={() => setShowInstallModal(false)}
                className="p-1.5 hover:bg-slate-200 rounded-xl transition text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="p-6 space-y-4 text-left">
              <p className="text-xs text-slate-500 leading-relaxed font-sans">
                สำนักงานกฎหมายตรีเทพพิทักษ์ทนายความ รองรับเทคโนโลยี Progressive Web App (PWA) ช่วยให้คุณติดตั้งเป็นแอพพลิเคชั่นแยกส่วนบนหน้าจอมือถือหรือแท็บเล็ตของคุณได้ทันทีเพื่อเปิดใช้งานด่วนเหมือนแอปทั่วไป:
              </p>

              <div className="space-y-3 pt-1">
                <div className="flex items-start gap-3 p-3 bg-amber-500/5 border border-amber-500/10 rounded-xl">
                  <div className="p-2 bg-amber-500/10 text-amber-800 rounded-lg shrink-0 text-xs font-bold font-mono">iOS</div>
                  <div className="text-xs text-slate-600 leading-relaxed font-sans">
                    <p className="font-bold text-slate-800">สำหรับ Safari บน iPhone/iPad:</p>
                    <p>1. แตะปุ่ม <strong className="text-indigo-600">"แชร์" (Share)</strong> ที่แถบด้านล่างของจอ</p>
                    <p>2. เลื่อนหาและเลือกตัวเลือก <strong className="text-indigo-600">"เพิ่มไปยังหน้าจอโฮม" (Add to Home Screen)</strong></p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-green-500/5 border border-green-500/10 rounded-xl">
                  <div className="p-2 bg-green-500/10 text-green-800 rounded-lg shrink-0 text-xs font-bold font-mono">AND</div>
                  <div className="text-xs text-slate-600 leading-relaxed font-sans">
                    <p className="font-bold text-slate-800">สำหรับ Chrome บน Android:</p>
                    <p>1. แตะปุ่ม <strong className="text-indigo-600">"จุดสามจุด" (More Options)</strong> ที่มุมบนขวา</p>
                    <p>2. แตะคำสั่ง <strong className="text-indigo-600">"ติดตั้งแอป" (Install App)</strong> หรือ "เพิ่มไปยังหน้าจอหลัก"</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-indigo-50/80 border border-indigo-100 rounded-xl">
                  <div className="p-2 bg-indigo-500/10 text-indigo-800 rounded-lg shrink-0 text-xs font-bold font-mono">PC</div>
                  <div className="text-xs text-slate-600 leading-relaxed font-sans">
                    <p className="font-bold text-slate-800">สำหรับ Chrome/Edge บนคอมพิวเตอร์:</p>
                    <p>1. มองหาปุ่มติดตั้งหน้าตาเหมือนไอคอนหน้าจอ <strong className="text-indigo-600">ที่แถบกรอก URL ด้านบนสุด</strong></p>
                    <p>2. กดปุ่มเพื่อติดตั้งระบบลงบนพีซี/แมคของคุณ</p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowInstallModal(false)}
                className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition cursor-pointer shadow-md"
              >
                รับทราบ
              </button>
            </div>
          </motion.div>
        </div>
      )}

    </div>
  );
}
