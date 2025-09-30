import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Check, Download } from 'lucide-react';

export default function LogoSelector() {
  const [selectedLogo, setSelectedLogo] = useState<string | null>(null);

  const logos = [
    {
      id: 'current',
      name: 'Текущий логотип',
      description: 'Красочная круговая мишень с градиентами',
      path: '/assets/logo.png',
      background: 'bg-white'
    },
    {
      id: 'option1',
      name: 'Вариант 1',
      description: 'Темный фон с голубыми элементами',
      path: '/assets/logo-option1.png',
      background: 'bg-gray-900'
    },
    {
      id: 'option2', 
      name: 'Вариант 2',
      description: 'Светлый фон с черными контурами',
      path: '/assets/logo-option2.jpg',
      background: 'bg-blue-50'
    },
    {
      id: 'option3',
      name: 'Вариант 3',
      description: '3D сфера с цветными элементами',
      path: '/assets/logo-option3.png',
      background: 'bg-slate-100'
    }
  ];

  const handleApplyLogo = async (logoPath: string, logoId: string) => {
    try {
      // Создаем копию выбранного логотипа как главный
      const response = await fetch(logoPath);
      const blob = await response.blob();
      
      // Создаем объект URL для blob
      const imageUrl = URL.createObjectURL(blob);
      
      // Создаем canvas для обработки изображения
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx?.drawImage(img, 0, 0);
        
        // Конвертируем в blob PNG
        canvas.toBlob((newBlob) => {
          if (newBlob) {
            // В реальном приложении здесь был бы API call для сохранения
            console.log('Логотип применен:', logoId, newBlob.size);
            
            // Показываем уведомление и перезагружаем
            alert(`Логотип "${logos.find(l => l.id === logoId)?.name}" успешно применен! Обновите страницу чтобы увидеть изменения.`);
            
            // Сохраняем выбор в localStorage для демонстрации
            localStorage.setItem('selectedLogo', logoId);
            
            // Переходим на главную страницу
            setTimeout(() => {
              window.location.href = '/';
            }, 1000);
          }
        }, 'image/png');
      };
      
      img.src = imageUrl;
      
    } catch (error) {
      console.error('Ошибка при применении логотипа:', error);
      alert('Ошибка при применении логотипа. Попробуйте еще раз.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-4">Выбор логотипа Air Lab</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Сравните варианты логотипов и выберите лучший для вашей платформы
          </p>
        </div>

        {/* Logo Comparison Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-8 mb-8">
          {logos.map((logo) => (
            <Card 
              key={logo.id}
              className={`cursor-pointer transition-all duration-300 ${
                selectedLogo === logo.id 
                  ? 'ring-2 ring-emerald-500 shadow-lg' 
                  : 'hover:shadow-md'
              }`}
              onClick={() => setSelectedLogo(logo.id)}
            >
              <CardContent className="p-6">
                {/* Logo Display */}
                <div className={`${logo.background} rounded-lg p-8 mb-4 flex items-center justify-center min-h-[200px]`}>
                  <img 
                    src={logo.path} 
                    alt={logo.name}
                    className="max-w-[150px] max-h-[150px] object-contain"
                  />
                </div>

                {/* Logo Info */}
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <h3 className="font-semibold text-lg">{logo.name}</h3>
                    {selectedLogo === logo.id && (
                      <Badge variant="default" className="bg-emerald-500">
                        <Check className="w-3 h-3 mr-1" />
                        Выбран
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    {logo.description}
                  </p>
                  
                  {/* Action Buttons */}
                  <div className="space-y-2">
                    <Button
                      variant={selectedLogo === logo.id ? "default" : "outline"}
                      className="w-full"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedLogo(logo.id);
                      }}
                    >
                      {selectedLogo === logo.id ? 'Выбрано' : 'Выбрать'}
                    </Button>
                    
                    {logo.id !== 'current' && (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="w-full"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApplyLogo(logo.path, logo.id);
                        }}
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Применить
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Size Comparison */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <h3 className="text-xl font-semibold mb-4">Сравнение размеров</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-8">
              {logos.map((logo) => (
                <div key={`${logo.id}-sizes`} className="space-y-4">
                  <h4 className="font-medium text-center">{logo.name}</h4>
                  
                  {/* Different sizes */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="text-sm w-16">Header:</span>
                      <div className="bg-gray-100 dark:bg-gray-800 rounded p-2">
                        <img 
                          src={logo.path} 
                          alt={`${logo.name} header`}
                          className="w-10 h-10 object-contain"
                        />
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <span className="text-sm w-16">Page:</span>
                      <div className="bg-gray-100 dark:bg-gray-800 rounded p-2">
                        <img 
                          src={logo.path} 
                          alt={`${logo.name} page`}
                          className="w-16 h-16 object-contain"
                        />
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <span className="text-sm w-16">Footer:</span>
                      <div className="bg-gray-100 dark:bg-gray-800 rounded p-2">
                        <img 
                          src={logo.path} 
                          alt={`${logo.name} footer`}
                          className="w-8 h-8 object-contain"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Action Panel */}
        {selectedLogo && (
          <div className="text-center">
            <Card className="inline-block">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold mb-4">
                  Выбран: {logos.find(l => l.id === selectedLogo)?.name}
                </h3>
                <div className="flex gap-4 justify-center">
                  <Button
                    onClick={() => window.location.href = '/'}
                    variant="outline"
                  >
                    Вернуться на главную
                  </Button>
                  
                  {selectedLogo !== 'current' && (
                    <Button
                      onClick={() => {
                        const logo = logos.find(l => l.id === selectedLogo);
                        if (logo) handleApplyLogo(logo.path, logo.id);
                      }}
                      className="bg-emerald-600 hover:bg-emerald-700"
                    >
                      Применить выбранный логотип
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}