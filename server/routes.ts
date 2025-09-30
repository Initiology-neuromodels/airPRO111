import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { openaiService } from "./openai";
import { geminiService } from "./gemini";
import { ObjectStorageService } from "./objectStorage";
import { GoogleDocsService } from "./googleDocs";
import { AuthService } from "./auth";
import { whatsappBotService } from "./whatsappBot";
import { googleOAuthService } from "./googleOAuth";
import { insertUserSchema, insertAssistantSchema, insertConversationSchema, insertGoogleDocsDocumentSchema, loginSchema, registerSchema, telegramIntegrationSchema, vkIntegrationSchema, whatsappIntegrationSchema, openaiIntegrationSchema, insertChatLogSchema, insertPlanSchema, insertAnnouncementSchema, createAutopostSchema, insertLessonSchema, insertUserLessonProgressSchema, insertSiteContentSchema, sessions, type Session } from "@shared/schema";
import { z } from "zod";
import { v4 as uuidv4 } from 'uuid';
import type { Request, Response, NextFunction } from "express";
import path from "path";
import fs from "fs";

// Authentication middleware
interface AuthenticatedRequest extends Request {
  user?: any;
}

const authenticateUser = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const sessionId = req.cookies?.sessionId;
  
  console.log(`🔐 Проверка авторизации для ${req.method} ${req.path}`);
  console.log(`🎫 Токен получен: ${token ? 'да' : 'нет'}`);
  console.log(`🍪 Session ID получен: ${sessionId ? 'да' : 'нет'}`);
  
  // Try session authentication first (for admin login-as feature)
  if (sessionId) {
    try {
      const session = await storage.getSession(sessionId);
      if (session && session.expiresAt > new Date()) {
        const user = await storage.getUser(session.userId);
        if (user) {
          req.user = user;
          console.log(`✅ Авторизация по сессии успешна для пользователя ${user.username}`);
          return next();
        }
      } else {
        console.log('🍪 Сессия недействительна или истекла');
      }
    } catch (error) {
      console.log('❌ Ошибка проверки сессии:', error);
    }
  }
  
  // Fall back to token authentication
  if (!token) {
    console.log('❌ Токен не предоставлен');
    return res.status(401).json({ error: 'Токен авторизации не предоставлен' });
  }

  try {
    const user = await AuthService.authenticate(token);
    console.log(`👤 Пользователь найден: ${user ? user.username : 'нет'}`);
    
    if (!user) {
      console.log('❌ Недействительный токен');
      return res.status(401).json({ error: 'Недействительный токен' });
    }
    req.user = user;
    console.log(`✅ Авторизация успешна для пользователя ${user.username}`);
    next();
  } catch (error) {
    console.error('❌ Ошибка при авторизации:', error);
    res.status(401).json({ error: 'Ошибка авторизации' });
  }
};

const requireAdmin = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Требуются права администратора' });
  }
  next();
};

