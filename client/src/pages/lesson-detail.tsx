import { useParams, Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { 
  ArrowLeft, 
  BookOpen, 
  Clock, 
  User, 
  Calendar,
  Play,
  CheckCircle,
  Circle,
  FileText,
  ExternalLink,
  Star,
  Share2,
  Heart,
  MessageCircle
} from "lucide-react";
import Footer from "@/components/Footer";
import type { Lesson, UserLessonProgress } from "@shared/schema";

export default function LessonDetail() {
  const params = useParams();
  const lessonId = params.id;
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [notes, setNotes] = useState("");
  const [progress, setProgress] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [timeSpent, setTimeSpent] = useState(0);
  const [startTime] = useState(Date.now());
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('darkMode') === 'true';
    }
    return false;
  });

  // Fetch lesson
  const { data: lesson, isLoading } = useQuery<Lesson>({
    queryKey: ['/api/lessons', lessonId],
    enabled: !!lessonId,
  });

  // Fetch user progress (if authenticated)
  const { data: userProgress } = useQuery<UserLessonProgress>({
    queryKey: ['/api/lesson-progress', lessonId],
    enabled: isAuthenticated && !!lessonId,
  });

  // Update progress mutation
  const updateProgressMutation = useMutation({
    mutationFn: async (data: {
      lessonId: string;
      progress: number;
      isCompleted: boolean;
      timeSpent: number;
      notes?: string;
    }) => {
      const response = await fetch(`/api/lesson-progress/${data.lessonId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('authToken')}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to update progress');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lesson-progress', lessonId] });
      toast({ title: "Прогресс сохранен" });
    },
  });

  // Create progress mutation (if no progress exists)
  const createProgressMutation = useMutation({
    mutationFn: async (data: {
      lessonId: string;
      progress: number;
      isCompleted: boolean;
      timeSpent: number;
      notes?: string;
    }) => {
      const response = await fetch('/api/lesson-progress', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('authToken')}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create progress');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lesson-progress', lessonId] });
      toast({ title: "Прогресс создан" });
    },
  });

  // Initialize progress from user data
  useEffect(() => {
    if (userProgress) {
      setProgress(userProgress.progress || 0);
      setIsCompleted(userProgress.isCompleted || false);
      setNotes(userProgress.notes || "");
      setTimeSpent(userProgress.timeSpent || 0);
    }
  }, [userProgress]);

  // Update time spent periodically
  useEffect(() => {
    const interval = setInterval(() => {
      if (!isCompleted) {
        const elapsed = Math.floor((Date.now() - startTime) / 1000 / 60); // minutes
        setTimeSpent(prev => prev + 1);
      }
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [isCompleted, startTime]);

  const handleProgressUpdate = (newProgress: number, completed: boolean = false) => {
    if (!isAuthenticated || !lessonId) return;

    const progressData = {
      lessonId,
      progress: newProgress,
      isCompleted: completed,
      timeSpent,
      notes
    };

    if (userProgress) {
      updateProgressMutation.mutate(progressData);
    } else {
      createProgressMutation.mutate(progressData);
    }

    setProgress(newProgress);
    setIsCompleted(completed);
  };

  const handleCompleteLesson = () => {
    handleProgressUpdate(100, true);
  };

  const handleSaveNotes = () => {
    if (!isAuthenticated || !lessonId) return;

    const progressData = {
      lessonId,
      progress,
      isCompleted,
      timeSpent,
      notes
    };

    if (userProgress) {
      updateProgressMutation.mutate(progressData);
    } else {
      createProgressMutation.mutate(progressData);
    }
  };

  const getDifficultyBadge = (difficulty: string) => {
    const variants = {
      beginner: "bg-green-500 text-white",
      intermediate: "bg-yellow-500 text-white",
      advanced: "bg-red-500 text-white"
    };
    return variants[difficulty as keyof typeof variants] || "bg-gray-500 text-white";
  };

  const getDifficultyText = (difficulty: string) => {
    const text = {
      beginner: "Начинающий",
      intermediate: "Средний",
      advanced: "Продвинутый"
    };
    return text[difficulty as keyof typeof text] || difficulty;
  };

  if (isLoading) {
    return (
      <div className={`min-h-screen ${isDark ? 'dark' : ''}`}>
        <div className="bg-background text-foreground">
          <div className="container mx-auto px-4 py-8">
            <div className="animate-pulse">
              <div className="h-8 bg-muted rounded w-1/4 mb-4"></div>
              <div className="h-12 bg-muted rounded w-3/4 mb-6"></div>
              <div className="h-64 bg-muted rounded mb-6"></div>
              <div className="space-y-4">
                <div className="h-4 bg-muted rounded w-full"></div>
                <div className="h-4 bg-muted rounded w-5/6"></div>
                <div className="h-4 bg-muted rounded w-4/6"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className={`min-h-screen ${isDark ? 'dark' : ''}`}>
        <div className="bg-background text-foreground">
          <div className="container mx-auto px-4 py-8">
            <div className="text-center">
              <BookOpen className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h1 className="text-2xl font-bold mb-2">Урок не найден</h1>
              <p className="text-muted-foreground mb-6">
                Урок, который вы ищете, не существует или был удален.
              </p>
              <Link href="/lessons">
                <Button>
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Вернуться к урокам
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${isDark ? 'dark' : ''}`}>
      <div className="bg-background text-foreground">
        {/* Header */}
        <div className="border-b bg-card">
          <div className="container mx-auto px-4 py-6">
            <div className="flex items-center gap-4 mb-4">
              <Link href="/lessons">
                <Button variant="outline" size="sm">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  К урокам
                </Button>
              </Link>
              <div className="flex items-center gap-2">
                <Badge className={getDifficultyBadge(lesson.difficulty || 'beginner')}>
                  {getDifficultyText(lesson.difficulty || 'beginner')}
                </Badge>
                {lesson.category && (
                  <Badge variant="outline">{lesson.category}</Badge>
                )}
              </div>
            </div>
            
            <h1 className="text-3xl font-bold mb-4">{lesson.title}</h1>
            
            {lesson.description && (
              <p className="text-xl text-muted-foreground mb-4">
                {lesson.description}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
              {lesson.estimatedTime && (
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  {lesson.estimatedTime}
                </div>
              )}
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                {new Date(lesson.createdAt).toLocaleDateString()}
              </div>
              {isAuthenticated && userProgress && (
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" />
                  Прогресс: {Math.round(progress)}%
                </div>
              )}
            </div>

            {lesson.tags && lesson.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-4">
                {lesson.tags.map((tag, index) => (
                  <Badge key={index} variant="secondary">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Main Content */}
        <div className="container mx-auto px-4 py-8">
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Lesson Content */}
            <div className="lg:col-span-2 space-y-8">
              {/* Cover Image */}
              {lesson.coverImage && (
                <div className="aspect-video overflow-hidden rounded-lg">
                  <img
                    src={lesson.coverImage}
                    alt={lesson.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {/* Video */}
              {lesson.videoUrl && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Play className="w-5 h-5" />
                      Видео урок
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-video">
                      <iframe
                        src={lesson.videoUrl.replace('watch?v=', 'embed/')}
                        className="w-full h-full rounded-lg"
                        allowFullScreen
                        title={lesson.title}
                      />
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Lesson Content */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    Содержание урока
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="prose prose-slate dark:prose-invert max-w-none">
                    <pre className="whitespace-pre-wrap text-sm leading-relaxed">
                      {lesson.content}
                    </pre>
                  </div>
                </CardContent>
              </Card>

              {/* Progress Actions */}
              {isAuthenticated && (
                <Card>
                  <CardHeader>
                    <CardTitle>Мой прогресс</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm mb-2">
                        <span>Прогресс изучения</span>
                        <span>{Math.round(progress)}%</span>
                      </div>
                      <Progress value={progress} className="h-2" />
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        onClick={() => handleProgressUpdate(25)}
                        variant="outline"
                        size="sm"
                        disabled={progress >= 25}
                      >
                        25%
                      </Button>
                      <Button
                        onClick={() => handleProgressUpdate(50)}
                        variant="outline"
                        size="sm"
                        disabled={progress >= 50}
                      >
                        50%
                      </Button>
                      <Button
                        onClick={() => handleProgressUpdate(75)}
                        variant="outline"
                        size="sm"
                        disabled={progress >= 75}
                      >
                        75%
                      </Button>
                      <Button
                        onClick={handleCompleteLesson}
                        disabled={isCompleted}
                        className="ml-auto"
                      >
                        {isCompleted ? (
                          <>
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Завершено
                          </>
                        ) : (
                          <>
                            <Circle className="w-4 h-4 mr-2" />
                            Завершить урок
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Lesson Info */}
              <Card>
                <CardHeader>
                  <CardTitle>Информация об уроке</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Сложность</span>
                    <Badge className={getDifficultyBadge(lesson.difficulty || 'beginner')}>
                      {getDifficultyText(lesson.difficulty || 'beginner')}
                    </Badge>
                  </div>
                  
                  {lesson.estimatedTime && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Время изучения</span>
                      <span className="text-sm">{lesson.estimatedTime}</span>
                    </div>
                  )}
                  
                  {lesson.category && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Категория</span>
                      <Badge variant="outline">{lesson.category}</Badge>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* User Notes */}
              {isAuthenticated && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <MessageCircle className="w-5 h-5" />
                      Мои заметки
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Textarea
                      placeholder="Добавьте свои заметки к уроку..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={6}
                    />
                    <Button
                      onClick={handleSaveNotes}
                      size="sm"
                      className="w-full"
                      disabled={updateProgressMutation.isPending || createProgressMutation.isPending}
                    >
                      Сохранить заметки
                    </Button>
                  </CardContent>
                </Card>
              )}

              {/* Actions */}
              <Card>
                <CardHeader>
                  <CardTitle>Действия</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button variant="outline" className="w-full justify-start">
                    <Share2 className="w-4 h-4 mr-2" />
                    Поделиться уроком
                  </Button>
                  <Button variant="outline" className="w-full justify-start">
                    <Heart className="w-4 h-4 mr-2" />
                    Добавить в избранное
                  </Button>
                  {lesson.videoUrl && (
                    <a href={lesson.videoUrl} target="_blank" rel="noopener noreferrer">
                      <Button variant="outline" className="w-full justify-start">
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Открыть видео
                      </Button>
                    </a>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        <Footer />
      </div>
    </div>
  );
}