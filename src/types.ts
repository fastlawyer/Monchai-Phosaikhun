export interface LegalAnalysis {
  riskLevel: "Low" | "Medium" | "High";
  riskExplanation: string; // คำอธิบายความเสี่ยงทางกฎหมาย
  relevantArticles: string[]; // มาตรากฎหมายหรือหัวข้อเอกสารที่เกี่ยวข้อง
  keyFacts: string[]; // ข้อเท็จจริงสำคัญที่สรุปได้จากผู้ใช้
  recommendations: string[]; // คำแนะนำขั้นตอนถัดไป (Actionable Next Steps)
  summary: string; // สรุปประเด็นสั้นๆ
}

export interface DocumentItem {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}

export interface Message {
  id: string;
  role: "user" | "model";
  content: string;
  timestamp: string;
  legalAnalysis?: LegalAnalysis;
}

export type PersonaId = "legal_ai";

export interface Persona {
  id: PersonaId;
  name: string;
  title: string;
  description: string;
  avatar: string;
  accentColor: string;
  borderColor: string;
  bgColor: string;
  textColor: string;
  tagline: string;
  welcomeMessage: string;
}
