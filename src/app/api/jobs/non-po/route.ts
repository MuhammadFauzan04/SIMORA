import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { Pool } from "pg";
import { getSessionUser } from "../../../../lib/session";

type JobStatus = "DRAFT" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

interface NonPoPayload {
  jobId?: number;
  code: string;
  name: string;
  status: JobStatus;
  notaDinasNumber: string;
  notaDinasAmount: string | number;
  contractNumber: string;
  contractAmount: string | number;
  invoiceNumber: string;
  invoiceAmount: string | number;
  contractAttachmentName?: string;
}

const globalForPg = globalThis as unknown as { __nonPoRoutePgPool?: Pool };

function getPool() {
  if (!globalForPg.__nonPoRoutePgPool) {
    globalForPg.__nonPoRoutePgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });
  }
  return globalForPg.__nonPoRoutePgPool;
}

function normalizeAmount(value: unknown) {
  const number = Number(String(value ?? "").replace(/\D/g, ""));
  return Number.isFinite(number) ? number : 0;
}

async function saveAttachment(file: File | null, code: string) {
  if (!file || file.size === 0) return null;
  const safeCode = code.replace(/[^a-zA-Z0-9_-]/g, "_");
  const directory = path.join(process.cwd(), "public", "uploads", "jobs", safeCode);
  await fs.mkdir(directory, { recursive: true });
  const fileName = `contract-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.pdf`;
  await fs.writeFile(path.join(directory, fileName), Buffer.from(await file.arrayBuffer()));
  return `/uploads/jobs/${safeCode}/${fileName}`;
}

export async function GET() {
  const pool = getPool();
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (sessionUser.role !== "ADMIN" && sessionUser.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const jobsRes = await pool.query(`
      SELECT j.id, j.code, j.name, j.status,
             nd."docNumber" AS "notaDinasNumber",
             nd.amount::text AS "notaDinasAmount",
             nd.attachment AS "notaDinasAttachment",
             contract."docNumber" AS "contractNumber",
             contract.amount::text AS "contractAmount",
             contract.attachment AS "contractAttachment",
             invoice."docNumber" AS "invoiceNumber",
             invoice.amount::text AS "invoiceAmount",
             invoice.attachment AS "invoiceAttachment"
      FROM jobs j
      LEFT JOIN nota_dinas_documents nd ON nd."jobId" = j.id
      LEFT JOIN LATERAL (
        SELECT * FROM contract_documents WHERE "jobId" = j.id ORDER BY id DESC LIMIT 1
      ) contract ON true
      LEFT JOIN LATERAL (
        SELECT * FROM invoice_documents WHERE "contractDocumentId" = contract.id ORDER BY id DESC LIMIT 1
      ) invoice ON true
      WHERE j."jobType" = 'NON_PO'
      ORDER BY j.id DESC
    `);

    return NextResponse.json({ jobs: jobsRes.rows });
  } catch (error) {
    console.error("Gagal memuat GET /api/jobs/non-po:", error);
    return NextResponse.json({ error: "Gagal memuat pekerjaan Non-PO." }, { status: 500 });
  }
}

async function handleSave(request: NextRequest, mode: "create" | "update") {
  const pool = getPool();
  const client = await pool.connect();
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (sessionUser.role !== "ADMIN" && sessionUser.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const formData = await request.formData();
    const rawPayload = formData.get("payload");
    if (typeof rawPayload !== "string") {
      return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
    }
    const payload = JSON.parse(rawPayload) as NonPoPayload;
    const code = payload.code?.trim();
    const name = payload.name?.trim();
    if (!code || !name || !payload.notaDinasNumber?.trim()) {
      return NextResponse.json({ error: "Kode, nama, dan nomor Nota Dinas wajib diisi." }, { status: 400 });
    }

    await client.query("BEGIN");
    const yearRes = await client.query<{ id: number }>(
      `SELECT id FROM budget_years WHERE "isActive" = true ORDER BY year DESC LIMIT 1`
    );
    if (!yearRes.rows[0]) throw new Error("TAHUN_ANGGARAN_TIDAK_AKTIF");
    const budgetYearId = yearRes.rows[0].id;

    let jobId = payload.jobId;
    if (mode === "create") {
      const result = await client.query<{ id: number }>(
        `INSERT INTO jobs ("budgetYearId", "createdById", code, name, "jobType", status, "targetAmount", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, 'NON_PO', $5, $6, NOW(), NOW())
         RETURNING id`,
        [budgetYearId, sessionUser.id, code, name, payload.status ?? "DRAFT", normalizeAmount(payload.notaDinasAmount)]
      );
      jobId = result.rows[0].id;
    } else {
      if (!jobId) throw new Error("JOB_ID_WAJIB");
      await client.query(
        `UPDATE jobs SET code=$1, name=$2, status=$3, "targetAmount"=$4, "updatedAt"=NOW() WHERE id=$5`,
        [code, name, payload.status ?? "DRAFT", normalizeAmount(payload.notaDinasAmount), jobId]
      );
    }

    await client.query(
      `INSERT INTO nota_dinas_documents ("jobId", "docNumber", "docDate", amount, "createdAt")
       VALUES ($1,$2,NOW(),$3,NOW())
       ON CONFLICT ("jobId") DO UPDATE SET "docNumber"=EXCLUDED."docNumber", amount=EXCLUDED.amount`,
      [jobId, payload.notaDinasNumber.trim(), normalizeAmount(payload.notaDinasAmount)]
    );

    if (payload.contractNumber?.trim()) {
      const contractFile = formData.get("contractAttachment");
      const contractPath = await saveAttachment(
        contractFile instanceof File ? contractFile : null,
        code
      );
      await client.query(
        `INSERT INTO contract_documents ("jobId", "docNumber", "docDate", amount, "isFinal", attachment, "createdAt")
         VALUES ($1,$2,NOW(),$3,true,$4,NOW())
         ON CONFLICT ("jobId","docNumber") DO UPDATE
         SET amount=EXCLUDED.amount, attachment=COALESCE(EXCLUDED.attachment, contract_documents.attachment)`,
        [jobId, payload.contractNumber.trim(), normalizeAmount(payload.contractAmount), contractPath]
      );
    }

    if (payload.invoiceNumber?.trim() && payload.contractNumber?.trim()) {
      const contractRes = await client.query<{ id: number }>(
        `SELECT id FROM contract_documents WHERE "jobId"=$1 AND "docNumber"=$2 LIMIT 1`,
        [jobId, payload.contractNumber.trim()]
      );
      if (contractRes.rows[0]) {
        await client.query(
          `INSERT INTO invoice_documents ("contractDocumentId", "docNumber", "docDate", amount, "createdAt")
           VALUES ($1,$2,NOW(),$3,NOW())
           ON CONFLICT ("contractDocumentId","docNumber") DO UPDATE SET amount=EXCLUDED.amount`,
          [contractRes.rows[0].id, payload.invoiceNumber.trim(), normalizeAmount(payload.invoiceAmount)]
        );
      }
    }

    await client.query("COMMIT");
    return NextResponse.json({ success: true, jobId }, { status: mode === "create" ? 201 : 200 });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    console.error("Gagal menyimpan /api/jobs/non-po:", error);
    return NextResponse.json({ error: "Gagal menyimpan pekerjaan Non-PO." }, { status: 500 });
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
