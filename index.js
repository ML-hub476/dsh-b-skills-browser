/**
 * B-dsh Skills Browser — host half.
 *
 * The browser panel asks this route for one merged view of every skill the
 * running Harness can see: its name, description, file path, owning source, and
 * whether the model may load it on its own.
 *
 * Two readers are used on purpose:
 *  - `sessionSkillCatalog` is the Session-addressed view the `/` menu uses. It
 *    resolves the agent preset's own skill layer, which is where local
 *    (~/.dsh/skills) discovery lives in a preset-owned composition.
 *  - `ctx.skills` is the global registry, used when no Session is addressed
 *    (and for the injected body of a bundled skill).
 *
 * Routes:
 *   GET  /skills-browser/list?cwd=…&sessionId=…       every visible skill
 *   GET  /skills-browser/detail?name=…&path=…          one skill's instructions
 *   GET  /skills-browser/source?name=…                 the raw SKILL.md for editing
 *   POST /skills-browser/save                          write an edited SKILL.md
 *   POST /skills-browser/reveal                        show one skill's file
 *
 * Every response is JSON. The custom request header keeps ordinary web pages
 * (which cannot set one without a CORS preflight) from reading this data.
 */
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, realpathSync, statSync } from 'node:fs'
import { chmod, mkdir, readFile, readdir, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, normalize, relative, sep } from 'node:path'

const ROUTE_PREFIX = '/skills-browser'
const REQUEST_HEADER = 'x-dsh-skills-browser'
const MAX_REQUEST_BYTES = 2 * 1024 * 1024
/** A single skill body larger than this is cut off before it reaches the browser. */
const MAX_BODY_CHARS = 512 * 1024
/** The largest SKILL.md the in-app editor will read or write. */
const MAX_SOURCE_CHARS = 1024 * 1024
const NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Which shelf of the panel a provider's source label belongs on. */
const GROUP_BY_SOURCE = {
  'user-dsh': 'personal',
  'user-agents': 'personal',
  custom: 'personal',
  'project-dsh': 'project',
  'project-agents': 'project',
  bundled: 'bundled',
  runtime: 'plugin',
}

/** A failure with an HTTP status the browser can act on. */
class RouteError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'RouteError'
    this.status = status
  }
}

/**
 * Register the route on the Web server that already serves the GUI.
 * @param ctx - the host plugin context.
 */
export function apply(ctx) {
  // A linked plugin can change without the development bundle watcher. Publish
  // the current client artifact on activation so an open page swaps in the
  // latest panel instead of keeping the graph's first read of the file.
  const modules = ctx.get('clientModules')
  if (modules !== undefined && typeof modules.rebuilt === 'function') {
    try {
      modules.rebuilt('@ml-hub476/b-dsh-skills-browser')
    } catch {
      /* the Web composition may not serve this package yet */
    }
  }
  ctx.inject(['webServer'], (scope) => {
    const server = scope.get('webServer')
    if (server === undefined) return
    scope.effect(
      () => server.register({ kind: 'prefix', path: ROUTE_PREFIX, handler: (request, response) => handle(ctx, request, response) }),
      'b-dsh-skills-browser: endpoints',
    )
  })
}

/**
 * Dispatch one request below `/skills-browser`.
 * @param ctx - host context used to reach the skill services.
 * @param request - the incoming HTTP request.
 * @param response - the response to fill.
 */
async function handle(ctx, request, response) {
  if (request.headers[REQUEST_HEADER] !== '1') {
    return sendJson(response, 403, { error: 'This endpoint only answers the Skills browser.' })
  }
  const url = new URL(request.url ?? '/', 'http://127.0.0.1')
  const route = url.pathname.slice(ROUTE_PREFIX.length) || '/'
  const method = request.method ?? 'GET'
  try {
    if (method === 'GET' && route === '/list') {
      const cwd = readCwd(url.searchParams.get('cwd'))
      const sessionId = readSessionId(url.searchParams.get('sessionId'))
      return sendJson(response, 200, await inventory(ctx, cwd, sessionId))
    }
    if (method === 'GET' && route === '/detail') {
      const name = url.searchParams.get('name') ?? ''
      const path = url.searchParams.get('path') ?? ''
      const cwd = readCwd(url.searchParams.get('cwd'))
      const sessionId = readSessionId(url.searchParams.get('sessionId'))
      return sendJson(response, 200, await detail(ctx, name, path, cwd, sessionId))
    }
    if (method === 'GET' && route === '/source') {
      const name = url.searchParams.get('name') ?? ''
      const path = url.searchParams.get('path') ?? ''
      const cwd = readCwd(url.searchParams.get('cwd'))
      const sessionId = readSessionId(url.searchParams.get('sessionId'))
      return sendJson(response, 200, await sourceOf(ctx, name, path, cwd, sessionId))
    }
    if (method === 'POST' && route === '/save') {
      const body = await readJsonBody(request)
      const name = typeof body?.name === 'string' ? body.name : ''
      const path = typeof body?.path === 'string' ? body.path : ''
      const content = typeof body?.content === 'string' ? body.content : ''
      const etag = typeof body?.etag === 'string' ? body.etag : ''
      const cwd = readCwd(body?.cwd)
      const sessionId = readSessionId(body?.sessionId)
      return sendJson(response, 200, await saveSource(ctx, name, path, content, etag, cwd, sessionId))
    }
    if (method === 'POST' && route === '/reveal') {
      const body = await readJsonBody(request)
      const name = typeof body?.name === 'string' ? body.name : ''
      const path = typeof body?.path === 'string' ? body.path : ''
      const cwd = readCwd(body?.cwd)
      const sessionId = readSessionId(body?.sessionId)
      return sendJson(response, 200, await reveal(ctx, name, path, cwd, sessionId))
    }
    return sendJson(response, 404, { error: `Unknown path ${method} ${route}` })
  } catch (error) {
    const status = error instanceof RouteError ? error.status : 400
    return sendJson(response, status, { error: messageOf(error) })
  }
}

