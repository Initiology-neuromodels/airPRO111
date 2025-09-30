import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/lib/i18n";
import { useEffect } from "react";
import Dashboard from "@/pages/dashboard.tsx";
import Playground from "@/pages/playground.tsx";
import FileManager from "@/pages/file-manager.tsx";
import WidgetDesigner from "@/pages/widget-designer.tsx";
import Chat from "@/pages/chat.tsx";
import UserProfile from "@/pages/user-profile.tsx";
import AdminPanel from "@/pages/admin-panel.tsx";
import PlatformDescription from "@/pages/platform-description.tsx";
import PlatformFeatures from "@/pages/platform-features.tsx";
import Documentation from "@/pages/documentation.tsx";
import UserInstructions from "@/pages/user-instructions.tsx";
import PrivacyPolicy from "@/pages/privacy-policy.tsx";
import TermsOfService from "@/pages/terms-of-service.tsx";
import TermsConditions from "@/pages/terms-conditions.tsx";
import CookiePolicy from "@/pages/cookie-policy.tsx";
import SupportCenter from "@/pages/support-center.tsx";
import AutopostPage from "@/pages/AutopostPage.tsx";
import LogoSelector from "@/pages/logo-selector.tsx";
import VisualEditor from "@/pages/visual-editor.tsx";
import LessonsPage from "@/pages/lessons.tsx";
import LessonDetail from "@/pages/lesson-detail.tsx";
import PlanActivation from "@/pages/plan-activation.tsx";
import NotFound from "@/pages/not-found.tsx";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/playground" component={Playground} />
      <Route path="/playground/:assistantId" component={Playground} />
      <Route path="/widget-designer/:assistantId" component={WidgetDesigner} />
      <Route path="/chat/:assistantId" component={Chat} />
      <Route path="/files" component={FileManager} />
      <Route path="/autopost" component={AutopostPage} />
      <Route path="/logo-selector" component={LogoSelector} />
      <Route path="/profile" component={UserProfile} />
      <Route path="/admin" component={AdminPanel} />
      <Route path="/visual-editor" component={VisualEditor} />
      <Route path="/lessons" component={LessonsPage} />
      <Route path="/lessons/:id" component={LessonDetail} />
      <Route path="/plan-activation" component={PlanActivation} />
      <Route path="/platform-description" component={PlatformDescription} />
      <Route path="/platform-features" component={PlatformFeatures} />
      <Route path="/documentation" component={Documentation} />
      <Route path="/user-instructions" component={UserInstructions} />
      <Route path="/privacy-policy" component={PrivacyPolicy} />
      <Route path="/terms-of-service" component={TermsOfService} />
      <Route path="/terms-conditions" component={TermsConditions} />
      <Route path="/cookie-policy" component={CookiePolicy} />
      <Route path="/support-center" component={SupportCenter} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  // Инициализация светлой темы по умолчанию  
  useEffect(() => {
    if (typeof window !== 'undefined' && !localStorage.getItem('darkMode')) {
      localStorage.setItem('darkMode', 'false');
      document.documentElement.classList.remove('dark');
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
