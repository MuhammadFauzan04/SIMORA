"use client";

export interface PekerjaanDetail {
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

interface DetailKegiatanModalProps {
  item: PekerjaanDetail | null;
  posName: string;
  posCode: string; // contoh: "POS 01 / 04" atau "POS 01"
  nomorUrut: number;
  onClose: () => void;
}

export function DetailKegiatanModal({
  item,
  posName,
  posCode,
  nomorUrut,
  onClose,
}: DetailKegiatanModalProps) {
  if (!item) return null;

  const isNonPo = item.jenis === "Non-PO";
  const shortPosCode = posCode.split("/")[0].trim();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-sky-600">
              Detail kegiatan / {shortPosCode}
            </p>
            <h3 className="mt-1 text-xl font-extrabold tracking-tight text-[#082f49]">
              {item.kode}
            </h3>
            <p className="mt-0.5 text-sm font-medium text-slate-800">
              {item.nama}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {posName} · Kegiatan {String(nomorUrut).padStart(2, "0")} · Tahap{" "}
              {item.tahap}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Tutup
          </button>
        </div>

        {/* Pagu & Status */}
        <div className="grid grid-cols-2 gap-6 border-b border-slate-100 py-4 text-xs">
          <div>
            <p className="text-slate-500">Pagu kegiatan</p>
            <p className="mt-1 text-sm font-bold text-[#082f49]">
              {item.paguKegiatan}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Status pekerjaan</p>
            <p className="mt-1 text-sm font-bold text-[#082f49]">
              {item.status}
            </p>
          </div>
        </div>

        {/* Pelaksanaan kegiatan */}
        <div className="space-y-4 border-b border-slate-100 py-4 text-xs">
          <p className="text-sm font-bold text-[#082f49]">
            Pelaksanaan kegiatan
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="text-slate-500">Progres terakhir</p>
              <p className="mt-1 font-semibold text-slate-900">
                {item.progresTerakhir}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Keterangan</p>
              <p className="mt-1 font-semibold text-slate-900">
                {item.keterangan}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <p className="text-slate-500">Nama vendor</p>
              <p className="mt-1 font-semibold text-slate-900">{item.vendor}</p>
            </div>
            <div>
              <p className="text-slate-500">Tanggal kontrak</p>
              <p className="mt-1 font-semibold text-slate-900">
                {item.tanggalKontrak}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Tanggal kontrak berakhir</p>
              <p className="mt-1 font-semibold text-slate-900">
                {item.tanggalBerakhir}
              </p>
            </div>
          </div>
        </div>

        {/* Dokumen dan alokasi */}
        <div className="space-y-3 border-b border-slate-100 py-4 text-xs">
          <p className="text-sm font-bold text-[#082f49]">
            Dokumen dan alokasi
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <p className="text-slate-500">
                {isNonPo ? "Nomor Nota Dinas" : "Nomor PR"}
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {item.nomorPr}
              </p>
            </div>
            <div>
              <p className="text-slate-500">
                {isNonPo ? "Nilai Nota Dinas" : "Nilai PR"}
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {item.nilaiPr}
              </p>
            </div>
            <div>
              <p className="text-slate-500">
                {isNonPo ? "Nomor Invoice" : "Nomor RID"}
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {item.nomorRid}
              </p>
            </div>
          </div>
        </div>

        {/* Daftar PO / Kontrak */}
        <div className="space-y-3 py-4 text-xs">
          <p className="text-sm font-bold text-[#082f49]">
            {isNonPo ? "Daftar Kontrak & Invoice" : "Daftar PO"}
          </p>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-slate-500">
                {isNonPo ? "Nomor Kontrak" : "Nomor PO"}
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {item.nomorPo}
              </p>
            </div>
            <div>
              <p className="text-slate-500">
                {isNonPo ? "Nilai Kontrak" : "Nilai PO"}
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {item.nilaiPo}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3">
            <p className="text-[11px] font-medium text-slate-500">
              {isNonPo ? "Lampiran Kontrak (PDF)" : "Lampiran PO (PDF)"}
            </p>
            <p className="mt-0.5 font-medium text-slate-700">
              {item.lampiranPo}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-100 pt-3 text-[11px] text-slate-500">
          Hanya lihat · Data simulasi tidak mengubah angka pemantauan.
        </div>
      </div>
    </div>
  );
}