/**
 * Build the complete catalog view for one Session.
 * @param ctx - host context.
 * @param cwd - the current Session workspace, when known.
 * @param sessionId - the addressed Session, when known.
 * @returns the wire payload the panel renders.
 */
async function inventory(ctx, cwd, sessionId) {
  const addressed = await effectiveSession(ctx, sessionId)
  if (addressed !== undefined) {
    const effectiveCwd = cwd ?? addressed.cwd
    // The Session catalog is the authoritative membership, but a provider that
    // keeps its files behind a resource folder (the bundled Office skills) has
    // no `path` on its summary. Fill those gaps from the global registry.
    const known = await skillIndex(ctx, effectiveCwd, addressed.sessionId)
    const skills = await Promise.all(
      addressed.skills.map((entry) => {
        const shaped = addressedSkill(entry, effectiveCwd)
        const extra = known.get(shaped.name)
        if (extra !== undefined) {
          if (shaped.path === null) shaped.path = skillFile(extra) ?? null
          shaped.source = shaped.source ?? extra.source
          shaped.provider = shaped.provider ?? extra.provider
          shaped.directory =
            shaped.directory ??
            (extra.resourceBase?.kind === 'directory' ? extra.resourceBase.path : null)
          if (shaped.group === 'other') shaped.group = groupOfPath(shaped.path, effectiveCwd)
          if (shaped.group === 'other') shaped.group = GROUP_BY_SOURCE[extra.source] ?? 'other'
        }
        return enrich(shaped)
      }),
    )
    const merged = await mergePresetSkills(ctx, effectiveCwd, skills)
    merged.sort((left, right) => left.name.localeCompare(right.name))
    return {
      available: true,
      via: 'session',
      sessionId: addressed.sessionId,
      complete: true,
      cwd: effectiveCwd ?? null,
      skills: merged,
      roots: rootsFor(effectiveCwd, merged),
    }
  }
  const { registry, scope } = resolveRegistry(ctx, sessionId)
  if (registry === undefined) {
    return { available: false, reason: 'no-skill-registry', skills: [], roots: [], cwd: cwd ?? null }
  }
  const observed = await readCatalog(registry, cwd, scope)
  const skills = await Promise.all(
    observed.skills.map((summary) =>
      enrich({
        name: summary.name,
        description: summary.description,
        whenToUse: summary.whenToUse ?? null,
        path: skillFile(summary) ?? null,
        directory: summary.resourceBase?.kind === 'directory' ? summary.resourceBase.path : null,
        source: summary.source,
        provider: summary.provider,
        group: GROUP_BY_SOURCE[summary.source] ?? 'other',
        modelInvocable: summary.invocation?.modelInvocable !== false,
        userInvocable: summary.invocation?.userInvocable !== false,
        availableHere: true,
        preset: null,
      }),
    ),
  )
  const merged = await mergePresetSkills(ctx, cwd, skills)
  merged.sort((left, right) => left.name.localeCompare(right.name))
  return {
    available: true,
    via: 'registry',
    complete: observed.complete !== false,
    cwd: cwd ?? null,
    skills: merged,
    roots: rootsFor(cwd, merged),
  }
}

/**
 * Load one skill exactly as the model would receive it, falling back to the
 * file the panel already knows about when the Session's registry is not
 * addressable from this process.
 * @param ctx - host context.
 * @param name - exact kebab-case skill name.
 * @param path - the file path the panel read from the catalog.
 * @param cwd - the current Session workspace, when known.
 * @param sessionId - the addressed Session, when known.
 * @returns the skill body and its metadata.
 */
