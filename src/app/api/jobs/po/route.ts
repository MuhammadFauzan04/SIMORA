import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { Pool } from "pg";
import { getSessionUser } from "../../../../lib/session";

type PoStage = "PR" | "PO" | "RID";
type JobStatusValue = "DRAFT" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

interface JobBudgetSourceInput {
  budgetAllocationId: string | number;
  amount: string | number;
}

interface PoFormValues {
  code: string;
  name: string;
  status: JobStatusValue;
  vendorName?: string;
  contractStart?: string;
  contractEnd?: string;
  budgetSources: JobBudgetSourceInput[];
  prDocNumber: string;
  prDocDate: string;
  prAmount: string | number;
  prAttachmentName?: string;
  poDocNumber?: string;
  poDocDate?: string;
  poAmount?: string | number;
  poIsFinal?: boolean;
  poAttachmentName?: string;
  ridDocNumber?: string;
  ridDocDate?: string;
  ridAmount?: string | number;
  ridAttachmentName?: string;
  progressStageLabel?: string;
  progressDescription?: string;
}

interface ParsedRequestPayload {
  mode: "create" | "update";
  jobId?: number;
  stage: PoStage;
  values: PoFormValues;
  attachments: {
    pr: File | null;
    po: File | null;
    rid: File | null;
  };
}

const globalForPg = globalThis as unknown as { __poRoutePgPool?: Pool };

function getPgPool(): Pool {
  if (!globalForPg.__poRoutePgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL belum dikonfigurasi.");
    }
    globalForPg.__poRoutePgPool = new Pool({ connectionString });
  }
  return globalForPg.__poRoutePgPool;
}

function normalizeNumeric(raw: unknown): number {
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? raw : 0;
  }
  const trimmed = String(raw ?? "")
    .replace(/\s+/g, "")
    .replace(/Rp/gi, "");
  if (!trimmed) return 0;

  let normalized = trimmed;
  if (trimmed.includes(",") && trimmed.includes(".")) {
    const lastComma = trimmed.lastIndexOf(",");
    const lastDot = trimmed.lastIndexOf(".");
    normalized =
      lastComma > lastDot
        ? trimmed.replace(/\./g, "").replace(",", ".")
        : trimmed.replace(/,/g, "");
  } else if (trimmed.includes(",")) {
    const parts = trimmed.split(",");
    normalized =
      parts.length === 2 && parts[1].length <= 2
        ? `${parts[0].replace(/\./g, "")}.${parts[1]}`
        : trimmed.replace(/,/g, "");
  } else if (trimmed.includes(".")) {
    const dotGroups = trimmed.split(".");
    const isThousandsOnly =
      dotGroups.length > 1 && dotGroups.slice(1).every((g) => g.length === 3);
    if (isThousandsOnly) {
      normalized = dotGroups.join("");
    }
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toDecimalString(raw: unknown): string {
  return normalizeNumeric(raw).toFixed(2);
}

function isPoStage(value: unknown): value is PoStage {
  return value === "PR" || value === "PO" || value === "RID";
}

function stageRank(stage: PoStage): number {
  return stage === "PR" ? 0 : stage === "PO" ? 1 : 2;
}

function isJobStatus(value: unknown): value is JobStatusValue {
  return (
    value === "DRAFT" ||
    value === "IN_PROGRESS" ||
    value === "COMPLETED" ||
    value === "CANCELLED"
  );
}

async function savePdfAttachment(
  file: File | null,
  jobCode: string,
  docType: "pr" | "po" | "rid"
): Promise<string | null> {
  if (!file || file.size === 0) return null;

  const safeCode = jobCode.replace(/[^a-zA-Z0-9_-]/g, "_");
  const dir = path.join(process.cwd(), "public", "uploads", "jobs", safeCode);
  await fs.mkdir(dir, { recursive: true });

  const fileName = `${docType}-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.pdf`;
  const fullPath = path.join(dir, fileName);
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(fullPath, buffer);

  return `/uploads/jobs/${safeCode}/${fileName}`;
}

async function parsePayload(
  request: NextRequest,
  forcedMode?: "create" | "update"
): Promise<ParsedRequestPayload> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const rawPayload = formData.get("payload");
    if (typeof rawPayload !== "string") {
      throw new Error("INVALID_PAYLOAD_JSON");
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawPayload) as Record<string, unknown>;
    } catch {
      throw new Error("INVALID_PAYLOAD_JSON");
    }

    const rawValues = (parsed.values ?? parsed) as PoFormValues;
    const formMode =
      forcedMode ??
      (parsed.mode === "update" || formData.get("mode") === "update"
        ? "update"
        : "create");

    const jobIdRaw =
      parsed.jobId ?? formData.get("jobId") ?? request.nextUrl.searchParams.get("jobId");
    const parsedJobId = Number(jobIdRaw);

    const stageRaw = parsed.stage ?? formData.get("stage");
    const prFile = formData.get("prAttachment");
    const poFile = formData.get("poAttachment");
    const ridFile = formData.get("ridAttachment");

    return {
      mode: formMode,
      jobId:
        Number.isInteger(parsedJobId) && parsedJobId > 0
          ? parsedJobId
          : undefined,
      stage: isPoStage(stageRaw) ? stageRaw : "PR",
      values: rawValues,
      attachments: {
        pr: prFile instanceof File && prFile.size > 0 ? prFile : null,
        po: poFile instanceof File && poFile.size > 0 ? poFile : null,
        rid: ridFile instanceof File && ridFile.size > 0 ? ridFile : null,
      },
    };
  }

  const body = (await request.json()) as Record<string, unknown>;
  const rawValues = (body.values ?? body) as PoFormValues;
  const parsedJobId = Number(
    body.jobId ?? request.nextUrl.searchParams.get("jobId")
  );

  return {
    mode: forcedMode ?? (body.mode === "update" ? "update" : "create"),
    jobId:
      Number.isInteger(parsedJobId) && parsedJobId > 0
        ? parsedJobId
        : undefined,
    stage: isPoStage(body.stage) ? body.stage : "PR",
    values: rawValues,
    attachments: { pr: null, po: null, rid: null },
  };
}

