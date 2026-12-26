"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";


interface Pekerjaan {
  id: string;
  kode: string;
  nama: string;
  jenis: "PO" | "Non-PO";
  tahap: "PR" | "PO" | "RID" | "Nota Dinas" | "Kontrak" | "Invoice";
  status: "Selesai" | "Dalam proses";
  nilaiTahapTerakhir: number | null;
  paguKegiatan: string;
  progresTerakhir: string;
  keterangan: string;
  vendor: string;
  tanggalKontrak: string;
  tanggalBerakhir: string;
  nomorPr: string;
  nilaiPr: string;
  nomorRid: string;
  nomorPo: string;
  nilaiPo: string;
  lampiranPo: string;
}

interface PosStatusGroup {
  slug: string;
  namaPos: string;
  items: Pekerjaan[];
}

const DATA_POS_STATUS: PosStatusGroup[] = [
  {
    slug: "operasi-sistem",
    namaPos: "Operasi sistem",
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
        progresTerakhir: "Pengajuan PR berjalan",
        keterangan: "Menunggu persetujuan pengadaan",
        vendor: "—",
        tanggalKontrak: "—",
        tanggalBerakhir: "—",
        nomorPr: "PR-TELLO-0102",
        nilaiPr: "Rp 1,75 M",
        nomorRid: "—",
        nomorPo: "—",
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
        progresTerakhir: "Negosiasi PO rampung",
        keterangan: "Menunggu pengiriman unit",
        vendor: "PT Daya Mandiri Tello",
        tanggalKontrak: "15 Mar 2026",
        tanggalBerakhir: "15 Sep 2026",
        nomorPr: "PR-TELLO-0103",
        nilaiPr: "Rp 2,05 M",
        nomorRid: "—",
        nomorPo: "PO-TELLO-0103",
        nilaiPo: "Rp 1,98 M",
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
        progresTerakhir: "RID terverifikasi",
        keterangan: "Selesai sesuai target",
        vendor: "CV Grid Nusantara",
        tanggalKontrak: "02 Feb 2026",
        tanggalBerakhir: "30 Jun 2026",
        nomorPr: "PR-TELLO-0104",
        nilaiPr: "Rp 1,70 M",
        nomorRid: "RID-TELLO-0104",
        nomorPo: "PO-TELLO-0104",
        nilaiPo: "Rp 1,65 M",
        lampiranPo: "Belum ada PDF terlampir",
      },
    ],
  },
  {
    slug: "pemeliharaan-aset",
    namaPos: "Pemeliharaan aset",
    items: [
      {
        id: "pm-1",
        kode: "SIM-02-01",
        nama: "Pemeliharaan preventif",
        jenis: "PO",
        tahap: "RID",
        status: "Selesai",
        nilaiTahapTerakhir: 80_000_000,
        paguKegiatan: "Rp 1,60 M",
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
        paguKegiatan: "Rp 1,40 M",
        progresTerakhir: "Draft PR disiapkan",
        keterangan: "Menunggu verifikasi teknis",
        vendor: "—",
        tanggalKontrak: "—",
        tanggalBerakhir: "—",
        nomorPr: "PR-TELLO-0202",
        nilaiPr: "Rp 1,20 M",
        nomorRid: "—",
        nomorPo: "—",
        nilaiPo: "—",
        lampiranPo: "Belum ada PDF terlampir",
      },
      {
        id: "pm-3",
        kode: "SIM-02-03",
        nama: "Pengujian peralatan gardu",
        jenis: "PO",
        tahap: "PO",
        status: "Dalam proses",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 1,20 M",
        progresTerakhir: "PO aktif",
        keterangan: "Proses pengujian berkala",
        vendor: "PT Kalibrasi Timur",
        tanggalKontrak: "01 Apr 2026",
        tanggalBerakhir: "01 Okt 2026",
        nomorPr: "PR-TELLO-0203",
        nilaiPr: "Rp 1,15 M",
        nomorRid: "—",
        nomorPo: "PO-TELLO-0203",
        nilaiPo: "Rp 1,10 M",
        lampiranPo: "Belum ada PDF terlampir",
      },
      {
        id: "pm-4",
        kode: "SIM-02-04",
        nama: "Peremajaan komponen pendukung",
        jenis: "PO",
        tahap: "RID",
        status: "Selesai",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 1,10 M",
        progresTerakhir: "RID selesai",
        keterangan: "Tercatat di rekap unit",
        vendor: "CV Sinar Makasar",
        tanggalKontrak: "18 Feb 2026",
        tanggalBerakhir: "18 Agu 2026",
        nomorPr: "PR-TELLO-0204",
        nilaiPr: "Rp 1,05 M",
        nomorRid: "RID-TELLO-0204",
        nomorPo: "PO-TELLO-0204",
        nilaiPo: "Rp 1,00 M",
        lampiranPo: "Belum ada PDF terlampir",
      },
      {
        id: "pm-5",
        kode: "SIM-02-05",
        nama: "Inspeksi keandalan aset",
        jenis: "Non-PO",
        tahap: "Kontrak",
        status: "Dalam proses",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 1,10 M",
        progresTerakhir: "Kontrak berjalan",
        keterangan: "Evaluasi lapangan",
        vendor: "Konsultan Energi SulSel",
        tanggalKontrak: "05 Mei 2026",
        tanggalBerakhir: "05 Nov 2026",
        nomorPr: "—",
        nilaiPr: "—",
        nomorRid: "—",
        nomorPo: "KONTRAK-0205",
        nilaiPo: "Rp 950.000.000",
        lampiranPo: "Belum ada PDF terlampir",
      },
    ],
  },
  {
    slug: "investasi-pengembangan",
    namaPos: "Investasi & pengembangan",
    items: [
      {
        id: "iv-1",
        kode: "SIM-03-01",
        nama: "Penguatan infrastruktur jaringan",
        jenis: "PO",
        tahap: "PO",
        status: "Dalam proses",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 3,60 M",
        progresTerakhir: "PO diterbitkan",
        keterangan: "Pengiriman material bertahap",
        vendor: "PT Kabelindo Utama",
        tanggalKontrak: "20 Mar 2026",
        tanggalBerakhir: "20 Nov 2026",
        nomorPr: "PR-TELLO-0301",
        nilaiPr: "Rp 3,50 M",
        nomorRid: "—",
        nomorPo: "PO-TELLO-0301",
        nilaiPo: "Rp 3,40 M",
        lampiranPo: "Belum ada PDF terlampir",
      },
      {
        id: "iv-2",
        kode: "SIM-03-02",
        nama: "Modernisasi perangkat kontrol",
        jenis: "PO",
        tahap: "RID",
        status: "Selesai",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 2,10 M",
        progresTerakhir: "RID selesai",
        keterangan: "Komisioning berhasil",
        vendor: "PT Kontrol Prima",
        tanggalKontrak: "11 Jan 2026",
        tanggalBerakhir: "11 Jul 2026",
        nomorPr: "PR-TELLO-0302",
        nilaiPr: "Rp 2,00 M",
        nomorRid: "RID-TELLO-0302",
        nomorPo: "PO-TELLO-0302",
        nilaiPo: "Rp 1,92 M",
        lampiranPo: "Belum ada PDF terlampir",
      },
      {
        id: "iv-3",
        kode: "SIM-03-03",
        nama: "Kajian pengembangan kapasitas",
        jenis: "Non-PO",
        tahap: "Nota Dinas",
        status: "Dalam proses",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 1,50 M",
        progresTerakhir: "Nota dinas review",
        keterangan: "Menunggu persetujuan divisi",
        vendor: "—",
        tanggalKontrak: "—",
        tanggalBerakhir: "—",
        nomorPr: "—",
        nilaiPr: "—",
        nomorRid: "—",
        nomorPo: "—",
        nilaiPo: "—",
        lampiranPo: "Belum ada PDF terlampir",
      },
    ],
  },
  {
    slug: "administrasi-umum",
    namaPos: "Administrasi & umum",
    items: [
      {
        id: "ad-1",
        kode: "SIM-04-01",
        nama: "Dukungan administrasi unit",
        jenis: "Non-PO",
        tahap: "Invoice",
        status: "Selesai",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 1,50 M",
        progresTerakhir: "Invoice terbayar",
        keterangan: "Periode berjalan lengkap",
        vendor: "CV Mitra Kantor",
        tanggalKontrak: "01 Feb 2026",
        tanggalBerakhir: "31 Des 2026",
        nomorPr: "—",
        nilaiPr: "—",
        nomorRid: "—",
        nomorPo: "INV-0401",
        nilaiPo: "Rp 1,35 M",
        lampiranPo: "Belum ada PDF terlampir",
      },
      {
        id: "ad-2",
        kode: "SIM-04-02",
        nama: "Pengelolaan fasilitas & logistik",
        jenis: "PO",
        tahap: "PR",
        status: "Dalam proses",
        nilaiTahapTerakhir: null,
        paguKegiatan: "Rp 1,30 M",
        progresTerakhir: "PR diajukan",
        keterangan: "Menunggu verifikasi anggaran",
        vendor: "—",
        tanggalKontrak: "—",
        tanggalBerakhir: "—",
        nomorPr: "PR-TELLO-0402",
        nilaiPr: "Rp 1,10 M",
        nomorRid: "—",
        nomorPo: "—",
        nilaiPo: "—",
        lampiranPo: "Belum ada PDF terlampir",
      },
    ],
  },
];

