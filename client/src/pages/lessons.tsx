import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  BookOpen, 
  Search, 
  Clock, 
  User, 
  Tag,
  Filter,
  Grid,
  List,
  Play,
  Eye,
  Calendar
} from "lucide-react";
import Footer from "@/components/Footer";
import type { Lesson } from "@shared/schema";

export default function LessonsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('darkMode') === 'true';
    }
    return false;
  });

  // Fetch published lessons
  const { data: lessons = [], isLoading } = useQuery<Lesson[]>({
    queryKey: ['/api/lessons'],
  });

  // Filter lessons based on search and filters
  const filteredLessons = lessons.filter(lesson => {
    const matchesSearch = lesson.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         lesson.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "all" || lesson.category === selectedCategory;
    const matchesDifficulty = selectedDifficulty === "all" || lesson.difficulty === selectedDifficulty;
    
    return matchesSearch && matchesCategory && matchesDifficulty;
  });

  // Get unique categories
  const categories = Array.from(new Set(lessons.map(lesson => lesson.category).filter(Boolean)));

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

  return (
    <div className={`min-h-screen ${isDark ? 'dark' : ''}`}>
      <div className="bg-background text-foreground">
        {/* Header */}
        <div className="border-b bg-card">
          <div className="container mx-auto px-4 py-8">
            <div className="text-center">
              <h1 className="text-4xl font-bold mb-4 flex items-center justify-center gap-3">
                <BookOpen className="w-10 h-10" />
                Уроки и обучение
              </h1>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Изучайте новые технологии и развивайте свои навыки с нашими интерактивными уроками
              </p>
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col lg:flex-row gap-4 mb-8">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Поиск уроков..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Category Filter */}
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-full lg:w-[200px]">
                <SelectValue placeholder="Все категории" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все категории</SelectItem>
                {categories.map(category => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Difficulty Filter */}
            <Select value={selectedDifficulty} onValueChange={setSelectedDifficulty}>
              <SelectTrigger className="w-full lg:w-[200px]">
                <SelectValue placeholder="Все уровни" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все уровни</SelectItem>
                <SelectItem value="beginner">Начинающий</SelectItem>
                <SelectItem value="intermediate">Средний</SelectItem>
                <SelectItem value="advanced">Продвинутый</SelectItem>
              </SelectContent>
            </Select>

            {/* View Mode Toggle */}
            <div className="flex border rounded-lg p-1">
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
                className="px-3"
              >
                <Grid className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("list")}
                className="px-3"
              >
                <List className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Results Count */}
          <div className="mb-6">
            <p className="text-muted-foreground">
              Найдено: {filteredLessons.length} уроков
            </p>
          </div>

          {/* Loading State */}
          {isLoading && (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader>
                    <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-muted rounded w-1/2"></div>
                  </CardHeader>
                  <CardContent>
                    <div className="h-3 bg-muted rounded w-full mb-2"></div>
                    <div className="h-3 bg-muted rounded w-2/3"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Lessons Grid/List */}
          {!isLoading && (
            <>
              {viewMode === "grid" ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {filteredLessons.map((lesson) => (
                    <Card key={lesson.id} className="hover:shadow-lg transition-shadow group">
                      {lesson.coverImage && (
                        <div className="aspect-video overflow-hidden rounded-t-lg">
                          <img
                            src={lesson.coverImage}
                            alt={lesson.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        </div>
                      )}
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <CardTitle className="text-lg line-clamp-2 group-hover:text-primary transition-colors">
                            {lesson.title}
                          </CardTitle>
                          {lesson.videoUrl && (
                            <Play className="w-5 h-5 text-primary flex-shrink-0 ml-2" />
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Badge className={getDifficultyBadge(lesson.difficulty || 'beginner')}>
                            {getDifficultyText(lesson.difficulty || 'beginner')}
                          </Badge>
                          {lesson.category && (
                            <Badge variant="outline">{lesson.category}</Badge>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-muted-foreground text-sm line-clamp-3 mb-4">
                          {lesson.description}
                        </p>
                        <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
                          {lesson.estimatedTime && (
                            <div className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              {lesson.estimatedTime}
                            </div>
                          )}
                          <div className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {new Date(lesson.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                        {lesson.tags && lesson.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-4">
                            {lesson.tags.slice(0, 3).map((tag, index) => (
                              <Badge key={index} variant="secondary" className="text-xs">
                                {tag}
                              </Badge>
                            ))}
                            {lesson.tags.length > 3 && (
                              <Badge variant="secondary" className="text-xs">
                                +{lesson.tags.length - 3}
                              </Badge>
                            )}
                          </div>
                        )}
                        <Link href={`/lessons/${lesson.id}`}>
                          <Button className="w-full">
                            <Eye className="w-4 h-4 mr-2" />
                            Изучить урок
                          </Button>
                        </Link>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredLessons.map((lesson) => (
                    <Card key={lesson.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex items-start gap-4">
                          {lesson.coverImage && (
                            <div className="w-24 h-16 flex-shrink-0 overflow-hidden rounded">
                              <img
                                src={lesson.coverImage}
                                alt={lesson.title}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          <div className="flex-1">
                            <div className="flex items-start justify-between mb-2">
                              <h3 className="text-lg font-semibold hover:text-primary transition-colors">
                                {lesson.title}
                              </h3>
                              <div className="flex items-center gap-2">
                                {lesson.videoUrl && (
                                  <Play className="w-4 h-4 text-primary" />
                                )}
                                <Link href={`/lessons/${lesson.id}`}>
                                  <Button size="sm">
                                    <Eye className="w-4 h-4 mr-1" />
                                    Изучить
                                  </Button>
                                </Link>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2 mb-3">
                              <Badge className={getDifficultyBadge(lesson.difficulty || 'beginner')}>
                                {getDifficultyText(lesson.difficulty || 'beginner')}
                              </Badge>
                              {lesson.category && (
                                <Badge variant="outline">{lesson.category}</Badge>
                              )}
                            </div>
                            <p className="text-muted-foreground text-sm line-clamp-2 mb-3">
                              {lesson.description}
                            </p>
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <div className="flex items-center gap-4">
                                {lesson.estimatedTime && (
                                  <div className="flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    {lesson.estimatedTime}
                                  </div>
                                )}
                                <div className="flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  {new Date(lesson.createdAt).toLocaleDateString()}
                                </div>
                              </div>
                              {lesson.tags && lesson.tags.length > 0 && (
                                <div className="flex gap-1">
                                  {lesson.tags.slice(0, 2).map((tag, index) => (
                                    <Badge key={index} variant="outline" className="text-xs">
                                      {tag}
                                    </Badge>
                                  ))}
                                  {lesson.tags.length > 2 && (
                                    <span className="text-muted-foreground">
                                      +{lesson.tags.length - 2}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {/* No Results */}
              {filteredLessons.length === 0 && (
                <div className="text-center py-12">
                  <BookOpen className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-xl font-semibold mb-2">Уроки не найдены</h3>
                  <p className="text-muted-foreground">
                    Попробуйте изменить параметры поиска или фильтры
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        <Footer />
      </div>
    </div>
  );
}