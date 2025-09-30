import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Copy, Check, Bot, MessageSquare, Phone, ExternalLink, QrCode, Loader2 } from "lucide-react";
import { WhatsAppQRCode } from "../WhatsAppQRCode";

function WhatsAppQRCodeSection() {
  const { data: integrations, isLoading } = useQuery({
    queryKey: ['/api/integrations'],
  });

  const whatsappIntegrations = integrations?.filter((int: any) => int.type === 'whatsapp') || [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="ml-2">Загружаем интеграции...</span>
      </div>
    );
  }

  if (whatsappIntegrations.length === 0) {
    return (
      <div className="text-center space-y-4">
        <div className="w-64 h-64 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center mx-auto">
          <QrCode className="w-16 h-16 text-gray-400" />
        </div>
        <p className="text-sm text-gray-600">
          Сначала создайте WhatsApp интеграцию в разделе "Настройки"
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {whatsappIntegrations.map((integration: any) => (
        <Card key={integration.id}>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Phone className="w-4 h-4 text-green-500" />
              {integration.name}
            </CardTitle>
            <CardDescription>
              Сессия: {integration.config?.sessionName || integration.id}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <WhatsAppQRCode 
              integrationId={integration.id}
              sessionName={integration.config?.sessionName || integration.id}
            />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

interface IntegrationModalProps {
  open: boolean;
  onClose: () => void;
  integration: 'telegram' | 'vk' | 'whatsapp' | 'openai' | null;
}

// Схемы валидации для каждой интеграции
const telegramSchema = z.object({
  botToken: z.string().min(1, "Введите токен бота"),
  botUsername: z.string().optional().or(z.literal("")),
  assistantId: z.string().min(1, "Введите ID ассистента"),
  openaiApiKey: z.string().min(1, "Введите OpenAI API ключ"),
  webhookUrl: z.string().optional().or(z.literal("")),
});

const vkSchema = z.object({
  accessToken: z.string().min(1, "Введите токен доступа"),
  groupId: z.string().min(1, "Введите ID группы"),
  assistantId: z.string().min(1, "Введите ID ассистента"),
  openaiApiKey: z.string().min(1, "Введите OpenAI API Key"),
});

const whatsappSchema = z.object({
  sessionName: z.string().min(1, "Введите имя сессии"),
  assistantId: z.string().min(1, "Введите ID ассистента"),
  openaiApiKey: z.string().min(1, "Введите OpenAI API ключ"),
});

const openaiSchema = z.object({
  apiKey: z.string().min(1, "Введите API ключ OpenAI"),
  assistantId: z.string().min(1, "Введите ID ассистента"),
  model: z.string().default("gpt-4o"),
});

type TelegramFormData = z.infer<typeof telegramSchema>;
type VkFormData = z.infer<typeof vkSchema>;
type WhatsappFormData = z.infer<typeof whatsappSchema>;
type OpenaiFormData = z.infer<typeof openaiSchema>;

export function IntegrationModal({ open, onClose, integration }: IntegrationModalProps) {
  const [copied, setCopied] = useState(false);
  const [currentTab, setCurrentTab] = useState("config");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const telegramForm = useForm<TelegramFormData>({
    resolver: zodResolver(telegramSchema),
    defaultValues: { botToken: "", botUsername: "", assistantId: "", openaiApiKey: "", webhookUrl: "" },
  });

  const vkForm = useForm<VkFormData>({
    resolver: zodResolver(vkSchema),
    defaultValues: { accessToken: "", groupId: "", assistantId: "", openaiApiKey: "" },
  });

  const whatsappForm = useForm<WhatsappFormData>({
    resolver: zodResolver(whatsappSchema),
    defaultValues: { sessionName: "", assistantId: "", openaiApiKey: "" },
  });

  const openaiForm = useForm<OpenaiFormData>({
    resolver: zodResolver(openaiSchema),
    defaultValues: { apiKey: "", assistantId: "", model: "gpt-4o" },
  });

  // Мутации для создания интеграций
  const telegramMutation = useMutation({
    mutationFn: async (data: TelegramFormData) => {
      await apiRequest(`/api/integrations`, {
        method: "POST",
        body: JSON.stringify({
          type: "telegram",
          name: "Telegram Bot",
          config: {
            botToken: data.botToken,
            botUsername: data.botUsername || "",
            assistantId: data.assistantId,
            openaiApiKey: data.openaiApiKey,
            webhookUrl: data.webhookUrl || "",
          },
        }),
        headers: {
          'Content-Type': 'application/json',
        },
      });
    },
    onSuccess: () => {
      toast({ title: "Успешно", description: "Интеграция Telegram настроена!" });
      queryClient.invalidateQueries({ queryKey: ["/api/integrations"] });
      onClose();
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  const vkMutation = useMutation({
    mutationFn: async (data: VkFormData) => {
      await apiRequest(`/api/integrations`, {
        method: "POST",
        body: JSON.stringify({
          type: "vk",
          name: "VK Bot",
          config: {
            accessToken: data.accessToken,
            groupId: data.groupId,
            assistantId: data.assistantId,
            openaiApiKey: data.openaiApiKey,
          },
        }),
        headers: {
          'Content-Type': 'application/json',
        },
      });
    },
    onSuccess: () => {
      toast({ title: "Успешно", description: "Интеграция VK настроена!" });
      queryClient.invalidateQueries({ queryKey: ["/api/integrations"] });
      onClose();
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  const whatsappMutation = useMutation({
    mutationFn: async (data: WhatsappFormData) => {
      await apiRequest(`/api/integrations/whatsapp`, {
        method: "POST",
        body: JSON.stringify({
          type: "whatsapp",
          name: "WhatsApp Bot",
          config: {
            sessionName: data.sessionName,
            assistantId: data.assistantId,
            openaiApiKey: data.openaiApiKey,
          },
        }),
        headers: {
          'Content-Type': 'application/json',
        },
      });
    },
    onSuccess: () => {
      toast({ title: "Успешно", description: "Интеграция WhatsApp настроена!" });
      queryClient.invalidateQueries({ queryKey: ["/api/integrations"] });
      onClose();
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  const openaiMutation = useMutation({
    mutationFn: async (data: OpenaiFormData) => {
      await apiRequest(`/api/integrations`, {
        method: "POST",
        body: JSON.stringify({
          type: "openai",
          name: "OpenAI Assistant",
          config: {
            apiKey: data.apiKey,
            assistantId: data.assistantId,
            model: data.model,
          },
        }),
        headers: {
          'Content-Type': 'application/json',
        },
      });
    },
    onSuccess: () => {
      toast({ title: "Успешно", description: "Интеграция OpenAI настроена!" });
      queryClient.invalidateQueries({ queryKey: ["/api/integrations"] });
      onClose();
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getIntegrationTitle = () => {
    switch (integration) {
      case 'telegram': return 'Настройка Telegram Bot';
      case 'vk': return 'Настройка VK Бот';
      case 'whatsapp': return 'Настройка WhatsApp Bot';
      case 'openai': return 'Настройка OpenAI Assistant';
      default: return 'Настройка интеграции';
    }
  };

  const getIntegrationIcon = () => {
    switch (integration) {
      case 'telegram': return <MessageSquare className="w-5 h-5 text-blue-500" />;
      case 'vk': return <MessageSquare className="w-5 h-5 text-blue-600" />;
      case 'whatsapp': return <Phone className="w-5 h-5 text-green-500" />;
      case 'openai': return <Bot className="w-5 h-5 text-purple-500" />;
      default: return null;
    }
  };

  const onSubmitTelegram = (data: TelegramFormData) => {
    telegramMutation.mutate(data);
  };

  const onSubmitVk = (data: VkFormData) => {
    vkMutation.mutate(data);
  };

  const onSubmitWhatsapp = (data: WhatsappFormData) => {
    whatsappMutation.mutate(data);
  };

  const onSubmitOpenai = (data: OpenaiFormData) => {
    openaiMutation.mutate(data);
  };

  if (!integration) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {getIntegrationIcon()}
            {getIntegrationTitle()}
          </DialogTitle>
        </DialogHeader>

        <Tabs value={currentTab} onValueChange={setCurrentTab}>
          <TabsList className={`grid w-full ${integration === 'whatsapp' ? 'grid-cols-3' : 'grid-cols-2'}`}>
            <TabsTrigger value="config">Настройки</TabsTrigger>
            <TabsTrigger value="instructions">Инструкция</TabsTrigger>
            {integration === 'whatsapp' && <TabsTrigger value="qrcode">QR Код</TabsTrigger>}
          </TabsList>

          <TabsContent value="config" className="space-y-4">
            {integration === 'telegram' && (
              <>
                <Alert>
                  <Bot className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Автоматическая настройка:</strong> Имя пользователя бота и Webhook URL определяются автоматически при проверке токена. Просто введите токен и OpenAI данные.
                  </AlertDescription>
                </Alert>
                
                <form onSubmit={telegramForm.handleSubmit(onSubmitTelegram)} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="botToken">Токен бота</Label>
                    <Input
                      id="botToken"
                      placeholder="1234567890:ABCdefGHIjklMNOpqrsTUVwxyz"
                      {...telegramForm.register("botToken")}
                    />
                    {telegramForm.formState.errors.botToken && (
                      <p className="text-sm text-red-500">{telegramForm.formState.errors.botToken.message}</p>
                    )}
                  </div>

                  {/* Скрытое поле для botUsername - заполняется автоматически на сервере */}
                  <input type="hidden" {...telegramForm.register("botUsername")} />

                  <div className="space-y-2">
                    <Label htmlFor="assistantId">OpenAI ID ассистента</Label>
                    <Input
                      id="assistantId"
                      placeholder="asst_4OBxnglJUy5miqTMhdvINVIj"
                      {...telegramForm.register("assistantId")}
                    />
                    <p className="text-xs text-gray-500">
                      Используйте OpenAI ID ассистента (начинается с "asst_"), не внутренний UUID приложения
                    </p>
                    {telegramForm.formState.errors.assistantId && (
                      <p className="text-sm text-red-500">{telegramForm.formState.errors.assistantId.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="openaiApiKey">OpenAI API Key</Label>
                    <Input
                      id="openaiApiKey"
                      type="password"
                      placeholder="sk-..."
                      {...telegramForm.register("openaiApiKey")}
                    />
                    {telegramForm.formState.errors.openaiApiKey && (
                      <p className="text-sm text-red-500">{telegramForm.formState.errors.openaiApiKey.message}</p>
                    )}
                  </div>

                  {/* Скрытое поле для webhookUrl - генерируется автоматически на сервере */}
                  <input type="hidden" {...telegramForm.register("webhookUrl")} />

                  <Button type="submit" className="w-full" disabled={telegramMutation.isPending}>
                    {telegramMutation.isPending ? "Запуск..." : "ЗАПУСТИТЬ"}
                  </Button>
                </form>
              </>
            )}

            {integration === 'vk' && (
              <form onSubmit={vkForm.handleSubmit(onSubmitVk)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="accessToken">Токен доступа</Label>
                  <Input
                    id="accessToken"
                    placeholder="vk1.a.abcdefghijklmnop..."
                    {...vkForm.register("accessToken")}
                  />
                  {vkForm.formState.errors.accessToken && (
                    <p className="text-sm text-red-500">{vkForm.formState.errors.accessToken.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="groupId">ID группы</Label>
                  <Input
                    id="groupId"
                    placeholder="123456789"
                    {...vkForm.register("groupId")}
                  />
                  {vkForm.formState.errors.groupId && (
                    <p className="text-sm text-red-500">{vkForm.formState.errors.groupId.message}</p>
                  )}
                </div>



                <div className="space-y-2">
                  <Label htmlFor="assistantId">ID ассистента</Label>
                  <Input
                    id="assistantId"
                    placeholder="asst_..."
                    {...vkForm.register("assistantId")}
                  />
                  {vkForm.formState.errors.assistantId && (
                    <p className="text-sm text-red-500">{vkForm.formState.errors.assistantId.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="openaiApiKey">OpenAI API Key</Label>
                  <Input
                    id="openaiApiKey"
                    type="password"
                    placeholder="sk-..."
                    {...vkForm.register("openaiApiKey")}
                  />
                  {vkForm.formState.errors.openaiApiKey && (
                    <p className="text-sm text-red-500">{vkForm.formState.errors.openaiApiKey.message}</p>
                  )}
                </div>

                <Button type="submit" className="w-full" disabled={vkMutation.isPending}>
                  {vkMutation.isPending ? "Запуск..." : "ЗАПУСТИТЬ"}
                </Button>
              </form>
            )}

            {integration === 'whatsapp' && (
              <form onSubmit={whatsappForm.handleSubmit(onSubmitWhatsapp)} className="space-y-4">
                <Alert>
                  <MessageSquare className="h-4 w-4" />
                  <AlertDescription>
                    WhatsApp интеграция без использования официального API - через WhatsApp Web
                  </AlertDescription>
                </Alert>

                <div className="space-y-2">
                  <Label htmlFor="sessionName">Имя сессии</Label>
                  <Input
                    id="sessionName"
                    placeholder="my-whatsapp-bot"
                    {...whatsappForm.register("sessionName")}
                  />
                  {whatsappForm.formState.errors.sessionName && (
                    <p className="text-sm text-red-500">{whatsappForm.formState.errors.sessionName.message}</p>
                  )}
                  <p className="text-xs text-gray-500">
                    Уникальное имя для сохранения сессии WhatsApp
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="assistantId">ID Ассистента</Label>
                  <Input
                    id="assistantId"
                    placeholder="asst_..."
                    {...whatsappForm.register("assistantId")}
                  />
                  {whatsappForm.formState.errors.assistantId && (
                    <p className="text-sm text-red-500">{whatsappForm.formState.errors.assistantId.message}</p>
                  )}
                  <p className="text-xs text-gray-500">
                    OpenAI ID ассистента для обработки сообщений
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="openaiApiKey">OpenAI API ключ</Label>
                  <Input
                    id="openaiApiKey"
                    type="password"
                    placeholder="sk-..."
                    {...whatsappForm.register("openaiApiKey")}
                  />
                  {whatsappForm.formState.errors.openaiApiKey && (
                    <p className="text-sm text-red-500">{whatsappForm.formState.errors.openaiApiKey.message}</p>
                  )}
                </div>

                <Button type="submit" className="w-full" disabled={whatsappMutation.isPending}>
                  {whatsappMutation.isPending ? "Запуск..." : "ЗАПУСТИТЬ"}
                </Button>
              </form>
            )}

            {integration === 'openai' && (
              <form onSubmit={openaiForm.handleSubmit(onSubmitOpenai)} className="space-y-4">
                <Alert>
                  <Bot className="h-4 w-4" />
                  <AlertDescription>
                    Настройте подключение к OpenAI Assistants API для использования готовых ассистентов
                  </AlertDescription>
                </Alert>

                <div className="space-y-2">
                  <Label htmlFor="apiKey">API ключ OpenAI</Label>
                  <Input
                    id="apiKey"
                    type="password"
                    placeholder="sk-..."
                    {...openaiForm.register("apiKey")}
                  />
                  {openaiForm.formState.errors.apiKey && (
                    <p className="text-sm text-red-500">{openaiForm.formState.errors.apiKey.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="assistantId">ID Ассистента</Label>
                  <Input
                    id="assistantId"
                    placeholder="asst_..."
                    {...openaiForm.register("assistantId")}
                  />
                  {openaiForm.formState.errors.assistantId && (
                    <p className="text-sm text-red-500">{openaiForm.formState.errors.assistantId.message}</p>
                  )}
                  <p className="text-xs text-gray-500">
                    ID ассистента можно найти в OpenAI Playground
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="model">Модель (по умолчанию)</Label>
                  <Input
                    id="model"
                    placeholder="gpt-4o"
                    {...openaiForm.register("model")}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={openaiMutation.isPending}>
                  {openaiMutation.isPending ? "Запуск..." : "ЗАПУСТИТЬ"}
                </Button>
              </form>
            )}
          </TabsContent>

          <TabsContent value="instructions" className="space-y-4">
            {integration === 'telegram' && (
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">1. Создайте бота в Telegram</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <p className="text-sm text-gray-600">Напишите @BotFather в Telegram и создайте нового бота:</p>
                    <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded font-mono text-sm">
                      /newbot<br/>
                      Введите имя бота<br/>
                      Введите username бота (должен заканчиваться на 'bot')
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">2. Скопируйте токен</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600">
                      BotFather отправит вам токен. Скопируйте его и вставьте в поле "Токен бота"
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">3. Получите OpenAI ID ассистента</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <p className="text-sm text-gray-600">
                      Нужен именно OpenAI ID ассистента (не внутренний ID приложения). Найдите его в настройках ассистента или в OpenAI Dashboard.
                    </p>
                    <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded text-sm">
                      <strong>Пример OpenAI ID:</strong><br/>
                      <code className="text-xs">asst_4OBxnglJUy5miqTMhdvINVIj</code><br/>
                      <code className="text-xs">asst_1A2B3C4D5E6F7G8H</code>
                    </div>
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded text-sm">
                      <strong>Важно:</strong> Не используйте внутренний UUID приложения (например: f6ed1287-0962-4759-8c97-c9c29f98bba4)
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">4. Настройте webhook (опционально)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600">
                      Для получения сообщений в реальном времени настройте webhook URL
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}

            {integration === 'vk' && (
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">1. Создайте сообщество VK</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600">
                      Перейдите в VK, создайте сообщество и получите токен доступа в настройках API
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">2. Настройте Callback API</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600">
                      В настройках сообщества включите Callback API и укажите URL для получения событий
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}

            {integration === 'whatsapp' && (
              <div className="space-y-4">
                <Alert>
                  <MessageSquare className="h-4 w-4" />
                  <AlertDescription>
                    Эта интеграция использует WhatsApp Web (без официального API). Требует сканирование QR кода.
                  </AlertDescription>
                </Alert>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">1. Подготовьте номер WhatsApp</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600">
                      Убедитесь, что у вас есть активный номер WhatsApp, который будет использоваться для бота
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">2. Настройте OpenAI ассистента</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600">
                      Создайте ассистента в OpenAI и получите его ID (начинается с "asst_")
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">3. QR код авторизации</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600">
                      После создания интеграции появится QR код для авторизации в WhatsApp Web
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}

            {integration === 'openai' && (
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">1. Получите API ключ OpenAI</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600">
                      Перейдите на <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline inline-flex items-center gap-1">
                        platform.openai.com <ExternalLink className="w-3 h-3" />
                      </a> и создайте новый API ключ
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">2. Создайте ассистента</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600">
                      В <a href="https://platform.openai.com/assistants" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline inline-flex items-center gap-1">
                        OpenAI Playground <ExternalLink className="w-3 h-3" />
                      </a> создайте нового ассистента и скопируйте его ID
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">3. Найдите ID ассистента</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600">
                      ID ассистента начинается с "asst_" и находится в URL или в настройках ассистента
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>

          {integration === 'whatsapp' && (
            <TabsContent value="qrcode" className="space-y-4">
              <Alert>
                <QrCode className="h-4 w-4" />
                <AlertDescription>
                  Создайте WhatsApp интеграцию в разделе "Настройки", затем вернитесь сюда для получения QR кода
                </AlertDescription>
              </Alert>
              
              <WhatsAppQRCodeSection />
            </TabsContent>
          )}
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}