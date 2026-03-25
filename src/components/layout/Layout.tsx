import { Link, useLocation } from "wouter";
import { useAuth } from "../../hooks/useAuth";
import { 
  Sidebar, 
  SidebarContent, 
  SidebarGroup, 
  SidebarGroupContent, 
  SidebarGroupLabel, 
  SidebarMenu, 
  SidebarMenuButton, 
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  SidebarProvider,
  SidebarTrigger
} from "@/components/ui/sidebar";
import { 
  LayoutDashboard, 
  Users, 
  BookOpen, 
  FileText, 
  PenTool, 
  ScanLine, 
  Trophy, 
  FileSpreadsheet,
  LogOut,
  GraduationCap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const navItems = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Students", url: "/students", icon: Users },
  { title: "Subjects", url: "/subjects", icon: BookOpen },
  { title: "Exams", url: "/exams", icon: FileText },
  { title: "Marks Entry", url: "/marks", icon: PenTool },
  { title: "OCR Marks", url: "/marks/ocr", icon: ScanLine },
  { title: "Rankings", url: "/rankings", icon: Trophy },
  { title: "Progress Card", url: "/progress-card", icon: FileSpreadsheet },
];

function AppSidebar() {
  const [location, setLocation] = useLocation();
  const { teacher } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleLogout = async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
      queryClient.clear();
      setLocation('/login');
    } catch (error) {
      toast({ title: "Error logging out", variant: "destructive" });
    }
  };

  return (
    <Sidebar className="no-print">
      <SidebarHeader className="p-4 flex flex-row items-center gap-2 border-b">
        <div className="bg-primary/10 p-2 rounded-md">
          <GraduationCap className="h-6 w-6 text-primary" />
        </div>
        <div className="font-display font-bold text-xl text-primary">SchoolERP</div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={location === item.url || (item.url !== '/dashboard' && location.startsWith(item.url))}
                  >
                    <Link href={item.url}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-4 border-t border-sidebar-border">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col">
            <span className="text-sm font-medium">{teacher?.name}</span>
            <span className="text-xs text-muted-foreground truncate">{teacher?.schoolName}</span>
          </div>
          <Button variant="outline" className="w-full justify-start text-destructive" onClick={handleLogout}>
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthenticated } = useAuth();
  const [location, setLocation] = useLocation();

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>;
  }

  if (!isAuthenticated && location !== '/login') {
    setLocation('/login');
    return null;
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background text-foreground">
        <AppSidebar />
        <div className="flex flex-col flex-1 min-w-0 w-full">
          <header className="no-print h-14 flex items-center px-4 border-b bg-card">
            <SidebarTrigger />
          </header>
          <main className="flex-1 overflow-auto p-4 md:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto w-full">
              {children}
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