const checkActivationRequired = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const user = req.user;
  if (!user) {
    return res.status(401).json({ error: 'Пользователь не авторизован' });
  }

  // Администраторы и пользователи с активированными планами проходят без проверки
  if (user.role === 'admin' || (user.plan && user.plan !== 'free' && user.planActivatedAt)) {
    return next();
  }

  // Проверяем время создания аккаунта (30 минут)
  const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
  if (user.createdAt && new Date(user.createdAt) < thirtyMinutesAgo) {
    return res.status(403).json({ 
      error: 'Требуется активация',
      message: 'Для продолжения работы необходимо ввести код активации подписки.',
      requiresActivation: true 
    });
  }

  next();
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const data = registerSchema.parse(req.body);
      const result = await AuthService.register(data);
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Ошибка регистрации' });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const data = loginSchema.parse(req.body);
      const result = await AuthService.login(data);
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Ошибка входа' });
    }
  });

  app.post("/api/auth/logout", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (token) {
        await AuthService.logout(token);
      }
      res.json({ message: 'Выход выполнен успешно' });
    } catch (error) {
      res.status(500).json({ error: 'Ошибка при выходе' });
    }
  });

  app.get("/api/auth/me", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      // Получаем актуальную информацию пользователя из базы данных
      const user = await storage.getUser(req.user.id);
      if (!user) {
        return res.status(404).json({ error: "Пользователь не найден" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error getting user info:", error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения информации пользователя' });
    }
  });

  // Google OAuth start route
  app.get("/api/auth/google", async (req, res) => {
    try {
      // Правильное определение URL с учетом HTTPS proxy
      const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol;
      const baseUrl = process.env.PUBLIC_APP_URL || `${proto}://${req.get('host')}`;
      const redirectUri = `${baseUrl}/api/callback`;
      const state = req.query.state || 'login'; // login или register
      
      console.log('🔗 Generating Google OAuth URL with redirect URI:', redirectUri);
      
      const authUrl = await googleOAuthService.getOAuthUrl(redirectUri, state as string);
      res.redirect(authUrl);
    } catch (error) {
      console.error('❌ Error generating Google OAuth URL:', error);
      res.redirect('/?auth=error&message=' + encodeURIComponent('Ошибка настройки OAuth'));
    }
  });

  // Google OAuth callback route
  app.get("/api/callback", async (req, res) => {
    try {
      const { code, state } = req.query;
      
      console.log('🔄 Received OAuth callback with code:', !!code, 'state:', state);
      
      if (!code) {
        return res.status(400).send('Authorization code is required');
      }

      // Правильное определение URL с учетом HTTPS proxy
      const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol;
      const baseUrl = process.env.PUBLIC_APP_URL || `${proto}://${req.get('host')}`;
      const redirectUri = `${baseUrl}/api/callback`;
      
      console.log('🔗 Using redirect URI for token exchange:', redirectUri);
      const result = await googleOAuthService.handleCallback(code as string, redirectUri);

      // Check if this was a registration or login based on state
      const isRegistration = state === 'register';

      // Set authentication token as cookie for frontend to pick up
      res.cookie('auth_token', result.token, {
        httpOnly: false, // Allow frontend to access for bearer token
        secure: false, // Set to true in production with HTTPS
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });

      // Redirect to appropriate page
      if (isRegistration && result.user.role !== 'admin') {
        // New user registration - redirect to plan activation
        res.redirect('/?auth=success&new_user=true');
      } else {
        // Existing user login - redirect to dashboard
        res.redirect('/?auth=success');
      }
    } catch (error) {
      console.error('Google OAuth callback error:', error);
      res.redirect('/?auth=error&message=' + encodeURIComponent(error instanceof Error ? error.message : 'Authentication failed'));
    }
  });

  // Plan activation endpoint
  app.post("/api/auth/activate-plan", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { activationCode } = req.body;
      
      if (!activationCode) {
        return res.status(400).json({ error: 'Код активации обязателен' });
      }

      // Activation codes mapping (stored securely on server)
      const activationCodes: Record<string, { planName: string, planId: string }> = {
        "1962": { planName: "Basic", planId: "basic" },
        "1963": { planName: "PRO", planId: "pro" },
        "1964": { planName: "Premium", planId: "premium" }
      };

      const planInfo = activationCodes[activationCode];
      if (!planInfo) {
        return res.status(400).json({ error: 'Неверный код активации' });
      }

      // Update user plan
      const updatedUser = await storage.updateUser(req.user.id, {
        plan: planInfo.planId,
        planActivatedAt: new Date(),
        planExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        isAccountFrozen: false,
        assistantAccessRestricted: false
      });

      if (!updatedUser) {
        return res.status(404).json({ error: 'Пользователь не найден' });
      }

      res.json({ 
        success: true, 
        planName: planInfo.planName,
        message: `Тариф ${planInfo.planName} успешно активирован` 
      });
    } catch (error) {
      console.error("Error activating plan:", error);
      res.status(500).json({ error: 'Ошибка активации тарифа' });
    }
  });

  // Admin routes
  app.get("/api/admin/users", authenticateUser, requireAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      // Remove passwords from response
      const usersWithoutPasswords = users.map(({ password, ...user }) => user);
      res.json(usersWithoutPasswords);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения пользователей' });
    }
  });

  // Admin login as user
  app.post("/api/admin/login-as-user/:userId", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.params.userId;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ error: "Пользователь не найден" });
      }

      // Generate session for the target user (using token instead of id for session)
      const sessionToken = uuidv4();
      const session = {
        token: sessionToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      };

      await storage.createSession(session);

      // Set session cookie
      res.cookie('sessionId', sessionToken, {
        httpOnly: true,
        secure: false, // Set to true in production with HTTPS
        sameSite: 'strict',
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
      });

      res.json({ 
        message: "Вход под учетной записью пользователя выполнен успешно",
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role
        }
      });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Admin toggle user assistant access
  app.put("/api/admin/users/:userId/assistant-access", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.params.userId;
      const { assistantAccessRestricted } = req.body;
      
      const user = await storage.updateUser(userId, { assistantAccessRestricted });
      if (!user) {
        return res.status(404).json({ error: "Пользователь не найден" });
      }

      // Remove password from response
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.put("/api/admin/users/:id", authenticateUser, requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      // Don't allow password updates through this endpoint
      delete updates.password;
      
      const user = await storage.updateUser(id, updates);
      if (!user) {
        return res.status(404).json({ error: "Пользователь не найден" });
      }
      
      // Remove password from response
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка обновления пользователя' });
    }
  });

  // User routes (protected)
  app.post("/api/users", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      const user = await storage.createUser(userData);
      res.json(user);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.get("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.put("/api/users/:id", async (req, res) => {
    try {
      const updates = req.body;
      const user = await storage.updateUser(req.params.id, updates);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Assistant routes (protected)
  app.post("/api/assistants", authenticateUser, checkActivationRequired, async (req: AuthenticatedRequest, res) => {
    try {
      const assistantData = insertAssistantSchema.parse(req.body);

      // Use OpenAI API key from environment
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "OpenAI API key not configured on server" });
      }

      // Create assistant with OpenAI
      openaiService.setApiKey(apiKey);

      const openaiAssistant = await openaiService.createAssistant({
        name: assistantData.name,
        description: assistantData.description || undefined,
        instructions: assistantData.instructions || "",
        systemPrompt: assistantData.systemPrompt || undefined,
        model: assistantData.model,
        tools: (assistantData.tools || []).filter((t: any) => t.enabled && (t.type === "code_interpreter" || t.type === "file_search")).map((t: any) => ({ type: t.type as "code_interpreter" | "file_search" })),
      });

      // Save to local storage with OpenAI ID and current user ID
      const assistant = await storage.createAssistant({
        ...assistantData,
        userId: req.user.id,
        openaiAssistantId: openaiAssistant.id,
      });

      res.json(assistant);
    } catch (error) {
      console.error("Error creating assistant:", error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.get("/api/assistants/user/:userId", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      // Users can only see their own assistants, admins can see any
      const userId = req.params.userId;
      if (req.user.role !== 'admin' && req.user.id !== userId) {
        return res.status(403).json({ error: 'Доступ запрещен' });
      }
      
      const assistants = await storage.getAssistantsByUserId(userId);
      res.json(assistants);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.get("/api/assistants/my", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const assistants = await storage.getAssistantsByUserId(req.user.id);
      res.json(assistants);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.get("/api/assistants/:id", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const assistant = await storage.getAssistant(req.params.id);
      if (!assistant) {
        return res.status(404).json({ error: "Ассистент не найден" });
      }
      
      // Check if user has access to this assistant
      if (req.user.role !== 'admin' && assistant.userId !== req.user.id) {
        return res.status(403).json({ error: 'Доступ запрещен' });
      }
      
      // Sync files from OpenAI if assistant exists there
      if (assistant.openaiAssistantId) {
        const apiKey = process.env.OPENAI_API_KEY;
        if (apiKey) {
          try {
            openaiService.setApiKey(apiKey);
            const openaiAssistant = await openaiService.getAssistant(assistant.openaiAssistantId);
            
            // Get list of files from OpenAI vector stores
            const files = await openaiService.getAssistantFiles(assistant.openaiAssistantId);
            console.log(`Assistant ${assistant.openaiAssistantId} has ${files.length} files in OpenAI`);
            
            // Return assistant with file info
            res.json({
              ...assistant,
              openaiFileIds: files.map((f: any) => f.file_id || f.id),
              openaiFileCount: files.length
            });
            return;
          } catch (syncError) {
            console.error("Error syncing with OpenAI:", syncError);
            // Continue with local data if sync fails
          }
        }
      }
      
      res.json(assistant);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.put("/api/assistants/:id", authenticateUser, checkActivationRequired, async (req: AuthenticatedRequest, res) => {
    try {
      const assistant = await storage.getAssistant(req.params.id);
      if (!assistant) {
        return res.status(404).json({ error: "Assistant not found" });
      }

      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "OpenAI API key not configured on server" });
      }

      const updates = req.body;

      // Update with OpenAI if assistant exists there
      if (assistant.openaiAssistantId) {
        openaiService.setApiKey(apiKey);
        await openaiService.updateAssistant(assistant.openaiAssistantId, {
          name: updates.name,
          description: updates.description,
          instructions: updates.instructions,
          systemPrompt: updates.systemPrompt,
          model: updates.model,
          tools: (updates.tools || []).filter((t: any) => t.enabled && (t.type === "code_interpreter" || t.type === "file_search")).map((t: any) => ({ type: t.type as "code_interpreter" | "file_search" })),
        });
      }

      // Update local storage
      const updatedAssistant = await storage.updateAssistant(req.params.id, updates);
      res.json(updatedAssistant);
    } catch (error) {
      console.error("Error updating assistant:", error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Sync assistant files with OpenAI
  app.post("/api/assistants/:id/sync-files", authenticateUser, checkActivationRequired, async (req: AuthenticatedRequest, res) => {
    try {
      const assistant = await storage.getAssistant(req.params.id);
      if (!assistant) {
        return res.status(404).json({ error: "Assistant not found" });
      }

      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "OpenAI API key not configured" });
      }

      if (!assistant.openaiAssistantId) {
        return res.status(400).json({ error: "Assistant not connected to OpenAI" });
      }

      openaiService.setApiKey(apiKey);
      
      // Get current assistant state from OpenAI
      const openaiAssistant = await openaiService.getAssistant(assistant.openaiAssistantId);
      
      // Get all Google Docs for this assistant
      const googleDocs = await storage.getGoogleDocsDocumentsByAssistantId(assistant.id);
      const completedDocs = googleDocs.filter(doc => doc.status === 'completed' && doc.content);
      
      // Upload completed docs as files to OpenAI and attach to assistant
      let uploadedCount = 0;
      const fileIds = [];
      
      for (const doc of completedDocs) {
        if (doc.content) {
          try {
            // Check if this document was already uploaded
            const fileName = `${doc.title}.txt`;
            const buffer = Buffer.from(doc.content, 'utf8');
            
            // Upload file to OpenAI
            const openaiFile = await openaiService.uploadFile(buffer, fileName, 'assistants');
            fileIds.push(openaiFile.id);
            
            uploadedCount++;
            console.log(`Uploaded file: ${fileName} (${openaiFile.id})`);
          } catch (uploadError) {
            console.error(`Failed to upload document ${doc.title}:`, uploadError);
          }
        }
      }
      
      // Attach all files to assistant at once
      if (fileIds.length > 0) {
        for (const fileId of fileIds) {
          await openaiService.attachVectorStoreToAssistant(assistant.openaiAssistantId, fileId);
        }
      }
      
      console.log(`Synced ${uploadedCount} files to assistant ${assistant.openaiAssistantId}`);
      
      res.json({
        success: true,
        filesCount: fileIds.length,
        fileIds: fileIds,
        message: `Assistant synced with ${fileIds.length} files`
      });
      
    } catch (error) {
      console.error("Error syncing assistant files:", error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.delete("/api/assistants/:id", async (req, res) => {
    try {
      const assistant = await storage.getAssistant(req.params.id);
      if (!assistant) {
        return res.status(404).json({ error: "Assistant not found" });
      }

      const apiKey = process.env.OPENAI_API_KEY;
      
      // Delete from OpenAI if it exists there
      if (assistant.openaiAssistantId && apiKey) {
        openaiService.setApiKey(apiKey);
        await openaiService.deleteAssistant(assistant.openaiAssistantId);
      }

      // Delete from local storage
      const deleted = await storage.deleteAssistant(req.params.id);
      res.json({ success: deleted });
    } catch (error) {
      console.error("Error deleting assistant:", error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Chat/conversation routes
  app.post("/api/conversations", async (req, res) => {
    try {
      const conversationData = insertConversationSchema.extend({
        userId: z.string()
      }).parse(req.body);

      const conversation = await storage.createConversation(conversationData);
      res.json(conversation);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.post("/api/conversations/:id/messages", async (req, res) => {
    try {
      const { message } = req.body;
      if (!message) {
        return res.status(400).json({ error: "Message is required" });
      }
      
      console.log("Processing message:", message, "for conversation:", req.params.id);

      const conversation = await storage.getConversation(req.params.id);
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }

      const assistant = await storage.getAssistant(conversation.assistantId);
      if (!assistant) {
        return res.status(404).json({ error: "Assistant not found" });
      }

      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "OpenAI API key not configured on server" });
      }

      openaiService.setApiKey(apiKey);

      // Create thread if doesn't exist
      let threadId = conversation.openaiThreadId;
      console.log("Current threadId:", threadId);
      
      if (!threadId) {
        console.log("Creating new thread...");
        
        const thread = await openaiService.createThread();
        threadId = thread.id;
        console.log("Created thread with ID:", threadId);
        
        // Add Google Docs context to thread
        const googleDocs = await storage.getGoogleDocsDocumentsByAssistantId(assistant.id);
        const completedDocs = googleDocs.filter(doc => doc.status === 'completed' && doc.content);
        
        console.log(`Found ${completedDocs.length} Google Docs to add as context`);
        
        for (const doc of completedDocs) {
          if (doc.content) {
            await openaiService.addGoogleDocContext(threadId, doc.content, doc.title);
            console.log(`Added context for: ${doc.title}`);
          }
        }
        
        await storage.updateConversation(req.params.id, { openaiThreadId: threadId });
      }

      // Special handling for image and video generation models
      let response;
      if (assistant.model === 'dall-e-3' || assistant.model === 'image-api') {
        const modelName = assistant.model === 'dall-e-3' ? 'DALL-E 3' : 'Image API';
        console.log(`Processing ${modelName} image generation request:`, message);
        try {
          const imageResult = await openaiService.generateImage(message, 'dall-e-3', '1024x1024', 'standard');
          
          let responseText;
          if (assistant.model === 'image-api') {
            // For Image API, provide embedded image with preview and clickable link
            responseText = `Изображение сгенерировано успешно с помощью Image API!\n\nИспользованный промпт: "${imageResult.revised_prompt}"\n\n![Сгенерированное изображение](${imageResult.url})\n\n[🔗 Открыть в полном размере](${imageResult.url})`;
          } else {
            // For DALL-E 3, keep the current format with embedded image
            responseText = `Изображение сгенерировано успешно с помощью ${modelName}!\n\nИспользованный промпт: "${imageResult.revised_prompt}"\n\n![Generated Image](${imageResult.url})`;
          }
          
          response = { content: [{ text: { value: responseText } }] };
        } catch (error) {
          console.error("Error generating image:", error);
          const errorText = `Извините, произошла ошибка при генерации изображения через ${modelName}. Пожалуйста, попробуйте еще раз с другим описанием.`;
          response = { content: [{ text: { value: errorText } }] };
        }
      } else if (assistant.model === 'veo-3') {
        console.log('Processing Veo3 video generation request:', message);
        try {
          const videoResult = await openaiService.generateVideo(message, 10, 'standard');
          
          let responseText = `Видео сгенерировано успешно с помощью Veo3!\n\nИспользованный промпт: "${videoResult.revised_prompt}"\n\n🎬 [Открыть видео](${videoResult.url})\n\nДлительность: ${videoResult.duration} секунд`;
          
          if (videoResult.note) {
            responseText += `\n\n📝 Примечание: ${videoResult.note}`;
          }
          
          response = { content: [{ text: { value: responseText } }] };
        } catch (error) {
          console.error("Error generating video:", error);
          const errorText = `Извините, произошла ошибка при генерации видео через Veo3. Пожалуйста, попробуйте еще раз с другим описанием.`;
          response = { content: [{ text: { value: errorText } }] };
        }
      } else if (openaiService.isGeminiModel(assistant?.model)) {
        console.log(`Processing Gemini ${assistant.model} request:`, message);
        try {
          // Set up Gemini API key if available
          const geminiApiKey = process.env.GOOGLE_AI_API_KEY;
          if (geminiApiKey) {
            geminiService.setApiKey(geminiApiKey);
          }
          
          if (!geminiService.isConfigured()) {
            throw new Error('Google AI API key не настроен');
          }

          const messages = [
            { role: "system", content: assistant.instructions || "Вы полезный ассистент на базе Gemini." },
            { role: "user", content: message }
          ];
          
          const content = await geminiService.chatCompletion(messages, assistant.model);
          response = { content: [{ text: { value: content } }] };
        } catch (error) {
          console.error("Error with Gemini:", error);
          const errorText = `Извините, произошла ошибка при обращении к Gemini ${assistant.model}. Убедитесь, что Google AI API ключ настроен правильно.`;
          response = { content: [{ text: { value: errorText } }] };
        }
      } else {
        // Send message and get response
        console.log("Sending message to thread:", threadId);
        await openaiService.sendMessage(threadId, message);
        
        if (assistant.openaiAssistantId) {
          console.log("Running assistant:", assistant.openaiAssistantId, "on thread:", threadId);
          response = await openaiService.runAssistant(threadId, assistant.openaiAssistantId);
        } else {
          // Fallback to chat completion
          const messages = [
            { role: "system", content: assistant.instructions || "You are a helpful assistant." },
            { role: "user", content: message }
          ];
          const content = await openaiService.chatCompletion(messages, assistant.model, assistant.temperature ?? 0.7);
          response = { content: [{ text: { value: content } }] };
        }
      }

      // Update conversation with new messages
      const userMessage = {
        id: `msg_${Date.now()}_user`,
        role: "user" as const,
        content: message,
        timestamp: new Date().toISOString(),
      };

      const assistantMessage = {
        id: `msg_${Date.now()}_assistant`,
        role: "assistant" as const,
        content: (response as any)?.content?.[0]?.text?.value || "I apologize, but I couldn't generate a response.",
        timestamp: new Date().toISOString(),
      };

      const updatedMessages = [...(conversation.messages || []), userMessage, assistantMessage];
      await storage.updateConversation(req.params.id, { messages: updatedMessages });

      // Create chat logs
      const sessionId = `session_${Date.now()}`;
      const userAgent = req.headers['user-agent'] || '';
      const ipAddress = req.ip || req.socket.remoteAddress || '';

      try {
        // Log user message
        await storage.createChatLog({
          userId: conversation.userId,
          conversationId: req.params.id,
          assistantId: conversation.assistantId,
          sessionId,
          action: 'message_sent',
          messageId: userMessage.id,
          messageContent: userMessage.content,
          messageRole: 'user',
          metadata: {
            userAgent,
            ipAddress,
            model: assistant.model,
            temperature: assistant.temperature
          }
        });

        // Log assistant response
        await storage.createChatLog({
          userId: conversation.userId,
          conversationId: req.params.id,
          assistantId: conversation.assistantId,
          sessionId,
          action: 'message_received',
          messageId: assistantMessage.id,
          messageContent: assistantMessage.content,
          messageRole: 'assistant',
          metadata: {
            userAgent,
            ipAddress,
            model: assistant.model,
            temperature: assistant.temperature
          }
        });
      } catch (logError) {
        console.error("Error creating chat logs:", logError);
        // Continue without failing the request
      }

      res.json({ userMessage, assistantMessage });
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.get("/api/conversations/:id", async (req, res) => {
    try {
      const conversation = await storage.getConversation(req.params.id);
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }
      res.json(conversation);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.get("/api/conversations/user/:userId", async (req, res) => {
    try {
      const conversations = await storage.getConversationsByUserId(req.params.userId);
      res.json(conversations);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // MacOS Installer routes
  app.get("/macos-installer/:filename", async (req, res) => {
    try {
      const { filename } = req.params;
      const installerPath = path.join(process.cwd(), 'macos-installer', filename);
      
      // Security check - only allow specific files
      const allowedFiles = [
        'AirLab-Assistant-Builder-MacOS.zip',
        'README.md',
        'install.sh',
        'package.json'
      ];
      
      if (!allowedFiles.includes(filename)) {
        return res.status(404).json({ error: "File not found" });
      }
      
      // Check if file exists
      if (!fs.existsSync(installerPath)) {
        return res.status(404).json({ error: "Installer file not found" });
      }
      
      // Set appropriate headers
      if (filename.endsWith('.zip')) {
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      } else if (filename.endsWith('.md')) {
        res.setHeader('Content-Type', 'text/markdown');
      } else if (filename.endsWith('.sh')) {
        res.setHeader('Content-Type', 'text/x-shellscript');
      } else if (filename.endsWith('.json')) {
        res.setHeader('Content-Type', 'application/json');
      }
      
      // Stream file
      const fileStream = fs.createReadStream(installerPath);
      fileStream.pipe(res);
      
    } catch (error) {
      console.error("Error serving installer file:", error);
      res.status(500).json({ error: "Failed to serve installer file" });
    }
  });

  // File upload routes
  app.post("/api/objects/upload", async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.get("/objects/:objectPath(*)", async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error downloading file:", error);
      res.status(404).json({ error: "File not found" });
    }
  });

  // Upload file to assistant's knowledge base
  app.post("/api/assistants/:assistantId/files", async (req, res) => {
    try {
      const { assistantId } = req.params;
      const { fileUrl, fileName } = req.body;

      if (!fileUrl || !fileName) {
        return res.status(400).json({ error: "File URL and name are required" });
      }

      // Get assistant
      const assistant = await storage.getAssistant(assistantId);
      if (!assistant) {
        return res.status(404).json({ error: "Assistant not found" });
      }

      // Use OpenAI API key from environment
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "OpenAI API key not configured on server" });
      }

      openaiService.setApiKey(apiKey);

      // Download file from storage
      const objectStorageService = new ObjectStorageService();
      const fileResponse = await fetch(fileUrl);
      if (!fileResponse.ok) {
        throw new Error("Failed to download file from storage");
      }
      
      const fileBuffer = Buffer.from(await fileResponse.arrayBuffer());

      // Upload to OpenAI (files will be used directly in conversations)
      console.log(`Uploading file ${fileName} to OpenAI...`);
      const openaiFile = await openaiService.uploadFile(fileBuffer, fileName);
      console.log(`File uploaded to OpenAI with ID: ${openaiFile.id}`);

      // Attach file to assistant if it has OpenAI ID
      if (assistant.openaiAssistantId) {
        try {
          const currentAssistant = await openaiService.getAssistant(assistant.openaiAssistantId);
          
          // Attach file directly to assistant using tool_resources
          await openaiService.attachVectorStoreToAssistant(assistant.openaiAssistantId, openaiFile.id);
          
          console.log(`File ${openaiFile.id} attached to assistant ${assistant.openaiAssistantId}`);
        } catch (attachError) {
          console.error("Error attaching file to assistant:", attachError);
          // Continue even if attachment fails - file is still uploaded
        }
      }

      res.json({ 
        success: true, 
        fileId: openaiFile.id,
        message: "File uploaded successfully and attached to assistant" 
      });

    } catch (error) {
      console.error("Error uploading file to assistant:", error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Export assistant configuration
  app.get("/api/assistants/:id/export", async (req, res) => {
    try {
      const assistant = await storage.getAssistant(req.params.id);
      if (!assistant) {
        return res.status(404).json({ error: "Assistant not found" });
      }

      const exportData = {
        name: assistant.name,
        description: assistant.description,
        instructions: assistant.instructions,
        model: assistant.model,
        temperature: assistant.temperature,
        tools: assistant.tools,
        exportedAt: new Date().toISOString(),
      };

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="${assistant.name}-config.json"`);
      res.json(exportData);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Google Docs integration routes
  const googleDocsService = new GoogleDocsService();

  // Add Google Docs document to assistant knowledge base
  app.post("/api/assistants/:assistantId/google-drive", async (req, res) => {
    try {
      const assistantId = req.params.assistantId;
      const { userId, documentUrl } = req.body;
      
      if (!documentUrl) {
        return res.status(400).json({ error: "Document URL is required" });
      }

      if (!userId) {
        return res.status(400).json({ error: "User ID is required" });
      }

      // Validate assistant exists
      const assistant = await storage.getAssistant(assistantId);
      if (!assistant) {
        return res.status(404).json({ error: "Assistant not found" });
      }

      // Extract document ID from Google Docs URL
      const docId = googleDocsService.extractDocIdFromUrl(documentUrl);
      if (!docId) {
        return res.status(400).json({ error: "Invalid Google Docs URL. Please provide a valid Google Docs link." });
      }

      // Check document access and get info
      const docInfo = await googleDocsService.getDocInfo(docId);
      if (!docInfo) {
        return res.status(404).json({ error: "Document not found or not accessible. Please make sure the document is public or shared with you." });
      }

      // Create document record in database
      const documentRecord = await storage.createGoogleDocsDocument({
        title: docInfo.title,
        url: documentUrl,
        content: null,
        status: "processing",
        userId,
        assistantId
      });

      // Process document in background
      processGoogleDocsDocument(documentRecord.id, assistant, googleDocsService);

      res.json({
        success: true,
        documentId: documentRecord.id,
        title: docInfo.title,
        message: "Document added to processing queue"
      });

    } catch (error) {
      console.error("Error adding Google Docs document:", error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Get Google Docs documents for assistant
  app.get("/api/assistants/:assistantId/google-drive", async (req, res) => {
    try {
      const documents = await storage.getGoogleDocsDocumentsByAssistantId(req.params.assistantId);
      res.json(documents);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.post("/api/assistants/:assistantId/update-files", async (req, res) => {
    try {
      const assistantId = req.params.assistantId;
      const assistant = await storage.getAssistant(assistantId);
      if (!assistant) {
        return res.status(404).json({ error: "Assistant not found" });
      }

      // Get all processed Google Docs files
      const processedDocs = await storage.getGoogleDocsDocumentsByAssistantId(assistantId);
      const completedDocs = processedDocs.filter(doc => doc.status === 'completed' && doc.content);

      res.json({ 
        message: "Google Docs content will be automatically added to conversations", 
        documentCount: completedDocs.length,
        documents: completedDocs.map(doc => ({ id: doc.id, title: doc.title, status: doc.status }))
      });
    } catch (error) {
      console.error("Error updating assistant files:", error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Delete Google Docs document
  app.delete("/api/google-drive/:documentId", async (req, res) => {
    try {
      const success = await storage.deleteGoogleDocsDocument(req.params.documentId);
      if (!success) {
        return res.status(404).json({ error: "Document not found" });
      }
      res.json({ success: true, message: "Document removed" });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Background processing function
  async function processGoogleDocsDocument(documentId: string, assistant: any, docsService: GoogleDocsService) {
    try {
      const document = await storage.getGoogleDocsDocument(documentId);
      if (!document) return;

      // Update status to processing
      await storage.updateGoogleDocsDocument(documentId, { status: "processing" });

      // Extract docId from URL
      const docId = docsService.extractDocIdFromUrl(document.url);
      if (!docId) {
        await storage.updateGoogleDocsDocument(documentId, { 
          status: "error",
          errorMessage: "Invalid document URL"
        });
        return;
      }

      // Get document content
      const content = await docsService.getDocumentContent(docId);
      if (!content) {
        await storage.updateGoogleDocsDocument(documentId, { 
          status: "error",
          errorMessage: "Could not extract content from document. Make sure the document is publicly accessible."
        });
        return;
      }

      // Update document with content
      await storage.updateGoogleDocsDocument(documentId, { content });

      // Upload to OpenAI as a file
      const apiKey = process.env.OPENAI_API_KEY;
      if (apiKey && assistant.openaiAssistantId) {
        openaiService.setApiKey(apiKey);
        
        // Create temporary file from content
        const buffer = Buffer.from(content, 'utf8');
        const fileName = `${document.title}.txt`;
        
        try {
          const openaiFile = await openaiService.uploadFile(buffer, fileName, 'assistants');
          
          // Attach file directly to assistant using tool_resources
          await openaiService.attachVectorStoreToAssistant(assistant.openaiAssistantId, openaiFile.id);
          
          // Update document record - file content will be used directly in conversations
          await storage.updateGoogleDocsDocument(documentId, { 
            status: "completed",
            processedAt: new Date()
          });
          
          console.log(`Successfully processed and attached Google Docs document: ${document.title} to assistant`);
        } catch (openaiError) {
          console.error("Error uploading to OpenAI:", openaiError);
          await storage.updateGoogleDocsDocument(documentId, { 
            status: "error",
            errorMessage: `Failed to upload to OpenAI: ${openaiError instanceof Error ? openaiError.message : 'Unknown error'}`
          });
        }
      } else {
        await storage.updateGoogleDocsDocument(documentId, { 
          status: "completed",
          processedAt: new Date()
        });
      }

    } catch (error) {
      console.error(`Error processing Google Docs document ${documentId}:`, error);
      await storage.updateGoogleDocsDocument(documentId, { 
        status: "error",
        errorMessage: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  // Integration routes (protected)
  app.get("/api/integrations", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const integrations = await storage.getIntegrationsByUserId(req.user.id);
      res.json(integrations);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения интеграций' });
    }
  });

  // General route for creating integrations
  app.post("/api/integrations", authenticateUser, checkActivationRequired, async (req: AuthenticatedRequest, res) => {
    try {
      const { type } = req.body;
      let parsedData;
      
      switch (type) {
        case 'telegram':
          parsedData = telegramIntegrationSchema.parse(req.body);
          // Validate bot token and get bot info
          const config = parsedData.config as any;
          try {
            const { telegramBotService } = await import('./telegramBot');
            const botInfo = await telegramBotService.getBotInfo(config.botToken);
            
            // Update bot username if not provided or incorrect
            if (!config.botUsername || config.botUsername !== botInfo.username) {
              parsedData.config.botUsername = botInfo.username;
              console.log(`✅ Bot username updated to: @${botInfo.username}`);
            }

            // Auto-generate webhook URL if not provided
            if (!config.webhookUrl) {
              const domain = req.get('host') || 'localhost:5000';
              // For production/Replit, always use HTTPS as Telegram requires it
              const protocol = domain.includes('localhost') ? 'http' : 'https';
              parsedData.config.webhookUrl = `${protocol}://${domain}/api/webhook/telegram/${config.botToken}`;
              console.log(`✅ Webhook URL auto-generated: ${parsedData.config.webhookUrl}`);
            }
          } catch (error) {
            return res.status(400).json({ 
              error: 'Неверный токен бота или бот недоступен. Проверьте токен в @BotFather' 
            });
          }
          break;
        case 'vk':
          parsedData = vkIntegrationSchema.parse(req.body);
          break;
        case 'whatsapp':
          parsedData = whatsappIntegrationSchema.parse(req.body);
          break;
        case 'openai':
          parsedData = openaiIntegrationSchema.parse(req.body);
          break;
        default:
          return res.status(400).json({ error: 'Неподдерживаемый тип интеграции' });
      }

      const integration = await storage.createIntegration({
        ...parsedData,
        userId: req.user.id,
        isActive: true,
      });

      // Initialize Telegram bot after creation
      if (type === 'telegram') {
        const { telegramBotService } = await import('./telegramBot');
        await telegramBotService.initializeBot(integration);
        
        // Set webhook if provided
        const config = parsedData.config as any;
        if (config.webhookUrl) {
          const webhookSet = await telegramBotService.setWebhook(config.botToken, config.webhookUrl);
          if (!webhookSet) {
            console.warn('Failed to set webhook, but integration was created');
          }
        }
      }
      
      res.json(integration);
    } catch (error) {
      console.error('Integration creation error:', error);
      res.status(400).json({ error: error instanceof Error ? error.message : 'Ошибка создания интеграции' });
    }
  });

  app.post("/api/integrations/telegram", authenticateUser, checkActivationRequired, async (req: AuthenticatedRequest, res) => {
    try {
      const data = telegramIntegrationSchema.parse(req.body);
      
      // Validate bot token and get bot info
      const config = data.config as any;
      try {
        const { telegramBotService } = await import('./telegramBot');
        const botInfo = await telegramBotService.getBotInfo(config.botToken);
        
        // Update bot username if not provided or incorrect
        if (!config.botUsername || config.botUsername !== botInfo.username) {
          data.config.botUsername = botInfo.username;
          console.log(`✅ Bot username updated to: @${botInfo.username}`);
        }

        // Auto-generate webhook URL if not provided
        if (!config.webhookUrl) {
          const domain = req.get('host') || 'localhost:5000';
          // For production/Replit, always use HTTPS as Telegram requires it
          const protocol = domain.includes('localhost') ? 'http' : 'https';
          data.config.webhookUrl = `${protocol}://${domain}/api/webhook/telegram/${config.botToken}`;
          console.log(`✅ Webhook URL auto-generated: ${data.config.webhookUrl}`);
        }
      } catch (error) {
        return res.status(400).json({ 
          error: 'Неверный токен бота или бот недоступен. Проверьте токен в @BotFather' 
        });
      }

      const integration = await storage.createIntegration({
        ...data,
        userId: req.user.id,
        isActive: true,
      });

      // Initialize bot
      const { telegramBotService } = await import('./telegramBot');
      await telegramBotService.initializeBot(integration);
      
      // Set webhook if provided
      if (config.webhookUrl) {
        const webhookSet = await telegramBotService.setWebhook(config.botToken, config.webhookUrl);
        if (!webhookSet) {
          console.warn('Failed to set webhook, but integration was created');
        }
      }
      
      res.json(integration);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Ошибка создания интеграции Telegram' });
    }
  });

  app.post("/api/integrations/vk", authenticateUser, checkActivationRequired, async (req: AuthenticatedRequest, res) => {
    try {
      const data = vkIntegrationSchema.parse(req.body);
      const integration = await storage.createIntegration({
        ...data,
        userId: req.user.id,
        isActive: true,
      });
      res.json(integration);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Ошибка создания интеграции VK' });
    }
  });

  // WhatsApp Integration Route
  app.post("/api/integrations/whatsapp", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const data = whatsappIntegrationSchema.parse(req.body);
      
      // Validate required config
      const config = data.config as any;
      if (!config.assistantId) {
        return res.status(400).json({ 
          error: 'ID ассистента обязателен для WhatsApp интеграции' 
        });
      }
      
      if (!config.openaiApiKey) {
        return res.status(400).json({ 
          error: 'API ключ OpenAI обязателен для WhatsApp интеграции' 
        });
      }
      
      const integration = await storage.createIntegration({
        ...data,
        userId: req.user.id,
        isActive: true,
      });
      
      // Initialize WhatsApp bot
      const { whatsappBotService } = await import('./whatsappBot');
      await whatsappBotService.initializeBot(integration);
      
      res.json(integration);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Ошибка создания интеграции WhatsApp' });
    }
  });

  // WhatsApp QR Code Route
  app.get("/api/integrations/whatsapp/:id/qr", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      
      // Check if user owns this integration
      const integration = await storage.getIntegration(id);
      if (!integration || integration.userId !== req.user.id) {
        return res.status(404).json({ error: "Интеграция не найдена" });
      }

      const { whatsappBotService } = await import('./whatsappBot');
      const qrCode = await whatsappBotService.getQRCode(integration.id);
      
      if (!qrCode) {
        return res.status(404).json({ error: "QR код не найден. Возможно, бот уже авторизован." });
      }
      
      res.json({ qrCode });
    } catch (error) {
      console.error('WhatsApp QR code error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения QR кода' });
    }
  });

  // WhatsApp Status Route  
  app.get("/api/integrations/whatsapp/:id/status", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      
      // Check if user owns this integration
      const integration = await storage.getIntegration(id);
      if (!integration || integration.userId !== req.user.id) {
        return res.status(404).json({ error: "Интеграция не найдена" });
      }
      
      if (integration.type !== 'whatsapp') {
        return res.status(400).json({ error: "Неверный тип интеграции" });
      }
      
      const status = await whatsappBotService.getBotStatus(id);
      res.json({ status });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения статуса бота' });
    }
  });

  // WhatsApp Test Message Route
  app.post("/api/integrations/whatsapp/:id/test", authenticateUser, checkActivationRequired, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const { phoneNumber, message } = req.body;
      
      if (!phoneNumber || !message) {
        return res.status(400).json({ error: "Номер телефона и сообщение обязательны" });
      }
      
      // Check if user owns this integration
      const integration = await storage.getIntegration(id);
      if (!integration || integration.userId !== req.user.id) {
        return res.status(404).json({ error: "Интеграция не найдена" });
      }
      
      if (integration.type !== 'whatsapp') {
        return res.status(400).json({ error: "Неверный тип интеграции" });
      }
      
      const success = await whatsappBotService.sendTestMessage(id, phoneNumber, message);
      if (success) {
        res.json({ message: "Тестовое сообщение отправлено" });
      } else {
        res.status(500).json({ error: "Не удалось отправить сообщение" });
      }
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка отправки тестового сообщения' });
    }
  });

  app.post("/api/integrations/whatsapp", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const data = whatsappIntegrationSchema.parse(req.body);
      const integration = await storage.createIntegration({
        ...data,
        userId: req.user.id,
        isActive: true,
      });
      res.json(integration);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Ошибка создания интеграции WhatsApp' });
    }
  });

  app.post("/api/integrations/openai", authenticateUser, checkActivationRequired, async (req: AuthenticatedRequest, res) => {
    try {
      const data = openaiIntegrationSchema.parse(req.body);
      const integration = await storage.createIntegration({
        ...data,
        userId: req.user.id,
        isActive: true,
      });
      res.json(integration);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Ошибка создания интеграции OpenAI' });
    }
  });

  app.put("/api/integrations/:id", authenticateUser, checkActivationRequired, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      // Check if user owns this integration
      const integration = await storage.getIntegration(id);
      if (!integration || integration.userId !== req.user.id) {
        return res.status(404).json({ error: "Интеграция не найдена" });
      }
      
      const updatedIntegration = await storage.updateIntegration(id, updates);
      res.json(updatedIntegration);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Ошибка обновления интеграции' });
    }
  });

  app.delete("/api/integrations/:id", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      
      // Check if user owns this integration
      const integration = await storage.getIntegration(id);
      if (!integration || integration.userId !== req.user.id) {
        return res.status(404).json({ error: "Интеграция не найдена" });
      }
      
      await storage.deleteIntegration(id);
      res.json({ message: "Интеграция удалена" });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка удаления интеграции' });
    }
  });

  // Chat logs routes
  app.get("/api/chat-logs/user/:userId", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { userId } = req.params;
      
      // Check if user can access these logs
      if (req.user.role !== 'admin' && req.user.id !== userId) {
        return res.status(403).json({ error: "Доступ запрещен" });
      }
      
      const logs = await storage.getChatLogsByUserId(userId);
      res.json(logs);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения логов чата' });
    }
  });

  app.get("/api/chat-logs/conversation/:conversationId", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { conversationId } = req.params;
      
      // Check if user owns this conversation
      const conversation = await storage.getConversation(conversationId);
      if (!conversation) {
        return res.status(404).json({ error: "Разговор не найден" });
      }
      
      if (req.user.role !== 'admin' && req.user.id !== conversation.userId) {
        return res.status(403).json({ error: "Доступ запрещен" });
      }
      
      const logs = await storage.getChatLogsByConversationId(conversationId);
      res.json(logs);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения логов разговора' });
    }
  });

  app.post("/api/chat-logs", authenticateUser, checkActivationRequired, async (req: AuthenticatedRequest, res) => {
    try {
      const logData = insertChatLogSchema.extend({
        userId: z.string()
      }).parse({
        ...req.body,
        userId: req.user.id
      });
      
      const log = await storage.createChatLog(logData);
      res.json(log);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Ошибка создания лога чата' });
    }
  });

  // Image Generation Route (supports both DALL-E 3 and Image API)
  app.post("/api/generate-image", async (req, res) => {
    try {
      const { prompt, model = 'dall-e-3', size = '1024x1024', quality = 'standard' } = req.body;
      
      if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
        return res.status(400).json({ error: "Промпт для генерации изображения обязателен" });
      }

      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "OpenAI API ключ не настроен на сервере" });
      }

      openaiService.setApiKey(apiKey);
      
      // Use DALL-E 3 as the underlying engine for both models
      const result = await openaiService.generateImage(
        prompt.trim(), 
        'dall-e-3', 
        size as '1024x1024' | '1792x1024' | '1024x1792', 
        quality as 'standard' | 'hd'
      );

      const modelName = model === 'image-api' ? 'Image API' : 'DALL-E 3';

      // Format response based on model type
      const responseData: any = {
        success: true,
        imageUrl: result.url,
        revisedPrompt: result.revised_prompt,
        originalPrompt: prompt.trim(),
        model: modelName,
        generatedWith: 'DALL-E 3'
      };

      // For Image API, provide additional clean formatting
      if (model === 'image-api' && result.url) {
        responseData.cleanUrl = result.url.split('?')[0];
        responseData.displayText = `[Открыть изображение](${result.url})`;
      }

      res.json(responseData);
    } catch (error) {
      console.error("Error in image generation API:", error);
      res.status(500).json({ 
        success: false,
        error: error instanceof Error ? error.message : 'Ошибка генерации изображения' 
      });
    }
  });

  // Video Generation Route (Veo3)
  app.post("/api/generate-video", async (req, res) => {
    try {
      const { prompt, duration = 10, quality = 'standard' } = req.body;
      
      if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
        return res.status(400).json({ error: "Промпт для генерации видео обязателен" });
      }

      const apiKey = process.env.VEO3_API_KEY || process.env.GOOGLE_API_KEY;
      if (!apiKey) {
        console.log("Veo3 API ключ не настроен, используем демо-режим");
      }

      const result = await openaiService.generateVideo(
        prompt.trim(), 
        parseInt(duration) || 10,
        quality as 'standard' | 'hd'
      );

      const responseData = {
        success: true,
        videoUrl: result.url,
        duration: result.duration,
        quality: result.quality,
        revisedPrompt: result.revised_prompt,
        originalPrompt: prompt.trim(),
        model: 'Veo3',
        note: result.note || undefined
      };

      res.json(responseData);
    } catch (error) {
      console.error("Error in video generation API:", error);
      res.status(500).json({ 
        success: false,
        error: error instanceof Error ? error.message : 'Ошибка генерации видео' 
      });
    }
  });

  // Gemini Chat API Route
  app.post("/api/gemini-chat", async (req, res) => {
    try {
      const { message, model = 'gemini-2.5-flash' } = req.body;
      
      if (!message || typeof message !== 'string' || message.trim().length === 0) {
        return res.status(400).json({ error: "Сообщение для Gemini обязательно" });
      }

      const geminiApiKey = process.env.GOOGLE_AI_API_KEY;
      if (!geminiApiKey) {
        return res.status(500).json({ error: "Google AI API ключ не настроен на сервере" });
      }

      geminiService.setApiKey(geminiApiKey);

      const messages = [
        { role: "system", content: "Вы полезный ассистент на базе Google Gemini." },
        { role: "user", content: message.trim() }
      ];
      
      const response = await geminiService.chatCompletion(messages, model);

      res.json({
        success: true,
        response: response,
        model: model,
        originalMessage: message.trim()
      });
    } catch (error) {
      console.error("Error in Gemini chat API:", error);
      res.status(500).json({ 
        success: false,
        error: error instanceof Error ? error.message : 'Ошибка Gemini API' 
      });
    }
  });

  // Plans routes
  app.get("/api/plans", async (req, res) => {
    try {
      const plans = await storage.getActivePlans();
      res.json(plans);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения планов' });
    }
  });

  app.get("/api/admin/plans", authenticateUser, requireAdmin, async (req, res) => {
    try {
      const plans = await storage.getAllPlans();
      res.json(plans);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения всех планов' });
    }
  });

  app.post("/api/admin/plans", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const planData = insertPlanSchema.parse(req.body);
      const plan = await storage.createPlan(planData);
      res.json(plan);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Ошибка создания плана' });
    }
  });

  app.put("/api/admin/plans/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const plan = await storage.updatePlan(id, updates);
      if (!plan) {
        return res.status(404).json({ error: "План не найден" });
      }
      res.json(plan);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Ошибка обновления плана' });
    }
  });

  app.delete("/api/admin/plans/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deletePlan(id);
      if (!success) {
        return res.status(404).json({ error: "План не найден" });
      }
      res.json({ message: "План удален" });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка удаления плана' });
    }
  });

  // Announcements routes
  app.get("/api/announcements", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const announcements = await storage.getAnnouncementsForUser(req.user.id, req.user.role);
      res.json(announcements);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения объявлений' });
    }
  });

  app.get("/api/admin/announcements", authenticateUser, requireAdmin, async (req, res) => {
    try {
      const announcements = await storage.getAllAnnouncements();
      res.json(announcements);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения всех объявлений' });
    }
  });

  app.post("/api/admin/announcements", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const announcementData = insertAnnouncementSchema.parse(req.body);
      const announcement = await storage.createAnnouncement({
        ...announcementData,
        createdBy: req.user.id
      });
      res.json(announcement);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Ошибка создания объявления' });
    }
  });

  app.put("/api/admin/announcements/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const announcement = await storage.updateAnnouncement(id, updates);
      if (!announcement) {
        return res.status(404).json({ error: "Объявление не найдено" });
      }
      res.json(announcement);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Ошибка обновления объявления' });
    }
  });

  app.delete("/api/admin/announcements/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteAnnouncement(id);
      if (!success) {
        return res.status(404).json({ error: "Объявление не найдено" });
      }
      res.json({ message: "Объявление удалено" });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка удаления объявления' });
    }
  });

  app.post("/api/announcements/:id/read", authenticateUser, checkActivationRequired, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const success = await storage.markAnnouncementAsRead(req.user.id, id);
      res.json({ success });
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Ошибка отметки объявления как прочитанного' });
    }
  });

  // Plan activation routes
  app.get("/api/activate-plan", (req, res) => {
    res.json({ message: "Endpoint для активации тарифов. Используйте POST запрос с кодом активации." });
  });

  // Rate limiting for activation attempts (in memory for simplicity)
  const activationAttempts = new Map<string, { count: number; lastAttempt: Date }>();
  const MAX_ATTEMPTS = 3;
  const ATTEMPT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

  app.post("/api/activate-plan", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { activationCode } = req.body;
      const userId = req.user.id;
      
      if (!activationCode || typeof activationCode !== 'string') {
        return res.status(400).json({ error: "Код активации обязателен" });
      }

      // Check rate limiting
      const now = new Date();
      const userAttempts = activationAttempts.get(userId);
      
      if (userAttempts) {
        const timeSinceLastAttempt = now.getTime() - userAttempts.lastAttempt.getTime();
        
        if (timeSinceLastAttempt < ATTEMPT_WINDOW_MS) {
          if (userAttempts.count >= MAX_ATTEMPTS) {
            console.log(`🚫 Превышен лимит попыток активации для пользователя ${req.user.username} (${userAttempts.count} попыток)`);
            return res.status(429).json({ 
              error: "Превышен лимит попыток активации. Попробуйте через час.",
              retryAfter: Math.ceil((ATTEMPT_WINDOW_MS - timeSinceLastAttempt) / 60000) // minutes
            });
          }
          userAttempts.count += 1;
          userAttempts.lastAttempt = now;
        } else {
          // Reset counter after time window
          userAttempts.count = 1;
          userAttempts.lastAttempt = now;
        }
      } else {
        activationAttempts.set(userId, { count: 1, lastAttempt: now });
      }

      // Секретные коды активации
      const ACTIVATION_CODES = {
        '1962': 'basic',
        '1963': 'pro', 
        '1964': 'premium'
      };

      const planName = ACTIVATION_CODES[activationCode as keyof typeof ACTIVATION_CODES];
      
      // Логирование всех попыток активации
      console.log(`🔑 Попытка активации от пользователя ${req.user.username} (${req.user.email}): код ${activationCode}, результат: ${planName ? 'успех' : 'неверный код'}`);
      
      if (!planName) {
        return res.status(400).json({ error: "Неверный код активации" });
      }

      // Reset attempts counter on successful activation
      activationAttempts.delete(userId);

      // Проверяем текущий статус аккаунта
      const accountStatus = await storage.checkAccountStatus(req.user.id);
      
      // Активируем план
      const updatedUser = await storage.activatePlan(req.user.id, planName);
      
      console.log(`✅ План ${planName.toUpperCase()} успешно активирован для пользователя ${req.user.username}`);
      
      res.json({ 
        message: `Тариф ${planName.toUpperCase()} активирован на 1 месяц`,
        plan: planName,
        expiresAt: updatedUser.planExpiresAt,
        wasUnfrozen: accountStatus.isActive === false
      });
    } catch (error) {
      console.error(`❌ Ошибка активации плана для пользователя ${req.user?.username}:`, error);
      res.status(400).json({ error: error instanceof Error ? error.message : 'Ошибка активации тарифа' });
    }
  });

  // Account status check route
  app.get("/api/account-status", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const status = await storage.checkAccountStatus(req.user.id);
      res.json(status);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка проверки статуса аккаунта' });
    }
  });

  // Telegram webhook route
  app.post("/api/webhook/telegram/:token", async (req, res) => {
    try {
      const { token } = req.params;
      const update = req.body;
      
      console.log('📨 Received Telegram webhook:', { token: token.substring(0, 10) + '...', update });
      
      const { telegramBotService } = await import('./telegramBot');
      await telegramBotService.handleMessage(update, token);
      
      res.status(200).json({ ok: true });
    } catch (error) {
      console.error('Error handling Telegram webhook:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Test Telegram bot endpoint
  app.get("/api/integrations/telegram/:id/test", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const integration = await storage.getIntegration(req.params.id);
      
      if (!integration || integration.type !== 'telegram' || integration.userId !== req.user.id) {
        return res.status(404).json({ error: 'Интеграция не найдена' });
      }

      const config = integration.config as any;
      const { telegramBotService } = await import('./telegramBot');
      const botInfo = await telegramBotService.getBotInfo(config.botToken);
      
      res.json({
        success: true,
        botInfo: {
          id: botInfo.id,
          username: botInfo.username,
          first_name: botInfo.first_name,
          can_join_groups: botInfo.can_join_groups,
          can_read_all_group_messages: botInfo.can_read_all_group_messages,
          supports_inline_queries: botInfo.supports_inline_queries,
        }
      });
    } catch (error) {
      res.status(400).json({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Ошибка тестирования бота' 
      });
    }
  });

  // Fix webhook URL for Telegram integration
  app.post("/api/integrations/telegram/:id/fix-webhook", authenticateUser, checkActivationRequired, async (req: AuthenticatedRequest, res) => {
    try {
      const integration = await storage.getIntegration(req.params.id);
      
      if (!integration || integration.type !== 'telegram' || integration.userId !== req.user.id) {
        return res.status(404).json({ error: 'Интеграция не найдена' });
      }

      const config = integration.config as any;
      
      // Generate correct HTTPS webhook URL
      const domain = req.get('host') || 'localhost:5000';
      const protocol = domain.includes('localhost') ? 'http' : 'https';
      const webhookUrl = `${protocol}://${domain}/api/webhook/telegram/${config.botToken}`;
      
      // Update integration config
      const updatedIntegration = await storage.updateIntegration(req.params.id, {
        config: {
          ...config,
          webhookUrl
        }
      });
      
      // Set webhook
      const { telegramBotService } = await import('./telegramBot');
      const webhookSet = await telegramBotService.setWebhook(config.botToken, webhookUrl);
      
      if (webhookSet) {
        console.log(`✅ Webhook fixed for integration ${req.params.id}: ${webhookUrl}`);
        res.json({ 
          success: true, 
          message: 'Webhook успешно исправлен',
          webhookUrl
        });
      } else {
        res.status(400).json({ 
          success: false, 
          error: 'Не удалось установить webhook. Проверьте токен бота.' 
        });
      }
    } catch (error) {
      console.error('Error fixing webhook:', error);
      res.status(500).json({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Ошибка исправления webhook' 
      });
    }
  });

  // Delete integration
  app.delete("/api/integrations/:id", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const integration = await storage.getIntegration(req.params.id);
      
      if (!integration || integration.userId !== req.user.id) {
        return res.status(404).json({ error: 'Интеграция не найдена' });
      }

      // Remove webhook if it's a Telegram integration
      if (integration.type === 'telegram') {
        const config = integration.config as any;
        const { telegramBotService } = await import('./telegramBot');
        await telegramBotService.removeIntegration(config.botToken);
      }

      // Delete from database
      await storage.deleteIntegration(req.params.id);
      
      res.json({ 
        success: true, 
        message: 'Интеграция удалена' 
      });
    } catch (error) {
      console.error('Error deleting integration:', error);
      res.status(500).json({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Ошибка удаления интеграции' 
      });
    }
  });

  // Autopost routes
  app.get("/api/autoposts", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const autoposts = await storage.getAutopostsByUserId(req.user.id);
      res.json(autoposts);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения автопостов' });
    }
  });

  app.get("/api/autoposts/:id", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const autopost = await storage.getAutopost(req.params.id);
      if (!autopost || autopost.userId !== req.user.id) {
        return res.status(404).json({ error: "Автопост не найден" });
      }
      res.json(autopost);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения автопоста' });
    }
  });

  app.post("/api/autoposts", authenticateUser, checkActivationRequired, async (req: AuthenticatedRequest, res) => {
    try {
      const data = createAutopostSchema.parse(req.body);
      
      // Check if user owns the integration
      const integration = await storage.getIntegration(data.integrationId);
      if (!integration || integration.userId !== req.user.id) {
        return res.status(404).json({ error: "Интеграция не найдена" });
      }

      const autopost = await storage.createAutopost({
        ...data,
        userId: req.user.id,
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : undefined,
      });
      
      res.json(autopost);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Ошибка создания автопоста' });
    }
  });

  app.put("/api/autoposts/:id", authenticateUser, checkActivationRequired, async (req: AuthenticatedRequest, res) => {
    try {
      const autopost = await storage.getAutopost(req.params.id);
      if (!autopost || autopost.userId !== req.user.id) {
        return res.status(404).json({ error: "Автопост не найден" });
      }

      const data = createAutopostSchema.parse(req.body);
      
      // Check if user owns the integration
      const integration = await storage.getIntegration(data.integrationId);
      if (!integration || integration.userId !== req.user.id) {
        return res.status(404).json({ error: "Интеграция не найдена" });
      }

      const updatedAutopost = await storage.updateAutopost(req.params.id, {
        ...data,
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : undefined,
      });

      res.json(updatedAutopost);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Ошибка обновления автопоста' });
    }
  });

  app.delete("/api/autoposts/:id", authenticateUser, checkActivationRequired, async (req: AuthenticatedRequest, res) => {
    try {
      const autopost = await storage.getAutopost(req.params.id);
      if (!autopost || autopost.userId !== req.user.id) {
        return res.status(404).json({ error: "Автопост не найден" });
      }

      const success = await storage.deleteAutopost(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Автопост не найден" });
      }

      res.json({ message: "Автопост удален" });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка удаления автопоста' });
    }
  });

  app.post("/api/autoposts/:id/publish", authenticateUser, checkActivationRequired, async (req: AuthenticatedRequest, res) => {
    try {
      const autopost = await storage.getAutopost(req.params.id);
      if (!autopost || autopost.userId !== req.user.id) {
        return res.status(404).json({ error: "Автопост не найден" });
      }

      // Get integration details
      const integration = await storage.getIntegration(autopost.integrationId);
      if (!integration) {
        return res.status(404).json({ error: "Интеграция не найдена" });
      }

      // Publish to the respective platform
      let publishResult = false;
      let errorMessage = '';

      try {
        if (integration.type === 'telegram') {
          const { telegramBotService } = await import('./telegramBot');
          const config = integration.config as any;
          publishResult = await telegramBotService.publishAutopost(
            config.botToken,
            config.chatId,
            autopost.content,
            autopost.metadata
          );
        } else if (integration.type === 'vk') {
          const { vkBotManager } = await import('./vkBot');
          const config = integration.config as any;
          publishResult = await vkBotManager.publishAutopost(
            config.groupId,
            config.accessToken,
            autopost.content,
            autopost.metadata
          );
        }
      } catch (publishError) {
        console.error('Publish error:', publishError);
        errorMessage = publishError instanceof Error ? publishError.message : 'Ошибка публикации';
      }

      if (publishResult) {
        await storage.updateAutopostStatus(req.params.id, "published", new Date());
        res.json({ message: "Автопост опубликован" });
      } else {
        await storage.updateAutopostStatus(req.params.id, "failed", undefined, errorMessage);
        res.status(500).json({ error: `Ошибка публикации: ${errorMessage}` });
      }
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка публикации автопоста' });
    }
  });

  // Lesson Management API endpoints
  // Get all lessons (public)
  app.get("/api/lessons", async (req, res) => {
    try {
      const lessons = await storage.getPublishedLessons();
      res.json(lessons);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения уроков' });
    }
  });

  // Get lessons by category (public)
  app.get("/api/lessons/category/:category", async (req, res) => {
    try {
      const lessons = await storage.getLessonsByCategory(req.params.category);
      res.json(lessons);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения уроков' });
    }
  });

  // Get specific lesson (public)
  app.get("/api/lessons/:id", async (req, res) => {
    try {
      const lesson = await storage.getLesson(req.params.id);
      if (!lesson || !lesson.isPublished) {
        return res.status(404).json({ error: "Урок не найден" });
      }
      res.json(lesson);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения урока' });
    }
  });

  // Admin: Get all lessons (including unpublished)
  app.get("/api/admin/lessons", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const lessons = await storage.getAllLessons();
      res.json(lessons);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения уроков' });
    }
  });

  // Admin: Create lesson
  app.post("/api/admin/lessons", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const validatedData = insertLessonSchema.parse(req.body);
      const lesson = await storage.createLesson({
        ...validatedData,
        createdBy: req.user.id
      });
      res.status(201).json(lesson);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Неверные данные", details: error.errors });
      }
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка создания урока' });
    }
  });

  // Admin: Update lesson
  app.put("/api/admin/lessons/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const validatedData = insertLessonSchema.partial().parse(req.body);
      const lesson = await storage.updateLesson(req.params.id, validatedData);
      if (!lesson) {
        return res.status(404).json({ error: "Урок не найден" });
      }
      res.json(lesson);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Неверные данные", details: error.errors });
      }
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка обновления урока' });
    }
  });

  // Admin: Delete lesson
  app.delete("/api/admin/lessons/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const success = await storage.deleteLesson(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Урок не найден" });
      }
      res.json({ message: "Урок удален" });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка удаления урока' });
    }
  });

  // User lesson progress endpoints
  app.get("/api/lesson-progress", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const progress = await storage.getUserProgressByUserId(req.user.id);
      res.json(progress);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения прогресса' });
    }
  });

  app.get("/api/lesson-progress/:lessonId", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const progress = await storage.getUserLessonProgress(req.user.id, req.params.lessonId);
      res.json(progress);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения прогресса урока' });
    }
  });

  app.post("/api/lesson-progress", authenticateUser, checkActivationRequired, async (req: AuthenticatedRequest, res) => {
    try {
      const validatedData = insertUserLessonProgressSchema.parse(req.body);
      const progress = await storage.createUserLessonProgress({
        ...validatedData,
        userId: req.user.id
      });
      res.status(201).json(progress);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Неверные данные", details: error.errors });
      }
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка создания прогресса урока' });
    }
  });

  app.put("/api/lesson-progress/:lessonId", authenticateUser, checkActivationRequired, async (req: AuthenticatedRequest, res) => {
    try {
      const validatedData = insertUserLessonProgressSchema.partial().parse(req.body);
      const progress = await storage.updateUserLessonProgress(
        req.user.id,
        req.params.lessonId,
        validatedData
      );
      if (!progress) {
        return res.status(404).json({ error: "Прогресс урока не найден" });
      }
      res.json(progress);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Неверные данные", details: error.errors });
      }
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка обновления прогресса урока' });
    }
  });

  // Site Content Management API endpoints
  // Admin: Get all site content
  app.get("/api/admin/site-content", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const content = await storage.getAllSiteContent();
      res.json(content);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения контента' });
    }
  });

  // Admin: Get site content by page
  app.get("/api/admin/site-content/:pageKey", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const content = await storage.getSiteContentByPage(req.params.pageKey);
      res.json(content);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения контента страницы' });
    }
  });

  // Admin: Get specific site content element
  app.get("/api/admin/site-content/:pageKey/:elementKey", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const content = await storage.getSiteContent(req.params.pageKey, req.params.elementKey);
      if (!content) {
        return res.status(404).json({ error: "Контент не найден" });
      }
      res.json(content);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения контента' });
    }
  });

  // Admin: Create or update site content
  app.post("/api/admin/site-content", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const validatedData = insertSiteContentSchema.parse(req.body);
      
      // Check if content already exists
      const existingContent = await storage.getSiteContent(
        validatedData.pageKey,
        validatedData.elementKey
      );
      
      if (existingContent) {
        // Update existing content
        const updatedContent = await storage.updateSiteContent(
          validatedData.pageKey,
          validatedData.elementKey,
          {
            ...validatedData,
            lastEditedBy: req.user.id,
            version: existingContent.version + 1
          }
        );
        res.json(updatedContent);
      } else {
        // Create new content
        const content = await storage.createSiteContent({
          ...validatedData,
          lastEditedBy: req.user.id
        });
        res.status(201).json(content);
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Неверные данные", details: error.errors });
      }
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка сохранения контента' });
    }
  });

  // Admin: Update site content
  app.put("/api/admin/site-content/:pageKey/:elementKey", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const validatedData = insertSiteContentSchema.partial().parse(req.body);
      const existingContent = await storage.getSiteContent(req.params.pageKey, req.params.elementKey);
      
      if (!existingContent) {
        return res.status(404).json({ error: "Контент не найден" });
      }
      
      const content = await storage.updateSiteContent(
        req.params.pageKey,
        req.params.elementKey,
        {
          ...validatedData,
          lastEditedBy: req.user.id,
          version: existingContent.version + 1
        }
      );
      res.json(content);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Неверные данные", details: error.errors });
      }
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка обновления контента' });
    }
  });

  // Admin: Delete site content
  app.delete("/api/admin/site-content/:pageKey/:elementKey", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const success = await storage.deleteSiteContent(req.params.pageKey, req.params.elementKey);
      if (!success) {
        return res.status(404).json({ error: "Контент не найден" });
      }
      res.json({ message: "Контент удален" });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка удаления контента' });
    }
  });

  // Public: Get site content by page (for rendering pages)
  app.get("/api/site-content/:pageKey", async (req, res) => {
    try {
      const content = await storage.getSiteContentByPage(req.params.pageKey);
      const activeContent = content.filter(item => item.isActive);
      res.json(activeContent);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Ошибка получения контента страницы' });
    }
  });

  // Chat widget endpoint - public (no auth required)
  app.post('/api/chat-widget', async (req, res) => {
    try {
      const { message } = req.body;
      
      if (!message?.trim()) {
        return res.status(400).json({ error: 'Message is required' });
      }

      // Check if OpenAI API key is available
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ 
          error: 'OpenAI API не настроен. Обратитесь к администратору.' 
        });
      }

      // Set API key and create chat completion
      openaiService.setApiKey(apiKey);
      
      const response = await openaiService.chatCompletion([
        {
          role: 'system',
          content: 'Вы - полезный ассистент технической поддержки для платформы AI Assistants Platform Initiology AI Systems от Air Lab. Отвечайте кратко и по делу на русском языке. Помогайте пользователям с вопросами о создании ассистентов, настройке интеграций и использовании платформы. Будьте дружелюбны и профессиональны.'
        },
        {
          role: 'user',
          content: message
        }
      ]);

      res.json({ 
        response: response 
      });
    } catch (error) {
      console.error('Chat widget error:', error);
      res.status(500).json({ 
        error: 'Извините, произошла ошибка. Попробуйте позже.' 
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