async function detail(ctx, name, path, cwd, sessionId) {
  if (!NAME_PATTERN.test(name)) throw new RouteError(400, 'invalid skill name')
  const addressed = await effectiveSession(ctx, sessionId)
  const effectiveCwd = cwd ?? addressed?.cwd
  const { registry, scope } = resolveRegistry(ctx, addressed?.sessionId ?? sessionId)
  if (registry !== undefined && typeof registry.get === 'function') {
    const options = { ...(effectiveCwd === undefined ? {} : { cwd: effectiveCwd }), ...(scope === undefined ? {} : { scope }) }
    try {
      const definition = await registry.get(name, options)
      if (definition !== undefined) {
        let content = String(definition.content ?? '')
        const truncated = content.length > MAX_BODY_CHARS
        if (truncated) content = content.slice(0, MAX_BODY_CHARS)
        const file = typeof definition.path === 'string' && definition.path.length > 0 ? definition.path : path || undefined
        return {
          name: definition.name,
          description: definition.description,
          whenToUse: definition.whenToUse ?? null,
          path: file ?? null,
          displayPath: file === undefined ? null : tildePath(file),
          directory: definition.resourceBase?.kind === 'directory' ? definition.resourceBase.path : null,
          source: definition.source,
          provider: definition.provider,
          modelInvocable: definition.invocation?.modelInvocable !== false,
          userInvocable: definition.invocation?.userInvocable !== false,
          content,
          truncated,
          contentSource: 'registry',
        }
      }
    } catch {
      /* fall through to the file the catalog named */
    }
  }
  const resolved = resolveAllowedFile(path, effectiveCwd)
  if (resolved === undefined) throw new RouteError(404, `skill "${name}" is not readable`)
  const raw = await readFile(resolved, 'utf8')
  let content = stripFrontmatter(raw)
  const truncated = content.length > MAX_BODY_CHARS
  if (truncated) content = content.slice(0, MAX_BODY_CHARS)
  return {
    name,
    description: '',
    whenToUse: null,
    path: resolved,
    displayPath: tildePath(resolved),
    directory: dirname(resolved),
    source: null,
    provider: null,
    modelInvocable: true,
    userInvocable: true,
    content,
    truncated,
    contentSource: 'file',
  }
}

/**
 * Read the raw SKILL.md behind one skill so the panel can edit it.
 * @param ctx - host context.
 * @param name - exact skill name.
 * @param path - the file path the panel already knows.
 * @param cwd - the current Session workspace, when known.
 * @param sessionId - the addressed Session, when known.
 * @returns the raw file, its revision, and whether it is writable.
 */
async function sourceOf(ctx, name, path, cwd, sessionId) {
  const resolved = await resolveEditableSkill(ctx, name, path, cwd, sessionId)
  if (!resolved.editable) throw new RouteError(403, 'this skill ships inside the app and is read-only')
  const raw = await readFile(resolved.real, 'utf8')
  if (raw.length > MAX_SOURCE_CHARS) throw new RouteError(413, 'the skill file is too large to edit here')
  return {
    name,
    path: resolved.real,
    displayPath: tildePath(resolved.real),
    content: raw,
    etag: etagOf(raw),
    editable: true,
  }
}

/**
 * Write one edited SKILL.md atomically, after proving the name, the file
 * identity, and the revision the editor started from.
 * @param ctx - host context.
 * @param name - exact skill name.
 * @param path - the file path the panel already knows.
 * @param content - the complete new file.
 * @param etag - the revision the editor loaded.
 * @param cwd - the current Session workspace, when known.
 * @param sessionId - the addressed Session, when known.
 * @returns the saved file's metadata for the card to update in place.
 */
async function saveSource(ctx, name, path, content, etag, cwd, sessionId) {
  if (content.length === 0) throw new RouteError(400, 'the file is empty')
  if (content.length > MAX_SOURCE_CHARS) throw new RouteError(413, 'the skill file is too large to edit here')
  if (etag.length === 0) throw new RouteError(400, 'missing file revision; reload the editor')
  const resolved = await resolveEditableSkill(ctx, name, path, cwd, sessionId)
  if (!resolved.editable) throw new RouteError(403, 'this skill ships inside the app and is read-only')
  const raw = await readFile(resolved.real, 'utf8')
  if (etagOf(raw) !== etag) throw new RouteError(409, 'the file changed on disk; reload before saving')
  const parsed = parseFrontmatter(content)
  if (parsed.name !== name) throw new RouteError(400, `the frontmatter name must stay "${name}"`)
  await backupSkillFile(name, raw)
  const info = await stat(resolved.real)
  const mode = info.mode & 0o777
  const temporary = `${resolved.real}.tmp-${process.pid}-${Date.now()}`
  try {
    await writeFile(temporary, content, { encoding: 'utf8', mode })
    await chmod(temporary, mode)
    await rename(temporary, resolved.real)
  } catch (error) {
    try {
      await unlink(temporary)
    } catch {
      /* the temporary file was never created */
    }
    throw new RouteError(500, `could not write the skill file: ${messageOf(error)}`)
  }
  const after = await stat(resolved.real)
  return {
    ok: true,
    name,
    path: resolved.real,
    displayPath: tildePath(resolved.real),
    description: parsed.description,
    whenToUse: parsed.whenToUse ?? null,
    body: parsed.body,
    bytes: after.size,
    modifiedAt: after.mtime.toISOString(),
    etag: etagOf(content),
  }
}

/**
 * Find the skill by the same catalog the page shows and prove the submitted
 * file is the file that catalog names.
 * @returns the skill row, its real path, and whether it is writable.
 */
