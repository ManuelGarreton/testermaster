/**
 * Authorization and handlers for a notes API, written as plain functions over an injected repository.
 * Each handler returns { status, body } the way a route would.
 *
 * Who may do what
 *  - Identity comes from `req.user` (undefined = not logged in). Users have a role: admin | editor | viewer,
 *    and `suspended: true` locks an account out of everything.
 *  - viewer: may read notes they own or that are shared with them; may NOT create, edit or delete.
 *  - editor: viewer rights, plus create notes, and edit/delete notes they OWN. A note shared with an editor
 *    is editable only when the share carries `canEdit: true`.
 *  - admin: may read, edit and delete any note, but cannot change `ownerId`.
 *  - A note someone may not read is reported as 404 (its existence is not revealed); a note they may read
 *    but not modify is reported as 403.
 *  - Soft-deleted notes (deletedAt set) are 404 for everyone, including admins and the owner.
 *  - Clients can only set `title` and `body`; any other field in the payload is ignored.
 */

export type Role = "admin" | "editor" | "viewer"
export interface User { id: string; role: Role; suspended?: boolean }
export interface Share { userId: string; canEdit: boolean }
export interface Note {
  id: string
  ownerId: string
  title: string
  body: string
  shares: Share[]
  deletedAt?: number
}

export interface Repo {
  get(id: string): Note | undefined
  save(note: Note): void
  nextId(): string
}

export interface Req { user?: User; params?: { id?: string }; payload?: Record<string, unknown> }
export interface Res { status: number; body: unknown }

const res = (status: number, body: unknown = null): Res => ({ status, body })

function canRead(user: User, note: Note): boolean {
  if (user.role === "admin") return true
  return note.ownerId === user.id || note.shares.some((s) => s.userId === user.id)
}

function canWrite(user: User, note: Note): boolean {
  if (user.role === "admin") return true
  if (user.role === "viewer") return false
  if (note.ownerId === user.id) return true
  return note.shares.some((s) => s.userId === user.id && s.canEdit)
}

function gate(req: Req): Res | null {
  if (!req.user) return res(401)
  if (req.user.suspended) return res(403)
  return null
}

function load(req: Req, repo: Repo): { note: Note } | Res {
  const note = repo.get(req.params?.id ?? "")
  if (!note || note.deletedAt !== undefined) return res(404)
  if (!canRead(req.user as User, note)) return res(404)
  return { note }
}

export function getNote(req: Req, repo: Repo): Res {
  const denied = gate(req)
  if (denied) return denied
  const found = load(req, repo)
  if ("status" in found) return found
  return res(200, found.note)
}

export function createNote(req: Req, repo: Repo): Res {
  const denied = gate(req)
  if (denied) return denied
  const user = req.user as User
  if (user.role === "viewer") return res(403)
  const title = req.payload?.title
  const body = req.payload?.body
  if (typeof title !== "string" || title.trim() === "") return res(400, { error: "title" })
  const note: Note = {
    id: repo.nextId(),
    ownerId: user.id,
    title: title.trim(),
    body: typeof body === "string" ? body : "",
    shares: [],
  }
  repo.save(note)
  return res(201, note)
}

export function updateNote(req: Req, repo: Repo): Res {
  const denied = gate(req)
  if (denied) return denied
  const found = load(req, repo)
  if ("status" in found) return found
  const { note } = found
  if (!canWrite(req.user as User, note)) return res(403)
  const title = req.payload?.title
  const body = req.payload?.body
  if (title !== undefined && (typeof title !== "string" || title.trim() === "")) return res(400, { error: "title" })
  if (body !== undefined && typeof body !== "string") return res(400, { error: "body" })
  const updated: Note = {
    ...note,
    title: title === undefined ? note.title : (title as string).trim(),
    body: body === undefined ? note.body : (body as string),
  }
  repo.save(updated)
  return res(200, updated)
}

export function deleteNote(req: Req, repo: Repo, now: number): Res {
  const denied = gate(req)
  if (denied) return denied
  const found = load(req, repo)
  if ("status" in found) return found
  const { note } = found
  const user = req.user as User
  const mayDelete = user.role === "admin" || (user.role === "editor" && note.ownerId === user.id)
  if (!mayDelete) return res(403)
  repo.save({ ...note, deletedAt: now })
  return res(204)
}