function validatePayload(payload: ParsedRequestPayload): string | null {
  const { mode, jobId, stage, values } = payload;

  if (mode === "update" && (!jobId || !Number.isInteger(jobId) || jobId <= 0)) {
    return "jobId wajib diisi untuk mode update.";
  }

  if (!values?.code?.trim()) return "Kode pekerjaan (Job.code) wajib diisi.";
  if (!values?.name?.trim()) return "Nama pekerjaan (Job.name) wajib diisi.";

  const sources = Array.isArray(values.budgetSources)
    ? values.budgetSources
    : [];
  const validSources = sources.filter(
    (s) => String(s.budgetAllocationId ?? "").trim() !== ""
  );

  if (validSources.length === 0) {
    return "Minimal 1 sumber dana (BudgetAllocation) wajib dipilih.";
  }

  const allocIds = validSources.map((s) => String(s.budgetAllocationId).trim());
  if (new Set(allocIds).size !== allocIds.length) {
    return "Sumber dana (BudgetAllocation) tidak boleh duplikat.";
  }

  if (validSources.some((s) => normalizeNumeric(s.amount) <= 0)) {
    return "Nominal setiap sumber dana harus lebih dari 0.";
  }

  if (!values.prDocNumber?.trim() || !values.prDocDate) {
    return "Nomor dan tanggal PR wajib diisi.";
  }

  if (
    values.contractStart &&
    values.contractEnd &&
    values.contractEnd < values.contractStart
  ) {
    return "Tanggal berakhir kontrak tidak boleh lebih awal dari tanggal mulai.";
  }

  if (
    (stage === "PO" || stage === "RID") &&
    (!values.poDocNumber?.trim() || !values.poDocDate)
  ) {
    return "Nomor dan tanggal PO wajib diisi pada tahap PO.";
  }

  if (stage === "RID" && (!values.ridDocNumber?.trim() || !values.ridDocDate)) {
    return "Nomor dan tanggal RID wajib diisi pada tahap RID.";
  }

  return null;
}