async function resolveEditableSkill(ctx, name, path, cwd, sessionId) {
  if (!NAME_PATTERN.test(name)) throw new RouteError(400, 'invalid skill name')
  const view = await inventory(ctx, cwd, sessionId)
  if (view.available !== true) throw new RouteError(503, 'the skill registry is not available')
  const skill = view.skills.find((row) => row.name === name)
  if (skill === undefined) throw new RouteError(404, `skill "${name}" is not installed`)
  if (typeof skill.path !== 'string' || skill.path.length === 0) throw new RouteError(400, `skill "${name}" has no file on disk`)
  const real = realpathOf(skill.path)
  if (real === undefined) throw new RouteError(404, `the file for "${name}" is missing`)
  if (typeof path === 'string' && path.length > 0) {
    const submitted = realpathOf(path)
    if (submitted === undefined || submitted !== real) throw new RouteError(409, 'the skill file moved; refresh the list')
  }
  return { skill, real, editable: skill.editable === true && isEditablePath(real) }
}

/**
 * Parse the frontmatter fields the editor must protect and return the body.
 * @param text - the complete SKILL.md.
 * @returns name, description, optional whenToUse, and the body after the block.
 */
function parseFrontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text)
  if (match === null) throw new RouteError(400, 'the file must start with a --- frontmatter block')
  const values = {}
  const lines = match[1].split(/\r?\n/)
  for (let index = 0; index < lines.length; index += 1) {
    const pair = /^([A-Za-z0-9_-]+):[ \t]*(.*)$/.exec(lines[index])
    if (pair === null) continue
    const key = pair[1]
    let value = pair[2]
    if (/^[|>][+-]?$/.test(value)) {
      const parts = []
      index += 1
      while (index < lines.length && (lines[index].startsWith(' ') || lines[index].startsWith('\t') || lines[index].trim().length === 0)) {
        parts.push(lines[index].replace(/^[ \t]/, ''))
        index += 1
      }
      index -= 1
      value = parts.join('\n').trim()
    } else {
      value = unquoteYaml(value)
    }
    values[key] = value
  }
  const name = String(values.name ?? '').trim()
  if (!NAME_PATTERN.test(name)) throw new RouteError(400, 'the frontmatter name must be kebab-case')
  const description = String(values.description ?? '').trim()
  if (description.length === 0) throw new RouteError(400, 'the frontmatter needs a non-empty description')
  for (const key of ['disable-model-invocation', 'user-invocable']) {
    if (values[key] === undefined) continue
    const normalized = String(values[key]).trim().toLowerCase()
    if (!['true', 'false', 'yes', 'no', 'on', 'off', '1', '0'].includes(normalized)) {
      throw new RouteError(400, `${key} must be true or false`)
    }
  }
  const whenToUse = typeof values.whenToUse === 'string' && values.whenToUse.trim().length > 0 ? values.whenToUse.trim() : undefined
  return { name, description, whenToUse, body: text.slice(match[0].length) }
}

/** @returns a one-line YAML scalar with optional quotes and comments removed. */
function unquoteYaml(value) {
  const trimmed = value.trim()
  if (trimmed.length >= 2 && ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'")))) {
    return trimmed.slice(1, -1)
  }
  return trimmed.replace(/\s+#.*$/, '').trim()
}

/** @returns a stable revision for one file body. */
function etagOf(text) {
  return createHash('sha1').update(text).digest('hex')
}

/**
 * Keep the previous file before a save, outside the skill folders. Rotation
 * keeps the newest 20 files for this skill. A backup failure never blocks the
 * edit itself.
 * @param name - skill name.
 * @param raw - the file as it was before the save.
 */
async function backupSkillFile(name, raw) {
  try {
    const folder = join(dshHome(), 'skills-browser', 'backups')
    await mkdir(folder, { recursive: true })
    const stamp = new Date().toISOString().replace(/[:.]/g, '-')
    await writeFile(join(folder, `${name}-${stamp}.md`), raw, { encoding: 'utf8', mode: 0o600 })
    const entries = (await readdir(folder)).filter((entry) => entry.startsWith(`${name}-`) && entry.endsWith('.md')).sort()
    for (const old of entries.slice(0, Math.max(0, entries.length - 20))) {
      try {
        await unlink(join(folder, old))
      } catch {
        /* a file removed by someone else is already gone */
      }
    }
  } catch {
    /* the edit still proceeds without a backup */
  }
}

/** @returns whether this file can be written from the panel. */
function isEditablePath(path) {
  if (typeof path !== 'string' || path.length === 0) return false
  const real = realpathOf(path)
  if (real === undefined) return false
  try {
    if (!statSync(real).isFile()) return false
  } catch {
    return false
  }
  if (typeof process.resourcesPath === 'string' && process.resourcesPath.length > 0 && isUnder(process.resourcesPath, real)) return false
  return true
}

/**
 * Ask the operating system to show one skill's file.
 * @param ctx - host context.
 * @param name - exact skill name from the panel.
 * @param path - the file path the panel read from the catalog.
 * @param cwd - the current Session workspace, when known.
 * @param sessionId - the addressed Session, when known.
 * @returns the revealed path.
 */
async function reveal(ctx, name, path, cwd, sessionId) {
  const addressed = await effectiveSession(ctx, sessionId)
  const effectiveCwd = cwd ?? addressed?.cwd
  let target = resolveAllowedFile(path, effectiveCwd)
  if (target === undefined && NAME_PATTERN.test(name)) {
    target = await findSkillPath(ctx, name, effectiveCwd, addressed?.sessionId ?? sessionId)
  }
  if (target === undefined) throw new RouteError(404, `skill "${name}" has no file on disk`)
  const command = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open'
  const args = process.platform === 'darwin' ? ['-R', target] : process.platform === 'win32' ? ['/select,', target] : [dirname(target)]
  await new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'ignore', windowsHide: true })
    const timer = setTimeout(() => {
      child.kill()
      reject(new RouteError(504, 'the file browser did not start in time'))
    }, 5000)
    child.once('error', (error) => {
      clearTimeout(timer)
      reject(new RouteError(500, `could not open the file browser: ${messageOf(error)}`))
    })
    child.once('exit', (code) => {
      clearTimeout(timer)
      if (code === 0) resolve()
      else reject(new RouteError(500, `the file browser exited with code ${code}`))
    })
  })
  return { ok: true, path: target, displayPath: tildePath(target) }
}

