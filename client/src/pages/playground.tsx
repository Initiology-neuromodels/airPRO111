import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { openaiClient } from "@/lib/openai-client";
import type { Assistant, Conversation } from "@/lib/openai-client";
import { ChatInterface } from "@/components/chat-interface";
import { AssistantConfigPanel } from "@/components/assistant-config-panel";
import { SettingsModal } from "@/components/settings-modal";
import { GoogleDocsIntegration } from "@/components/google-docs-integration";
import { TutorialOverlay } from "@/components/tutorial-overlay";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { 
  Bot, 
  Settings, 
  Share, 
  ArrowLeft,
  Moon,
  Sun,
  PanelRightOpen,
  PanelRightClose,
  Download,
  HelpCircle,
  MessageCircle
} from "lucide-react";
import { Link } from "wouter";

const DEMO_USER_ID = "84ac8242-6c19-42a0-825b-caa01572e5e6";

// Chat Widget Component
function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { type: 'assistant', text: 'Я Ассистент технической поддержки. Отвечу на любые вопросы о платформе.' }
  ]);
  const [inputValue, setInputValue] = useState('');

  const toggleChat = () => setIsOpen(!isOpen);

  const sendMessage = async () => {
    if (inputValue.trim()) {
      const userMessage = inputValue;
      setMessages(prev => [...prev, { type: 'user', text: userMessage }]);
      setInputValue('');
      
      // Показываем индикатор загрузки
      setMessages(prev => [...prev, { type: 'assistant', text: 'Набираю ответ...' }]);
      
      try {
        const response = await fetch('/api/chat-widget', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ message: userMessage }),
        });
        
        const data = await response.json();
        
        // Удаляем индикатор загрузки и добавляем реальный ответ
        setMessages(prev => prev.slice(0, -1).concat([{ type: 'assistant', text: data.response || data.error || 'Произошла ошибка' }]));
      } catch (error) {
        console.error('Chat widget error:', error);
        setMessages(prev => prev.slice(0, -1).concat([{ type: 'assistant', text: 'Произошла ошибка при отправке сообщения.' }]));
      }
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-[10000] font-sans">
      {/* Chat Button */}
      <button
        onClick={toggleChat}
        className="w-12 h-12 bg-black hover:bg-emerald-700 rounded-full border-none cursor-pointer flex items-center justify-center shadow-lg transition-all duration-300 hover:scale-110"
      >
        <MessageCircle className="w-6 h-6 text-white" />
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="absolute bottom-16 right-0 w-[350px] h-[500px] bg-gray-50 dark:bg-gray-800 rounded-xl shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-black text-white p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center overflow-hidden">
              <img 
                src="/assets/new-logo.png" 
                alt="Avatar" 
                className="w-full h-full object-cover rounded-full"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  target.nextElementSibling?.classList.remove('hidden');
                }}
              />
              <div className="w-6 h-6 rounded-full bg-black text-white text-sm font-bold flex items-center justify-center hidden">
                AL
              </div>
            </div>
            <div>
              <div className="font-semibold">Air Lab Widget Assistant</div>
              <div className="text-xs opacity-90">В сети</div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 p-4 overflow-y-auto bg-gray-50 dark:bg-gray-800">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`mb-3 p-2 rounded-md max-w-[80%] text-sm ${
                  msg.type === 'user'
                    ? 'bg-black text-white ml-auto'
                    : 'bg-gray-100 text-gray-800'
                }`}
              >
                {msg.text}
              </div>
            ))}
          </div>

          {/* Input */}
          <div className="p-4 border-t border-gray-200 flex gap-2">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Введите ваше сообщение..."
              className="flex-1 p-2 border border-gray-300 rounded text-sm text-gray-800"
            />
            <button
              onClick={sendMessage}
              className="bg-black text-white border-none px-4 py-2 rounded cursor-pointer text-sm"
            >
              Отправить
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Playground() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const assistantId = params.assistantId;
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showConfigPanel, setShowConfigPanel] = useState(true);
  const [showTutorial, setShowTutorial] = useState(false);
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('darkMode') === 'true';
    }
    return false; // Светлая тема по умолчанию
  });
  const { toast } = useToast();
  const { user: authUser, isAuthenticated } = useAuth();

  // Get user data - use authenticated user or demo user
  const userId = authUser?.id || DEMO_USER_ID;
  const { data: user } = useQuery({
    queryKey: ['/api/users', userId],
    queryFn: () => openaiClient.getUser(userId),
  });

  // Get user's assistants to check if they're new
  const { data: userAssistants = [] } = useQuery({
    queryKey: ['/api/assistants/user', userId],
    enabled: !!userId,
  });

  // Get assistant data if editing existing
  const { data: assistant, refetch: refetchAssistant } = useQuery({
    queryKey: ['/api/assistants', assistantId],
    queryFn: () => openaiClient.getAssistant(assistantId!),
    enabled: !!assistantId,
  });

  // Get conversations for this assistant
  const { data: conversations = [] } = useQuery({
    queryKey: ['/api/conversations/user', userId],
    queryFn: () => openaiClient.getConversationsByUserId(userId),
    enabled: !!user,
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('darkMode', isDark.toString());
  }, [isDark]);

  const toggleDarkMode = () => {
    setIsDark(!isDark);
  };

  // Create new conversation when assistant is selected
  const createConversationMutation = useMutation({
    mutationFn: (data: { assistantId: string; title?: string }) =>
      openaiClient.createConversation({
        userId: userId,
        assistantId: data.assistantId,
        title: data.title,
      }),
    onSuccess: (conversation) => {
      setCurrentConversation(conversation);
      queryClient.invalidateQueries({ queryKey: ['/api/conversations/user', userId] });
    },
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: ({ conversationId, message }: { conversationId: string; message: string }) =>
      openaiClient.sendMessage(conversationId, message),
    onSuccess: (data, variables) => {
      // Update conversation state immediately with new messages
      if (currentConversation && currentConversation.id === variables.conversationId) {
        const updatedConversation = {
          ...currentConversation,
          messages: [...(currentConversation.messages || []), data.userMessage, data.assistantMessage],
        };
        setCurrentConversation(updatedConversation);
      }
      
      // Invalidate queries for fresh data
      queryClient.invalidateQueries({ queryKey: ['/api/conversations/user', DEMO_USER_ID] });
    },
    onError: (error) => {
      toast({
        title: "Error sending message",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = async (message: string): Promise<void> => {
    if (!currentConversation) {
      if (!assistantId) {
        toast({
          title: "No assistant selected",
          description: "Please select or create an assistant first",
          variant: "destructive",
        });
        return;
      }

      // Create new conversation
      const conversation = await createConversationMutation.mutateAsync({
        assistantId,
        title: `Chat with ${assistant?.name || 'Assistant'}`,
      });
      
      // Send message to new conversation
      await sendMessageMutation.mutateAsync({
        conversationId: conversation.id,
        message,
      });
      return;
    }

    await sendMessageMutation.mutateAsync({
      conversationId: currentConversation.id,
      message,
    });
  };

  const handleAssistantSave = () => {
    refetchAssistant();
    toast({
      title: "Assistant saved",
      description: "Your assistant configuration has been saved successfully.",
    });
  };

  const handleShare = () => {
    if (currentConversation) {
      navigator.clipboard.writeText(window.location.href);
      toast({
        title: "Link copied",
        description: "Conversation link has been copied to clipboard.",
      });
    }
  };

  const downloadChatPDF = async () => {
    if (!currentConversation || !currentConversation.messages.length) {
      toast({
        title: "Нет сообщений",
        description: "В чате нет сообщений для экспорта",
        variant: "destructive",
      });
      return;
    }

    try {
      // Create a temporary div to render chat content
      const printContent = document.createElement('div');
      printContent.style.cssText = `
        font-family: 'system-ui', sans-serif;
        padding: 20px;
        background: white;
        color: black;
        line-height: 1.6;
      `;

      // Add header
      const header = document.createElement('div');
      header.innerHTML = `
        <h1 style="color: #10B981; margin-bottom: 10px;">${assistant?.name || 'Assistant Chat'}</h1>
        <p style="color: #666; margin-bottom: 20px; border-bottom: 1px solid #eee; padding-bottom: 10px;">
          Модель: ${assistant?.model || 'GPT-4o'} | Экспортировано: ${new Date().toLocaleString('ru-RU')}
        </p>
      `;
      printContent.appendChild(header);

      // Add messages
      currentConversation.messages.forEach((msg, index) => {
        const messageDiv = document.createElement('div');
        messageDiv.style.cssText = `
          margin-bottom: 15px;
          padding: 12px;
          border-radius: 8px;
          ${msg.role === 'user' 
            ? 'background: #10B981; color: white; margin-left: 20%; text-align: right;' 
            : 'background: #f8f9fa; border: 1px solid #e9ecef; margin-right: 20%;'
          }
        `;
        
        const roleLabel = msg.role === 'user' ? 'Пользователь' : assistant?.name || 'Ассистент';
        const timestamp = new Date(msg.timestamp).toLocaleString('ru-RU');
        
        messageDiv.innerHTML = `
          <div style="font-weight: bold; margin-bottom: 5px; font-size: 12px; opacity: 0.8;">
            ${roleLabel} • ${timestamp}
          </div>
          <div style="white-space: pre-wrap; word-wrap: break-word;">${msg.content}</div>
        `;
        
        printContent.appendChild(messageDiv);
      });

      // Create a new window for printing
      const printWindow = window.open('', '_blank', 'width=800,height=600');
      if (!printWindow) {
        toast({
          title: "Ошибка",
          description: "Не удалось открыть окно для печати. Проверьте настройки блокировки всплывающих окон.",
          variant: "destructive",
        });
        return;
      }

      printWindow.document.write(`
        <html>
          <head>
            <title>Chat Export - ${assistant?.name || 'Assistant'}</title>
            <style>
              @media print {
                body { margin: 0; }
                @page { size: A4; margin: 1cm; }
              }
            </style>
          </head>
          <body>
            ${printContent.outerHTML}
          </body>
        </html>
      `);

      printWindow.document.close();
      
      // Wait for content to load then print
      printWindow.onload = () => {
        setTimeout(() => {
          printWindow.print();
          printWindow.close();
        }, 250);
      };

      toast({
        title: "PDF экспорт",
        description: "Открыто окно печати. Выберите 'Сохранить как PDF' в параметрах печати.",
      });

    } catch (error) {
      console.error("Error generating PDF:", error);
      toast({
        title: "Ошибка экспорта",
        description: "Не удалось создать PDF файл",
        variant: "destructive",
      });
    }
  };

  // Find current conversation for this assistant
  const assistantConversation = conversations.find((c: any) => c.assistantId === assistantId);

  useEffect(() => {
    if (assistantConversation && !currentConversation) {
      setCurrentConversation(assistantConversation);
    }
  }, [assistantConversation, currentConversation]);

  // Auto-show tutorial for new users (no assistants and no assistant being edited)
  useEffect(() => {
    const hasShownTutorial = localStorage.getItem('assistant-tutorial-shown');
    const isNewUser = (userAssistants as any[]).length === 0 && !assistantId;
    
    if (isNewUser && !hasShownTutorial && !showTutorial) {
      // Show tutorial after a small delay to let the UI load
      const timer = setTimeout(() => {
        setShowTutorial(true);
        localStorage.setItem('assistant-tutorial-shown', 'true');
      }, 1000);
      
      return () => clearTimeout(timer);
    }
  }, [userAssistants, assistantId, showTutorial]);

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-900 text-gray-900 dark:text-gray-100 overflow-hidden max-w-full">
      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0 max-w-full">
        {/* Top Bar */}
        <div className="min-h-[4rem] bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-gray-700 flex flex-col lg:flex-row items-start lg:items-center justify-between p-4 lg:px-6 gap-3 lg:gap-0">
          <div className="flex items-center space-x-2 lg:space-x-4">
            <Link href="/">
              <Button variant="ghost" size="sm" className="p-2 lg:px-3">
                <ArrowLeft className="w-4 h-4 lg:mr-2" />
                <span className="hidden lg:inline">Back</span>
              </Button>
            </Link>
            
            <div className="flex items-center space-x-2 lg:space-x-3">
              <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
                <img 
                  src="/assets/new-logo.png" 
                  alt="Air Lab Logo" 
                  className="w-8 h-8 object-contain"
                />
              </div>
              <div className="hidden sm:block">
                <h2 className="text-base lg:text-lg font-semibold truncate max-w-[200px] lg:max-w-none">
                  {assistant?.name || 'New Assistant'}
                </h2>
                <div className="flex items-center space-x-2 text-xs lg:text-sm text-gray-500 dark:text-gray-400">
                  <span>Model:</span>
                  <span className="font-medium">{assistant?.model || 'GPT-4o'}</span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-2 lg:space-x-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleDarkMode}
              className="p-2"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowTutorial(true)}
              className="bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/20 dark:hover:bg-blue-900/30 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300"
            >
              <HelpCircle className="w-4 h-4 lg:mr-2" />
              <span className="hidden lg:inline">Инструкция</span>
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={downloadChatPDF}
              disabled={!currentConversation || !currentConversation?.messages?.length}
              className="hidden sm:flex"
              title="Скачать чат как PDF"
            >
              <Download className="w-4 h-4 lg:mr-2" />
              <span className="hidden lg:inline">PDF</span>
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={handleShare}
              disabled={!currentConversation}
              className="hidden sm:flex"
            >
              <Share className="w-4 h-4 lg:mr-2" />
              <span className="hidden lg:inline">Share</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowSettings(true)}
              className="p-2"
            >
              <Settings className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Main Playground Area */}
        <div className="flex-1 flex overflow-hidden relative">
          {/* Chat Area */}
          <div className="flex-1 min-w-0">
            <ChatInterface
              conversation={currentConversation}
              assistant={assistant}
              onSendMessage={handleSendMessage}
              isLoading={sendMessageMutation.isPending}
            />
          </div>

          {/* Panel Toggle Button */}
          {!showConfigPanel && (
            <div className="absolute right-4 top-4 z-10">
              <Button
                onClick={() => setShowConfigPanel(true)}
                variant="outline"
                size="sm"
                className="bg-white dark:bg-slate-800 border shadow-md"
              >
                <PanelRightOpen className="w-4 h-4" />
              </Button>
            </div>
          )}

          {/* Configuration Panel */}
          {showConfigPanel && (
            <div className="absolute lg:relative inset-0 lg:inset-auto w-full lg:w-96 flex-shrink-0 bg-white dark:bg-slate-800 border-l border-gray-200 dark:border-gray-700 z-20 lg:z-auto">
              <div className="absolute top-4 left-4 z-10">
                <Button
                  onClick={() => setShowConfigPanel(false)}
                  variant="outline"
                  size="sm"
                  className="bg-white dark:bg-slate-800 border shadow-md"
                >
                  <PanelRightClose className="w-4 h-4" />
                </Button>
              </div>
              <AssistantConfigPanel
                assistant={assistant}
                assistantId={assistantId}
                userId={userId}
                onSave={handleAssistantSave}
                onAssistantCreated={(newAssistant) => {
                  setLocation(`/playground/${newAssistant.id}`);
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Settings Modal */}
      <SettingsModal 
        isOpen={showSettings} 
        onClose={() => setShowSettings(false)} 
        user={user}
      />

      {/* Tutorial Overlay */}
      <TutorialOverlay
        isVisible={showTutorial}
        onClose={() => setShowTutorial(false)}
        onComplete={() => {
          toast({
            title: "Руководство завершено!",
            description: "Теперь вы знаете как создавать ассистентов. Удачи!",
          });
        }}
      />

      {/* Chat Widget */}
      <ChatWidget />
    </div>
  );
}
