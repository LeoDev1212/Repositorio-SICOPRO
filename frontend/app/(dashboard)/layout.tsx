import { AppSidebar } from "@/components/shell/app-sidebar";
import { PageTransition } from "@/components/shell/page-transition";
import { Topbar } from "@/components/shell/topbar";
import { AuthProvider } from "@/components/providers/auth-provider";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset className="min-h-svh">
          <Topbar />
          <main className="app-canvas min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
            <PageTransition>{children}</PageTransition>
          </main>
        </SidebarInset>
      </SidebarProvider>
    </AuthProvider>
  );
}