/**
 * Normalize one Session-catalog entry into the panel's shape before it is
 * enriched with file facts.
 * @param skill - one `{ name, path, description, whenToUse, modelInvocable }` row.
 * @param cwd - the current Session workspace, when known.
 * @returns the shaped row.
 */
function addressedSkill(skill, cwd) {
  const path = typeof skill.path === 'string' && skill.path.length > 0 ? skill.path : null
  return {
    name: skill.name,
    description: skill.description,
    whenToUse: skill.whenToUse ?? null,
    path,
    directory: path === null ? null : dirname(path),
    source: null,
    provider: null,
    group: groupOfPath(path, cwd),
    modelInvocable: skill.modelInvocable !== false,
    userInvocable: true,
    availableHere: true,
    preset: null,
  }
}

/**
 * Add display paths and file facts to one skill.
 * @param skill - the shaped row.
 * @returns the row with display fields filled in.
 */
async function enrich(skill) {
  const facts = skill.path === null ? {} : await statSafe(skill.path)
  return {
    ...skill,
    displayPath: skill.path === null ? null : tildePath(skill.path),
    bytes: facts.bytes ?? null,
    modifiedAt: facts.modifiedAt ?? null,
    editable: isEditablePath(skill.path),
  }
}

/**
 * Ask the Session-addressed catalog, which resolves the agent preset's own
 * skill layer. Returns undefined when this deployment has no such service or
 * the Session cannot be inspected, so the caller can fall back to the global
 * registry.
 * @param ctx - host context.
 * @param sessionId - the addressed Session.
 * @returns the catalog rows, or undefined.
 */
async function sessionCatalog(ctx, sessionId) {
  const catalog = ctx.get('sessionSkillCatalog')
  if (catalog === undefined || typeof catalog.list !== 'function') return undefined
  try {
    const value = await catalog.list({ sessionId }, undefined)
    return Array.isArray(value?.skills) ? value.skills : undefined
  } catch {
    return undefined
  }
}

/**
 * Resolve the Session whose catalog should be shown.
 *
 * The browser normally names the open Session, but it can be absent or use the
 * short uuid while the Host addresses Sessions by `session-<uuid>`. Try the
 * given id in both forms, then the most recently active Session, so a global
 * panel still shows the catalog of the chat the person is looking at.
 * @param ctx - host context.
 * @param sessionId - the id the browser supplied, when it did.
 * @returns the resolved Session, its catalog rows, and its cwd when known.
 */
async function effectiveSession(ctx, sessionId) {
  for (const candidate of candidateSessionIds(sessionId)) {
    const skills = await sessionCatalog(ctx, candidate)
    if (skills !== undefined) return { sessionId: candidate, skills, cwd: undefined }
  }
  const newest = await newestSession(ctx)
  if (newest !== undefined) {
    const skills = await sessionCatalog(ctx, newest.sessionId)
    if (skills !== undefined) return { sessionId: newest.sessionId, skills, cwd: newest.cwd }
  }
  return undefined
}

/** @returns the supplied id plus its prefixed or unprefixed counterpart. */
function candidateSessionIds(sessionId) {
  if (typeof sessionId !== 'string' || sessionId.length === 0) return []
  if (sessionId.startsWith('session-')) return [sessionId, sessionId.slice('session-'.length)]
  return [sessionId, `session-${sessionId}`]
}

/**
 * Read the most recently active ordinary Session from the Host.
 * @param ctx - host context.
 * @returns its id and cwd, when the Session list is available.
 */
async function newestSession(ctx) {
  const controller = ctx.get('sessionController')
  if (controller === undefined || typeof controller.list !== 'function') return undefined
  try {
    const value = await controller.list({}, undefined)
    const items = Array.isArray(value?.items) ? value.items : []
    const newest = items.find((item) => item.blank !== true) ?? items[0]
    if (typeof newest?.sessionId !== 'string') return undefined
    return { sessionId: newest.sessionId, cwd: typeof newest.cwd === 'string' ? newest.cwd : undefined }
  } catch {
    return undefined
  }
}

