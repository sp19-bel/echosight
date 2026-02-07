import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SAFETY_PROMPT = "Identify immediate obstacles, trip hazards, or readable text. Keep the response under 10 words. Be direct.";
const EXPLORE_PROMPT = "Describe the scene's atmosphere, colors, and lighting poetically. Be brief but vivid.";

/**
 * Analyzes an image using Gemini Flash.
 * @param base64Image The base64 encoded image string.
 * @param promptType 'SAFETY' | 'EXPLORE' | 'CUSTOM'
 * @param customPrompt Optional custom prompt for voice queries
 */
export const analyzeImage = async (
  base64Image: string,
  promptType: 'SAFETY' | 'EXPLORE' | 'CUSTOM',
  customPrompt?: string
): Promise<string> => {
  try {
    const cleanBase64 = base64Image.split(',')[1] || base64Image;

    let promptText = "";
    switch (promptType) {
      case 'SAFETY':
        promptText = SAFETY_PROMPT;
        break;
      case 'EXPLORE':
        promptText = EXPLORE_PROMPT;
        break;
      case 'CUSTOM':
        promptText = customPrompt || "Describe this image.";
        break;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: cleanBase64
            }
          },
          {
            text: promptText
          }
        ]
      }
    });

    return response.text || "No description available.";
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    
    // Gracefully handle 429 (Quota Exceeded)
    if (error.toString().includes('429') || error.status === 'RESOURCE_EXHAUSTED' || error.message?.includes('quota')) {
      return "Quota limit reached. Please wait a moment.";
    }

    return "Error analyzing image. Please try again.";
  }
};