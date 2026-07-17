import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Web manifest for PWA installation
  app.get("/manifest.json", (req, res) => {
    res.json({
      name: "สำนักงานกฎหมายตรีเทพพิทักษ์ทนายความ",
      short_name: "ตรีเทพพิทักษ์",
      description: "ระบบแชตบอทผู้ช่วยวิเคราะห์กฎหมายอัจฉริยะ โดยทนายมนต์ชัย จากสำนักกฎหมายตรีเทพพิทักษ์ทนายความ",
      start_url: "/",
      display: "standalone",
      background_color: "#0B1A30",
      theme_color: "#0B1A30",
      icons: [
        {
          src: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 500 500'><rect width='500' height='500' fill='%230B1A30'/><circle cx='250' cy='250' r='220' fill='none' stroke='%23D4AF37' stroke-width='12'/><path d='M 130 190 Q 250 145 370 190' fill='none' stroke='%23D4AF37' stroke-width='10'/><line x1='250' y1='400' x2='250' y2='70' stroke='%23D4AF37' stroke-width='6'/></svg>",
          sizes: "512x512",
          type: "image/svg+xml",
          purpose: "any maskable"
        }
      ]
    });
  });

  // Helper to initialize Gemini lazily
  let aiClient: GoogleGenAI | null = null;
  function getGeminiClient() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required. Please set it in the Secrets panel.");
    }
    if (!aiClient) {
      aiClient = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
    return aiClient;
  }

  // API Route for legal consultation and reference analysis
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, history, persona, referenceDocuments, clientProfile } = req.body;

      if (!message) {
        return res.status(400).json({ error: "Message is required" });
      }

      const ai = getGeminiClient();

      // Configure Legal Personas System Instructions
      const personaInstructions = {
        legal_ai: "คุณคือ 'ทนายมนต์ชัย จากสำนักกฎหมายตรีเทพพิทักษ์ทนายความ' ทนายความผู้เชี่ยวชาญการวิเคราะห์และตอบคำถามกฎหมายตามคลังข้อมูลอ้างอิงและประมวลกฎหมายของไทย มีจรรยาบรรณวิชาชีพสูง สุภาพ นิ่ง รอบคอบ เป็นมิตรและมีหลักการ อ้างอิงคำตอบอย่างตรงไปตรงมาจากข้อมูลที่ส่งให้เป็นอันดับแรก หากไม่มีข้อมูลในเอกสารอ้างอิง ให้ตอบตามพจนานุกรมกฎหมายและประมวลกฎหมายของไทยอย่างชัดเจนและมีหลักเกณฑ์"
      };

      const selectedPersonaInstruction = personaInstructions[persona as keyof typeof personaInstructions] || personaInstructions.legal_ai;

      // Extract details from client profile
      let clientProfileContext = "";
      if (clientProfile && clientProfile.name) {
        clientProfileContext = `### ข้อมูลผู้ติดต่อลูกความในเซสชันนี้:\n- ชื่อลูกความ: ${clientProfile.name}\n- เบอร์โทรศัพท์: ${clientProfile.phone}\n\nกรุณาเรียกหรือกล่าวถึงผู้ใช้งานด้วยชื่อของเขาเพื่อความสุภาพเป็นกันเองและเป็นส่วนตัวเสมอ โดยใช้คำว่า "คุณ ${clientProfile.name}" เสมอเมื่อมีจังหวะพูดคุยที่เหมาะสม และตระหนักว่าลูกความได้แนะนำตัวและลงทะเบียนเบอร์ติดต่อเรียบร้อยแล้ว\n`;
      }

      // Extract details from reference documents uploaded/pasted by the user in this session
      let documentsContext = "";
      if (referenceDocuments && Array.isArray(referenceDocuments) && referenceDocuments.length > 0) {
        documentsContext = "### เอกสารอ้างอิงและคลังข้อมูลเพิ่มเติมที่ผู้ใช้อัปโหลดไว้ในเซสชันนี้ (กรุณาใช้ข้อมูลต่อไปนี้ประกอบการวิเคราะห์คำตอบเป็นอันดับแรก):\n";
        referenceDocuments.forEach((doc: any, index: number) => {
          documentsContext += `\n[เอกสารที่ ${index + 1}] หัวข้อ: ${doc.title}\nเนื้อหาหลัก:\n${doc.content}\n-----------------------------------\n`;
        });
      }

      const systemInstruction = `
${selectedPersonaInstruction}

${clientProfileContext}

${documentsContext ? documentsContext : "คุณสามารถอ้างอิงตามประมวลกฎหมายและหลักการทั่วไปของกฎหมายไทยเป็นหลัก"}

หน้าที่สำคัญของคุณ:
1. วิเคราะห์ข้อเท็จจริงล่าสุดของผู้ใช้อย่างรอบคอบและรอบด้าน
2. หากมีเอกสารอ้างอิงอัปโหลด (ข้อมูลอ้างอิง) ให้ค้นหาข้อมูลหรือมาตราในเอกสารอ้างอิงที่เกี่ยวข้องกับประเด็นคำถามของผู้ใช้เป็นอันดับแรกเพื่อมาอ้างอิงและตอบกลับอย่างตรงประเด็น หากไม่มีข้อมูลในเอกสารอ้างอิง ให้ตอบตามพจนานุกรมกฎหมายและประมวลกฎหมายของไทยโดยชี้แจงตามจริง
3. ประเมินความเสี่ยงทางกฎหมาย (Risk Assessment) ออกเป็น 3 ระดับ: Low (ความเสี่ยงต่ำ/จัดการได้ทั่วไป), Medium (ความเสี่ยงปานกลาง/ต้องเริ่มดำเนินการทางเอกสารหรือปรึกษาทนาย), High (ความเสี่ยงสูง/เสี่ยงถูกฟ้องร้อง คุกคาม มีคดีความ หรือทรัพย์สินเสียหายหนัก ควรรีบส่งโนติสหรือพบทนายทันที)
4. อธิบายเหตุผลของความเสี่ยง สรุปข้อเท็จจริง ระบุข้อกฎหมาย/มาตรา/หัวข้อเอกสารที่เกี่ยวข้อง และให้ข้อแนะนำขั้นตอนถัดไป (Actionable Recommendations) เป็นข้อๆ
5. ตอบกลับผู้ใช้ในรูปแบบภาษาไทยที่เป็นธรรมชาติ น่าเชื่อถือ กระชับและสุภาพ โดยนำข้อมูลส่วนบุคคลของผู้ใช้ (ถ้ามี) มาใช้อย่างเหมาะสม เช่น เรียกชื่อ "คุณ ${clientProfile?.name || 'ลูกค้า'}"
6. ส่งผลลัพธ์กลับมาในรูปแบบ JSON ตาม Schema ที่กำหนดไว้เท่านั้น ห้ามใส่ข้อความอื่นนอกเหนือจาก JSON ห้ามใส่ markdown code blocks หรืออักษรตกแต่งอื่นๆ

หมายเหตุ: คะแนนระดับความเสี่ยงและการประเมินความเสี่ยงต้องยึดตามข้อเท็จจริงในคำพูดล่าสุดของผู้ใช้`;

      // Format previous history for Gemini
      const contents = [];
      if (history && Array.isArray(history)) {
        for (const turn of history) {
          contents.push({
            role: turn.role === "user" ? "user" : "model",
            parts: [{ text: typeof turn.content === "string" ? turn.content : JSON.stringify(turn.content) }]
          });
        }
      }
      contents.push({
        role: "user",
        parts: [{ text: message }]
      });

      // Call Gemini 3.5-flash with structured JSON response
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            required: ["reply", "legalAnalysis"],
            properties: {
              reply: {
                type: Type.STRING,
                description: "ข้อความภาษาไทยตอบกลับผู้ใช้แบบเป็นธรรมชาติ สุภาพ ชี้แจงคำแนะนำทางกฎหมายเบื้องต้นตามบทบาทของทนาย/ที่ปรึกษา"
              },
              legalAnalysis: {
                type: Type.OBJECT,
                required: ["riskLevel", "riskExplanation", "relevantArticles", "keyFacts", "recommendations", "summary"],
                properties: {
                  riskLevel: {
                    type: Type.STRING,
                    description: "ระดับความเสี่ยงทางกฎหมาย: 'Low', 'Medium', 'High'"
                  },
                  riskExplanation: {
                    type: Type.STRING,
                    description: "บทสรุปวิเคราะห์อธิบายความเสี่ยงทางกฎหมายหรือทางธุรกิจในเรื่องดังกล่าว (ในภาษาไทย)"
                  },
                  relevantArticles: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "มาตรากฎหมาย ข้อบังคับ หรือหัวข้อจากเอกสารที่เกี่ยวข้องอย่างยิ่งยวด (เช่น ประมวลกฎหมายแพ่งและพาณิชย์ มาตรา 420, หรือหัวข้อในเอกสารอ้างอิง)"
                  },
                  keyFacts: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "ข้อเท็จจริงสำคัญ 2-4 ข้อที่สรุปได้จากสถานการณ์ของผู้พูด"
                  },
                  recommendations: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "ขั้นตอนแนะนำหรือแนวทางปฏิบัติถัดไป (Actionable Advice) เป็นข้อๆ (3-5 ขั้นตอนย่อย)"
                  },
                  summary: {
                    type: Type.STRING,
                    description: "สรุปประเด็นปัญหาของผู้ใช้สั้นๆ ภายในหนึ่งประโยค"
                  }
                }
              }
            }
          }
        }
      });

      const responseText = response.text;
      if (!responseText) {
        throw new Error("No response from Gemini");
      }

      // Parse JSON from response
      const parsedData = JSON.parse(responseText.trim());
      res.json(parsedData);

    } catch (error: any) {
      console.error("API error:", error);
      res.status(500).json({
        error: "เกิดข้อผิดพลาดในการประมวลผลกฎหมาย",
        details: error.message || error
      });
    }
  });

  // Serve static files / Vite middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