/**
 * Index every registry skill visible to one Session by name: the Session's own
 * preset layer first (personal, project, and runtime skills), then the global
 * layer for providers that live above presets (the bundled Office skills).
 * @param ctx - host context.
 * @param cwd - the current Session workspace, when known.
 * @param sessionId - the Session whose layers should be read.
 * @returns name to summary.
 */
async function skillIndex(ctx, cwd, sessionId) {
  const index = new Map()
  const { registry, scope } = resolveRegistry(ctx, sessionId)
  if (registry !== undefined) {
    try {
      const observed = await readCatalog(registry, cwd, scope)
      for (const summary of observed.skills) index.set(summary.name, summary)
    } catch {
      /* the global pass below still fills what it can */
    }
  }
  for (const [name, summary] of await globalSkillIndex(ctx, cwd)) {
    if (!index.has(name)) index.set(name, summary)
  }
  return index
}

/**
 * Add skills that belong to other agent presets, so the page stays a full
 * inventory instead of shrinking when a chat uses another preset. The current
 * chat's catalog wins a duplicate name; preset-only rows are marked
 * `availableHere: false`.
 * @param ctx - host context.
 * @param cwd - the current Session workspace, when known.
 * @param baseSkills - the current chat's skills.
 * @returns the base skills plus preset-only extras.
 */
async function mergePresetSkills(ctx, cwd, baseSkills) {
  const known = new Set(baseSkills.map((skill) => skill.name))
  let extras
  try {
    extras = await collectPresetSkills(ctx, cwd, known)
  } catch {
    extras = []
  }
  return extras.length === 0 ? baseSkills : [...baseSkills, ...extras]
}

/**
 * Read every declared agent preset's skill layer, releasing each lease before
 * moving on. Presets that are broken or cannot be mounted contribute nothing.
 * @param ctx - host context.
 * @param cwd - the current Session workspace, when known.
 * @param known - names already provided by the current chat.
 * @returns preset-only skills, one row per name.
 */
async function collectPresetSkills(ctx, cwd, known) {
  const presets = ctx.get('agentPresets')
  const registry = ctx.get('skills')
  if (presets === undefined || registry === undefined) return []
  if (typeof presets.list !== 'function' || typeof presets.acquireScope !== 'function') return []
  let definitions
  try {
    definitions = await presets.list()
  } catch {
    return []
  }
  const rows = new Map()
  for (const preset of definitions) {
    if (preset === null || typeof preset !== 'object' || preset.broken !== undefined) continue
    if (typeof preset.id !== 'string' || preset.id.length === 0) continue
    let lease
    try {
      lease = await presets.acquireScope(preset.id)
      const observed = await readCatalog(registry, cwd, lease.key)
      for (const summary of observed.skills) {
        if (known.has(summary.name) || rows.has(summary.name)) continue
        const path = skillFile(summary) ?? null
        rows.set(
          summary.name,
          await enrich({
            name: summary.name,
            description: summary.description,
            whenToUse: summary.whenToUse ?? null,
            path,
            directory: summary.resourceBase?.kind === 'directory' ? summary.resourceBase.path : null,
            source: summary.source,
            provider: summary.provider,
            group: presetGroupOf(preset, path, cwd),
            modelInvocable: summary.invocation?.modelInvocable !== false,
            userInvocable: summary.invocation?.userInvocable !== false,
            availableHere: false,
            preset: { id: preset.id, name: typeof preset.name === 'string' ? preset.name : preset.id },
          }),
        )
      }
    } catch {
      /* a broken or inaccessible preset contributes nothing */
    } finally {
      if (lease !== undefined) {
        try {
          await lease[Symbol.asyncDispose]()
        } catch {
          /* the lease was already released */
        }
      }
    }
  }
  return [...rows.values()]
}

/**
 * Pick the shelf for a preset-only skill.
 * @param preset - the preset that contributed it.
 * @param path - its file, when it has one.
 * @param cwd - the current Session workspace, when known.
 * @returns the panel's group id.
 */
function presetGroupOf(preset, path, cwd) {
  const byPath = groupOfPath(path, cwd)
  if (byPath !== 'other') return byPath
  const label = `${preset.id} ${typeof preset.name === 'string' ? preset.name : ''}`.toLowerCase()
  return label.includes('cordis') || label.includes('creator') ? 'creator' : 'other'
}

/**
 * Index the global registry by skill name. Used to fill the file path a
 * resource-based provider omits from its Session catalog row.
 * @param ctx - host context.
 * @param cwd - the current Session workspace, when known.
 * @returns name to summary.
 */
async function globalSkillIndex(ctx, cwd) {
  const registry = ctx.get('skills')
  if (registry === undefined) return new Map()
  try {
    const observed = await readCatalog(registry, cwd, undefined)
    return new Map(observed.skills.map((summary) => [summary.name, summary]))
  } catch {
    return new Map()
  }
}

