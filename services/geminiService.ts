import { GoogleGenAI, Type } from "@google/genai";

// The API key is injected at runtime by the platform, so we don't need to check for it here.
// The previous check was causing the app to crash on load.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

interface ExtractedData {
  taxBase: number | null;
  oib: string | null;
  period: string | null;
}

export const analyzeInvoice = async (base64Data: string, mimeType: string): Promise<ExtractedData> => {
  const model = 'gemini-2.5-flash';
  
  const prompt = `You are an expert OCR system for Croatian financial documents. Analyze the attached invoice from Booking.com for a private landlord in Croatia and extract the required information.
    
Extraction rules:
- **taxBase**: This is the tax base (Porezna osnovica). It must be the value from the "Provizija" column corresponding to the "Rezervacije" row. Crucially, **exclude** any separate bank/collection fees (often listed as 'Naplata'). If both "Rezervacije" and "Naplata" items exist, use only the "Rezervacije" commission amount. If not found, the value should be null.
- **oib**: This is the landlord's 11-digit OIB (Osobni Identifikacijski Broj). If not found, the value should be null.
- **period**: This is the accounting period. It must be in MM/YYYY format. If not found, the value should be null.`;

  const filePart = {
    inlineData: {
      data: base64Data,
      mimeType: mimeType,
    },
  };
  
  const textPart = {
    text: prompt,
  };

  try {
    const response = await ai.models.generateContent({
        model: model,
        contents: { parts: [filePart, textPart] },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    taxBase: { type: Type.NUMBER, description: "The total tax base. Should be null if not found." },
                    oib: { type: Type.STRING, description: "The 11-digit OIB. Should be null if not found." },
                    period: { type: Type.STRING, description: "The accounting period in MM/YYYY format. Should be null if not found." },
                },
            }
        }
    });
    
    const data = JSON.parse(response.text);
    
    return {
        taxBase: data.taxBase !== null ? Number(data.taxBase) : null,
        oib: data.oib || null,
        period: data.period || null
    };

  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new Error("Failed to analyze invoice with Gemini API.");
  }
};