import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "fs"
import { join } from "path"

export const ENQUIRY_STATUSES = ["new", "in_progress", "done"] as const
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number]

export type EnquiryRecord = {
  id: string
  status: EnquiryStatus
  submitted_at: string
  admin_note?: string
  updated_at?: string
  [key: string]: unknown
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isValidEnquiryId(id: string): boolean {
  return UUID_RE.test(id)
}

/**
 * Stored under `private/` so `medusa develop`'s file watcher (which ignores
 * that folder) does not restart the server on every enquiry write.
 * Falls back to legacy `uploads/enquiries` when reading if the new dir is empty.
 */
export function enquiriesDir(): string {
  return join(process.cwd(), "private", "enquiries")
}

export function legacyEnquiriesDir(): string {
  return join(process.cwd(), "uploads", "enquiries")
}

export function enquiryPath(id: string): string {
  return join(enquiriesDir(), `${id}.json`)
}

/** Records written before the status field existed default to "new". */
function withDefaults(raw: Record<string, unknown>): EnquiryRecord {
  return { status: "new", ...raw } as EnquiryRecord
}

function readFromDir(dir: string, id: string): EnquiryRecord | null {
  const path = join(dir, `${id}.json`)
  if (!existsSync(path)) return null
  try {
    return withDefaults(JSON.parse(readFileSync(path, "utf8")))
  } catch {
    return null
  }
}

export function readEnquiry(id: string): EnquiryRecord | null {
  return readFromDir(enquiriesDir(), id) ?? readFromDir(legacyEnquiriesDir(), id)
}

function listFromDir(dir: string): EnquiryRecord[] {
  if (!existsSync(dir)) return []
  const records: EnquiryRecord[] = []
  for (const file of readdirSync(dir)) {
    if (!file.endsWith(".json")) continue
    try {
      records.push(
        withDefaults(JSON.parse(readFileSync(join(dir, file), "utf8")))
      )
    } catch {
      // skip unreadable/corrupt records
    }
  }
  return records
}

export function listEnquiries(): EnquiryRecord[] {
  const byId = new Map<string, EnquiryRecord>()
  // Prefer newer private/ copies over legacy uploads/
  for (const rec of listFromDir(legacyEnquiriesDir())) byId.set(rec.id, rec)
  for (const rec of listFromDir(enquiriesDir())) byId.set(rec.id, rec)
  return [...byId.values()].sort((a, b) =>
    (b.submitted_at ?? "").localeCompare(a.submitted_at ?? "")
  )
}

export function writeEnquiry(record: EnquiryRecord): void {
  const dir = enquiriesDir()
  mkdirSync(dir, { recursive: true })
  writeFileSync(enquiryPath(record.id), JSON.stringify(record, null, 2))
  // Keep a single source of truth: remove legacy copy if present
  const legacy = join(legacyEnquiriesDir(), `${record.id}.json`)
  if (existsSync(legacy)) {
    try {
      unlinkSync(legacy)
    } catch {
      // ignore
    }
  }
}

export function removeEnquiry(id: string): void {
  for (const dir of [enquiriesDir(), legacyEnquiriesDir()]) {
    const path = join(dir, `${id}.json`)
    if (existsSync(path)) unlinkSync(path)
  }
}
