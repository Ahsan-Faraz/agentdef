import { Sidebar } from "@/components/dashboard/sidebar";
import { Toaster } from "@/components/dashboard/toaster";
import { Topbar } from "@/components/dashboard/topbar";

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="flex min-h-dvh items-start bg-bg">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex-1 px-4 pt-7 pb-12 sm:px-6 lg:px-8">{children}</main>
      </div>
      <Toaster />
    </div>
  );
}
