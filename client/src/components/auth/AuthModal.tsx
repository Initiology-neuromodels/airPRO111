import { useEffect } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { LoginForm } from "./LoginForm";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "wouter";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const { isAuthenticated, user } = useAuth();
  const [, setLocation] = useLocation();

  // Отслеживание успешной авторизации
  useEffect(() => {
    if (isAuthenticated && open && user) {
      // Если пользователь не админ - переходим к активации плана
      if (user.role !== 'admin') {
        onClose();
        setLocation("/plan-activation");
      } else {
        // Для админов просто закрываем модальное окно
        onClose();
      }
    }
  }, [isAuthenticated, open, onClose, setLocation, user]);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md p-0 border-none bg-transparent shadow-none" aria-describedby={undefined}>
        <DialogTitle className="sr-only">
          Вход в систему
        </DialogTitle>
        <LoginForm onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
}