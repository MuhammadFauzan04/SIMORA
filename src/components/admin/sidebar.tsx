"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, FilePlus2, FolderClock, MapPin } from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: typeof ClipboardList;
}

const ADMIN_NAV: NavItem[] = [
  {
    label: "Inisiasi Pekerjaan PO",
    href: "/admin/po",
    icon: FilePlus2,
  },
  {
    label: "Inisiasi Pekerjaan Non-PO",
    href: "/admin/non-po",
    icon: ClipboardList,
  },
  {
    label: "Lanjutkan Pekerjaan",
    href: "/admin/lanjutkan",
    icon: FolderClock,
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-[#083358] text-white lg:flex">
      <div className="flex items-center gap-3 px-6 py-6">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#facc15] font-black text-[#0284c7] shadow-sm">
          <span className="text-lg">⚡</span>
        </div>
        <div>
          <p className="text-sm font-bold leading-tight">PLN UPB Tello</p>
          <p className="text-[10px] tracking-[0.18em] text-sky-200/80">
            MAKASSAR
          </p>
        </div>
      </div>

      <nav
        aria-label="Navigasi Admin"
        className="flex-1 overflow-y-auto px-3 py-2"
      >
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-200/60">
          Administrasi
        </p>

        <ul className="space-y-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-[#124a78] text-white shadow-sm"
                      : "text-sky-100/80 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      size={17}
                      className={isActive ? "text-sky-300" : "text-sky-200/70"}
                    />
                    <span>{item.label}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-white/10 px-6 py-4">
        <div className="flex items-start gap-2.5">
          <MapPin size={16} className="mt-0.5 shrink-0 text-sky-300" />
          <div>
            <p className="text-xs font-semibold text-white">UPB Tello Makassar</p>
            <p className="text-[11px] text-sky-200/70">Portal keuangan internal</p>
          </div>
        </div>
      </div>
    </aside>
  );
}