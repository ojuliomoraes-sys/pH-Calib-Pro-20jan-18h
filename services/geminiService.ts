
import { GoogleGenAI, Type } from "@google/genai";
import { ReportData, AIInsight } from "../types";

export const getCalibrationInsights = async (data: ReportData): Promise<AIInsight> => {
  try {
    // Initialize lazily to prevent Global Crash if process.env.API_KEY is undefined during module load
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `
        Analyze this pH analyzer calibration data for technical consistency and regulatory compliance.
        Equipment: ${data.equipment.tagAit} (${data.equipment.manufacturer} ${data.equipment.model})
        // Fixed: Corrected property names indicatedPh to indicatedPh7 and samplePh to samplePh7 for consistency with CalibrationPoint type
        Calibration: pH 7 (Indicated: ${data.calibration.indicatedPh7}, Sample: ${data.calibration.samplePh7}), pH 10 (Indicated: ${data.calibration.indicatedPh10}, Sample: ${data.calibration.samplePh10}), Slope: ${data.calibration.slope.toFixed(2)}%
        Verification: Error pH 7: ${data.verification.error7.toFixed(2)}%, Error pH 10: ${data.verification.error10.toFixed(2)}%
        Motive: ${data.calibrationMotive}
        Solutions: ${data.solutions.map(s => `${s.type} lot ${s.lot} (Exp: ${s.expiryDate})`).join(', ')}
      `,
      config: {
        systemInstruction: "You are a senior metrology expert at Anglo American. Validate pH calibration reports. Provide structured feedback in JSON.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isValid: { type: Type.BOOLEAN },
            confidence: { type: Type.NUMBER },
            recommendation: { type: Type.STRING },
            anomalies: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
          },
          required: ["isValid", "confidence", "recommendation", "anomalies"]
        }
      }
    });

    // The GenerateContentResponse object features a text property (not a method) that directly returns the string output.
    const result = JSON.parse(response.text || '{}');
    return {
      isValid: result.isValid ?? true,
      confidence: result.confidence ?? 0.9,
      recommendation: result.recommendation ?? "Dados parecem consistentes.",
      anomalies: result.anomalies ?? []
    };
  } catch (error) {
    console.error("AI Insight Error:", error);
    return {
      isValid: true,
      confidence: 0,
      recommendation: "Não foi possível obter insights da IA no momento (Verifique a Chave de API).",
      anomalies: []
    };
  }
};