/**
 * Pick the skill registry the addressed Session reads from.
 *
 * Local discovery lives in each agent preset's layer, not the global layer, so
 * a panel that reads only `ctx.skills` would miss personal skills. The Session's
 * live agent names the preset service to read and the scope that selects its
 * layer; without one, the global registry is the honest fallback.
 * @param ctx - host context.
 * @param sessionId - the Session whose catalog should be shown, when known.
 * @returns the registry and the viewing scope, when there is one.
 */
function resolveRegistry(ctx, sessionId) {
  const fallback = ctx.get('skills')
  if (fallback === undefined) return { registry: undefined, scope: undefined }
  if (sessionId === undefined) return { registry: fallback, scope: undefined }
  const agents = ctx.get('agents')
  const presets = ctx.get('agentPresets')
  const live = typeof agents?.get === 'function' ? agents.get(sessionId) : undefined
  if (live === undefined) return { registry: fallback, scope: undefined }
  try {
    const scoped = typeof presets?.serviceFor === 'function' ? presets.serviceFor(live, 'skills') : undefined
    if (scoped !== undefined) return { registry: scoped, scope: live }
  } catch {
    /* the preset may not expose skills; the global registry still reads the scope layer */
  }
  return { registry: fallback, scope: live }
}

/**
 * Read the merged catalog, tolerating an older registry that has no snapshot().
 * @param registry - the skill registry to read.
 * @param cwd - the current Session workspace, when known.
 * @param scope - the Session's viewing scope, when known.
 * @returns summaries plus whether discovery completed.
 */
async function readCatalog(registry, cwd, scope) {
  const options = { ...(cwd === undefined ? {} : { cwd }), ...(scope === undefined ? {} : { scope }) }
  if (typeof registry.snapshot === 'function') {
    const observed = await registry.snapshot(options)
    return { skills: Array.isArray(observed.skills) ? observed.skills : [], complete: observed.complete !== false }
  }
  if (typeof registry.list === 'function') {
    return { skills: await registry.list(options), complete: true }
  }
  throw new RouteError(503, 'the skill registry exposes neither snapshot() nor list()')
}

/**
 * Find one skill's file through the Session catalog, then the registry.
 * @returns the readable file path, when found.
 */
async function findSkillPath(ctx, name, cwd, sessionId) {
  const addressed = await effectiveSession(ctx, sessionId)
  const match = addressed?.skills.find((skill) => skill.name === name)
  if (match !== undefined) {
    const target = resolveAllowedFile(match.path, cwd)
    if (target !== undefined) return target
  }
  const { registry, scope } = resolveRegistry(ctx, addressed?.sessionId ?? sessionId)
  if (registry === undefined) return undefined
  const observed = await readCatalog(registry, cwd, scope)
  const summary = observed.skills.find((skill) => skill.name === name)
  if (summary === undefined) return undefined
  return resolveAllowedFile(skillFile(summary), cwd)
}

/**
 * Resolve the exact file behind one registry summary.
 * @param skill - a summary or definition from the registry.
 * @returns the file (or bundle folder) path, when the provider has one.
 */
function skillFile(skill) {
  if (typeof skill.path === 'string' && skill.path.length > 0) return skill.path
  const base = skill.resourceBase
  if (base === undefined || base.kind !== 'directory') return undefined
  const bundled = join(base.path, 'SKILL.md')
  if (existsSync(bundled)) return bundled
  const flat = join(base.path, `${skill.name}.md`)
  if (existsSync(flat)) return flat
  return base.path
}

/**
 * Classify one file into the panel's shelf.
 * @param path - the skill file, when known.
 * @param cwd - the current Session workspace, when known.
 * @returns `personal`, `project`, `bundled`, or `other`.
 */
function groupOfPath(path, cwd) {
  if (path === null || path === undefined) return 'other'
  const resolved = realpathOf(path) ?? path
  for (const root of shelfRoots(cwd)) {
    if (isUnder(root.path, resolved)) return root.group
  }
  if (typeof process.resourcesPath === 'string' && process.resourcesPath.length > 0 && isUnder(process.resourcesPath, resolved)) {
    if (resolved.includes(`${sep}dsh-agent-preset${sep}skills${sep}`)) return 'creator'
    return 'bundled'
  }
  return 'other'
}

/**
 * Describe the folders skills are read from for this workspace.
 * @param cwd - the current Session workspace, when known.
 * @param skills - the enriched skills being returned.
 * @returns one row per standard root, with how many skills live below it.
 */
function rootsFor(cwd, skills) {
  const roots = shelfRoots(cwd)
  for (const skill of skills) {
    if (skill.group !== 'bundled' && skill.group !== 'creator') continue
    if (typeof skill.path !== 'string' || skill.path.length === 0) continue
    const folder = bundledFolderOf(skill.path)
    if (folder !== undefined && !roots.some((root) => root.path === folder)) {
      roots.push({ group: skill.group, source: 'bundled', path: folder })
    }
  }
  return roots.map((root) => ({
    group: root.group,
    source: root.source,
    path: root.path,
    displayPath: tildePath(root.path),
    exists: existsSync(root.path),
    skillCount: skills.filter(
      (skill) => typeof skill.path === 'string' && skill.path.length > 0 && isUnder(root.path, realpathOf(skill.path) ?? skill.path),
    ).length,
  }))
}

