"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Info } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  DetailKegiatanModal,
  type PekerjaanDetail,
} from "@/components/detail-kegiatan";

interface PosDetailData {
  slug: string;
  posCode: string;
  title: string;
  description: string;
  posisiTanggal: string;
  paguPosLabel: string;
  realisasiLabel: string;
  savingLabel: string;
  foundAvailableLabel: string;
  serapanPersen: number;
  items: PekerjaanDetail[];
}

const DATA_POS_BY_SLUG: Record<string, PosDetailData> = {
  "operasi-sistem": {
    slug: "operasi-sistem",
    posCode: "POS 01 / 04",
    title: "Operasi sistem",
    description:
      "Anggaran untuk pengendalian sistem, keandalan layanan, dan kegiatan operasional.",
    posisiTanggal: "Posisi 30 Nov 2026",
    paguPosLabel: "Rp 8,60 M",
    realisasiLabel: "Rp 0",
    savingLabel: "Rp 8,60 M",
    foundAvailableLabel: "—",
    serapanPersen: 0,
    items: [
      {
        id: "op-1",
        kode: "SIM-01-01",
        nama: "Pengendalian sistem tenaga",
        jenis: "PO",
        tahap: "RID",
        status: "Selesai",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 2,80 M",
        progresTerakhir: "Belum ada data contoh",
        keterangan: "Belum ada keterangan contoh",
        vendor: "—",
        tanggalKontrak: "—",
        tanggalBerakhir: "—",
        nomorPr: "Tidak tersedia di contoh",
        nilaiPr: "—",
        nomorRid: "Tidak tersedia di contoh",
        nomorPo: "Tidak tersedia di contoh",
        nilaiPo: "—",
        lampiranPo: "Belum ada PDF terlampir",
      },
      {
        id: "op-2",
        kode: "SIM-01-02",
        nama: "Operasional pusat kendali",
        jenis: "PO",
        tahap: "PR",
        status: "Dalam proses",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 1,90 M",
        progresTerakhir: "Belum ada data contoh",
        keterangan: "Belum ada keterangan contoh",
        vendor: "—",
        tanggalKontrak: "—",
        tanggalBerakhir: "—",
        nomorPr: "Tidak tersedia di contoh",
        nilaiPr: "—",
        nomorRid: "Tidak tersedia di contoh",
        nomorPo: "Tidak tersedia di contoh",
        nilaiPo: "—",
        lampiranPo: "Belum ada PDF terlampir",
      },
      {
        id: "op-3",
        kode: "SIM-01-03",
        nama: "Dukungan operasional lapangan",
        jenis: "PO",
        tahap: "PO",
        status: "Dalam proses",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 2,10 M",
        progresTerakhir: "Belum ada data contoh",
        keterangan: "Belum ada keterangan contoh",
        vendor: "—",
        tanggalKontrak: "—",
        tanggalBerakhir: "—",
        nomorPr: "Tidak tersedia di contoh",
        nilaiPr: "—",
        nomorRid: "Tidak tersedia di contoh",
        nomorPo: "Tidak tersedia di contoh",
        nilaiPo: "—",
        lampiranPo: "Belum ada PDF terlampir",
      },
      {
        id: "op-4",
        kode: "SIM-01-04",
        nama: "Pemantauan keandalan sistem",
        jenis: "PO",
        tahap: "RID",
        status: "Selesai",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 1,80 M",
        progresTerakhir: "Belum ada data contoh",
        keterangan: "Belum ada keterangan contoh",
        vendor: "—",
        tanggalKontrak: "—",
        tanggalBerakhir: "—",
        nomorPr: "Tidak tersedia di contoh",
        nilaiPr: "—",
        nomorRid: "Tidak tersedia di contoh",
        nomorPo: "Tidak tersedia di contoh",
        nilaiPo: "—",
        lampiranPo: "Belum ada PDF terlampir",
      },
    ],
  },
  "pemeliharaan-aset": {
    slug: "pemeliharaan-aset",
    posCode: "POS 02 / 04",
    title: "Pemeliharaan aset",
    description:
      "Anggaran untuk pemeliharaan peralatan, inspeksi, dan suku cadang.",
    posisiTanggal: "Posisi 30 Nov 2026",
    paguPosLabel: "Rp 6,40 M",
    realisasiLabel: "Rp 160.000.000",
    savingLabel: "Rp 6,24 M",
    foundAvailableLabel: "Rp 0",
    serapanPersen: 2.5,
    items: [
      {
        id: "pm-1",
        kode: "SIM-02-01",
        nama: "Pemeliharaan preventif",
        jenis: "PO",
        tahap: "RID",
        status: "Selesai",
        nilaiTahapTerakhir: 80_000_000,
        paguKegiatan: "Rp 1,40 M",
        progresTerakhir: "RID tahap akhir tercatat",
        keterangan: "Serah terima selesai",
        vendor: "PT Prima Teknik",
        tanggalKontrak: "10 Jan 2026",
        tanggalBerakhir: "10 Jul 2026",
        nomorPr: "PR-TELLO-0201",
        nilaiPr: "Rp 95.000.000",
        nomorRid: "RID-TELLO-0201",
        nomorPo: "PO-TELLO-0201",
        nilaiPo: "Rp 80.000.000",
        lampiranPo: "Belum ada PDF terlampir",
      },
      {
        id: "pm-2",
        kode: "SIM-02-02",
        nama: "Pemeliharaan korektif",
        jenis: "PO",
        tahap: "PR",
        status: "Dalam proses",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 1,20 M",
        progresTerakhir: "Draft PR disiapkan",
        keterangan: "Menunggu verifikasi teknis",
        vendor: "—",
        tanggalKontrak: "—",
        tanggalBerakhir: "—",
        nomorPr: "PR-TELLO-0202",
        nilaiPr: "Rp 1,10 M",
        nomorRid: "—",
        nomorPo: "—",
        nilaiPo: "—",
        lampiranPo: "Belum ada PDF terlampir",
      },
      {
        id: "pm-3",
        kode: "SIM-02-03",
        nama: "Pengadaan suku cadang",
        jenis: "PO",
        tahap: "PO",
        status: "Dalam proses",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 1,30 M",
        progresTerakhir: "PO aktif",
        keterangan: "Menunggu pengiriman suku cadang",
        vendor: "PT Suku Cadang Timur",
        tanggalKontrak: "01 Apr 2026",
        tanggalBerakhir: "01 Okt 2026",
        nomorPr: "PR-TELLO-0203",
        nilaiPr: "Rp 1,25 M",
        nomorRid: "—",
        nomorPo: "PO-TELLO-0203",
        nilaiPo: "Rp 1,20 M",
        lampiranPo: "Belum ada PDF terlampir",
      },
      {
        id: "pm-4",
        kode: "SIM-02-04",
        nama: "Inspeksi dan pengujian aset",
        jenis: "PO",
        tahap: "RID",
        status: "Selesai",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 1,20 M",
        progresTerakhir: "RID selesai",
        keterangan: "Tercatat di rekap unit",
        vendor: "CV Sinar Makasar",
        tanggalKontrak: "18 Feb 2026",
        tanggalBerakhir: "18 Agu 2026",
        nomorPr: "PR-TELLO-0204",
        nilaiPr: "Rp 1,10 M",
        nomorRid: "RID-TELLO-0204",
        nomorPo: "PO-TELLO-0204",
        nilaiPo: "Rp 1,05 M",
        lampiranPo: "Belum ada PDF terlampir",
      },
      {
        id: "pm-5",
        kode: "NPO-SIM-001",
        nama: "Perawatan panel kontrol",
        jenis: "Non-PO",
        tahap: "Invoice",
        status: "Selesai",
        nilaiTahapTerakhir: 80_000_000,
        paguKegiatan: "Rp 1,30 M",
        progresTerakhir: "Invoice terverifikasi",
        keterangan: "Jalur Non-PO selesai di tahap Invoice",
        vendor: "PT Panel Kontrol Nusantara",
        tanggalKontrak: "05 Mei 2026",
        tanggalBerakhir: "05 Nov 2026",
        nomorPr: "—",
        nilaiPr: "—",
        nomorRid: "—",
        nomorPo: "KONTRAK-001",
        nilaiPo: "Rp 80.000.000",
        lampiranPo: "Belum ada PDF terlampir",
      },
    ],
  },
  "investasi-pengembangan": {
    slug: "investasi-pengembangan",
    posCode: "POS 03 / 04",
    title: "Investasi & pengembangan",
    description:
      "Anggaran untuk pembaruan infrastruktur, perangkat, dan sistem digital.",
    posisiTanggal: "Posisi 30 Nov 2026",
    paguPosLabel: "Rp 7,20 M",
    realisasiLabel: "Rp 0",
    savingLabel: "Rp 7,20 M",
    foundAvailableLabel: "—",
    serapanPersen: 0,
    items: [
      {
        id: "iv-1",
        kode: "SIM-03-01",
        nama: "Modernisasi sistem kendali",
        jenis: "PO",
        tahap: "RID",
        status: "Selesai",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 2,10 M",
        progresTerakhir: "Belum ada data contoh",
        keterangan: "Belum ada keterangan contoh",
        vendor: "—",
        tanggalKontrak: "—",
        tanggalBerakhir: "—",
        nomorPr: "Tidak tersedia di contoh",
        nilaiPr: "—",
        nomorRid: "Tidak tersedia di contoh",
        nomorPo: "Tidak tersedia di contoh",
        nilaiPo: "—",
        lampiranPo: "Belum ada PDF terlampir",
      },
      {
        id: "iv-2",
        kode: "SIM-03-02",
        nama: "Pengadaan perangkat operasional",
        jenis: "PO",
        tahap: "PR",
        status: "Dalam proses",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 1,80 M",
        progresTerakhir: "Belum ada data contoh",
        keterangan: "Belum ada keterangan contoh",
        vendor: "—",
        tanggalKontrak: "—",
        tanggalBerakhir: "—",
        nomorPr: "Tidak tersedia di contoh",
        nilaiPr: "—",
        nomorRid: "Tidak tersedia di contoh",
        nomorPo: "Tidak tersedia di contoh",
        nilaiPo: "—",
        lampiranPo: "Belum ada PDF terlampir",
      },
      {
        id: "iv-3",
        kode: "SIM-03-03",
        nama: "Pengembangan sistem digital",
        jenis: "PO",
        tahap: "PO",
        status: "Dalam proses",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 1,90 M",
        progresTerakhir: "Belum ada data contoh",
        keterangan: "Belum ada keterangan contoh",
        vendor: "—",
        tanggalKontrak: "—",
        tanggalBerakhir: "—",
        nomorPr: "Tidak tersedia di contoh",
        nilaiPr: "—",
        nomorRid: "Tidak tersedia di contoh",
        nomorPo: "Tidak tersedia di contoh",
        nilaiPo: "—",
        lampiranPo: "Belum ada PDF terlampir",
      },
      {
        id: "iv-4",
        kode: "SIM-03-04",
        nama: "Studi teknis dan perencanaan",
        jenis: "PO",
        tahap: "RID",
        status: "Selesai",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 1,40 M",
        progresTerakhir: "Belum ada data contoh",
        keterangan: "Belum ada keterangan contoh",
        vendor: "—",
        tanggalKontrak: "—",
        tanggalBerakhir: "—",
        nomorPr: "Tidak tersedia di contoh",
        nilaiPr: "—",
        nomorRid: "Tidak tersedia di contoh",
        nomorPo: "Tidak tersedia di contoh",
        nilaiPo: "—",
        lampiranPo: "Belum ada PDF terlampir",
      },
    ],
  },
  "administrasi-umum": {
    slug: "administrasi-umum",
    posCode: "POS 04 / 04",
    title: "Administrasi & umum",
    description:
      "Anggaran untuk kegiatan administrasi, fasilitas kantor, dan dukungan kerja.",
    posisiTanggal: "Posisi 30 Nov 2026",
    paguPosLabel: "Rp 2,80 M",
    realisasiLabel: "Rp 0",
    savingLabel: "Rp 2,80 M",
    foundAvailableLabel: "—",
    serapanPersen: 0,
    items: [
      {
        id: "ad-1",
        kode: "SIM-04-01",
        nama: "Operasional kantor",
        jenis: "PO",
        tahap: "RID",
        status: "Selesai",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 750 jt",
        progresTerakhir: "Belum ada data contoh",
        keterangan: "Belum ada keterangan contoh",
        vendor: "—",
        tanggalKontrak: "—",
        tanggalBerakhir: "—",
        nomorPr: "Tidak tersedia di contoh",
        nilaiPr: "—",
        nomorRid: "Tidak tersedia di contoh",
        nomorPo: "Tidak tersedia di contoh",
        nilaiPo: "—",
        lampiranPo: "Belum ada PDF terlampir",
      },
      {
        id: "ad-2",
        kode: "SIM-04-02",
        nama: "Layanan umum dan fasilitas",
        jenis: "PO",
        tahap: "PR",
        status: "Dalam proses",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 650 jt",
        progresTerakhir: "Belum ada data contoh",
        keterangan: "Belum ada keterangan contoh",
        vendor: "—",
        tanggalKontrak: "—",
        tanggalBerakhir: "—",
        nomorPr: "Tidak tersedia di contoh",
        nilaiPr: "—",
        nomorRid: "Tidak tersedia di contoh",
        nomorPo: "Tidak tersedia di contoh",
        nilaiPo: "—",
        lampiranPo: "Belum ada PDF terlampir",
      },
      {
        id: "ad-3",
        kode: "SIM-04-03",
        nama: "Perjalanan dinas",
        jenis: "PO",
        tahap: "PO",
        status: "Dalam proses",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 700 jt",
        progresTerakhir: "Belum ada data contoh",
        keterangan: "Belum ada keterangan contoh",
        vendor: "—",
        tanggalKontrak: "—",
        tanggalBerakhir: "—",
        nomorPr: "Tidak tersedia di contoh",
        nilaiPr: "—",
        nomorRid: "Tidak tersedia di contoh",
        nomorPo: "Tidak tersedia di contoh",
        nilaiPo: "—",
        lampiranPo: "Belum ada PDF terlampir",
      },
      {
        id: "ad-4",
        kode: "SIM-04-04",
        nama: "Pelatihan dan pengembangan SDM",
        jenis: "PO",
        tahap: "RID",
        status: "Selesai",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 700 jt",
        progresTerakhir: "Belum ada data contoh",
        keterangan: "Belum ada keterangan contoh",
        vendor: "—",
        tanggalKontrak: "—",
        tanggalBerakhir: "—",
        nomorPr: "Tidak tersedia di contoh",
        nilaiPr: "—",
        nomorRid: "Tidak tersedia di contoh",
        nomorPo: "Tidak tersedia di contoh",
        nilaiPo: "—",
        lampiranPo: "Belum ada PDF terlampir",
      },
    ],
  },
};

