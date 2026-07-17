import { useState, FormEvent } from "react";
import { Message, LegalAnalysis, DocumentItem } from "../types";
import {
  Scale,
  AlertTriangle,
  Bookmark,
  CheckSquare,
  List,
  FolderOpen,
  Plus,
  Trash2,
  FileText,
  Info,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface DashboardProps {
  currentAnalysis?: LegalAnalysis;
  documents: DocumentItem[];
  onAddDocument: (title: string, content: string) => void;
  onRemoveDocument: (id: string) => void;
}

export default function LegalAnalysisDashboard({
  currentAnalysis,
  documents,
  onAddDocument,
  onRemoveDocument,
}: DashboardProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    onAddDocument(newTitle.trim(), newContent.trim());
    setNewTitle("");
    setNewContent("");
    setShowAddForm(false);
  };

  // Pre-configured styling based on risk level
  const riskConfig = {
    Low: {
      color: "text-emerald-700 bg-emerald-50 border-emerald-200",
      pillColor: "bg-emerald-500",
      icon: <ShieldCheck className="w-6 h-6 text-emerald-600" />,
      label: "ความเสี่ยงต่ำ (Low Risk)",
      desc: "ไม่ปรากฏประเด็นความเสียหายรุนแรง สามารถไกล่เกลี่ยหรือดำเนินชีวิตตามปกติได้ภายใต้กรอบกฎหมายทั่วไป",
    },
    Medium: {
      color: "text-amber-700 bg-amber-50/70 border-amber-200",
      pillColor: "bg-amber-500",
      icon: <AlertTriangle className="w-6 h-6 text-amber-600" />,
      label: "ความเสี่ยงปานกลาง (Medium Risk)",
      desc: "เริ่มมีข้อพิพาท โดนละเมิดสัญญา หรือมีสัญญากำกวม ควรเริ่มเตรียมเอกสารพยานหลักฐานหรือร่างโนติส",
    },
    High: {
      color: "text-rose-700 bg-rose-50 border-rose-200",
      pillColor: "bg-rose-500",
      icon: <AlertTriangle className="w-6 h-6 text-rose-600" />,
      label: "ความเสี่ยงสูง (High Risk)",
      desc: "อาจได้รับความเสียหายทางทรัพย์สิน ถูกดำเนินคดี หรือต้องรีบดำเนินการทางศาลโดยด่วน แนะนำให้ปรึกษาทนายเพื่อดำเนินการฟ้องร้องหรือสู้คดี",
    },
  };

  const activeRisk = currentAnalysis
    ? riskConfig[currentAnalysis.riskLevel] || riskConfig.Low
    : null;

  return (
    <div className="space-y-6">
      
      {/* 1. SESSION KNOWLEDGE BASE / DOCUMENT LIBRARY */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2 text-slate-800">
            <FolderOpen className="w-5 h-5 text-indigo-600" />
            <h3 className="text-sm font-bold font-sans">คลังเอกสารและข้อมูลนำเข้าอ้างอิง ({documents.length})</h3>
          </div>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center space-x-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-3 py-1.5 rounded-xl text-xs font-semibold transition active:scale-95 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showAddForm ? "ปิดช่อง" : "เพิ่มข้อมูลอ้างอิง"}</span>
          </button>
        </div>

        {/* Form to insert new reference info */}
        <AnimatePresence>
          {showAddForm && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleAddSubmit}
              className="bg-slate-50 p-4 rounded-xl border border-slate-200/60 space-y-3 overflow-hidden"
            >
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-500 font-mono block">ชื่อเอกสาร / หัวข้อกฎหมาย:</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น สัญญาเงินกู้ฉบับวันที่ 10, ม.420 ละเมิด, พรบ.จัดจ้าง..."
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-indigo-500 font-sans"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-500 font-mono block">เนื้อหา / ข้อสัญญา / ข้อมูลดิบกฎหมาย:</label>
                <textarea
                  required
                  rows={4}
                  placeholder="วางข้อความกฎหมาย ข้อสัญญา หรือข้อมูลดิบที่ต้องการให้บอทใช้อ้างอิงตอบคำถามได้เลย..."
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-indigo-500 font-sans"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-[11px] font-semibold transition"
                >
                  บันทึกคลังข้อมูล
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* List of Documents */}
        {documents.length === 0 ? (
          <div className="bg-slate-50/50 rounded-xl p-4 text-center border border-dashed border-slate-200">
            <p className="text-xs text-slate-400 font-sans">
              ยังไม่มีการป้อนข้อมูลอ้างอิงทางกฎหมายเพิ่มเติมนอกคลังกฎหมายไทยทั่วไป
            </p>
            <p className="text-[10px] text-slate-400 font-sans mt-1">
              *คุณสามารถเพิ่มข้อกฎหมาย สัญญา หรือสรุปประเด็นจาก NotebookLM เพื่อให้บอทตอบคำถามอ้างอิงเจาะจงเฉพาะข้อมูลนั้นๆ ได้ทันที
            </p>
          </div>
        ) : (
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-start justify-between bg-white border border-slate-100 p-2.5 rounded-xl hover:border-slate-200 transition shadow-sm"
              >
                <div className="flex items-start space-x-2 text-left">
                  <FileText className="w-4 h-4 text-slate-400 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 font-sans line-clamp-1">{doc.title}</h4>
                    <p className="text-[10px] text-slate-400 line-clamp-1">{doc.content}</p>
                  </div>
                </div>
                <button
                  onClick={() => onRemoveDocument(doc.id)}
                  className="text-rose-500 hover:bg-rose-50 p-1.5 rounded-lg transition"
                  title="ลบเอกสารอ้างอิง"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. REALTIME LEGAL ANALYSIS DASHBOARD */}
      {currentAnalysis ? (
        <div className="space-y-6">
          
          {/* Risk assessment box */}
          <div className={`rounded-2xl border p-5 shadow-sm space-y-3 ${activeRisk?.color}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                {activeRisk?.icon}
                <div className="text-left">
                  <span className="text-[10px] font-bold uppercase tracking-wider opacity-75 block font-mono">ผลการประเมินความเสี่ยง</span>
                  <h4 className="text-sm font-bold font-sans">{activeRisk?.label}</h4>
                </div>
              </div>
              <div className="h-2.5 w-16 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${activeRisk?.pillColor}`}
                  style={{
                    width: currentAnalysis.riskLevel === "High" ? "100%" : currentAnalysis.riskLevel === "Medium" ? "60%" : "25%"
                  }}
                />
              </div>
            </div>
            <p className="text-xs leading-relaxed opacity-95 font-sans">
              {currentAnalysis.riskExplanation}
            </p>
          </div>

          {/* Key Facts Summary */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3 text-left">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono flex items-center gap-1.5">
              <List className="w-4 h-4 text-indigo-500" />
              ข้อเท็จจริงสำคัญจากปากคำ (Key Facts)
            </h4>
            <div className="space-y-1.5 pt-1">
              {currentAnalysis.keyFacts.map((fact, index) => (
                <div key={index} className="flex items-start gap-2 text-xs text-slate-600 font-sans leading-relaxed">
                  <span className="text-indigo-500 mt-0.5">•</span>
                  <span>{fact}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Relevant Articles / Provisions */}
          {currentAnalysis.relevantArticles && currentAnalysis.relevantArticles.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3 text-left">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono flex items-center gap-1.5">
                <Bookmark className="w-4 h-4 text-blue-500" />
                ข้อบังคับและข้อกฎหมายที่อ้างอิง (References)
              </h4>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {currentAnalysis.relevantArticles.map((art, index) => (
                  <span
                    key={index}
                    className="bg-blue-50 border border-blue-100 text-blue-800 px-2.5 py-1 rounded-lg text-xs font-medium font-sans flex items-center gap-1"
                  >
                    <Scale className="w-3.5 h-3.5 text-blue-500" />
                    {art}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Actionable Recommendations Checklists */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4 text-left">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono flex items-center gap-1.5">
                <CheckSquare className="w-4 h-4 text-emerald-500" />
                ขั้นตอนปฏิบัติแนะนำทางกฎหมาย (Next Steps)
              </h4>
              <span className="text-[10px] text-slate-400 font-mono">สามารถทำตามลำดับได้</span>
            </div>
            <div className="space-y-3 pt-1">
              {currentAnalysis.recommendations.map((rec, index) => (
                <div
                  key={index}
                  className="flex items-start space-x-2.5 bg-slate-50/50 p-2.5 rounded-xl border border-slate-100 hover:border-slate-200 transition"
                >
                  <div className="bg-indigo-100 text-indigo-700 rounded-lg w-5 h-5 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                    {index + 1}
                  </div>
                  <span className="text-xs text-slate-700 font-sans leading-relaxed">{rec}</span>
                </div>
              ))}
            </div>
          </div>

        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm h-[320px] flex flex-col justify-center items-center text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center">
            <Scale className="w-7 h-7 text-slate-400" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-800 font-sans">
              ยังไม่มีรายงานผลวิเคราะห์ทางกฎหมายรายกรณี
            </h4>
            <p className="text-slate-400 text-xs mt-1.5 max-w-xs leading-relaxed font-sans">
              พิมพ์บอกเล่าปัญหาทางกฎหมายหรือคำถามในช่องแชต บอทจะวิเคราะห์สรุปรูปคดี ความเสี่ยง และอ้างอิงมาตราข้อกฎหมายให้คุณทราบทันที
            </p>
          </div>
        </div>
      )}

    </div>
  );
}