/**
 * The standard roots, in display order.
 * @param cwd - the current Session workspace, when known.
 * @returns roots with their shelf and provider label.
 */
function shelfRoots(cwd) {
  const roots = [
    { group: 'personal', source: 'user-dsh', path: join(dshHome(), 'skills') },
    { group: 'personal', source: 'user-agents', path: join(agentsHome(), 'skills') },
  ]
  if (cwd !== undefined) {
    roots.push(
      { group: 'project', source: 'project-dsh', path: join(cwd, '.dsh', 'skills') },
      { group: 'project', source: 'project-agents', path: join(cwd, '.agents', 'skills') },
    )
  }
  const bundled = bundledRoot()
  if (bundled !== undefined) roots.push({ group: 'bundled', source: 'bundled', path: bundled })
  return roots
}

/** @returns the folder a bundled skill lives in, one level above its bundle. */
function bundledFolderOf(path) {
  return basename(path) === 'SKILL.md' ? dirname(dirname(path)) : dirname(path)
}

/** @returns the DSH home folder used by the filesystem provider. */
function dshHome() {
  return process.env.DSH_HOME || join(homedir(), '.dsh')
}

/** @returns the shared agents home folder used by the filesystem provider. */
function agentsHome() {
  return process.env.DSH_AGENTS_HOME || join(homedir(), '.agents')
}

/** @returns the bundled skill root for this installation, when it has one. */
function bundledRoot() {
  if (typeof process.env.DSH_BUNDLED_SKILL_DIR === 'string' && process.env.DSH_BUNDLED_SKILL_DIR.length > 0) {
    return process.env.DSH_BUNDLED_SKILL_DIR
  }
  if (typeof process.resourcesPath === 'string' && process.resourcesPath.length > 0) {
    return join(process.resourcesPath, 'runtime', 'office-skills')
  }
  return undefined
}

/**
 * Resolve a candidate path and prove it sits under a known skill root.
 * @param path - the candidate from the panel.
 * @param cwd - the current Session workspace, when known.
 * @returns the real file path, or undefined when it is outside every root.
 */
function resolveAllowedFile(path, cwd) {
  if (typeof path !== 'string' || path.length === 0 || path.length > 4096) return undefined
  if (!isAbsolute(path)) return undefined
  const resolved = realpathOf(path)
  if (resolved === undefined) return undefined
  for (const root of shelfRoots(cwd)) {
    const realRoot = realpathOf(root.path) ?? root.path
    if (isUnder(realRoot, resolved)) return resolved
  }
  if (typeof process.resourcesPath === 'string' && process.resourcesPath.length > 0) {
    const realRoot = realpathOf(process.resourcesPath) ?? process.resourcesPath
    if (isUnder(realRoot, resolved)) return resolved
  }
  return undefined
}

/** @returns the real path when the file exists, otherwise undefined. */
function realpathOf(path) {
  try {
    return realpathSync(path)
  } catch {
    return undefined
  }
}

/** @returns whether `path` is `root` or sits below it. */
function isUnder(root, path) {
  const child = relative(root, path)
  return child.length === 0 || (child !== '..' && !child.startsWith(`..${sep}`) && !isAbsolute(child))
}

/** @returns the path with the home folder written as `~`. */
function tildePath(path) {
  const home = homedir()
  if (path === home) return '~'
  if (path.startsWith(`${home}${sep}`)) return `~${path.slice(home.length)}`
  return path
}

/** @returns the file without its YAML frontmatter. */
function stripFrontmatter(text) {
  const match = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/.exec(text)
  return match === null ? text : text.slice(match[0].length)
}

/** @returns only an absolute, normalized cwd; anything else is ignored. */
function readCwd(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length > 4096) return undefined
  if (!isAbsolute(value)) return undefined
  return normalize(value).replace(/[\\/]+$/, '') || sep
}

/** @returns only a string that can be a Session id; anything else is ignored. */
function readSessionId(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length > 256) return undefined
  return value
}

/** @returns file size and modification time, or an empty object when unreadable. */
async function statSafe(path) {
  try {
    const info = await stat(path)
    return { bytes: info.size, modifiedAt: info.mtime.toISOString() }
  } catch {
    return {}
  }
}

/** Read a small JSON request body. */
async function readJsonBody(request) {
  const chunks = []
  let bytes = 0
  for await (const chunk of request) {
    bytes += chunk.length
    if (bytes > MAX_REQUEST_BYTES) throw new RouteError(413, 'request body is too large')
    chunks.push(chunk)
  }
  if (chunks.length === 0) return {}
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new RouteError(400, 'request body is not valid JSON')
  }
}

/** Write one JSON response. */
function sendJson(response, status, value) {
  const body = JSON.stringify(value)
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  response.end(body)
}

/** @returns a readable message for any thrown value. */
function messageOf(error) {
  if (error instanceof Error && error.message.length > 0) return error.message
  return String(error)
}
