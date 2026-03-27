import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface FileData {
  inlineData: {
    data: string;
    mimeType: string;
  };
}

export async function askGemini(prompt: string, files: FileData[]) {
  try {
    const model = ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            ...files,
            { text: prompt }
          ]
        }
      ],
      config: {
        systemInstruction: "You are a helpful assistant that analyzes uploaded files and answers questions about them. Be concise and accurate. If the user asks about something not in the files, let them know, but try to be as helpful as possible with the provided context.",
      }
    });

    const response = await model;
    return response.text || "No response from AI.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
}
