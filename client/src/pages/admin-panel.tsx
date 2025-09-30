import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { 
  Users, 
  Crown, 
  Shield, 
  AlertTriangle, 
  CheckCircle2,
  Eye,
  EyeOff,
  CreditCard,
  Plus,
  Ban,
  UserCheck,
  Unlock,
  AlertCircle,
  BookOpen,
  Edit2,
  Trash2
} from "lucide-react";
import type { User, Plan, Announcement, Lesson } from "@shared/schema";
import Footer from "@/components/Footer";

export default function AdminPanel() {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showPasswords, setShowPasswords] = useState(false);

  // Check if current user is admin
  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-gray-900 dark:text-gray-100 flex items-center justify-center">
        <Card>
          <CardContent className="p-8">
            <div className="text-center">
              <Shield className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2">Доступ запрещен</h2>
              <p className="text-gray-600 dark:text-gray-400">У вас нет прав для доступа к панели администратора</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Fetch users
  const { data: users = [], isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
  });

  // Fetch plans
  const { data: plans = [], isLoading: plansLoading } = useQuery<Plan[]>({
    queryKey: ["/api/admin/plans"],
  });

  // Fetch lessons
  const { data: lessons = [], isLoading: lessonsLoading } = useQuery<Lesson[]>({
    queryKey: ["/api/admin/lessons"],
  });

  const handleUserUpdate = async (userId: string, updates: Partial<User>) => {
    try {
      await apiRequest(`/api/admin/users/${userId}`, {
        method: "PUT",
        body: JSON.stringify(updates)
      });
      
      // Refresh users list
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      
      toast({
        title: "Успех",
        description: "Пользователь обновлен",
      });
    } catch (error) {
      toast({
        title: "Ошибка",
        description: "Не удалось обновить пользователя",
        variant: "destructive",
      });
    }
  };

  const handleLoginAsUser = async (userId: string) => {
    try {
      const response = await apiRequest(`/api/admin/login-as-user/${userId}`, {
        method: "POST"
      });
      
      if (response.success) {
        // Store the new token and redirect
        localStorage.setItem('authToken', response.token);
        window.location.href = '/dashboard';
        
        toast({
          title: "Успех",
          description: "Вход выполнен успешно",
        });
      }
    } catch (error) {
      toast({
        title: "Ошибка",
        description: "Не удалось войти под учетной записью пользователя",
        variant: "destructive",
      });
    }
  };

  const handleToggleAssistantAccess = async (userId: string, assistantAccessRestricted: boolean) => {
    try {
      await apiRequest(`/api/admin/users/${userId}/assistant-access`, {
        method: "PUT",
        body: JSON.stringify({ assistantAccessRestricted })
      });
      
      // Refresh users list
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      
      toast({
        title: "Успех",
        description: assistantAccessRestricted 
          ? "Доступ к ассистентам ограничен" 
          : "Доступ к ассистентам разрешен",
      });
    } catch (error) {
      toast({
        title: "Ошибка",
        description: "Не удалось изменить доступ к ассистентам",
        variant: "destructive",
      });
    }
  };

  const isUserActivated = (user: User) => {
    return user.planActivatedAt && new Date(user.planActivatedAt) <= new Date() && 
           (!user.planExpiresAt || new Date(user.planExpiresAt) > new Date()) &&
           user.plan !== 'free';
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return <Badge variant="destructive" className="gap-1"><Crown className="w-3 h-3" />Администратор</Badge>;
      case 'user':
        return <Badge variant="secondary">Пользователь</Badge>;
      default:
        return <Badge variant="outline">{role}</Badge>;
    }
  };

  const getPlanBadge = (plan: string | null | undefined, user: User) => {
    const isActivated = isUserActivated(user);
    
    switch (plan) {
      case 'pro':
        return (
          <Badge variant="default" className={isActivated ? "bg-red-500 hover:bg-red-600 text-white animate-pulse" : ""}>
            Pro {isActivated && "✓"}
          </Badge>
        );
      case 'enterprise':
        return (
          <Badge className={isActivated ? "bg-red-600 hover:bg-red-700 text-white animate-pulse" : "bg-purple-500 hover:bg-purple-600"}>
            Enterprise {isActivated && "✓"}
          </Badge>
        );
      case 'free':
      default:
        return <Badge variant="outline">Бесплатный</Badge>;
    }
  };

  const getStatusIcon = (isActive: boolean | null) => {
    return isActive ? (
      <CheckCircle2 className="w-4 h-4 text-green-500" />
    ) : (
      <AlertTriangle className="w-4 h-4 text-red-500" />
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-gray-900 dark:text-gray-100 flex flex-col">
      <div className="container mx-auto px-4 lg:px-6 py-6 lg:py-8 flex-1">
        <div className="mb-6 lg:mb-8">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="w-6 lg:w-8 h-6 lg:h-8 text-red-600" />
            <h1 className="text-2xl lg:text-3xl font-bold">Панель администратора</h1>
          </div>
          <p className="text-sm lg:text-base text-gray-600 dark:text-gray-400">
            Управление пользователями, планами и объявлениями
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Пользователи</p>
                  <p className="text-2xl font-bold">{users.length}</p>
                </div>
                <Users className="w-8 h-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Активированные планы</p>
                  <p className="text-2xl font-bold text-red-600">
                    {users.filter(isUserActivated).length}
                  </p>
                </div>
                <AlertCircle className="w-8 h-8 text-red-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Планы</p>
                  <p className="text-2xl font-bold">{plans.length}</p>
                </div>
                <CreditCard className="w-8 h-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Администраторы</p>
                  <p className="text-2xl font-bold">
                    {users.filter(u => u.role === 'admin').length}
                  </p>
                </div>
                <Crown className="w-8 h-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="users" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="users">Пользователи</TabsTrigger>
            <TabsTrigger value="plans">Планы</TabsTrigger>
            <TabsTrigger value="lessons">Уроки</TabsTrigger>
          </TabsList>

          {/* Users Tab */}
          <TabsContent value="users" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Users className="w-5 h-5" />
                      Управление пользователями
                    </CardTitle>
                    <CardDescription>
                      Просмотр и редактирование учетных записей пользователей
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowPasswords(!showPasswords)}
                    className="gap-2"
                  >
                    {showPasswords ? (
                      <>
                        <EyeOff className="w-4 h-4" />
                        Скрыть пароли
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4" />
                        Показать пароли
                      </>
                    )}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {usersLoading ? (
                  <div className="text-center py-8">Загрузка пользователей...</div>
                ) : (
                  <div className="space-y-4">
                    {users.map((u) => {
                      const isActivated = isUserActivated(u);
                      return (
                        <div 
                          key={u.id} 
                          className={`p-4 border rounded-lg ${
                            isActivated 
                              ? "border-red-400 bg-red-50 dark:bg-red-900/20 dark:border-red-600" 
                              : ""
                          }`}
                        >
                          {isActivated && (
                            <div className="mb-3 p-2 bg-red-100 dark:bg-red-900/40 rounded border-l-4 border-red-500">
                              <div className="flex items-center gap-2 text-red-800 dark:text-red-200">
                                <AlertCircle className="w-4 h-4" />
                                <span className="text-sm font-medium">
                                  Пользователь активировал тарифный план {u.plan}
                                  {u.planActivatedAt && (
                                    <span className="ml-1 text-xs">
                                      ({new Date(u.planActivatedAt).toLocaleDateString()})
                                    </span>
                                  )}
                                </span>
                              </div>
                            </div>
                          )}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              {getStatusIcon(u.isActive)}
                              <div>
                                <p className={`font-medium ${isActivated ? "text-red-700 dark:text-red-300" : ""}`}>
                                  {u.username}
                                </p>
                                <p className="text-sm text-gray-600 dark:text-gray-400">{u.email}</p>
                                {showPasswords && (
                                  <p className="text-xs font-mono text-red-600">
                                    Пароль: {u.password?.slice(0, 20)}...
                                  </p>
                                )}
                              </div>
                            </div>
                          
                            <div className="flex items-center gap-2 flex-wrap">
                              {getRoleBadge(u.role)}
                              {getPlanBadge(u.plan, u)}
                              {u.assistantAccessRestricted && (
                                <Badge variant="destructive" className="gap-1">
                                  <Ban className="w-3 h-3" />
                                  Ограничен доступ к ассистентам
                                </Badge>
                              )}
                              <div className="flex items-center gap-1">
                                <Switch
                                  checked={u.isActive || false}
                                  onCheckedChange={(checked) => 
                                    handleUserUpdate(u.id, { isActive: checked })
                                  }
                                />
                              </div>
                              <Select
                                value={u.role}
                                onValueChange={(role) => handleUserUpdate(u.id, { role })}
                              >
                                <SelectTrigger className="w-32">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="user">Пользователь</SelectItem>
                                  <SelectItem value="admin">Администратор</SelectItem>
                                </SelectContent>
                              </Select>
                              <Select
                                value={u.plan || "free"}
                                onValueChange={(plan) => handleUserUpdate(u.id, { plan })}
                              >
                                <SelectTrigger className="w-32">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="free">Бесплатный</SelectItem>
                                  <SelectItem value="pro">Pro</SelectItem>
                                  <SelectItem value="enterprise">Enterprise</SelectItem>
                                </SelectContent>
                              </Select>
                              
                              {/* Admin actions */}
                              <div className="flex items-center gap-2 ml-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleLoginAsUser(u.id)}
                                  className="gap-1"
                                  title="Войти под учетной записью пользователя"
                                >
                                  <UserCheck className="w-4 h-4" />
                                  Войти как
                                </Button>
                                
                                <Button
                                  variant={u.assistantAccessRestricted ? "default" : "outline"}
                                  size="sm"
                                  onClick={() => handleToggleAssistantAccess(u.id, !u.assistantAccessRestricted)}
                                  className="gap-1"
                                  title={u.assistantAccessRestricted ? "Разрешить доступ к ассистентам" : "Ограничить доступ к ассистентам"}
                                >
                                  {u.assistantAccessRestricted ? (
                                    <>
                                      <Unlock className="w-4 h-4" />
                                      Разрешить
                                    </>
                                  ) : (
                                    <>
                                      <Ban className="w-4 h-4" />
                                      Ограничить
                                    </>
                                  )}
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Plans Tab */}
          <TabsContent value="plans" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5" />
                  Управление планами
                </CardTitle>
                <CardDescription>
                  Создание и настройка тарифных планов
                </CardDescription>
              </CardHeader>
              <CardContent>
                {plansLoading ? (
                  <div className="text-center py-8">Загрузка планов...</div>
                ) : (
                  <div className="space-y-4">
                    {plans.map((plan) => (
                      <div key={plan.id} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-medium">{plan.displayName}</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">{plan.description}</p>
                            <p className="text-lg font-bold">{plan.price} {plan.currency}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Lessons Tab */}
          <TabsContent value="lessons" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <BookOpen className="w-5 h-5" />
                      Управление уроками
                    </CardTitle>
                    <CardDescription>
                      Создание и редактирование обучающих материалов
                    </CardDescription>
                  </div>
                  <Button
                    onClick={() => window.open('/visual-editor', '_blank')}
                    className="gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Открыть редактор
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {lessonsLoading ? (
                  <div className="text-center py-8">Загрузка уроков...</div>
                ) : (
                  <div className="space-y-4">
                    {lessons.length === 0 ? (
                      <div className="text-center py-12">
                        <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold mb-2">Нет уроков</h3>
                        <p className="text-gray-600 dark:text-gray-400 mb-4">
                          Создайте первый урок в визуальном редакторе
                        </p>
                        <Button
                          onClick={() => window.open('/visual-editor', '_blank')}
                          className="gap-2"
                        >
                          <Plus className="w-4 h-4" />
                          Создать урок
                        </Button>
                      </div>
                    ) : (
                      lessons.map((lesson) => (
                        <div key={lesson.id} className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <h3 className="font-semibold text-lg">{lesson.title}</h3>
                                <Badge
                                  variant={lesson.isPublished ? "default" : "secondary"}
                                  className={lesson.isPublished ? "bg-green-500 text-white" : ""}
                                >
                                  {lesson.isPublished ? "Опубликован" : "Черновик"}
                                </Badge>
                                <Badge variant="outline">
                                  {lesson.difficulty || 'beginner'}
                                </Badge>
                              </div>
                              <p className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                                {lesson.description}
                              </p>
                              <div className="flex items-center gap-4 text-xs text-gray-500">
                                <span>Категория: {lesson.category}</span>
                                {lesson.estimatedTime && <span>Время: {lesson.estimatedTime}</span>}
                                <span>Порядок: {lesson.sortOrder}</span>
                                <span>Создан: {lesson.createdAt ? new Date(lesson.createdAt).toLocaleDateString() : 'Н/Д'}</span>
                              </div>
                              {lesson.tags && lesson.tags.length > 0 && (
                                <div className="flex gap-1 mt-2">
                                  {lesson.tags.slice(0, 3).map((tag, index) => (
                                    <Badge key={index} variant="outline" className="text-xs">
                                      {tag}
                                    </Badge>
                                  ))}
                                  {lesson.tags.length > 3 && (
                                    <Badge variant="outline" className="text-xs">
                                      +{lesson.tags.length - 3}
                                    </Badge>
                                  )}
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => window.open(`/lessons/${lesson.id}`, '_blank')}
                                title="Просмотреть урок"
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => window.open('/visual-editor', '_blank')}
                                title="Редактировать в визуальном редакторе"
                              >
                                <Edit2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

        </Tabs>
      </div>
      
      <Footer />
    </div>
  );
}