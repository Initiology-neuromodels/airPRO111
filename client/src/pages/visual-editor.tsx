import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Save, 
  Eye, 
  EyeOff, 
  BookOpen,
  Globe,
  Layout,
  Palette,
  Settings,
  FileText,
  Image,
  Video,
  Link as LinkIcon,
  Code,
  Type,
  RefreshCw
} from "lucide-react";
import Footer from "@/components/Footer";
import type { Lesson, SiteContent } from "@shared/schema";

interface LessonForm {
  title: string;
  description: string;
  content: string;
  category: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  estimatedTime: string;
  tags: string[];
  isPublished: boolean;
  sortOrder: number;
  coverImage: string;
  videoUrl: string;
}

interface SiteContentForm {
  pageKey: string;
  elementKey: string;
  contentType: "text" | "html" | "image" | "video" | "link";
  content: string;
  metadata: {
    className?: string;
    styles?: Record<string, string>;
    attributes?: Record<string, string>;
    alt?: string;
    title?: string;
  };
  isActive: boolean;
}

export default function VisualEditor() {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [activeTab, setActiveTab] = useState("lessons");
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [selectedContent, setSelectedContent] = useState<SiteContent | null>(null);
  const [showLessonDialog, setShowLessonDialog] = useState(false);
  const [showContentDialog, setShowContentDialog] = useState(false);
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('darkMode') === 'true';
    }
    return false;
  });

  const [lessonForm, setLessonForm] = useState<LessonForm>({
    title: "",
    description: "",
    content: "",
    category: "general",
    difficulty: "beginner",
    estimatedTime: "",
    tags: [],
    isPublished: false,
    sortOrder: 0,
    coverImage: "",
    videoUrl: ""
  });

  const [contentForm, setContentForm] = useState<SiteContentForm>({
    pageKey: "",
    elementKey: "",
    contentType: "text",
    content: "",
    metadata: {},
    isActive: true
  });

  // Check if user is admin
  if (!isAuthenticated || !user || user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <h2 className="text-xl font-semibold mb-2">Доступ запрещен</h2>
            <p className="text-muted-foreground">
              Эта страница доступна только администраторам.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Fetch lessons
  const { data: lessons = [], refetch: refetchLessons } = useQuery<Lesson[]>({
    queryKey: ['/api/admin/lessons'],
  });

  // Fetch site content
  const { data: siteContent = [], refetch: refetchContent } = useQuery<SiteContent[]>({
    queryKey: ['/api/admin/site-content'],
  });

  // Lesson mutations
  const createLessonMutation = useMutation({
    mutationFn: async (data: LessonForm) => {
      const response = await fetch('/api/admin/lessons', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('authToken')}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create lesson');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/lessons'] });
      setShowLessonDialog(false);
      resetLessonForm();
      toast({ title: "Урок создан успешно" });
    },
    onError: () => {
      toast({ title: "Ошибка создания урока", variant: "destructive" });
    }
  });

  const updateLessonMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<LessonForm> }) => {
      const response = await fetch(`/api/admin/lessons/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('authToken')}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to update lesson');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/lessons'] });
      setShowLessonDialog(false);
      setSelectedLesson(null);
      resetLessonForm();
      toast({ title: "Урок обновлен успешно" });
    },
    onError: () => {
      toast({ title: "Ошибка обновления урока", variant: "destructive" });
    }
  });

  const deleteLessonMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/admin/lessons/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('authToken')}`,
        },
      });
      if (!response.ok) throw new Error('Failed to delete lesson');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/lessons'] });
      toast({ title: "Урок удален успешно" });
    },
    onError: () => {
      toast({ title: "Ошибка удаления урока", variant: "destructive" });
    }
  });

  // Site content mutations
  const saveSiteContentMutation = useMutation({
    mutationFn: async (data: SiteContentForm) => {
      const response = await fetch('/api/admin/site-content', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('authToken')}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to save site content');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/site-content'] });
      setShowContentDialog(false);
      setSelectedContent(null);
      resetContentForm();
      toast({ title: "Контент сохранен успешно" });
    },
    onError: () => {
      toast({ title: "Ошибка сохранения контента", variant: "destructive" });
    }
  });

  const deleteSiteContentMutation = useMutation({
    mutationFn: async ({ pageKey, elementKey }: { pageKey: string; elementKey: string }) => {
      const response = await fetch(`/api/admin/site-content/${pageKey}/${elementKey}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('authToken')}`,
        },
      });
      if (!response.ok) throw new Error('Failed to delete site content');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/site-content'] });
      toast({ title: "Контент удален успешно" });
    },
    onError: () => {
      toast({ title: "Ошибка удаления контента", variant: "destructive" });
    }
  });

  const resetLessonForm = () => {
    setLessonForm({
      title: "",
      description: "",
      content: "",
      category: "general",
      difficulty: "beginner",
      estimatedTime: "",
      tags: [],
      isPublished: false,
      sortOrder: 0,
      coverImage: "",
      videoUrl: ""
    });
  };

  const resetContentForm = () => {
    setContentForm({
      pageKey: "",
      elementKey: "",
      contentType: "text",
      content: "",
      metadata: {},
      isActive: true
    });
  };

  const handleEditLesson = (lesson: Lesson) => {
    setSelectedLesson(lesson);
    setLessonForm({
      title: lesson.title,
      description: lesson.description || "",
      content: lesson.content,
      category: lesson.category || "general",
      difficulty: lesson.difficulty as "beginner" | "intermediate" | "advanced" || "beginner",
      estimatedTime: lesson.estimatedTime || "",
      tags: lesson.tags || [],
      isPublished: lesson.isPublished || false,
      sortOrder: lesson.sortOrder || 0,
      coverImage: lesson.coverImage || "",
      videoUrl: lesson.videoUrl || ""
    });
    setShowLessonDialog(true);
  };

  const handleEditContent = (content: SiteContent) => {
    setSelectedContent(content);
    setContentForm({
      pageKey: content.pageKey,
      elementKey: content.elementKey,
      contentType: content.contentType as any,
      content: content.content,
      metadata: content.metadata || {},
      isActive: content.isActive || true
    });
    setShowContentDialog(true);
  };

  const handleSaveLesson = () => {
    if (selectedLesson) {
      updateLessonMutation.mutate({ id: selectedLesson.id, data: lessonForm });
    } else {
      createLessonMutation.mutate(lessonForm);
    }
  };

  const handleSaveContent = () => {
    saveSiteContentMutation.mutate(contentForm);
  };

  const getDifficultyBadge = (difficulty: string) => {
    const variants = {
      beginner: "bg-green-500 text-white",
      intermediate: "bg-yellow-500 text-white",
      advanced: "bg-red-500 text-white"
    };
    return variants[difficulty as keyof typeof variants] || "bg-gray-500 text-white";
  };

  const getContentTypeIcon = (type: string) => {
    switch (type) {
      case 'text': return <Type className="w-4 h-4" />;
      case 'html': return <Code className="w-4 h-4" />;
      case 'image': return <Image className="w-4 h-4" />;
      case 'video': return <Video className="w-4 h-4" />;
      case 'link': return <LinkIcon className="w-4 h-4" />;
      default: return <FileText className="w-4 h-4" />;
    }
  };

  return (
    <div className={`min-h-screen ${isDark ? 'dark' : ''}`}>
      <div className="bg-background text-foreground">
        {/* Header */}
        <div className="border-b bg-card">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold flex items-center gap-2">
                  <Palette className="w-6 h-6" />
                  Визуальный редактор сайта
                </h1>
                <p className="text-muted-foreground">
                  Управляйте уроками и редактируйте контент приложения
                </p>
              </div>
              <div className="flex items-center gap-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIsDark(!isDark);
                    localStorage.setItem('darkMode', (!isDark).toString());
                    document.documentElement.classList.toggle('dark', !isDark);
                  }}
                >
                  {isDark ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  {isDark ? 'Светлая тема' : 'Темная тема'}
                </Button>
                <Badge variant="destructive" className="gap-1">
                  <Settings className="w-3 h-3" />
                  Админ
                </Badge>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="container mx-auto px-4 py-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-2 lg:w-[400px]">
              <TabsTrigger value="lessons" className="flex items-center gap-2">
                <BookOpen className="w-4 h-4" />
                Управление уроками
              </TabsTrigger>
              <TabsTrigger value="content" className="flex items-center gap-2">
                <Layout className="w-4 h-4" />
                Редактор контента
              </TabsTrigger>
            </TabsList>

            {/* Lessons Management */}
            <TabsContent value="lessons" className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Управление уроками</h2>
                <Button onClick={() => setShowLessonDialog(true)} className="gap-2">
                  <Plus className="w-4 h-4" />
                  Создать урок
                </Button>
              </div>

              <div className="grid gap-4">
                {lessons.map((lesson) => (
                  <Card key={lesson.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-semibold text-lg">{lesson.title}</h3>
                            <Badge className={getDifficultyBadge(lesson.difficulty || 'beginner')}>
                              {lesson.difficulty || 'beginner'}
                            </Badge>
                            {lesson.isPublished ? (
                              <Badge variant="default" className="bg-green-500 text-white">
                                Опубликован
                              </Badge>
                            ) : (
                              <Badge variant="secondary">
                                Черновик
                              </Badge>
                            )}
                          </div>
                          <p className="text-muted-foreground mb-3">{lesson.description}</p>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span>Категория: {lesson.category}</span>
                            {lesson.estimatedTime && <span>Время: {lesson.estimatedTime}</span>}
                            <span>Порядок: {lesson.sortOrder}</span>
                          </div>
                          {lesson.tags && lesson.tags.length > 0 && (
                            <div className="flex gap-1 mt-2">
                              {lesson.tags.map((tag, index) => (
                                <Badge key={index} variant="outline" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditLesson(lesson)}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteLessonMutation.mutate(lesson.id)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            {/* Site Content Management */}
            <TabsContent value="content" className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Редактор контента сайта</h2>
                <Button onClick={() => setShowContentDialog(true)} className="gap-2">
                  <Plus className="w-4 h-4" />
                  Добавить контент
                </Button>
              </div>

              <div className="grid gap-4">
                {siteContent.map((content) => (
                  <Card key={`${content.pageKey}-${content.elementKey}`} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            {getContentTypeIcon(content.contentType)}
                            <h3 className="font-semibold">
                              {content.pageKey} / {content.elementKey}
                            </h3>
                            <Badge variant={content.contentType === 'text' ? 'default' : 'secondary'}>
                              {content.contentType}
                            </Badge>
                            {content.isActive ? (
                              <Badge variant="default" className="bg-green-500 text-white">
                                Активен
                              </Badge>
                            ) : (
                              <Badge variant="secondary">
                                Неактивен
                              </Badge>
                            )}
                          </div>
                          <p className="text-muted-foreground text-sm mb-2">
                            Содержимое: {content.content.substring(0, 100)}
                            {content.content.length > 100 && '...'}
                          </p>
                          <div className="text-xs text-muted-foreground">
                            Версия: {content.version} | Обновлено: {new Date(content.updatedAt).toLocaleString()}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditContent(content)}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteSiteContentMutation.mutate({
                              pageKey: content.pageKey,
                              elementKey: content.elementKey
                            })}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Lesson Dialog */}
        <Dialog open={showLessonDialog} onOpenChange={setShowLessonDialog}>
          <DialogContent className="max-w-4xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle>
                {selectedLesson ? 'Редактировать урок' : 'Создать новый урок'}
              </DialogTitle>
            </DialogHeader>
            <ScrollArea className="max-h-[70vh] pr-4">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="title">Название урока</Label>
                    <Input
                      id="title"
                      value={lessonForm.title}
                      onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                      placeholder="Введите название урока"
                    />
                  </div>
                  <div>
                    <Label htmlFor="category">Категория</Label>
                    <Select
                      value={lessonForm.category}
                      onValueChange={(value) => setLessonForm({ ...lessonForm, category: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="general">Общее</SelectItem>
                        <SelectItem value="programming">Программирование</SelectItem>
                        <SelectItem value="design">Дизайн</SelectItem>
                        <SelectItem value="business">Бизнес</SelectItem>
                        <SelectItem value="ai">Искусственный интеллект</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="difficulty">Сложность</Label>
                    <Select
                      value={lessonForm.difficulty}
                      onValueChange={(value) => setLessonForm({ ...lessonForm, difficulty: value as any })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="beginner">Начинающий</SelectItem>
                        <SelectItem value="intermediate">Средний</SelectItem>
                        <SelectItem value="advanced">Продвинутый</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="estimatedTime">Время изучения</Label>
                    <Input
                      id="estimatedTime"
                      value={lessonForm.estimatedTime}
                      onChange={(e) => setLessonForm({ ...lessonForm, estimatedTime: e.target.value })}
                      placeholder="например, 30 минут"
                    />
                  </div>
                  <div>
                    <Label htmlFor="sortOrder">Порядок сортировки</Label>
                    <Input
                      id="sortOrder"
                      type="number"
                      value={lessonForm.sortOrder}
                      onChange={(e) => setLessonForm({ ...lessonForm, sortOrder: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="description">Описание</Label>
                  <Textarea
                    id="description"
                    value={lessonForm.description}
                    onChange={(e) => setLessonForm({ ...lessonForm, description: e.target.value })}
                    placeholder="Краткое описание урока"
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="content">Содержание урока</Label>
                  <Textarea
                    id="content"
                    value={lessonForm.content}
                    onChange={(e) => setLessonForm({ ...lessonForm, content: e.target.value })}
                    placeholder="Основное содержание урока (поддерживается Markdown)"
                    rows={10}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="coverImage">URL изображения обложки</Label>
                    <Input
                      id="coverImage"
                      value={lessonForm.coverImage}
                      onChange={(e) => setLessonForm({ ...lessonForm, coverImage: e.target.value })}
                      placeholder="https://example.com/image.jpg"
                    />
                  </div>
                  <div>
                    <Label htmlFor="videoUrl">URL видео</Label>
                    <Input
                      id="videoUrl"
                      value={lessonForm.videoUrl}
                      onChange={(e) => setLessonForm({ ...lessonForm, videoUrl: e.target.value })}
                      placeholder="https://youtube.com/watch?v=..."
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="tags">Теги (через запятую)</Label>
                  <Input
                    id="tags"
                    value={lessonForm.tags.join(', ')}
                    onChange={(e) => setLessonForm({ 
                      ...lessonForm, 
                      tags: e.target.value.split(',').map(tag => tag.trim()).filter(Boolean)
                    })}
                    placeholder="например: javascript, react, веб-разработка"
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="isPublished"
                    checked={lessonForm.isPublished}
                    onCheckedChange={(checked) => setLessonForm({ ...lessonForm, isPublished: checked })}
                  />
                  <Label htmlFor="isPublished">Опубликовать урок</Label>
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <Button variant="outline" onClick={() => setShowLessonDialog(false)}>
                    Отмена
                  </Button>
                  <Button 
                    onClick={handleSaveLesson}
                    disabled={createLessonMutation.isPending || updateLessonMutation.isPending}
                  >
                    {(createLessonMutation.isPending || updateLessonMutation.isPending) ? (
                      <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <Save className="w-4 h-4 mr-2" />
                    )}
                    Сохранить урок
                  </Button>
                </div>
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>

        {/* Site Content Dialog */}
        <Dialog open={showContentDialog} onOpenChange={setShowContentDialog}>
          <DialogContent className="max-w-3xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle>
                {selectedContent ? 'Редактировать контент' : 'Добавить новый контент'}
              </DialogTitle>
            </DialogHeader>
            <ScrollArea className="max-h-[70vh] pr-4">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="pageKey">Ключ страницы</Label>
                    <Input
                      id="pageKey"
                      value={contentForm.pageKey}
                      onChange={(e) => setContentForm({ ...contentForm, pageKey: e.target.value })}
                      placeholder="например: homepage, about, contact"
                      disabled={!!selectedContent}
                    />
                  </div>
                  <div>
                    <Label htmlFor="elementKey">Ключ элемента</Label>
                    <Input
                      id="elementKey"
                      value={contentForm.elementKey}
                      onChange={(e) => setContentForm({ ...contentForm, elementKey: e.target.value })}
                      placeholder="например: title, description, hero-image"
                      disabled={!!selectedContent}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="contentType">Тип контента</Label>
                  <Select
                    value={contentForm.contentType}
                    onValueChange={(value) => setContentForm({ ...contentForm, contentType: value as any })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="text">Текст</SelectItem>
                      <SelectItem value="html">HTML</SelectItem>
                      <SelectItem value="image">Изображение</SelectItem>
                      <SelectItem value="video">Видео</SelectItem>
                      <SelectItem value="link">Ссылка</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="content">Содержимое</Label>
                  <Textarea
                    id="content"
                    value={contentForm.content}
                    onChange={(e) => setContentForm({ ...contentForm, content: e.target.value })}
                    placeholder="Введите содержимое элемента"
                    rows={8}
                  />
                </div>

                <div>
                  <Label htmlFor="metadata">Метаданные (JSON)</Label>
                  <Textarea
                    id="metadata"
                    value={JSON.stringify(contentForm.metadata, null, 2)}
                    onChange={(e) => {
                      try {
                        const metadata = JSON.parse(e.target.value);
                        setContentForm({ ...contentForm, metadata });
                      } catch (error) {
                        // Ignore invalid JSON during typing
                      }
                    }}
                    placeholder='{"className": "text-xl font-bold", "alt": "Описание изображения"}'
                    rows={4}
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="isActive"
                    checked={contentForm.isActive}
                    onCheckedChange={(checked) => setContentForm({ ...contentForm, isActive: checked })}
                  />
                  <Label htmlFor="isActive">Активный контент</Label>
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <Button variant="outline" onClick={() => setShowContentDialog(false)}>
                    Отмена
                  </Button>
                  <Button 
                    onClick={handleSaveContent}
                    disabled={saveSiteContentMutation.isPending}
                  >
                    {saveSiteContentMutation.isPending ? (
                      <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <Save className="w-4 h-4 mr-2" />
                    )}
                    Сохранить контент
                  </Button>
                </div>
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>

        <Footer />
      </div>
    </div>
  );
}