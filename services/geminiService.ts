import { GoogleGenAI, Type } from "@google/genai";

export const getMathExplanation = async (expression: string, result: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Explain the math calculation: ${expression} = ${result}. Provide a brief step-by-step breakdown and one helpful tip related to this type of math.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            explanation: { type: Type.STRING },
            steps: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            tips: { type: Type.STRING }
          },
          required: ["explanation", "steps"]
        }
      }
    });

    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Failed to get explanation from AI.");
  }
};

export const solveWordProblem = async (problem: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: `Solve this math word problem: "${problem}". Provide the final answer, the equation used, and a clear explanation.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answer: { type: Type.STRING },
            equation: { type: Type.STRING },
            explanation: { type: Type.STRING }
          },
          required: ["answer", "equation", "explanation"]
        }
      }
    });

    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Failed to solve problem.");
  }
};