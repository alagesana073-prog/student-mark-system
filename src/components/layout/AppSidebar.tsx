import { Link, useLocation } from "wouter";
import { 
  GraduationCap, 
  LayoutDashboard, 
  Users, 
  BookOpen, 
  FileText, 
  CheckSquare,
  ScanText,
  Trophy,
  Printer,
  Settings,
  LogOut
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useLogout, useGetMe } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";

const navItems = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Students", url: "/students", icon: Users },
  { title: "Subjects", url: "/subjects", icon: BookOpen },
  { title: "Exams", url: "/exams", icon: FileText },
  { title: "Marks Entry", url: "/marks", icon: CheckSquare },
  { title: "OCR Scanning", url: "/marks/ocr", icon: ScanText },
  { title: "Rankings", url: "/rankings", icon: Trophy },
  { title: "Progress Cards", url: "/progress-card", icon: Printer },
  { title: "Settings", url: "/settings", icon: Settings },
];

export function AppSidebar() {
  const [location, setLocation] = useLocation();
  const { data: user } = useGetMe();
  const logout = useLogout();
  const { toast } = useToast();

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        toast({ title: "Logged out successfully" });
        setLocation("/login");
      },
      onError: () => {
        toast({ title: "Error logging out", variant: "destructive" });
        // Force redirect anyway
        setLocation("/login");
      }
    });
  };

  return (
    <Sidebar variant="sidebar" collapsible="icon" className="border-r shadow-xl print:hidden">
      <SidebarHeader className="flex h-16 items-center justify-center border-b border-sidebar-border px-4 py-0">
        <div className="flex items-center gap-3 w-full overflow-hidden">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shrink-0 shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="truncate text-lg font-bold tracking-tight font-display text-sidebar-foreground">
            School ERP
          </span>
        </div>
      </SidebarHeader>
      
      <SidebarContent className="py-4">
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs uppercase tracking-wider text-sidebar-foreground/50 mb-2">
            Main Menu
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const isActive = location === item.url || location.startsWith(`${item.url}/`);
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton 
                      asChild 
                      isActive={isActive}
                      tooltip={item.title}
                      className={`
                        transition-all duration-200 
                        ${isActive ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium shadow-md shadow-primary/20" : "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"}
                      `}
                    >
                      <Link href={item.url} className="flex items-center gap-3">
                        <item.icon className={`h-4 w-4 ${isActive ? "text-sidebar-primary-foreground" : ""}`} />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-4">
        <div className="flex flex-col gap-4">
          {user && (
            <div className="flex items-center gap-3 px-2">
              <div className="h-9 w-9 rounded-full bg-sidebar-accent flex items-center justify-center shrink-0 border border-sidebar-border">
                <span className="text-sm font-semibold text-sidebar-accent-foreground">
                  {user.name.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="flex flex-col overflow-hidden">
                <span className="truncate text-sm font-medium text-sidebar-foreground">{user.name}</span>
                <span className="truncate text-xs text-sidebar-foreground/60">{user.schoolName}</span>
              </div>
            </div>
          )}
          <Button 
            variant="ghost" 
            className="w-full justify-start text-sidebar-foreground hover:text-destructive hover:bg-destructive/10" 
            onClick={handleLogout}
            disabled={logout.isPending}
          >
            <LogOut className="mr-2 h-4 w-4" />
            {logout.isPending ? "Logging out..." : "Logout"}
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