export async function GET() {
  const pool = getPgPool();

  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const budgetRes = await pool.query<{
      id: number;
      year: number;
      isActive: boolean;
    }>(`
      SELECT id, year, "isActive"
      FROM budget_years
      WHERE "isActive" = true
      ORDER BY year DESC
      LIMIT 1
    `);

    const activeBudgetYear = budgetRes.rows[0] ?? null;
    const allocationsRes = activeBudgetYear
      ? await pool.query<{
          id: number;
          code: string;
          name: string;
          paguAmount: string;
        }>(`
          SELECT
            ba.id,
            bp.code,
            bp.name,
            ba."paguAmount"::text AS "paguAmount"
          FROM budget_allocations ba
          JOIN budget_posts bp ON bp.id = ba."budgetPostId"
          WHERE ba."budgetYearId" = $1
            AND ba."isActive" = true
            AND bp."isActive" = true
          ORDER BY ba."allocationPriority", ba.id
        `, [activeBudgetYear.id])
      : { rows: [] };

    const jobsRes = await pool.query<{
      id: number;
      code: string;
      name: string;
      status: JobStatusValue;
      vendorName: string | null;
      contractStart: string | null;
      contractEnd: string | null;
      prDocNumber: string | null;
      prDocDate: string | null;
      prAmount: string | null;
      prAttachment: string | null;
      poDocNumber: string | null;
      poDocDate: string | null;
      poAmount: string | null;
      poIsFinal: boolean | null;
      poAttachment: string | null;
      ridDocNumber: string | null;
      ridDocDate: string | null;
      ridAmount: string | null;
      ridAttachment: string | null;
      stageLabel: string | null;
    }>(`
      SELECT
        j.id,
        j.code,
        j.name,
        j.status,
        j."vendorName",
        j."contractStart",
        j."contractEnd",
        pr."docNumber" AS "prDocNumber",
        pr."docDate" AS "prDocDate",
        pr.amount::text AS "prAmount",
        pr.attachment AS "prAttachment",
        po."docNumber" AS "poDocNumber",
        po."docDate" AS "poDocDate",
        po.amount::text AS "poAmount",
        po."isFinal" AS "poIsFinal",
        po.attachment AS "poAttachment",
        rid."docNumber" AS "ridDocNumber",
        rid."docDate" AS "ridDocDate",
        rid.amount::text AS "ridAmount",
        rid.attachment AS "ridAttachment",
        latest_prog."stageLabel"
      FROM jobs j
      LEFT JOIN pr_documents pr ON pr."jobId" = j.id
      LEFT JOIN LATERAL (
        SELECT * FROM po_documents WHERE "jobId" = j.id ORDER BY id DESC LIMIT 1
      ) po ON true
      LEFT JOIN LATERAL (
        SELECT * FROM rid_documents WHERE "poDocumentId" = po.id ORDER BY id DESC LIMIT 1
      ) rid ON true
      LEFT JOIN LATERAL (
        SELECT "stageLabel" FROM job_progress_updates WHERE "jobId" = j.id ORDER BY id DESC LIMIT 1
      ) latest_prog ON true
      WHERE j."jobType" = 'PO'
      ORDER BY j.id DESC
    `);

    const sourcesRes = await pool.query<{
      jobId: number;
      budgetAllocationId: number;
      amount: string;
    }>(`
      SELECT "jobId", "budgetAllocationId", amount::text
      FROM job_budget_sources
      WHERE "isActive" = true
    `);

    const sourcesByJob = new Map<
      number,
      { budgetAllocationId: number; amount: string }[]
    >();
    for (const row of sourcesRes.rows) {
      const current = sourcesByJob.get(row.jobId) ?? [];
      current.push({
        budgetAllocationId: row.budgetAllocationId,
        amount: row.amount,
      });
      sourcesByJob.set(row.jobId, current);
    }

    const jobs = jobsRes.rows.map((row) => {
      const stage: PoStage = row.ridDocNumber
        ? "RID"
        : row.poDocNumber
          ? "PO"
          : isPoStage(row.stageLabel)
            ? row.stageLabel
            : "PR";

      return {
        id: row.id,
        code: row.code,
        name: row.name,
        status: row.status,
        stage,
        vendorName: row.vendorName,
        contractStart: row.contractStart,
        contractEnd: row.contractEnd,
        budgetSources: sourcesByJob.get(row.id) ?? [],
        prDocument: row.prDocNumber
          ? {
              docNumber: row.prDocNumber,
              docDate: row.prDocDate ?? "",
              amount: row.prAmount ?? "0",
              attachment: row.prAttachment,
            }
          : null,
        poDocument: row.poDocNumber
          ? {
              docNumber: row.poDocNumber,
              docDate: row.poDocDate ?? "",
              amount: row.poAmount ?? "0",
              isFinal: Boolean(row.poIsFinal),
              attachment: row.poAttachment,
            }
          : null,
        ridDocument: row.ridDocNumber
          ? {
              docNumber: row.ridDocNumber,
              docDate: row.ridDocDate ?? "",
              amount: row.ridAmount ?? "0",
              attachment: row.ridAttachment,
            }
          : null,
      };
    });

    return NextResponse.json({
      jobs,
      budgetYear: activeBudgetYear,
      budgetAllocations: allocationsRes.rows.map((row) => ({
        id: row.id,
        label: `${row.code} · ${row.name}`,
        paguAmount: row.paguAmount,
      })),
    });
  } catch (error) {
    console.error("Gagal memuat GET /api/jobs/po:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar pekerjaan PO." },
      { status: 500 }
    );
  }
}

