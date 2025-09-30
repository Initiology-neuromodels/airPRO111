import { openaiService } from "./openai";
import { storage } from "./storage";
import type { Integration } from "@shared/schema";

export class TelegramBotService {
  private integrations = new Map<string, Integration>();

  async initializeBot(integration: Integration) {
    if (integration.type !== 'telegram') return;

    const config = integration.config as any;
    const { botToken, assistantId, openaiApiKey } = config;

    if (!botToken || !assistantId || !openaiApiKey) {
      console.error('Missing required Telegram bot configuration:', { 
        botToken: !!botToken, 
        assistantId: !!assistantId, 
        openaiApiKey: !!openaiApiKey 
      });
      return;
    }

    // Set OpenAI API key for this bot
    openaiService.setApiKey(openaiApiKey);

    // Store integration for message handling
    this.integrations.set(botToken, integration);

    console.log(`✅ Telegram bot initialized for integration ${integration.id}`);
  }

  async setWebhook(botToken: string, webhookUrl: string): Promise<boolean> {
    try {
      const response = await fetch(`https://api.telegram.org/bot${botToken}/setWebhook`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          url: webhookUrl,
          allowed_updates: ['message', 'edited_message'],
        }),
      });

      const result = await response.json();
      
      if (result.ok) {
        console.log(`✅ Webhook set successfully for bot ${botToken.substring(0, 10)}...`);
        return true;
      } else {
        console.error('Failed to set webhook:', result);
        return false;
      }
    } catch (error) {
      console.error('Error setting webhook:', error);
      return false;
    }
  }

  async getBotInfo(botToken: string): Promise<any> {
    try {
      const response = await fetch(`https://api.telegram.org/bot${botToken}/getMe`);
      const result = await response.json();
      
      if (result.ok) {
        return result.result;
      } else {
        throw new Error(result.description || 'Failed to get bot info');
      }
    } catch (error) {
      console.error('Error getting bot info:', error);
      throw error;
    }
  }

  async handleMessage(update: any, webhookToken?: string) {
    try {
      const message = update.message;
      if (!message || !message.text) return;

      const chatId = message.chat.id;
      const userText = message.text;
      
      // Use webhook token if provided, otherwise try to find it
      const botToken = webhookToken || this.findBotTokenByUpdate(update);

      if (!botToken) {
        console.error('Bot token not found for update');
        return;
      }

      // Find integration in database by bot token
      const { storage } = await import('./storage');
      const integrations = await storage.getAllIntegrations();
      const integration = integrations.find((int: any) => 
        int.type === 'telegram' && int.config?.botToken === botToken
      );
      
      if (!integration) {
        console.error('Integration not found for bot token');
        return;
      }

      const config = integration.config as any;
      const { assistantId, openaiApiKey } = config;

      console.log('🤖 Telegram bot processing message:');
      console.log('- Integration found:', integration.name);
      console.log('- Assistant ID:', assistantId);
      console.log('- API Key exists:', !!openaiApiKey);
      console.log('- API Key length:', openaiApiKey?.length || 0);

      if (!openaiApiKey) {
        console.error('❌ No OpenAI API key found in integration config');
        await this.sendMessage(botToken, chatId, 'Ошибка: не настроен OpenAI API ключ для этого бота.');
        return;
      }

      if (!assistantId) {
        console.error('❌ No assistant ID found in integration config');
        await this.sendMessage(botToken, chatId, 'Ошибка: не выбран ассистент для этого бота.');
        return;
      }

      // Set OpenAI API key
      openaiService.setApiKey(openaiApiKey);

      // Send typing indicator
      await this.sendChatAction(botToken, chatId, 'typing');

      // Create or get thread for this chat
      let threadId = await this.getOrCreateThread(chatId.toString());

      // Send message to OpenAI assistant using runAssistant method
      try {
        await openaiService.sendMessage(threadId, userText);
        const response = await openaiService.runAssistant(threadId, assistantId);
        
        if (response) {
          const responseText = response.content[0]?.text?.value || 'Извините, не удалось получить ответ.';
          await this.sendMessage(botToken, chatId, responseText);
        } else {
          await this.sendMessage(botToken, chatId, 'Извините, произошла ошибка при обработке вашего сообщения.');
        }
      } catch (openaiError: any) {
        console.error('🚨 OpenAI API error details:');
        console.error('- Error message:', openaiError?.message);
        console.error('- Error code:', openaiError?.code);
        console.error('- Error status:', openaiError?.status);
        console.error('- Full error:', openaiError);
        
        let errorMessage = 'Извините, произошла ошибка при обращении к ассистенту.';
        
        if (openaiError?.message?.includes('API key')) {
          errorMessage = 'Ошибка: неверный OpenAI API ключ. Проверьте настройки.';
        } else if (openaiError?.message?.includes('assistant')) {
          errorMessage = 'Ошибка: ассистент не найден. Проверьте ID ассистента.';
        } else if (openaiError?.code === 'rate_limit_exceeded') {
          errorMessage = 'Слишком много запросов. Попробуйте через минуту.';
        }
        
        await this.sendMessage(botToken, chatId, errorMessage);
      }

    } catch (error) {
      console.error('Error handling Telegram message:', error);
    }
  }

  private findBotTokenByUpdate(update: any): string | null {
    // In a real implementation, you'd need to identify which bot token to use
    // For now, return the first available token
    return Array.from(this.integrations.keys())[0] || null;
  }

  private async getOrCreateThread(chatId: string): Promise<string> {
    try {
      // Try to get existing thread from storage
      // For simplicity, create a new thread each time
      // In production, you'd want to store chat-thread mappings
      const thread = await openaiService.createThread();
      return thread.id;
    } catch (error) {
      console.error('Error creating thread:', error);
      throw error;
    }
  }

  private async sendMessage(botToken: string, chatId: number, text: string) {
    try {
      const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: text,
          parse_mode: 'Markdown',
        }),
      });

      const result = await response.json();
      if (!result.ok) {
        console.error('Failed to send message:', result);
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
  }

  private async sendChatAction(botToken: string, chatId: number, action: string) {
    try {
      await fetch(`https://api.telegram.org/bot${botToken}/sendChatAction`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: chatId,
          action: action,
        }),
      });
    } catch (error) {
      console.error('Error sending chat action:', error);
    }
  }

  async removeIntegration(botToken: string) {
    this.integrations.delete(botToken);
    
    // Remove webhook
    try {
      await fetch(`https://api.telegram.org/bot${botToken}/deleteWebhook`);
      console.log(`✅ Webhook removed for bot ${botToken.substring(0, 10)}...`);
    } catch (error) {
      console.error('Error removing webhook:', error);
    }
  }

  async publishAutopost(botToken: string, chatId: string, content: string, metadata?: any): Promise<boolean> {
    try {
      console.log(`📤 Publishing autopost to Telegram chat ${chatId}`);
      
      // Prepare message with attachments if any
      const messageData: any = {
        chat_id: chatId,
        text: content,
        parse_mode: 'Markdown',
      };

      // Add media if present in metadata
      if (metadata?.mediaUrls?.length > 0) {
        // For simplicity, we'll send text first and then media
        // In production, you might want to use sendMediaGroup for multiple media
        const firstMediaUrl = metadata.mediaUrls[0];
        
        if (firstMediaUrl.endsWith('.jpg') || firstMediaUrl.endsWith('.png') || firstMediaUrl.endsWith('.gif')) {
          messageData.photo = firstMediaUrl;
        } else if (firstMediaUrl.endsWith('.mp4') || firstMediaUrl.endsWith('.mov')) {
          messageData.video = firstMediaUrl;
        }
      }

      const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messageData),
      });

      const result = await response.json();
      
      if (result.ok) {
        console.log(`✅ Autopost published successfully to chat ${chatId}`);
        return true;
      } else {
        console.error('Failed to publish autopost:', result);
        return false;
      }
    } catch (error) {
      console.error('Error publishing autopost:', error);
      return false;
    }
  }
}

export const telegramBotService = new TelegramBotService();