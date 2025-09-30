import whatsappWebJS from 'whatsapp-web.js';
const { Client, LocalAuth } = whatsappWebJS;
import { openaiService } from "./openai";
import { storage } from "./storage";
import type { Integration } from "@shared/schema";
import qrcode from 'qrcode-terminal';

export class WhatsAppBotService {
  private clients = new Map<string, any>();
  private integrations = new Map<string, Integration>();
  private chatThreads = new Map<string, string>(); // chatId -> threadId
  private qrCodes = new Map<string, string>(); // integrationId -> qr code

  async initializeBot(integration: Integration) {
    if (integration.type !== 'whatsapp') return;

    const config = integration.config as any;
    const { assistantId, openaiApiKey, sessionName } = config;

    if (!assistantId || !openaiApiKey) {
      console.error('Missing required WhatsApp bot configuration:', { 
        assistantId: !!assistantId, 
        openaiApiKey: !!openaiApiKey 
      });
      return;
    }

    // Create WhatsApp client with session
    const client = new Client({
      authStrategy: new LocalAuth({
        clientId: sessionName || integration.id,
      }),
      puppeteer: {
        headless: true,
        executablePath: 'chromium',
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu',
          '--disable-web-security',
          '--disable-features=VizDisplayCompositor',
          '--disable-background-timer-throttling',
          '--disable-backgrounding-occluded-windows',
          '--disable-renderer-backgrounding',
          '--use-gl=swiftshader'
        ]
      }
    });

    // Store integration and client
    this.integrations.set(integration.id, integration);
    this.clients.set(integration.id, client);

    // Set up event handlers
    client.on('qr', (qr) => {
      console.log('📱 WhatsApp QR Code for integration:', integration.name);
      qrcode.generate(qr, { small: true });
      console.log('Scan this QR code with WhatsApp on your phone');
      // Store QR code for API access
      this.qrCodes.set(integration.id, qr);
    });

    client.on('ready', () => {
      console.log(`✅ WhatsApp bot ready for integration ${integration.id}`);
      // Clear QR code when authenticated
      this.qrCodes.delete(integration.id);
    });

    client.on('authenticated', () => {
      console.log('🔐 WhatsApp bot authenticated');
    });

    client.on('auth_failure', (msg) => {
      console.error('❌ WhatsApp authentication failed:', msg);
    });

    client.on('message', async (message: Message) => {
      await this.handleMessage(integration.id, message);
    });

    client.on('disconnected', (reason) => {
      console.log('❌ WhatsApp client disconnected:', reason);
    });

    // Initialize client
    try {
      await client.initialize();
      console.log(`🚀 WhatsApp client initialized for ${integration.name}`);
    } catch (error) {
      console.error('❌ Failed to initialize WhatsApp client:', error);
    }
  }

  async handleMessage(integrationId: string, message: any) {
    try {
      const integration = this.integrations.get(integrationId);
      const client = this.clients.get(integrationId);
      
      if (!integration || !client) {
        console.error('Integration or client not found:', integrationId);
        return;
      }

      // Skip messages from bot itself
      if (message.fromMe) return;

      // Skip group messages for now (can be enabled later)
      const chat = await message.getChat();
      if (chat.isGroup) return;

      const config = integration.config as any;
      const { assistantId, openaiApiKey } = config;
      const userText = message.body.trim();
      const chatId = message.from;

      console.log('📱 WhatsApp message received:');
      console.log('- Integration:', integration.name);
      console.log('- Chat ID:', chatId);
      console.log('- Message:', userText);
      console.log('- Assistant ID:', assistantId);

      if (!userText || userText.length === 0) {
        return;
      }

      // Set OpenAI API key
      openaiService.setApiKey(openaiApiKey);

      // Send typing indicator
      await chat.sendStateTyping();

      try {
        // Get or create thread for this chat
        let threadId = await this.getOrCreateThread(chatId);

        // Send message to OpenAI assistant using runAssistant method
        await openaiService.sendMessage(threadId, userText);
        const response = await openaiService.runAssistant(threadId, assistantId);
        
        if (response && response.content && response.content[0]) {
          const responseText = response.content[0]?.text?.value || 'Извините, не удалось получить ответ.';
          await message.reply(responseText);
        } else {
          await message.reply('Извините, произошла ошибка при обработке вашего сообщения.');
        }
      } catch (openaiError: any) {
        console.error('🚨 OpenAI API error details:');
        console.error('- Error message:', openaiError?.message);
        console.error('- Error code:', openaiError?.code);
        console.error('- Error status:', openaiError?.status);
        console.error('- Full error:', openaiError);
        
        await message.reply('Извините, произошла ошибка при обработке вашего сообщения. Попробуйте позже.');
      }
    } catch (error) {
      console.error('❌ Error handling WhatsApp message:', error);
    }
  }

  private async getOrCreateThread(chatId: string): Promise<string> {
    // Check if thread exists for this chat
    if (this.chatThreads.has(chatId)) {
      return this.chatThreads.get(chatId)!;
    }

    // Create new thread
    const thread = await openaiService.createThread();
    this.chatThreads.set(chatId, thread.id);
    
    console.log(`Thread created for WhatsApp chat ${chatId}: ${thread.id}`);
    return thread.id;
  }

  async stopBot(integrationId: string) {
    const client = this.clients.get(integrationId);
    if (client) {
      try {
        await client.destroy();
        this.clients.delete(integrationId);
        this.integrations.delete(integrationId);
        console.log(`✅ WhatsApp bot stopped for integration ${integrationId}`);
      } catch (error) {
        console.error('❌ Error stopping WhatsApp bot:', error);
      }
    }
  }

  async getQRCode(integrationId: string): Promise<string | null> {
    // Return stored QR code if available
    return this.qrCodes.get(integrationId) || null;
  }

  // Get QR code as data URL for display
  async getQRCodeDataURL(integrationId: string): Promise<string | null> {
    const qrText = this.qrCodes.get(integrationId);
    if (!qrText) return null;
    
    try {
      const QRCode = await import('qrcode');
      const dataURL = await QRCode.toDataURL(qrText, {
        width: 256,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });
      return dataURL;
    } catch (error) {
      console.error('Error generating QR code data URL:', error);
      return null;
    }
  }

  async getBotStatus(integrationId: string): Promise<string> {
    const client = this.clients.get(integrationId);
    if (!client) return 'not_initialized';

    const state = await client.getState();
    return state || 'unknown';
  }

  async sendTestMessage(integrationId: string, phoneNumber: string, message: string): Promise<boolean> {
    const client = this.clients.get(integrationId);
    if (!client) return false;

    try {
      const chatId = phoneNumber.includes('@c.us') ? phoneNumber : `${phoneNumber}@c.us`;
      await client.sendMessage(chatId, message);
      return true;
    } catch (error) {
      console.error('❌ Error sending test message:', error);
      return false;
    }
  }
}

export const whatsappBotService = new WhatsAppBotService();