import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { openaiClient } from "@/lib/openai-client";
import type { Assistant } from "@/lib/openai-client";
import { ObjectUploader } from "@/components/ObjectUploader";
import { GoogleDocsIntegration } from "@/components/google-docs-integration";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { 
  Save, 
  Download, 
  Upload, 
  X, 
  FileText, 
  Code, 
  File,
  Link,
  Globe,
  RefreshCw,
  Palette,
  AlertCircle,
  MessageSquare,
  ExternalLink,
  Copy
} from "lucide-react";
import { Link as RouterLink } from "wouter";

interface AssistantConfigPanelProps {
  assistant?: Assistant;
  assistantId?: string;
  userId: string;
  onSave: () => void;
  onAssistantCreated: (assistant: Assistant) => void;
}

export function AssistantConfigPanel({ 
  assistant, 
  assistantId, 
  userId, 
  onSave, 
  onAssistantCreated 
}: AssistantConfigPanelProps) {
  const [config, setConfig] = useState({
    name: "",
    description: "",
    instructions: "",
    systemPrompt: "",
    model: "gpt-4o",
    temperature: 0.7,
    tools: [
      { type: "code_interpreter", enabled: false },
      { type: "file_search", enabled: false },
      { type: "web_search", enabled: false },
    ],
    urls: [] as string[],
  });
  
  const [urlInput, setUrlInput] = useState("");
  const [showWidgetCode, setShowWidgetCode] = useState(false);

  const { toast } = useToast();
  const { isAuthenticated } = useAuth();

  // Получаем Google Docs документы для отображения в файл менеджере
  const { data: googleDocs } = useQuery({
    queryKey: [`/api/assistants/${assistantId}/google-drive`],
    enabled: !!assistantId,
    refetchInterval: false,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (assistant) {
      setConfig({
        name: assistant.name,
        description: assistant.description || "",
        instructions: assistant.instructions || "",
        systemPrompt: (assistant as any).systemPrompt || "",
        model: assistant.model,
        temperature: assistant.temperature,
        tools: assistant.tools.length > 0 ? assistant.tools : config.tools,
        urls: (assistant as any).urls || [],
      });
    }
  }, [assistant]);

  const createAssistantMutation = useMutation({
    mutationFn: (data: any) => openaiClient.createAssistant(data),
    onSuccess: (newAssistant) => {
      queryClient.invalidateQueries({ queryKey: ['/api/assistants/user', userId] });
      onAssistantCreated(newAssistant);
      onSave();
      toast({
        title: "Assistant created",
        description: "Your assistant has been created successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error creating assistant",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateAssistantMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => 
      openaiClient.updateAssistant(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/assistants', assistantId] });
      queryClient.invalidateQueries({ queryKey: ['/api/assistants/user', userId] });
      onSave();
    },
    onError: (error) => {
      toast({
        title: "Error updating assistant",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const exportAssistantMutation = useMutation({
    mutationFn: (id: string) => openaiClient.exportAssistant(id),
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${config.name || 'assistant'}-config.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast({
        title: "Configuration exported",
        description: "Assistant configuration has been downloaded.",
      });
    },
    onError: (error) => {
      toast({
        title: "Export failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const addUrlMutation = useMutation({
    mutationFn: async (url: string) => {
      // Валидация URL
      try {
        new URL(url);
      } catch {
        throw new Error('Некорректный URL');
      }
      return { url };
    },
    onSuccess: (data) => {
      toast({
        title: "URL добавлен",
        description: `${data.url} добавлен в базу знаний ассистента`,
      });
    },
    onError: (error) => {
      toast({
        title: "Ошибка добавления URL",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    // Check if user is authenticated
    if (!isAuthenticated) {
      toast({
        title: "Требуется авторизация",
        description: "Платформа AI Ассистентов Air Lab доступна только авторизованным пользователям!",
        variant: "destructive",
      });
      return;
    }
    
    if (!config.name.trim()) {
      toast({
        title: "Name required",
        description: "Please enter a name for your assistant.",
        variant: "destructive",
      });
      return;
    }

    const assistantData = {
      userId,
      name: config.name,
      description: config.description,
      instructions: config.instructions,
      systemPrompt: config.systemPrompt,
      model: config.model,
      temperature: config.temperature,
      tools: config.tools,
      urls: config.urls,
    };

    if (assistantId) {
      updateAssistantMutation.mutate({ id: assistantId, data: assistantData });
    } else {
      createAssistantMutation.mutate(assistantData);
    }
  };

  const handleExport = () => {
    if (assistantId) {
      exportAssistantMutation.mutate(assistantId);
    }
  };

  const updateConfig = (key: string, value: any) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  const updateTool = (toolType: string, enabled: boolean) => {
    setConfig(prev => ({
      ...prev,
      tools: prev.tools.map(tool => 
        tool.type === toolType ? { ...tool, enabled } : tool
      )
    }));
  };

  const handleUrlAdd = async () => {
    if (!urlInput.trim()) {
      toast({
        title: "URL обязателен",
        description: "Пожалуйста, введите URL для добавления",
        variant: "destructive",
      });
      return;
    }
    
    try {
      await addUrlMutation.mutateAsync(urlInput);
      setConfig(prev => ({
        ...prev,
        urls: [...prev.urls, urlInput]
      }));
      setUrlInput(""); // Очищаем поле ввода
    } catch (error) {
      console.error("Ошибка добавления URL:", error);
    }
  };

  const removeUrl = (index: number) => {
    setConfig(prev => ({
      ...prev,
      urls: prev.urls.filter((_, i) => i !== index)
    }));
  };

  const generateWidgetCode = () => {
    if (!assistantId || !assistant) return '';
    
    return `<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Чат-виджет ${assistant.name}</title>
    <style>
        /* Стили чат-виджета */
        .chat-widget {
            position: fixed;
            bottom: 20px;
            right: 20px;
            width: 350px;
            height: 500px;
            background: white;
            border-radius: 12px;
            box-shadow: 0 4px 24px rgba(0, 0, 0, 0.15);
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            z-index: 10000;
        }
        
        .chat-header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 16px;
            border-radius: 12px 12px 0 0;
            font-weight: 600;
        }
        
        .chat-iframe {
            width: 100%;
            height: calc(100% - 60px);
            border: none;
            border-radius: 0 0 12px 12px;
        }
        
        .widget-trigger {
            position: fixed;
            bottom: 20px;
            right: 20px;
            width: 60px;
            height: 60px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            border-radius: 50%;
            border: none;
            color: white;
            font-size: 24px;
            cursor: pointer;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
            z-index: 10001;
        }
        
        .widget-hidden {
            display: none;
        }
    </style>
</head>
<body>
    <!-- Кнопка открытия чата -->
    <button class="widget-trigger" onclick="toggleChat()" id="chatTrigger">
        💬
    </button>
    
    <!-- Виджет чата -->
    <div class="chat-widget widget-hidden" id="chatWidget">
        <div class="chat-header">
            <span>${assistant.name}</span>
            <button onclick="toggleChat()" style="float: right; background: none; border: none; color: white; font-size: 18px; cursor: pointer;">×</button>
        </div>
        <iframe class="chat-iframe" src="${window.location.origin}/chat/${assistantId}"></iframe>
    </div>
    
    <script>
        function toggleChat() {
            const widget = document.getElementById('chatWidget');
            const trigger = document.getElementById('chatTrigger');
            
            if (widget.classList.contains('widget-hidden')) {
                widget.classList.remove('widget-hidden');
                trigger.style.display = 'none';
            } else {
                widget.classList.add('widget-hidden');
                trigger.style.display = 'block';
            }
        }
    </script>
</body>
</html>`;
  };

  const copyWidgetCode = () => {
    const code = generateWidgetCode();
    navigator.clipboard.writeText(code);
    toast({
      title: "Код скопирован",
      description: "HTML код виджета скопирован в буфер обмена",
    });
  };

  return (
    <ScrollArea className="h-full">
      <div className="p-4 space-y-6 assistant-config-panel" data-tutorial="assistant-config">
        {/* Quick Actions Panel */}
        <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4 border">
          <h3 className="font-semibold mb-3 text-sm text-gray-600 dark:text-gray-400 uppercase tracking-wide">
            Быстрые действия
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {assistantId ? (
              <RouterLink href={`/widget-designer/${assistantId}`}>
                <Card className="cursor-pointer hover:shadow-md transition-shadow">
                  <CardContent className="p-4 text-center">
                    <Palette className="w-8 h-8 mx-auto mb-2 text-purple-600" />
                    <h4 className="font-semibold text-sm">Дизайн виджета</h4>
                    <p className="text-xs text-gray-500 mt-1">Настроить внешний вид чата</p>
                  </CardContent>
                </Card>
              </RouterLink>
            ) : (
              <Card className="opacity-50 cursor-not-allowed">
                <CardContent className="p-4 text-center">
                  <Palette className="w-8 h-8 mx-auto mb-2 text-purple-400" />
                  <h4 className="font-semibold text-sm text-gray-400">Дизайн виджета</h4>
                  <p className="text-xs text-gray-400 mt-1">Сохраните ассистента</p>
                </CardContent>
              </Card>
            )}
            
            {assistantId ? (
              <Dialog open={showWidgetCode} onOpenChange={setShowWidgetCode}>
                <DialogTrigger asChild>
                  <Card className="cursor-pointer hover:shadow-md transition-shadow">
                    <CardContent className="p-4 text-center">
                      <Code className="w-8 h-8 mx-auto mb-2 text-blue-600" />
                      <h4 className="font-semibold text-sm">Код чат-виджета</h4>
                      <p className="text-xs text-gray-500 mt-1">Получить HTML код для сайта</p>
                    </CardContent>
                  </Card>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[80vh]">
                  <DialogHeader>
                    <DialogTitle>HTML код чат-виджета</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Скопируйте этот код и вставьте его на ваш сайт перед закрывающим тегом &lt;/body&gt;
                    </p>
                    <div className="relative">
                      <ScrollArea className="h-96 w-full border rounded-lg">
                        <pre className="p-4 text-xs bg-gray-50 dark:bg-gray-900 overflow-x-auto">
                          <code>{generateWidgetCode()}</code>
                        </pre>
                      </ScrollArea>
                      <Button
                        onClick={copyWidgetCode}
                        size="sm"
                        className="absolute top-2 right-2"
                      >
                        <Copy className="w-3 h-3 mr-1" />
                        Копировать
                      </Button>
                    </div>
                    <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
                      <h4 className="font-semibold text-sm mb-1">Инструкция по установке:</h4>
                      <ol className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                        <li>1. Скопируйте весь HTML код выше</li>
                        <li>2. Вставьте его в HTML код вашего сайта перед &lt;/body&gt;</li>
                        <li>3. Виджет появится в правом нижнем углу страницы</li>
                        <li>4. Посетители смогут открыть чат нажав на кнопку 💬</li>
                      </ol>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            ) : (
              <Card className="opacity-50 cursor-not-allowed">
                <CardContent className="p-4 text-center">
                  <Code className="w-8 h-8 mx-auto mb-2 text-blue-400" />
                  <h4 className="font-semibold text-sm text-gray-400">Код чат-виджета</h4>
                  <p className="text-xs text-gray-400 mt-1">Сохраните ассистента</p>
                </CardContent>
              </Card>
            )}
            
            {assistantId ? (
              <RouterLink href={`/chat/${assistantId}`}>
                <Card className="cursor-pointer hover:shadow-md transition-shadow">
                  <CardContent className="p-4 text-center">
                    <MessageSquare className="w-8 h-8 mx-auto mb-2 text-green-600" />
                    <h4 className="font-semibold text-sm">Открыть чат</h4>
                    <p className="text-xs text-gray-500 mt-1">Отдельная страница чата</p>
                  </CardContent>
                </Card>
              </RouterLink>
            ) : (
              <Card className="opacity-50 cursor-not-allowed">
                <CardContent className="p-4 text-center">
                  <MessageSquare className="w-8 h-8 mx-auto mb-2 text-green-400" />
                  <h4 className="font-semibold text-sm text-gray-400">Открыть чат</h4>
                  <p className="text-xs text-gray-400 mt-1">Сохраните ассистента</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Assistant Info */}
        <div>
          <h3 className="font-semibold mb-3">Assistant Configuration</h3>
          <div className="space-y-3">
            <div>
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={config.name}
                onChange={(e) => updateConfig('name', e.target.value)}
                placeholder="Введите название ассистента"
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={config.description}
                onChange={(e) => updateConfig('description', e.target.value)}
                placeholder="Опишите вашего ассистента"
                rows={2}
              />
            </div>
          </div>
        </div>

        {/* Model Settings */}
        <div>
          <h3 className="font-semibold mb-3">Model Settings</h3>
          <div className="space-y-3">
            <div>
              <Label htmlFor="model">Model</Label>
              <Select value={config.model} onValueChange={(value) => updateConfig('model', value)} data-tutorial="model-select">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gpt-4o">GPT-4o</SelectItem>
                  <SelectItem value="gpt-4o-mini">GPT-4o Mini</SelectItem>
                  <SelectItem value="gpt-4-turbo">GPT-4 Turbo</SelectItem>
                  <SelectItem value="gemini-2.5-pro">Gemini 2.5 Pro</SelectItem>
                  <SelectItem value="gemini-2.5-flash">Gemini 2.5 Flash</SelectItem>
                  <SelectItem value="dall-e-3">DALL-E 3</SelectItem>
                  <SelectItem value="image-api">Image API</SelectItem>
                  <SelectItem value="veo-3">Veo3</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="temperature">
                Temperature: {config.temperature.toFixed(1)}
              </Label>
              <Slider
                id="temperature"
                min={0}
                max={2}
                step={0.1}
                value={[config.temperature]}
                onValueChange={(value) => updateConfig('temperature', value[0])}
                className="mt-2"
              />
              <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
                <span>Precise</span>
                <span>Creative</span>
              </div>
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div>
          <div className="mb-3">
            <h3 className="font-semibold mb-2">Instructions</h3>
            <div className="flex flex-col lg:flex-row gap-2">
              <Input
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="URL для проверки (Google Docs, веб-страницы, файлы)"
                className="flex-1"
              />
              <Button
                size="sm"
                variant="outline"
                className="w-full lg:w-auto"
                onClick={() => {
                  const docsSection = urlInput ? 
                    `\n4. КОНКРЕТНЫЕ ДОКУМЕНТЫ ДЛЯ ПРОВЕРКИ\n   - Всегда проверять документ: ${urlInput}\n   - Извлекать и обновлять информацию из указанного источника\n   - Использовать актуальные данные из документа при ответах` 
                    : '';
                  
                  const systemPromptContent = `СИСТЕМНЫЙ АЛГОРИТМ ДЕЙСТВИЙ (ВЫПОЛНЯЕТСЯ ПРИ КАЖДОЙ АКТИВАЦИИ):

1. ОБНОВЛЕНИЕ БАЗЫ ДАННЫХ
   - При каждой активации проверять актуальность данных в базе знаний
   - Обращаться к Google Docs документам, добавленным в базу знаний
   - Синхронизировать информацию из всех подключенных источников

2. ПРОВЕРКА КОНКРЕТНЫХ ИСТОЧНИКОВ
   - Проверять документы по указанным ссылкам на Google Docs
   - Извлекать и анализировать актуальную информацию
   - Обновлять контекст на основе полученных данных

3. РАБОТА С ПОЛЬЗОВАТЕЛЕМ
   - Использовать обновленную информацию для ответов
   - Ссылаться на конкретные источники при необходимости
   - Предоставлять точную и актуальную информацию${docsSection}`;
                  
                  // Добавляем системный промпт (скрытый)
                  updateConfig('systemPrompt', systemPromptContent);
                  
                  // Добавляем краткое указание в видимые инструкции
                  const userInstructions = config.instructions ? 
                    config.instructions + '\n\n[Системный алгоритм обновления базы данных добавлен]' :
                    '[Системный алгоритм обновления базы данных добавлен]';
                  updateConfig('instructions', userInstructions);
                  
                  toast({
                    title: "Системный алгоритм добавлен",
                    description: urlInput ? 
                      "Алгоритм с проверкой конкретного документа добавлен в системные настройки" : 
                      "Базовый алгоритм обновления добавлен в системные настройки",
                  });
                }}
              >
                <RefreshCw className="w-3 h-3 mr-1" />
                Добавить алгоритм
              </Button>
            </div>
          </div>
          <Textarea
            value={config.instructions}
            onChange={(e) => updateConfig('instructions', e.target.value)}
            placeholder="Введите инструкции для ассистента..."
            rows={8}
            className="text-sm font-mono"
          />
        </div>

        {/* Tools */}
        <div data-tutorial="tools-section">
          <h3 className="font-semibold mb-3">Tools</h3>
          <div className="space-y-2">
            {config.tools.map((tool) => (
              <div key={tool.type} className="flex items-center space-x-2">
                <Checkbox
                  id={tool.type}
                  checked={tool.enabled}
                  onCheckedChange={(checked) => updateTool(tool.type, !!checked)}
                />
                <Label htmlFor={tool.type} className="text-sm">
                  {tool.type === 'code_interpreter' && 'Code Interpreter'}
                  {tool.type === 'file_search' && 'File Search'}
                  {tool.type === 'web_search' && 'Web Search'}
                </Label>
              </div>
            ))}
          </div>
        </div>

        {/* Knowledge Base */}
        <div>
          <h3 className="font-semibold mb-3">Knowledge Base</h3>
          
          <Tabs defaultValue="url-search" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="url-search" className="flex items-center gap-2">
                <Globe className="w-4 h-4" />
                Web Search
              </TabsTrigger>
              <TabsTrigger value="google-docs" className="flex items-center gap-2">
                <Link className="w-4 h-4" />
                Google Docs
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="url-search" className="space-y-3">
              <div className="space-y-3">
                <div>
                  <Label htmlFor="url-input" className="text-sm font-medium mb-2 block">
                    URL для анализа (файл, изображение, сайт)
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="url-input"
                      placeholder="https://example.com/file.pdf или https://example.com"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      className="flex-1"
                    />
                    <Button 
                      onClick={handleUrlAdd}
                      disabled={!urlInput.trim() || addUrlMutation.isPending}
                      variant="outline"
                      size="sm"
                    >
                      {addUrlMutation.isPending ? "Добавление..." : "Добавить"}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Поддерживаются: PDF, изображения, веб-страницы, Google Docs и другие URL
                  </p>
                </div>
                
                {/* URL List */}
                {config.urls && config.urls.length > 0 && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Добавленные URL:</Label>
                    {config.urls.map((urlItem, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded">
                        <div className="flex items-center space-x-2 flex-1 min-w-0">
                          <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                          <span className="text-sm truncate" title={urlItem}>
                            {urlItem}
                          </span>
                          <Badge variant="outline" className="text-xs flex-shrink-0">URL</Badge>
                        </div>
                        <div className="flex items-center space-x-1 flex-shrink-0">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => window.open(urlItem, '_blank')}
                            className="h-6 w-6 p-0 text-gray-400 hover:text-blue-500"
                            title="Открыть URL"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeUrl(index)}
                            className="h-6 w-6 p-0 text-gray-400 hover:text-red-500"
                            title="Удалить URL"
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>
            
            <TabsContent value="google-docs">
              {assistantId ? (
                <GoogleDocsIntegration
                  assistantId={assistantId}
                  userId={userId}
                />
              ) : (
                <div className="text-center p-4 text-muted-foreground">
                  <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>Сохраните ассистента для добавления Google Docs документов</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Actions */}
        <div className="pt-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
          <Button
            onClick={handleSave}
            disabled={createAssistantMutation.isPending || updateAssistantMutation.isPending}
            className="w-full bg-emerald-600 hover:bg-emerald-700"
            data-tutorial="save-button"
          >
            <Save className="w-4 h-4 mr-2" />
            {assistantId ? 'Сохранить ассистента' : 'Создать ассистента'}
          </Button>
          
          {assistantId && (
            <Button
              variant="outline"
              onClick={handleExport}
              disabled={exportAssistantMutation.isPending}
              className="w-full"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Configuration
            </Button>
          )}
        </div>

        {/* Status */}
        {(createAssistantMutation.isPending || updateAssistantMutation.isPending) && (
          <div className="text-center py-2">
            <Badge variant="secondary">Saving...</Badge>
          </div>
        )}
      </div>
    </ScrollArea>
  );
}
