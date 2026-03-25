import { Switch, Route, Router as WouterRouter, useLocation, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/login";
import DashboardPage from "@/pages/dashboard";
import StudentsPage from "@/pages/students";
import SubjectsPage from "@/pages/subjects";
import ExamsPage from "@/pages/exams";
import MarksEntryPage from "@/pages/marks";
import OcrMarksPage from "@/pages/marks-ocr";
import StudentProfilePage from "@/pages/student-profile";
import RankingsPage from "@/pages/rankings";
import ProgressCardPage from "@/pages/progress-card";
import SettingsPage from "@/pages/settings";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      staleTime: 30000,
    }
  }
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={() => <Redirect to="/dashboard" />} />
      <Route path="/login" component={LoginPage} />
      <Route path="/dashboard" component={DashboardPage} />
      <Route path="/students/:id" component={StudentProfilePage} />
      <Route path="/students" component={StudentsPage} />
      <Route path="/subjects" component={SubjectsPage} />
      <Route path="/exams" component={ExamsPage} />
      <Route path="/marks/ocr" component={OcrMarksPage} />
      <Route path="/marks" component={MarksEntryPage} />
      <Route path="/rankings" component={RankingsPage} />
      <Route path="/progress-card" component={ProgressCardPage} />
      <Route path="/settings" component={SettingsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
