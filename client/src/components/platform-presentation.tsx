import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Brain, 
  MessageSquare, 
  Zap, 
  Shield, 
  Globe, 
  Smartphone,
  Video,
  Image,
  Sparkles,
  Bot,
  Settings,
  CheckCircle,
  ArrowRight,
  Cpu,
  Database,
  Cloud,
  Send,
  FileText,
  Menu,
  X
} from "lucide-react";

export function PlatformPresentation() {
  const [activeSection, setActiveSection] = useState('overview');
  const [userCount, setUserCount] = useState(123500);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setUserCount(prev => prev + Math.floor(Math.random() * 3) + 1);
    }, 3000);
    
    return () => clearInterval(interval);
  }, []);

  const aiModels = [
    { name: "GPT-4o", type: "Текст", icon: MessageSquare, description: "Самая продвинутая языковая модель OpenAI" },
    { name: "GPT-4o Mini", type: "Текст", icon: Zap, description: "Быстрая и эффективная модель для базовых задач" },
    { name: "DALL-E 3", type: "Изображения", icon: Image, description: "Генерация высококачественных изображений" },
    { name: "Image API", type: "Изображения", icon: Sparkles, description: "Анализ и обработка изображений" },
    { name: "Gemini 2.5 Pro", type: "Мультимодальный", icon: Brain, description: "Мощная модель Google для сложных задач" },
    { name: "Gemini 2.5 Flash", type: "Мультимодальный", icon: Zap, description: "Быстрая мультимодальная модель Google" },
    { name: "Veo3", type: "Видео", icon: Video, description: "Генерация видео контента" }
  ];

  const features = [
    { title: "Конструктор Ассистентов", description: "Создавайте персонализированных AI ассистентов", icon: Bot },
    { title: "Мультимодальные Возможности", description: "Текст, изображения, видео в одной платформе", icon: Sparkles },
    { title: "Интеграция с Мессенджерами", description: "Telegram, WhatsApp, VK автоматизация", icon: Smartphone },
    { title: "Чат-виджеты", description: "Встраиваемые виджеты для ваших сайтов", icon: MessageSquare },
    { title: "Google Docs Интеграция", description: "Синхронизация с документами", icon: Database },
    { title: "Автопостинг", description: "Автоматическая публикация контента", icon: Globe }
  ];

  const integrations = [
    { name: "Telegram", description: "Боты и автопостинг", status: "Активен", icon: Send },
    { name: "WhatsApp", description: "Бизнес интеграция", status: "Активен", icon: Smartphone },
    { name: "VK", description: "Социальные сети", status: "Активен", icon: Globe },
    { name: "Google Docs", description: "Документооборот", status: "Активен", icon: FileText },
    { name: "OpenAI API", description: "Прямая интеграция", status: "Активен", icon: Brain }
  ];



  const sections = [
    { id: 'overview', title: 'Обзор', icon: Cpu },
    { id: 'models', title: 'AI Модели', icon: Brain },
    { id: 'features', title: 'Функции', icon: Settings },
    { id: 'integrations', title: 'Интеграции', icon: Globe }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50 dark:from-gray-800 dark:via-gray-900 dark:to-gray-800">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-700">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="relative px-6 py-24 mx-auto max-w-7xl">
          <div className="text-center text-white">
            <h1 className="text-5xl font-bold mb-6">
              Air Lab. Assistant Builder
            </h1>
            <p className="text-xl mb-4 opacity-90">
              AI Platform by Initiology AI Systems
            </p>
            <p className="text-lg max-w-3xl mx-auto opacity-80">
              Самая популярная платформа для создания AI Ассистентов в России. 
              Свыше 1000000 пользователей. Расширенный функционал.
            </p>
            
            
            <div className="mt-8 flex justify-center">
              <div className="bg-white/20 backdrop-blur-sm rounded-lg px-6 py-4">
                <div className="text-center">
                  <div className="text-sm opacity-80 mb-1">Активных пользователей</div>
                  <div className="text-2xl font-bold" id="user-counter">{userCount.toLocaleString('ru-RU')}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Animated Elements */}
        <div className="absolute top-10 left-10 w-20 h-20 bg-white/10 rounded-full animate-pulse"></div>
        <div className="absolute bottom-10 right-10 w-16 h-16 bg-white/10 rounded-full animate-bounce"></div>
        <div className="absolute top-1/2 right-20 w-12 h-12 bg-white/10 rounded-full animate-ping"></div>
      </div>
      {/* Navigation */}
      <div className="sticky top-0 z-10 bg-white/80 dark:bg-gray-800/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-700">
        <div className="px-6 mx-auto max-w-7xl">
          {/* Desktop Navigation */}
          <div className="hidden md:flex justify-center space-x-8 py-4">
            {sections.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
                  activeSection === section.id 
                    ? 'bg-blue-600 text-white shadow-lg' 
                    : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
                }`}
              >
                <section.icon className="w-4 h-4" />
                <span className="font-medium">{section.title}</span>
              </button>
            ))}
          </div>

          {/* Mobile Navigation */}
          <div className="md:hidden py-4">
            <div className="flex justify-between items-center">
              <span className="text-lg font-semibold text-gray-900 dark:text-white">
                {sections.find(s => s.id === activeSection)?.title}
              </span>
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
                data-testid="button-mobile-menu"
              >
                {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
            
            {/* Mobile Menu Dropdown */}
            {isMobileMenuOpen && (
              <div className="mt-4 space-y-2">
                {sections.map((section) => (
                  <button
                    key={section.id}
                    onClick={() => {
                      setActiveSection(section.id);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${
                      activeSection === section.id 
                        ? 'bg-blue-600 text-white shadow-lg' 
                        : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
                    }`}
                    data-testid={`button-mobile-nav-${section.id}`}
                  >
                    <section.icon className="w-5 h-5" />
                    <span className="font-medium">{section.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      {/* Content */}
      <div className="px-6 py-12 mx-auto max-w-7xl">
        {/* Overview Section */}
        {activeSection === 'overview' && (
          <div className="space-y-12">
            <div className="text-center">
              <h2 className="text-4xl font-bold mb-6 text-gray-900 dark:text-gray-100">Обзор Платформы</h2>
              <p className="text-lg text-gray-600 dark:text-white max-w-4xl mx-auto mb-6">
                Революционная платформа для создания и управления AI ассистентами. 
                Объединяет мощь современных языковых моделей с простотой использования 
                и гибкостью интеграции.
              </p>
              
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {features.map((feature, index) => (
                <Card key={index} className="hover:shadow-lg transition-shadow duration-300">
                  <CardHeader className="text-center">
                    <feature.icon className="w-12 h-12 mx-auto mb-4 text-blue-600" />
                    <CardTitle className="text-xl">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 dark:text-white text-center">{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-2xl p-8">
              <div className="text-center">
                <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-600" />
                <h3 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">Готов к Использованию</h3>
                <p className="text-lg text-gray-600 dark:text-white mb-6">
                  Платформа полностью развернута и готова к работе. Все системы функционируют в штатном режиме.
                </p>
                <div className="flex justify-center space-x-4">
                  <Badge variant="secondary" className="bg-green-100 text-green-800">
                    <CheckCircle className="w-4 h-4 mr-1" />
                    Сервер: Активен
                  </Badge>
                  <Badge variant="secondary" className="bg-green-100 text-green-800">
                    <CheckCircle className="w-4 h-4 mr-1" />
                    База данных: Онлайн
                  </Badge>
                  <Badge variant="secondary" className="bg-green-100 text-green-800">
                    <CheckCircle className="w-4 h-4 mr-1" />
                    API: Доступно
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* AI Models Section */}
        {activeSection === 'models' && (
          <div className="space-y-8">
            <div className="text-center">
              <h2 className="text-4xl font-bold mb-6 text-gray-900 dark:text-gray-100">Подключенные AI Модели</h2>
              <p className="text-lg text-gray-600 dark:text-white max-w-3xl mx-auto">
                Широкий спектр современных AI моделей для решения любых задач
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {aiModels.map((model, index) => (
                <Card key={index} className="hover:shadow-xl transition-all duration-300 hover:scale-105">
                  <CardHeader>
                    <div className="flex items-center space-x-3">
                      <model.icon className="w-8 h-8 text-blue-600" />
                      <div>
                        <CardTitle className="text-lg">{model.name}</CardTitle>
                        <Badge variant="outline" className="mt-1">{model.type}</Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 dark:text-gray-50">{model.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-2xl p-8">
              <div className="text-center">
                <Brain className="w-16 h-16 mx-auto mb-4 text-blue-600" />
                <h3 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">Мультимодальные Возможности</h3>
                <p className="text-lg text-gray-600 dark:text-white">
                  Обрабатывайте текст, генерируйте изображения, создавайте видео - всё в одной платформе
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Features Section */}
        {activeSection === 'features' && (
          <div className="space-y-8">
            <div className="text-center">
              <h2 className="text-4xl font-bold mb-6 text-gray-900 dark:text-gray-100">Основные Функции</h2>
              <p className="text-lg text-gray-600 dark:text-white max-w-3xl mx-auto">
                Полный набор инструментов для создания и управления AI ассистентами
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Bot className="w-6 h-6" />
                    <span>Конструктор Ассистентов</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-gray-600 dark:text-white">
                    Интуитивный интерфейс для создания персонализированных AI ассистентов с настройкой поведения, 
                    инструкций и интеграции файлов.
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-2">
                        <Settings className="w-6 h-6 text-blue-600" />
                      </div>
                      <p className="text-sm font-medium text-gray-700 dark:text-white">Настройки</p>
                    </div>
                    <div className="text-center">
                      <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-2">
                        <Database className="w-6 h-6 text-green-600" />
                      </div>
                      <p className="text-sm font-medium text-gray-700 dark:text-white">База знаний</p>
                    </div>
                    <div className="text-center">
                      <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-2">
                        <Sparkles className="w-6 h-6 text-purple-600" />
                      </div>
                      <p className="text-sm font-medium text-gray-700 dark:text-white">Кастомизация</p>
                    </div>
                    <div className="text-center">
                      <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mx-auto mb-2">
                        <Shield className="w-6 h-6 text-orange-600" />
                      </div>
                      <p className="text-sm font-medium text-gray-700 dark:text-white">Безопасность</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {features.slice(1).map((feature, index) => (
                <Card key={index} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <feature.icon className="w-6 h-6" />
                      <span>{feature.title}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 dark:text-white">{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Integrations Section */}
        {activeSection === 'integrations' && (
          <div className="space-y-8">
            <div className="text-center">
              <h2 className="text-4xl font-bold mb-6 text-gray-900 dark:text-gray-100">Интеграции</h2>
              <p className="text-lg text-gray-600 dark:text-white max-w-3xl mx-auto">
                Подключайте популярные сервисы и расширяйте возможности ваших ассистентов
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {integrations.map((integration, index) => (
                <Card key={index} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <integration.icon className="w-6 h-6 text-blue-600" />
                        <CardTitle className="text-lg">{integration.name}</CardTitle>
                      </div>
                      <Badge variant="secondary" className="bg-green-100 text-green-800">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        {integration.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 dark:text-white">{integration.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-2xl p-8">
              <div className="text-center">
                <Globe className="w-16 h-16 mx-auto mb-4 text-purple-600" />
                <h3 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">Готовые Интеграции</h3>
                <p className="text-lg text-gray-600 dark:text-white mb-6">
                  Все популярные платформы уже подключены и готовы к использованию
                </p>
                <Button className="bg-purple-600 hover:bg-purple-700">
                  <ArrowRight className="w-4 h-4 mr-2" />
                  Настроить Интеграции
                </Button>
              </div>
            </div>
          </div>
        )}


      </div>
    </div>
  );
}