import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { Check, Crown, Zap, Star, Lock } from "lucide-react";
import { useLocation } from "wouter";

const plans = [
  {
    id: "basic",
    name: "Basic",
    price: "1 000 ₽",
    period: "/месяц",
    description: "Идеально для начинающих",
    features: [
      "До 3 ассистентов",
      "Базовая поддержка",
      "Простые интеграции"
    ],
    icon: <Star className="w-6 h-6" />,
    color: "bg-blue-500",
    paymentLink: "https://pay.aiairlab.com/"
  },
  {
    id: "pro", 
    name: "PRO",
    price: "2 500 ₽",
    period: "/месяц",
    description: "Для профессионалов",
    features: [
      "До 10 ассистентов",
      "Приоритетная поддержка",
      "Расширенные интеграции",
      "Аналитика и отчеты"
    ],
    icon: <Zap className="w-6 h-6" />,
    color: "bg-purple-500",
    popular: true,
    paymentLink: "https://pay.aiairlab.com/"
  },
  {
    id: "premium",
    name: "Premium",
    price: "5 000 ₽", 
    period: "/месяц",
    description: "Максимальные возможности",
    features: [
      "Неограниченно ассистентов",
      "VIP поддержка 24/7",
      "Все интеграции",
      "Расширенная аналитика",
      "Кастомные решения"
    ],
    icon: <Crown className="w-6 h-6" />,
    color: "bg-gold-500",
    paymentLink: "https://pay.aiairlab.com/"
  }
];

export default function PlanActivation() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [activationCode, setActivationCode] = useState("");
  const [isActivating, setIsActivating] = useState(false);

  const handleActivation = async () => {
    if (!activationCode.trim()) {
      toast({
        title: "Ошибка",
        description: "Введите код активации",
        variant: "destructive"
      });
      return;
    }

    setIsActivating(true);
    try {
      const response = await apiRequest("/api/activate-plan", {
        method: "POST",
        body: JSON.stringify({ activationCode: activationCode.trim() })
      });

      if (response.success) {
        await refreshUser();
        toast({
          title: "Успех!",
          description: `Тариф ${response.planName} успешно активирован!`
        });
        setLocation("/dashboard");
      }
    } catch (error: any) {
      toast({
        title: "Ошибка активации",
        description: error.message || "Неверный код активации",
        variant: "destructive"
      });
    } finally {
      setIsActivating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 p-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Выберите тарифный план
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-4">
            Активируйте план с помощью кода активации
          </p>
          
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 max-w-md mx-auto">
            <div className="flex items-center justify-center text-green-800 dark:text-green-200">
              <div className="text-center">
                <div className="text-lg font-semibold">⏰ У вас есть 30 минут для активации</div>
                <div className="text-sm">Через 3 дня потребуется ключ активации для продолжения работы</div>
              </div>
            </div>
          </div>
        </div>

        {/* Plans Grid */}
        <div className="grid md:grid-cols-3 gap-8 mb-12">
          {plans.map((plan) => (
            <Card 
              key={plan.id} 
              className={`relative border-2 transition-all duration-300 hover:shadow-lg ${
                plan.popular ? 'border-purple-500 shadow-lg' : 'border-gray-200 dark:border-gray-700'
              }`}
            >
              {plan.popular && (
                <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-purple-500 text-white">
                  Популярный
                </Badge>
              )}
              
              <CardHeader className="text-center">
                <div className={`w-12 h-12 ${plan.color} rounded-full flex items-center justify-center text-white mx-auto mb-4`}>
                  {plan.icon}
                </div>
                <CardTitle className="text-2xl">{plan.name}</CardTitle>
                <CardDescription>{plan.description}</CardDescription>
                <div className="text-3xl font-bold text-gray-900 dark:text-white">
                  {plan.price}
                  <span className="text-lg font-normal text-gray-500">{plan.period}</span>
                </div>
              </CardHeader>
              
              <CardContent>
                <ul className="space-y-3 mb-6">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-center gap-2">
                      <Check className="w-5 h-5 text-green-500 flex-shrink-0" />
                      <span className="text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>
                
                <div className="space-y-3">
                  <Button 
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                    onClick={() => window.open(plan.paymentLink, '_blank')}
                    data-testid={`button-pay-${plan.id}`}
                  >
                    Оплатить {plan.name}
                  </Button>
                  
                  <div className="text-center">
                    <div className="flex items-center gap-2 justify-center text-sm text-gray-500 dark:text-gray-400">
                      <Lock className="w-4 h-4" />
                      <span>После оплаты получите код активации</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Activation Form */}
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle>Активация тарифа</CardTitle>
            <CardDescription>
              Введите код активации для подключения выбранного тарифа
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="activationCode">Код активации</Label>
              <Input
                id="activationCode"
                type="text"
                placeholder="Введите код активации"
                value={activationCode}
                onChange={(e) => setActivationCode(e.target.value)}
                data-testid="input-activation-code"
              />
            </div>
            <Button 
              onClick={handleActivation}
              disabled={isActivating || !activationCode.trim()}
              className="w-full"
              data-testid="button-activate-plan"
            >
              {isActivating ? "Активация..." : "Активировать тариф"}
            </Button>
            <Button 
              variant="outline" 
              onClick={() => setLocation("/dashboard")}
              className="w-full"
              data-testid="button-skip-activation"
            >
              Продолжить с 3-дневным пробным периодом
            </Button>
          </CardContent>
        </Card>

        <div className="text-center mt-8 text-sm text-gray-500 dark:text-gray-400">
          <p>После активации вы сможете создавать ассистентов и пользоваться всеми возможностями платформы</p>
        </div>
      </div>
    </div>
  );
}