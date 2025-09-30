import { GoogleGenAI } from "@google/genai";

export class GeminiService {
  private client: GoogleGenAI | null = null;

  constructor(apiKey?: string) {
    if (apiKey || process.env.GOOGLE_AI_API_KEY) {
      this.client = new GoogleGenAI({ 
        apiKey: apiKey || process.env.GOOGLE_AI_API_KEY || "" 
      });
    }
  }

  setApiKey(apiKey: string) {
    console.log('🔑 Setting Gemini API key, length:', apiKey?.length || 0);
    if (!apiKey || apiKey.length < 10) {
      console.error('❌ Invalid Gemini API key provided');
      throw new Error('Invalid Gemini API key');
    }
    
    this.client = new GoogleGenAI({ apiKey });
  }

  async chatCompletion(messages: Array<{ role: string; content: string }>, model?: string) {
    if (!this.client) {
      throw new Error('Gemini API key not configured');
    }

    try {
      const modelName = model || 'gemini-2.5-flash';
      console.log(`Using Gemini model: ${modelName}`);

      // Convert messages to Gemini format
      const geminiMessages = messages.map(msg => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      }));

      // Combine all messages into a single prompt for Gemini
      const prompt = messages.map(msg => 
        `${msg.role === 'system' ? 'Инструкции системы' : 
          msg.role === 'user' ? 'Пользователь' : 'Ассистент'}: ${msg.content}`
      ).join('\n\n');

      const response = await this.client.models.generateContent({
        model: modelName,
        contents: prompt,
      });

      return response.text || "Извините, не удалось получить ответ от Gemini.";
    } catch (error) {
      console.error("Error in Gemini chat completion:", error);
      throw new Error(`Ошибка Gemini API: ${error instanceof Error ? error.message : 'Неизвестная ошибка'}`);
    }
  }

  async summarizeText(text: string, model?: string): Promise<string> {
    if (!this.client) {
      throw new Error('Gemini API key not configured');
    }

    try {
      const modelName = model || 'gemini-2.5-flash';
      const prompt = `Пожалуйста, кратко изложите следующий текст, сохранив ключевые моменты:\n\n${text}`;

      const response = await this.client.models.generateContent({
        model: modelName,
        contents: prompt,
      });

      return response.text || "Не удалось создать резюме";
    } catch (error) {
      console.error("Error in Gemini summarization:", error);
      throw new Error(`Ошибка обобщения Gemini: ${error instanceof Error ? error.message : 'Неизвестная ошибка'}`);
    }
  }

  async analyzeImage(imageBase64: string, prompt?: string, model?: string): Promise<string> {
    if (!this.client) {
      throw new Error('Gemini API key not configured');
    }

    try {
      const modelName = model || 'gemini-2.5-pro';
      const analysisPrompt = prompt || 'Проанализируйте это изображение подробно и опишите его ключевые элементы, контекст и любые примечательные аспекты.';

      const contents = [
        {
          inlineData: {
            data: imageBase64,
            mimeType: "image/jpeg",
          },
        },
        analysisPrompt
      ];

      const response = await this.client.models.generateContent({
        model: modelName,
        contents: contents,
      });

      return response.text || "Не удалось проанализировать изображение";
    } catch (error) {
      console.error("Error in Gemini image analysis:", error);
      throw new Error(`Ошибка анализа изображения Gemini: ${error instanceof Error ? error.message : 'Неизвестная ошибка'}`);
    }
  }

  // Check if Gemini API is configured
  isConfigured(): boolean {
    return this.client !== null;
  }
}

export const geminiService = new GeminiService();