function formatRupiah(value: number | null) {
  if (value === null) return "—";
  if (value === 0) return "Rp 0";
  return `Rp ${value.toLocaleString("id-ID")}`;
}

function formatPersen(value: number) {
  const isInteger = value % 1 === 0;
  return `${value.toLocaleString("id-ID", {
    minimumFractionDigits: isInteger ? 0 : 2,
    maximumFractionDigits: 2,
  })}%`;
}

export default function PosDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug;
  const current =
    DATA_POS_BY_SLUG[slug ?? "operasi-sistem"] ??
    DATA_POS_BY_SLUG["operasi-sistem"];

  const [selected, setSelected] = useState<{
    item: PekerjaanDetail;
    index: number;
  } | null>(null);

  const totalNilaiTercatat = current.items.reduce(
    (sum, item) => sum + (item.nilaiTahapTerakhir ?? 0),
    0,
  );

  return (
    <DashboardShell
      currentPage={current.title}
      unitName="PLN UPB Tello"
      city="MAKASSAR"
    >
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Top Navigation Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/user/dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <ArrowLeft size={13} /> Kembali ke dashboard
          </Link>
          <span className="rounded-lg bg-sky-50 px-3 py-1 text-[11px] font-bold tracking-wide text-sky-700">
            {current.posCode}
          </span>
        </div>

        {/* Heading */}
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#082f49]">
            {current.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{current.description}</p>
        </div>

        {/* Dark Summary Banner */}
        <section className="rounded-2xl bg-[#083358] p-6 text-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-sky-200/80">
              Ringkasan anggaran pos
            </p>
            <span className="rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-sky-100">
              {current.posisiTanggal}
            </span>
          </div>

          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-xs text-sky-200/80">Pos anggaran</p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {current.paguPosLabel}
              </p>
            </div>
            <div>
              <p className="text-xs text-sky-200/80">Realisasi anggaran</p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {current.realisasiLabel}
              </p>
            </div>
            <div>
              <p className="text-xs text-sky-200/80">Saving</p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {current.savingLabel}
              </p>
            </div>
            <div>
              <p className="text-xs text-sky-200/80">Found Available</p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {current.foundAvailableLabel}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-2">
            <div className="flex items-center justify-between text-xs text-sky-200/90">
              <span>Realisasi terhadap pagu pos</span>
              <span className="font-bold text-white tabular-nums">
                {formatPersen(current.serapanPersen)}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-sky-400 transition-all"
                style={{ width: `${Math.min(100, current.serapanPersen)}%` }}
              />
            </div>
          </div>
        </section>

        {/* Daftar Pekerjaan */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#082f49]">
                Daftar pekerjaan
              </h2>
              <p className="text-xs text-slate-500">
                Pekerjaan PO dan Non-PO dalam pos ini. Tanda{" "}
                <span className="font-semibold text-slate-700">—</span> berarti
                nilai belum tercatat.
              </p>
            </div>
            <span className="rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700">
              {current.items.length} pekerjaan unik
            </span>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 text-xs font-semibold text-slate-500">
                    <th className="px-6 py-4">Pekerjaan</th>
                    <th className="px-4 py-4">Jenis</th>
                    <th className="px-4 py-4">Tahap</th>
                    <th className="px-4 py-4">Status pekerjaan</th>
                    <th className="px-4 py-4 text-right">
                      Nilai tahap terakhir
                    </th>
                    <th className="px-6 py-4 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {current.items.map((item, idx) => (
                    <tr
                      key={item.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 rounded bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-700 tabular-nums">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <div>
                            <p className="font-bold text-[#082f49]">
                              {item.kode}
                            </p>
                            <p className="text-xs text-slate-500">
                              {item.nama}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs font-semibold text-slate-700">
                        {item.jenis}
                      </td>
                      <td className="px-4 py-4 text-xs font-semibold text-slate-700">
                        {item.tahap}
                      </td>
                      <td className="px-4 py-4 text-xs font-medium text-slate-700">
                        {item.status}
                      </td>
                      <td className="px-4 py-4 text-right text-xs font-semibold text-slate-700 tabular-nums">
                        {formatRupiah(item.nilaiTahapTerakhir)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelected({ item, index: idx + 1 })}
                          className="text-xs font-semibold text-sky-600 transition hover:text-sky-800 hover:underline"
                        >
                          Detail ›
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-200 bg-[#f8fbff] text-xs font-bold text-[#082f49]">
                    <td colSpan={4} className="px-6 py-4">
                      Total nilai tercatat
                    </td>
                    <td className="px-4 py-4 text-right tabular-nums">
                      {formatRupiah(totalNilaiTercatat)}
                    </td>
                    <td className="px-6 py-4" />
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Info Callout */}
          <div className="flex items-center gap-2 rounded-xl bg-sky-50/90 px-4 py-3 text-xs text-sky-800">
            <Info size={14} className="shrink-0 text-sky-600" />
            <span>
              <strong>Found Available</strong> = PO − RID pada pekerjaan yang
              sama; — jika belum ada pasangan nilai.
            </span>
          </div>
        </section>
      </div>

      <DetailKegiatanModal
        item={selected?.item ?? null}
        posName={current.title}
        posCode={current.posCode}
        nomorUrut={selected?.index ?? 1}
        onClose={() => setSelected(null)}
      />
    </DashboardShell>
  );
}