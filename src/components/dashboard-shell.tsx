import type { ReactNode } from "react";
import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";

export function DashboardShell({
  children,
  currentPage = "Dashboard",
  unitName = "PLN UPB Tello",
  city = "MAKASSAR",
}: {
  children: ReactNode;
  currentPage?: string;
  unitName?: string;
  city?: string;
}) {
  return (
    <div className="flex min-h-screen bg-[#f4f7fb] text-slate-900">
      <Sidebar unitName={unitName} city={city} footerTitle={`${unitName} Makassar`} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar currentPage={currentPage} />
        <main className="flex-1 px-6 py-7 lg:px-8">{children}</main>
      </div>
    </div>
  );
}