function formatRupiah(value: number | null) {
  if (value === null) return "—";
  if (value === 0) return "Rp 0";
  return `Rp ${value.toLocaleString("id-ID")}`;
}

export default function RekapStatusKegiatanPage() {
  const [selected, setSelected] = useState<{
    posName: string;
    item: Pekerjaan;
  } | null>(null);

  const totalPekerjaanUnik = DATA_POS_STATUS.reduce(
    (sum, pos) => sum + pos.items.length,
    0,
  );

  return (
    <DashboardShell
      currentPage="Rekap status kegiatan"
      unitName="PLN UPB Tello"
      city="MAKASSAR"
    >
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Page Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-600">
              Pemantauan / Kegiatan
            </p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#082f49]">
              Rekap Status Kegiatan
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Lihat daftar pekerjaan PO dan Non-PO beserta statusnya di setiap pos
              anggaran.
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-xl border border-sky-100 bg-sky-50 px-3.5 py-2 text-xs text-sky-800">
            <span className="font-extrabold text-[#082f49]">
              {totalPekerjaanUnik}
            </span>
            <span>pekerjaan unik</span>
          </div>
        </div>

        {/* Sections per Pos */}
        <div className="space-y-8">
          {DATA_POS_STATUS.map((pos) => {
            const totalNilaiTercatat = pos.items.reduce(
              (sum, item) => sum + (item.nilaiTahapTerakhir ?? 0),
              0,
            );

            return (
              <section key={pos.slug} className="space-y-3">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#082f49]">
                      {pos.namaPos}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Pekerjaan PO dan Non-PO dalam pos ini. Tanda{" "}
                      <span className="font-semibold text-slate-700">—</span>{" "}
                      berarti nilai belum tercatat.
                    </p>
                  </div>
                  <span className="rounded-lg bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
                    {pos.items.length} kegiatan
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
                        {pos.items.map((item, idx) => (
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
                                onClick={() =>
                                  setSelected({ posName: pos.namaPos, item })
                                }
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
              </section>
            );
          })}
        </div>
      </div>

      {/* Modal Detail Kegiatan */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-600">
                  Detail kegiatan · {selected.posName}
                </p>
                <h3 className="text-xl font-extrabold text-[#082f49]">
                  {selected.item.kode}
                </h3>
                <p className="text-sm text-slate-600">
                  {selected.item.nama} · {selected.item.jenis} ·{" "}
                  {selected.item.tahap}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <X size={14} /> Tutup
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200/80 p-4">
                <div>
                  <p className="text-xs text-slate-500">Pagu kegiatan</p>
                  <p className="font-bold text-slate-900">
                    {selected.item.paguKegiatan}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Status pekerjaan</p>
                  <p className="font-bold text-slate-900">
                    {selected.item.status}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/80 p-4">
                <p className="mb-2 text-xs font-bold text-slate-700">
                  Pelaksanaan kegiatan
                </p>
                <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                  <div>
                    <p className="text-slate-400">Progres terakhir</p>
                    <p className="font-medium text-slate-800">
                      {selected.item.progresTerakhir}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Keterangan</p>
                    <p className="font-medium text-slate-800">
                      {selected.item.keterangan}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Nama vendor</p>
                    <p className="font-medium text-slate-800">
                      {selected.item.vendor}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/80 p-4">
                <p className="mb-2 text-xs font-bold text-slate-700">
                  Dokumen dan alokasi
                </p>
                <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                  <div>
                    <p className="text-slate-400">Nomor PR</p>
                    <p className="font-medium text-slate-800">
                      {selected.item.nomorPr}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Nilai PR</p>
                    <p className="font-medium text-slate-800">
                      {selected.item.nilaiPr}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Nomor RID</p>
                    <p className="font-medium text-slate-800">
                      {selected.item.nomorRid}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/80 p-4 text-xs">
                <p className="mb-1 font-bold text-slate-700">Daftar PO</p>
                <p className="text-slate-700">
                  {selected.item.nomorPo} · {selected.item.nilaiPo}
                </p>
                <p className="mt-1 text-slate-500">{selected.item.lampiranPo}</p>
              </div>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
              Hanya lihat · Data simulasi tidak mengubah angka pemantauan.
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}