async function handleSave(
  request: NextRequest,
  forcedMode?: "create" | "update"
) {
  const pool = getPgPool();
  const client = await pool.connect();

  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (sessionUser.role !== "ADMIN" && sessionUser.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const payload = await parsePayload(request, forcedMode);
    const validationError = validatePayload(payload);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const { mode, jobId, stage, values, attachments } = payload;
    const status: JobStatusValue = isJobStatus(values.status)
      ? values.status
      : "DRAFT";

    if (mode === "create" && stage === "RID") {
      return NextResponse.json(
        { error: "Pekerjaan baru harus dimulai dari tahap PR atau PO." },
        { status: 400 }
      );
    }

    const validSources = values.budgetSources
      .filter((s) => String(s.budgetAllocationId ?? "").trim() !== "")
      .map((src) => ({
        budgetAllocationId: Number(src.budgetAllocationId),
        amountDecimal: toDecimalString(src.amount),
      }));

    const totalSourcesAmount = validSources
      .reduce((acc, s) => acc + Number(s.amountDecimal), 0)
      .toFixed(2);

    const code = values.code.trim();
    const name = values.name.trim();

    const prAttachmentPath =
      (await savePdfAttachment(attachments.pr, code, "pr")) ??
      values.prAttachmentName ??
      null;
    const poAttachmentPath =
      (await savePdfAttachment(attachments.po, code, "po")) ??
      values.poAttachmentName ??
      null;
    const ridAttachmentPath =
      (await savePdfAttachment(attachments.rid, code, "rid")) ??
      values.ridAttachmentName ??
      null;

    await client.query("BEGIN");

    const allocRes = await client.query<{
      budgetYearId: number;
      id: number;
      isActive: boolean;
    }>(
      `SELECT ba.id, ba."budgetYearId", ba."isActive"
       FROM budget_allocations ba
       JOIN budget_years by ON by.id = ba."budgetYearId"
       WHERE ba.id = ANY($1::int[])
         AND ba."isActive" = true
         AND by."isActive" = true`,
      [validSources.map((source) => source.budgetAllocationId)]
    );

    if ((allocRes.rowCount ?? 0) !== validSources.length) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: "Sumber dana tidak valid atau tahun anggaran tidak aktif." },
        { status: 400 }
      );
    }

    const budgetYearIds = new Set(
      allocRes.rows.map((allocation) => allocation.budgetYearId)
    );
    if (budgetYearIds.size !== 1) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: "Semua sumber dana harus berasal dari tahun anggaran yang sama." },
        { status: 400 }
      );
    }

    const budgetYearId = allocRes.rows[0].budgetYearId;

    let resolvedJobId: number;
    let previousStatus: string | null = null;

    if (mode === "update") {
      const existingRes = await client.query<{
        id: number;
        status: string;
        hasPo: boolean;
        hasRid: boolean;
      }>(
        `SELECT j.id,
                j.status,
                EXISTS (
                  SELECT 1 FROM po_documents WHERE "jobId" = j.id
                ) AS "hasPo",
                EXISTS (
                  SELECT 1
                  FROM rid_documents rid
                  JOIN po_documents po ON po.id = rid."poDocumentId"
                  WHERE po."jobId" = j.id
                ) AS "hasRid"
         FROM jobs j
         WHERE j.id = $1
         LIMIT 1`,
        [jobId]
      );
      if ((existingRes.rowCount ?? 0) === 0) {
        await client.query("ROLLBACK");
        return NextResponse.json(
          { error: "Pekerjaan tidak ditemukan." },
          { status: 404 }
        );
      }
      previousStatus = existingRes.rows[0].status;
      resolvedJobId = existingRes.rows[0].id;

      const currentStage: PoStage = existingRes.rows[0].hasRid
        ? "RID"
        : existingRes.rows[0].hasPo
          ? "PO"
          : "PR";
      if (
        stageRank(stage) > stageRank(currentStage) + 1 ||
        stageRank(stage) < stageRank(currentStage)
      ) {
        await client.query("ROLLBACK");
        return NextResponse.json(
          {
            error: `Tahap ${stage} tidak dapat dilompati dari tahap ${currentStage}. Alur yang berlaku adalah PR → PO → RID.`,
          },
          { status: 400 }
        );
      }

      await client.query(
        `UPDATE jobs
         SET code = $1,
             name = $2,
             status = $3,
             "budgetYearId" = $4,
             "targetAmount" = $5,
             "vendorName" = $6,
             "contractStart" = $7,
             "contractEnd" = $8,
             "updatedAt" = NOW()
         WHERE id = $9`,
        [
          code,
          name,
          status,
          budgetYearId,
          totalSourcesAmount,
          values.vendorName?.trim() || null,
          values.contractStart ? new Date(values.contractStart) : null,
          values.contractEnd ? new Date(values.contractEnd) : null,
          resolvedJobId,
        ]
      );

      await client.query(
        `DELETE FROM job_budget_sources WHERE "jobId" = $1`,
        [resolvedJobId]
      );
    } else {
      const dupRes = await client.query<{ id: number }>(
        `SELECT id FROM jobs WHERE "budgetYearId" = $1 AND code = $2 LIMIT 1`,
        [budgetYearId, code]
      );
      if ((dupRes.rowCount ?? 0) > 0) {
        await client.query("ROLLBACK");
        return NextResponse.json(
          {
            error: `Kode pekerjaan "${code}" sudah digunakan pada tahun anggaran ini.`,
          },
          { status: 409 }
        );
      }

      const insertedJob = await client.query<{ id: number }>(
        `INSERT INTO jobs (
           "budgetYearId", "createdById", code, name, "jobType", status,
           "targetAmount", "vendorName", "contractStart", "contractEnd",
           "createdAt", "updatedAt"
         )
         VALUES ($1, $2, $3, $4, 'PO', $5, $6, $7, $8, $9, NOW(), NOW())
         RETURNING id`,
        [
          budgetYearId,
          sessionUser.id,
          code,
          name,
          status,
          totalSourcesAmount,
          values.vendorName?.trim() || null,
          values.contractStart ? new Date(values.contractStart) : null,
          values.contractEnd ? new Date(values.contractEnd) : null,
        ]
      );
      resolvedJobId = insertedJob.rows[0].id;
    }

    for (const src of validSources) {
      await client.query(
        `INSERT INTO job_budget_sources ("jobId", "budgetAllocationId", amount, "isActive")
         VALUES ($1, $2, $3, true)`,
        [resolvedJobId, src.budgetAllocationId, src.amountDecimal]
      );
    }

    await client.query(
      `INSERT INTO pr_documents ("jobId", "docNumber", "docDate", amount, attachment, "createdAt")
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT ("jobId") DO UPDATE
       SET "docNumber" = EXCLUDED."docNumber",
           "docDate" = EXCLUDED."docDate",
           amount = EXCLUDED.amount,
           attachment = COALESCE(EXCLUDED.attachment, pr_documents.attachment)`,
      [
        resolvedJobId,
        values.prDocNumber.trim(),
        new Date(values.prDocDate),
        toDecimalString(values.prAmount),
        prAttachmentPath,
      ]
    );

    let resolvedPoDocumentId: number | null = null;
    if (
      (stage === "PO" || stage === "RID") &&
      values.poDocNumber &&
      values.poDocDate
    ) {
      const poDocNumber = values.poDocNumber.trim();
      const poRes = await client.query<{ id: number }>(
        `INSERT INTO po_documents ("jobId", "docNumber", "docDate", amount, "isFinal", attachment, "createdAt")
         VALUES ($1, $2, $3, $4, $5, $6, NOW())
         ON CONFLICT ("jobId", "docNumber") DO UPDATE
         SET "docDate" = EXCLUDED."docDate",
             amount = EXCLUDED.amount,
             "isFinal" = EXCLUDED."isFinal",
             attachment = COALESCE(EXCLUDED.attachment, po_documents.attachment)
         RETURNING id`,
        [
          resolvedJobId,
          poDocNumber,
          new Date(values.poDocDate),
          toDecimalString(values.poAmount),
          Boolean(values.poIsFinal),
          poAttachmentPath,
        ]
      );
      resolvedPoDocumentId = poRes.rows[0]?.id ?? null;
    }

    if (stage === "RID" && values.ridDocNumber && values.ridDocDate) {
      if (!resolvedPoDocumentId) {
        const latestPo = await client.query<{ id: number }>(
          `SELECT id FROM po_documents WHERE "jobId" = $1 ORDER BY id DESC LIMIT 1`,
          [resolvedJobId]
        );
        resolvedPoDocumentId = latestPo.rows[0]?.id ?? null;
      }

      if (!resolvedPoDocumentId) {
        await client.query("ROLLBACK");
        return NextResponse.json(
          { error: "Dokumen PO wajib ada sebelum menyimpan RID." },
          { status: 400 }
        );
      }

      await client.query(
        `INSERT INTO rid_documents ("poDocumentId", "docNumber", "docDate", amount, attachment, "createdAt")
         VALUES ($1, $2, $3, $4, $5, NOW())
         ON CONFLICT ("poDocumentId", "docNumber") DO UPDATE
         SET "docDate" = EXCLUDED."docDate",
             amount = EXCLUDED.amount,
             attachment = COALESCE(EXCLUDED.attachment, rid_documents.attachment)`,
        [
          resolvedPoDocumentId,
          values.ridDocNumber.trim(),
          new Date(values.ridDocDate),
          toDecimalString(values.ridAmount),
          ridAttachmentPath,
        ]
      );
    }

    await client.query(
      `INSERT INTO job_progress_updates ("jobId", "updatedById", "stageLabel", description, "createdAt")
       VALUES ($1, $2, $3, $4, NOW())`,
      [
        resolvedJobId,
        sessionUser.id,
        values.progressStageLabel?.trim() || stage,
        values.progressDescription?.trim() || `Update tahap ${stage}`,
      ]
    );

    if (mode === "create" || previousStatus !== status) {
      await client.query(
        `INSERT INTO job_status_history ("jobId", "changedById", "fromStatus", "toStatus", "changedAt")
         VALUES ($1, $2, $3, $4, NOW())`,
        [resolvedJobId, sessionUser.id, previousStatus, status]
      );
    }

    await client.query(
      `INSERT INTO activity_logs ("actorId", "entityName", "entityId", action, "afterData", "createdAt")
       VALUES ($1, 'Job', $2, $3, $4::json, NOW())`,
      [
        sessionUser.id,
        resolvedJobId,
        mode === "create" ? "CREATE_PO_JOB" : "UPDATE_PO_JOB",
        JSON.stringify({
          code,
          status,
          stage,
          poDocumentId: resolvedPoDocumentId,
          budgetSources: validSources,
        }),
      ]
    );

    await client.query("COMMIT");

    return NextResponse.json(
      {
        success: true,
        jobId: resolvedJobId,
        poDocumentId: resolvedPoDocumentId,
        job: {
          id: resolvedJobId,
          code,
          name,
          status,
          stage,
        },
        message:
          mode === "update"
            ? "Pekerjaan PO berhasil diperbarui ke database."
            : "Pekerjaan PO berhasil disimpan ke database.",
      },
      { status: mode === "create" ? 201 : 200 }
    );
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);

    if (error instanceof Error && error.message === "INVALID_PAYLOAD_JSON") {
      return NextResponse.json(
        { error: "Payload FormData tidak valid." },
        { status: 400 }
      );
    }

    console.error("Gagal menyimpan /api/jobs/po:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan data pekerjaan PO ke database." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}

export async function POST(request: NextRequest) {
  return handleSave(request, "create");
}

export async function PATCH(request: NextRequest) {
  return handleSave(request, "update");
}