"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  ChevronRight,
  ClipboardList,
  FileText,
  LayoutGrid,
  MapPin,
  TrendingUp,
  Wallet,
  Wrench,
} from "lucide-react";

const MENU_RINGKASAN = [
  { label: "Dashboard", href: "/user/dashboard", icon: LayoutGrid },
  { label: "Anggaran", href: "/user/anggaran", icon: Wallet },
  { label: "Laporan", href: "/user/laporan", icon: FileText },
  { label: "Rekap bulanan", href: "/user/rekap-bulanan", icon: ClipboardList },
  { label: "Rekap status kegiatan", href: "/user/status-kegiatan", icon: BarChart3 },
  { label: "Evaluasi", href: "/user/evaluasi", icon: TrendingUp },
];

const MENU_POS = [
  { label: "Operasi sistem", href: "/user/pos/operasi-sistem", icon: Activity },
  { label: "Pemeliharaan aset", href: "/user/pos/pemeliharaan-aset", icon: Wrench },
  { label: "Investasi & pengembangan", href: "/user/pos/investasi-pengembangan", icon: TrendingUp },
  { label: "Administrasi & umum", href: "/user/pos/administrasi-umum", icon: FileText },
];

export function Sidebar({
  unitName = "PLN UPB Tello",
  city = "MAKASSAR",
  footerTitle = "UPB Tello Makassar",
}: {
  unitName?: string;
  city?: string;
  footerTitle?: string;
}) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-[#083358] text-white lg:flex">
      <div className="flex items-center gap-3 px-6 py-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#facc15] font-black text-[#0284c7] shadow-sm">
          <span className="text-lg">⚡</span>
        </div>
        <div>
          <p className="text-sm font-bold leading-tight">{unitName}</p>
          <p className="text-[10px] tracking-[0.18em] text-sky-200/80">{city}</p>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-2">
        <div>
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-200/60">
            Ringkasan
          </p>
          <ul className="space-y-1">
            {MENU_RINGKASAN.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                      active
                        ? "bg-[#124a78] text-white shadow-sm"
                        : "text-sky-100/80 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        size={17}
                        className={active ? "text-sky-300" : "text-sky-200/70"}
                      />
                      {item.label}
                    </span>
                    {active && <ChevronRight size={15} className="text-sky-300" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-200/60">
            Pos Anggaran
          </p>
          <ul className="space-y-1">
            {MENU_POS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                      active
                        ? "bg-[#124a78] text-white"
                        : "text-sky-100/80 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon size={17} className="text-sky-200/70" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      <div className="border-t border-white/10 px-6 py-4">
        <div className="flex items-start gap-2.5">
          <MapPin size={16} className="mt-0.5 shrink-0 text-sky-300" />
          <div>
            <p className="text-xs font-semibold text-white">{footerTitle}</p>
            <p className="text-[11px] text-sky-200/70">Portal keuangan internal</p>
          </div>
        </div>
      </div>
    </aside>
  );
}