"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavItem {
  label: string;
  href: string;
  badgeChevron?: boolean;
}

const ADMIN_NAV: NavItem[] = [
  {
    label: "Inisiasi Pekerjaan PO",
    href: "/admin/pekerjaan/po",
    badgeChevron: true,
  },
  {
    label: "Inisiasi Pekerjaan Non-PO",
    href: "/admin/pekerjaan/non-po",
  },
  {
    label: "Lanjutkan Pekerjaan",
    href: "/admin/pekerjaan/lanjutkan",
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex w-60 shrink-0 flex-col bg-[#084c7e] text-white">
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-white text-sm font-bold text-[#084c7e]">
          ⚡
        </div>
        <div className="leading-tight">
          <div className="text-sm font-semibold tracking-tight">
            PLN UPB Tello
          </div>
          <div className="text-[10px] font-medium tracking-widest text-sky-200">
            MAKASSAR
          </div>
        </div>
      </div>

      <div className="flex-1 px-3 py-5">
        <div className="mb-2.5 px-2 text-[10px] font-semibold uppercase tracking-wider text-sky-200/80">
          Administrasi
        </div>

        <nav aria-label="Navigasi Admin" className="space-y-1">
          {ADMIN_NAV.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href === "/admin/pekerjaan/po" && pathname === "/admin");

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-xs font-medium transition ${
                  isActive
                    ? "bg-[#14659e] text-white shadow-xs"
                    : "text-sky-100/90 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className="text-[11px] opacity-80">↗</span>
                  <span>{item.label}</span>
                </span>
                {isActive && item.badgeChevron && (
                  <span className="text-xs text-sky-200">›</span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}