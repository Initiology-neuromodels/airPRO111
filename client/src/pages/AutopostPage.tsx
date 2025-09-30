import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar, Clock, Send, Trash2, Edit, Eye } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createAutopostSchema } from "@shared/schema";
import type { CreateAutopost, Autopost, Integration } from "@shared/schema";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const autopostFormSchema = createAutopostSchema.extend({
  scheduledDate: z.string().optional(),
  scheduledTime: z.string().optional(),
});

type AutopostFormData = z.infer<typeof autopostFormSchema>;

export default function AutopostPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedAutopost, setSelectedAutopost] = useState<Autopost | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  // Fetch autoposts
  const { data: autoposts = [], isLoading: autopostsLoading } = useQuery({
    queryKey: ["/api/autoposts"],
  });

  // Fetch integrations for dropdown
  const { data: integrations = [], isLoading: integrationsLoading } = useQuery({
    queryKey: ["/api/integrations"],
  });

  // Filter integrations for supported platforms
  const supportedIntegrations = integrations.filter((int: Integration) => 
    int.type === 'telegram' || int.type === 'vk'
  );

  const form = useForm<AutopostFormData>({
    resolver: zodResolver(autopostFormSchema),
    defaultValues: {
      title: "",
      content: "",
      integrationId: "",
      isRecurring: false,
      scheduledDate: "",
      scheduledTime: "",
      recurringInterval: "daily",
      recurringDays: [],
      recurringTime: "",
      metadata: {
        mediaUrls: [],
        hashtags: [],
        mentions: [],
        attachments: [],
      },
    },
  });

  // Create autopost mutation
  const createAutopostMutation = useMutation({
    mutationFn: async (data: CreateAutopost) => {
      return await apiRequest("/api/autoposts", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/autoposts"] });
      setIsCreateDialogOpen(false);
      form.reset();
      toast({
        title: "Успешно",
        description: "Автопост создан",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Ошибка",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update autopost mutation
  const updateAutopostMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: CreateAutopost }) => {
      return await apiRequest(`/api/autoposts/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/autoposts"] });
      setIsEditDialogOpen(false);
      setSelectedAutopost(null);
      form.reset();
      toast({
        title: "Успешно",
        description: "Автопост обновлен",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Ошибка",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Delete autopost mutation
  const deleteAutopostMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest(`/api/autoposts/${id}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/autoposts"] });
      toast({
        title: "Успешно",
        description: "Автопост удален",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Ошибка",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Publish autopost mutation
  const publishAutopostMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest(`/api/autoposts/${id}/publish`, {
        method: "POST",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/autoposts"] });
      toast({
        title: "Успешно",
        description: "Автопост опубликован",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Ошибка",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: AutopostFormData) => {
    const submitData: CreateAutopost = {
      integrationId: data.integrationId,
      title: data.title,
      content: data.content,
      isRecurring: data.isRecurring,
      recurringInterval: data.recurringInterval,
      recurringDays: data.recurringDays,
      recurringTime: data.recurringTime,
      metadata: data.metadata,
    };

    // Combine date and time for scheduled posts
    if (data.scheduledDate && data.scheduledTime) {
      const scheduledDateTime = new Date(`${data.scheduledDate}T${data.scheduledTime}`);
      submitData.scheduledAt = scheduledDateTime.toISOString();
    }

    if (selectedAutopost) {
      updateAutopostMutation.mutate({ id: selectedAutopost.id, data: submitData });
    } else {
      createAutopostMutation.mutate(submitData);
    }
  };

  const openEditDialog = (autopost: Autopost) => {
    setSelectedAutopost(autopost);
    form.reset({
      integrationId: autopost.integrationId,
      title: autopost.title,
      content: autopost.content,
      isRecurring: autopost.isRecurring,
      recurringInterval: autopost.recurringInterval || "daily",
      recurringDays: autopost.recurringDays || [],
      recurringTime: autopost.recurringTime || "",
      scheduledDate: autopost.scheduledAt ? autopost.scheduledAt.toISOString().split('T')[0] : "",
      scheduledTime: autopost.scheduledAt ? autopost.scheduledAt.toISOString().split('T')[1].slice(0, 5) : "",
      metadata: autopost.metadata || {},
    });
    setIsEditDialogOpen(true);
  };

  const getStatusBadge = (status: string) => {
    const statusColors = {
      draft: "bg-gray-500",
      scheduled: "bg-blue-500",
      published: "bg-green-500",
      failed: "bg-red-500",
    };
    return statusColors[status as keyof typeof statusColors] || "bg-gray-500";
  };

  const getIntegrationName = (integrationId: string) => {
    const integration = integrations.find((int: Integration) => int.id === integrationId);
    return integration ? `${integration.name} (${integration.type.toUpperCase()})` : "Неизвестно";
  };

  if (autopostsLoading || integrationsLoading) {
    return <div className="p-6">Загрузка...</div>;
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Автопостинг</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Управление автоматическими публикациями в социальных сетях
          </p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>Создать автопост</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Создать новый автопост</DialogTitle>
              <DialogDescription>
                Создайте автоматическую публикацию для ваших социальных сетей
              </DialogDescription>
            </DialogHeader>
            <AutopostForm
              form={form}
              onSubmit={onSubmit}
              supportedIntegrations={supportedIntegrations}
              isLoading={createAutopostMutation.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="all" className="w-full">
        <TabsList>
          <TabsTrigger value="all">Все автопосты</TabsTrigger>
          <TabsTrigger value="scheduled">Запланированные</TabsTrigger>
          <TabsTrigger value="published">Опубликованные</TabsTrigger>
          <TabsTrigger value="recurring">Повторяющиеся</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          <AutopostList
            autoposts={autoposts}
            onEdit={openEditDialog}
            onDelete={(id) => deleteAutopostMutation.mutate(id)}
            onPublish={(id) => publishAutopostMutation.mutate(id)}
            getStatusBadge={getStatusBadge}
            getIntegrationName={getIntegrationName}
          />
        </TabsContent>

        <TabsContent value="scheduled" className="space-y-4">
          <AutopostList
            autoposts={autoposts.filter((post: Autopost) => post.status === "scheduled")}
            onEdit={openEditDialog}
            onDelete={(id) => deleteAutopostMutation.mutate(id)}
            onPublish={(id) => publishAutopostMutation.mutate(id)}
            getStatusBadge={getStatusBadge}
            getIntegrationName={getIntegrationName}
          />
        </TabsContent>

        <TabsContent value="published" className="space-y-4">
          <AutopostList
            autoposts={autoposts.filter((post: Autopost) => post.status === "published")}
            onEdit={openEditDialog}
            onDelete={(id) => deleteAutopostMutation.mutate(id)}
            onPublish={(id) => publishAutopostMutation.mutate(id)}
            getStatusBadge={getStatusBadge}
            getIntegrationName={getIntegrationName}
          />
        </TabsContent>

        <TabsContent value="recurring" className="space-y-4">
          <AutopostList
            autoposts={autoposts.filter((post: Autopost) => post.isRecurring)}
            onEdit={openEditDialog}
            onDelete={(id) => deleteAutopostMutation.mutate(id)}
            onPublish={(id) => publishAutopostMutation.mutate(id)}
            getStatusBadge={getStatusBadge}
            getIntegrationName={getIntegrationName}
          />
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Редактировать автопост</DialogTitle>
            <DialogDescription>
              Измените параметры автоматической публикации
            </DialogDescription>
          </DialogHeader>
          <AutopostForm
            form={form}
            onSubmit={onSubmit}
            supportedIntegrations={supportedIntegrations}
            isLoading={updateAutopostMutation.isPending}
            isEdit
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface AutopostFormProps {
  form: any;
  onSubmit: (data: AutopostFormData) => void;
  supportedIntegrations: Integration[];
  isLoading: boolean;
  isEdit?: boolean;
}

function AutopostForm({ form, onSubmit, supportedIntegrations, isLoading, isEdit }: AutopostFormProps) {
  const isRecurring = form.watch("isRecurring");

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="integrationId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Платформа</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Выберите платформу" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {supportedIntegrations.map((integration) => (
                    <SelectItem key={integration.id} value={integration.id}>
                      {integration.name} ({integration.type.toUpperCase()})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Заголовок</FormLabel>
              <FormControl>
                <Input placeholder="Введите заголовок поста" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="content"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Содержание</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Введите текст поста..."
                  className="min-h-[100px]"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="scheduledDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Дата публикации (опционально)</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="scheduledTime"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Время публикации</FormLabel>
                <FormControl>
                  <Input type="time" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="isRecurring"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>Повторяющийся пост</FormLabel>
              </div>
            </FormItem>
          )}
        />

        {isRecurring && (
          <div className="space-y-4 p-4 border rounded-lg">
            <h4 className="font-medium">Настройки повторения</h4>
            
            <FormField
              control={form.control}
              name="recurringInterval"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Интервал</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="daily">Ежедневно</SelectItem>
                      <SelectItem value="weekly">Еженедельно</SelectItem>
                      <SelectItem value="monthly">Ежемесячно</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="recurringTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Время повторения</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        )}

        <div className="flex justify-end space-x-2">
          <Button type="submit" disabled={isLoading}>
            {isLoading ? "Сохранение..." : (isEdit ? "Обновить" : "Создать")}
          </Button>
        </div>
      </form>
    </Form>
  );
}

interface AutopostListProps {
  autoposts: Autopost[];
  onEdit: (autopost: Autopost) => void;
  onDelete: (id: string) => void;
  onPublish: (id: string) => void;
  getStatusBadge: (status: string) => string;
  getIntegrationName: (integrationId: string) => string;
}

function AutopostList({ 
  autoposts, 
  onEdit, 
  onDelete, 
  onPublish, 
  getStatusBadge, 
  getIntegrationName 
}: AutopostListProps) {
  if (autoposts.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Calendar className="h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
            Нет автопостов
          </h3>
          <p className="text-gray-500 dark:text-gray-400 text-center">
            Создайте первый автопост для автоматической публикации в социальных сетях
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4">
      {autoposts.map((autopost) => (
        <Card key={autopost.id}>
          <CardHeader>
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <CardTitle className="text-lg">{autopost.title}</CardTitle>
                <CardDescription>
                  {getIntegrationName(autopost.integrationId)}
                </CardDescription>
              </div>
              <div className="flex items-center space-x-2">
                <Badge className={`${getStatusBadge(autopost.status)} text-white`}>
                  {autopost.status === "draft" && "Черновик"}
                  {autopost.status === "scheduled" && "Запланировано"}
                  {autopost.status === "published" && "Опубликовано"}
                  {autopost.status === "failed" && "Ошибка"}
                </Badge>
                {autopost.isRecurring && (
                  <Badge variant="outline">
                    <Clock className="w-3 h-3 mr-1" />
                    Повторяется
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              {autopost.content.length > 150 
                ? `${autopost.content.substring(0, 150)}...` 
                : autopost.content}
            </p>
            
            {autopost.scheduledAt && (
              <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 mb-4">
                <Calendar className="w-4 h-4 mr-2" />
                Запланировано на: {new Date(autopost.scheduledAt).toLocaleString('ru-RU')}
              </div>
            )}

            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onEdit(autopost)}
              >
                <Edit className="w-4 h-4 mr-2" />
                Редактировать
              </Button>
              
              {(autopost.status === "draft" || autopost.status === "failed") && (
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => onPublish(autopost.id)}
                >
                  <Send className="w-4 h-4 mr-2" />
                  Опубликовать
                </Button>
              )}
              
              <Button
                variant="destructive"
                size="sm"
                onClick={() => onDelete(autopost.id)}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Удалить
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}