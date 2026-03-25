import { ReactNode, useEffect } from "react";
import { useLocation } from "wouter";
import { AppSidebar } from "./AppSidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useGetMe } from "@workspace/api-client-react";
import { Loader2 } from "lucide-react";

interface AppLayoutProps {
  children: ReactNode;
  title?: string;
  description?: string;
}

export function AppLayout({ children, title, description }: AppLayoutProps) {
  const [, setLocation] = useLocation();
  const { data: user, isLoading, isError } = useGetMe({
    query: {
      retry: false,
    }
  });

  useEffect(() => {
    if (isError) {
      setLocation("/login");
    }
  }, [isError, setLocation]);

  if (isLoading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground font-medium animate-pulse">Loading workspace...</p>
      </div>
    );
  }

  if (!user) return null;

  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "4rem",
  } as React.CSSProperties;

  return (
    <SidebarProvider style={style}>
      <div className="flex h-screen w-full bg-background overflow-hidden">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
          
          {/* Header Gradient Decoration */}
          <div className="absolute top-0 left-0 right-0 h-64 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none z-0 print:hidden" />
          
          {/* Header */}
          <header className="h-16 flex items-center justify-between px-6 border-b bg-background/80 backdrop-blur-md sticky top-0 z-10 print:hidden shadow-sm">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-muted-foreground hover:text-foreground hover:bg-secondary rounded-md" />
              <div>
                <h1 className="text-lg font-bold font-display text-foreground leading-tight">{title}</h1>
                {description && <p className="text-xs text-muted-foreground hidden sm:block">{description}</p>}
              </div>
            </div>
            
            <div className="flex items-center gap-4">
               {/* Could add notifications or other global actions here */}
               <div className="text-sm font-medium text-muted-foreground hidden md:block">
                 Academic Year: 2024-2025
               </div>
            </div>
          </header>

          {/* Main Content Area */}
          <main className="flex-1 overflow-auto z-10 relative">
            <div className="h-full p-4 md:p-6 lg:p-8">
              <div className="mx-auto max-w-7xl h-full animate-in fade-in duration-500">
                {children}
              </div>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
