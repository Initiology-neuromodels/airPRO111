import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Phone, QrCode } from 'lucide-react';

interface WhatsAppQRCodeProps {
  integrationId: string;
  sessionName: string;
}

export function WhatsAppQRCode({ integrationId, sessionName }: WhatsAppQRCodeProps) {
  const [qrCode, setQrCode] = useState<string | null>(null);

  const { data: qrData, isLoading, refetch } = useQuery({
    queryKey: ['/api/integrations/whatsapp/qr', integrationId],
    enabled: false, // Запускаем вручную
  });

  const getQRCode = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`/api/integrations/whatsapp/${integrationId}/qr`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        // Convert text QR to image using qrcode library
        const QRCode = await import('qrcode');
        const dataURL = await QRCode.toDataURL(data.qrCode, {
          width: 256,
          margin: 2,
          color: {
            dark: '#000000',
            light: '#FFFFFF'
          }
        });
        setQrCode(dataURL);
      } else {
        console.error('Ошибка получения QR кода:', response.status);
      }
    } catch (error) {
      console.error('Ошибка получения QR кода:', error);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="text-center">
        <CardTitle className="flex items-center justify-center gap-2">
          <Phone className="w-5 h-5 text-green-500" />
          WhatsApp авторизация
        </CardTitle>
        <CardDescription>
          Сессия: <Badge variant="outline">{sessionName}</Badge>
        </CardDescription>
      </CardHeader>
      <CardContent className="text-center space-y-4">
        {!qrCode ? (
          <div className="space-y-4">
            <div className="w-64 h-64 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center mx-auto">
              <QrCode className="w-16 h-16 text-gray-400" />
            </div>
            <Button onClick={getQRCode} className="w-full">
              Получить QR код
            </Button>
            <p className="text-sm text-gray-600">
              Нажмите для получения QR кода авторизации
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="w-64 h-64 mx-auto bg-white p-4 rounded-lg">
              <img 
                src={qrCode} 
                alt="WhatsApp QR Code"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Отсканируйте QR код в WhatsApp:</p>
              <p className="text-xs text-gray-600">
                1. Откройте WhatsApp на телефоне<br/>
                2. Перейдите в Настройки → Связанные устройства<br/>
                3. Нажмите "Связать устройство"<br/>
                4. Отсканируйте этот QR код
              </p>
            </div>
            <Button onClick={getQRCode} variant="outline" size="sm">
              Обновить QR код
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}