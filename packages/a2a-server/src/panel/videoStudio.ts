/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Visual production studio for the Império Video Engine, inside the
 * unified panel. This module does NOT reimplement the engine: it reads
 * and writes the same plain JSON files the engine owns in the workspace
 * (film project, production library with characters/settings/wardrobes/
 * continuity/scene approvals, local model registry and the render job
 * queue), so CLI, MCP, agents and panel all see one production state.
 *
 * Everything is confined to the workspace (same path guard as the IDE
 * view). Rendering is queued as an engine job record — never faked —
 * and only after every scene is approved and the user confirms.
 * Video means real moving video: a still image is reported as a
 * continuity/readiness issue, never as a finished scene.
 */

import { createHash, randomUUID } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { IdeError, resolveIdePath } from './ideWorkspace.js';

const MAX_SCAN_FILES = 300;
const MAX_JSON_BYTES = 1024 * 1024;
const MAX_MEDIA_BYTES = 512 * 1024 * 1024;
const SCAN_DEPTH = 3;
const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'coverage',
  '.next',
  '.turbo',
  '.cache',
]);
const MEDIA_TYPES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
};

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function asArray(value: unknown): Json[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}
function hasString(data: Json, key: string): boolean {
  const value: unknown = data[key];
  return typeof value === 'string';
}
function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}
function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
function toRel(root: string, abs: string): string {
  return path.relative(path.resolve(root), abs).split(path.sep).join('/');
}

function readJsonFile(abs: string): Json | null {
  try {
    // Open once; size/type check and read share the same fd, so the
    // file cannot be swapped between checking and reading it.
    const fd = fs.openSync(abs, 'r');
    try {
      const stat = fs.fstatSync(fd);
      if (!stat.isFile() || stat.size > MAX_JSON_BYTES) return null;
      const parsed: unknown = JSON.parse(fs.readFileSync(fd, 'utf8'));
      return isRecord(parsed) ? parsed : null;
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return null;
  }
}

function writeJsonAtomic(abs: string, data: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const tmp = `${abs}.imperio-tmp-${randomUUID()}`;
  try {
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
    fs.renameSync(tmp, abs);
  } finally {
    if (fs.existsSync(tmp)) fs.rmSync(tmp, { force: true });
  }
}

interface Discovered {
  projects: Array<{ rel: string; abs: string; data: Json }>;
  library: { rel: string; abs: string; data: Json } | null;
  models: { rel: string; abs: string; data: Json } | null;
  jobs: { rel: string; abs: string; data: Json } | null;
}

function isProject(data: Json): boolean {
  return (
    hasString(data, 'title') &&
    Array.isArray(data['scenes']) &&
    Array.isArray(data['characters'])
  );
}
function isLibrary(data: Json): boolean {
  return (
    Array.isArray(data['characters']) &&
    Array.isArray(data['settings']) &&
    isRecord(data['continuity']) &&
    isRecord(data['approvals'])
  );
}
function isModelRegistry(data: Json): boolean {
  const models = data['models'];
  return (
    Array.isArray(models) &&
    models.length > 0 &&
    asArray(models).every((m) => hasString(m, 'id') && hasString(m, 'kind'))
  );
}
function isJobs(data: Json): boolean {
  return (
    Array.isArray(data['jobs']) &&
    asArray(data['jobs']).every(
      (j) =>
        hasString(j, 'id') &&
        (j['kind'] === 'render' || j['kind'] === 'generation'),
    )
  );
}

/** Find engine files in the workspace (bounded, secrets never touched). */
export function discoverVideoFiles(root: string): Discovered {
  const found: Discovered = {
    projects: [],
    library: null,
    models: null,
    jobs: null,
  };
  let scanned = 0;
  const walk = (dir: string, depth: number): void => {
    if (depth > SCAN_DEPTH || scanned >= MAX_SCAN_FILES) return;
    let names: string[];
    try {
      names = fs.readdirSync(dir).sort();
    } catch {
      return;
    }
    for (const name of names) {
      if (scanned >= MAX_SCAN_FILES) return;
      const abs = path.join(dir, name);
      let stat: fs.Stats;
      try {
        stat = fs.lstatSync(abs);
      } catch {
        continue;
      }
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) {
        if (!IGNORED_DIRS.has(name)) walk(abs, depth + 1);
        continue;
      }
      if (!name.toLowerCase().endsWith('.json')) continue;
      scanned++;
      const data = readJsonFile(abs);
      if (!data) continue;
      const entry = { rel: toRel(root, abs), abs, data };
      if (isProject(data)) found.projects.push(entry);
      else if (isLibrary(data) && !found.library) found.library = entry;
      else if (isModelRegistry(data) && !found.models) found.models = entry;
      else if (isJobs(data) && !found.jobs) found.jobs = entry;
    }
  };
  walk(path.resolve(root), 0);
  return found;
}

function emptyLibrary(): Json {
  return {
    version: 1,
    characters: [],
    settings: [],
    wardrobes: [],
    episodes: [],
    continuity: {
      facts: [],
      characterState: {},
      objectState: {},
      settingState: {},
      updatedAt: new Date().toISOString(),
    },
    approvals: {},
  };
}

function mediaExists(root: string, rel: string): boolean {
  if (!rel) return false;
  try {
    return fs.statSync(resolveIdePath(root, rel)).isFile();
  } catch {
    return false;
  }
}

export interface VideoStudioState {
  projects: Array<{
    path: string;
    title: string;
    scenes: number;
    characters: number;
    targetDurationSeconds: number;
    plannedSeconds: number;
  }>;
  libraryPath: string | null;
  modelsPath: string | null;
  jobsPath: string | null;
  selected: null | {
    path: string;
    title: string;
    width: number;
    height: number;
    fps: number;
    targetDurationSeconds: number;
    plannedSeconds: number;
    characters: Array<{
      id: string;
      name: string;
      description: string;
      wardrobe: string;
      references: number;
      voice: string;
      source: 'projeto' | 'biblioteca';
    }>;
    settings: Array<{ id: string; name: string; description: string }>;
    wardrobes: Array<{
      id: string;
      name: string;
      description: string;
      characterId: string;
    }>;
    scenes: Array<{
      id: string;
      index: number;
      startSeconds: number;
      location: string;
      action: string;
      durationSeconds: number;
      characterIds: string[];
      camera: string;
      dialogue: Array<{ characterId: string; text: string }>;
      visualKind: string;
      visualPath: string;
      visualPresent: boolean;
      approval: 'pending' | 'approved' | 'rejected';
    }>;
    continuity: {
      facts: string[];
      characterState: Record<string, string>;
      issues: string[];
    };
    readiness: {
      allApproved: boolean;
      unapproved: string[];
      issues: string[];
      canQueueRender: boolean;
    };
  };
  models: Array<{
    id: string;
    kind: string;
    minVramMiB: number;
    note: string;
    weights: Array<{ path: string; present: boolean; hashOk: boolean | null }>;
    usable: boolean;
  }>;
  jobs: Array<{
    id: string;
    kind: string;
    label: string;
    status: string;
    detail: string;
    updatedAt: string;
  }>;
}

function continuityIssues(
  root: string,
  project: Json,
  characterIds: Set<string>,
): string[] {
  const issues: string[] = [];
  const scenes = asArray(project['scenes']);
  const seen = new Set<string>();
  let planned = 0;
  for (const scene of scenes) {
    const id = asString(scene['id'], '?');
    planned += asNumber(scene['durationSeconds']);
    const key = `${asString(scene['location']).toLowerCase()}|${asString(
      scene['action'],
    ).toLowerCase()}`;
    if (seen.has(key)) issues.push(`Cena ${id} duplica local+ação de outra.`);
    seen.add(key);
    for (const cid of Array.isArray(scene['characterIds'])
      ? scene['characterIds']
      : []) {
      if (typeof cid === 'string' && !characterIds.has(cid)) {
        issues.push(`Cena ${id} usa personagem desconhecido: ${cid}.`);
      }
    }
    const visual = isRecord(scene['visual']) ? scene['visual'] : null;
    if (!visual) {
      issues.push(`Cena ${id} ainda sem clipe de vídeo gerado.`);
    } else if (visual['kind'] === 'image') {
      issues.push(
        `Cena ${id} tem só imagem parada — vídeo tem que ser em movimento.`,
      );
    } else if (!mediaExists(root, asString(visual['path']))) {
      issues.push(`Cena ${id}: arquivo do clipe não encontrado no workspace.`);
    }
    if (hasString(scene, 'overlayText') && scene['overlayText']) {
      issues.push(`Cena ${id} tem texto queimado no vídeo (regra do projeto).`);
    }
  }
  const target = asNumber(project['targetDurationSeconds']);
  if (target > 0 && planned < target) {
    issues.push(
      `Storyboard soma ${planned}s de ${target}s — faltam cenas distintas.`,
    );
  }
  return issues;
}

const weightsHashCache = new Map<
  string,
  { mtimeMs: number; size: number; hash: string }
>();
/** Hash de pesos com cache por mtime+size: nunca relê GBs a cada GET. */
function weightsHashOk(root: string, rel: string, expected: string): boolean {
  const abs = resolveIdePath(root, rel);
  // Stat and read through one fd: the cached mtime/size and the
  // hashed bytes always describe the same file.
  const fd = fs.openSync(abs, 'r');
  try {
    const stat = fs.fstatSync(fd);
    const cached = weightsHashCache.get(abs);
    let hash: string;
    if (
      cached &&
      cached.mtimeMs === stat.mtimeMs &&
      cached.size === stat.size
    ) {
      hash = cached.hash;
    } else {
      hash = createHash('sha256').update(fs.readFileSync(fd)).digest('hex');
      weightsHashCache.set(abs, {
        mtimeMs: stat.mtimeMs,
        size: stat.size,
        hash,
      });
    }
    return hash === expected.toLowerCase();
  } finally {
    fs.closeSync(fd);
  }
}

export function getVideoStudioState(
  root: string,
  projectPath?: string,
): VideoStudioState {
  const found = discoverVideoFiles(root);
  const library = found.library?.data ?? emptyLibrary();
  const approvals = isRecord(library['approvals']) ? library['approvals'] : {};
  const chosen =
    found.projects.find((p) => p.rel === projectPath) ??
    found.projects[0] ??
    null;

  const models = asArray(found.models?.data['models']).map((model) => {
    const weights = asArray(model['weights']).map((weight) => {
      const rel = asString(weight['path']);
      const present = mediaExists(root, rel);
      let hashOk: boolean | null = null;
      const expected = asString(weight['sha256']);
      if (present && expected) {
        try {
          hashOk = weightsHashOk(root, rel, expected);
        } catch {
          hashOk = false;
        }
      }
      return { path: rel, present, hashOk };
    });
    return {
      id: asString(model['id']),
      kind: asString(model['kind']),
      minVramMiB: asNumber(model['minVramMiB']),
      note: asString(model['note']),
      weights,
      usable:
        weights.length > 0 &&
        weights.every((w) => w.present && w.hashOk !== false),
    };
  });

  let selected: VideoStudioState['selected'] = null;
  if (chosen) {
    const project = chosen.data;
    const title = asString(project['title']);
    const byId = new Map<
      string,
      VideoStudioState['selected'] extends null
        ? never
        : NonNullable<VideoStudioState['selected']>['characters'][number]
    >();
    const addCharacters = (list: Json[], source: 'projeto' | 'biblioteca') => {
      for (const character of list) {
        const id = asString(character['id']);
        if (!id || byId.has(id)) continue;
        const voice = isRecord(character['voice'])
          ? asString(character['voice']['engine'])
          : '';
        byId.set(id, {
          id,
          name: asString(character['name'], id),
          description: asString(character['description']),
          wardrobe: asString(character['wardrobe']),
          references: Array.isArray(character['references'])
            ? character['references'].length
            : 0,
          voice,
          source,
        });
      }
    };
    addCharacters(asArray(project['characters']), 'projeto');
    addCharacters(asArray(library['characters']), 'biblioteca');

    let start = 0;
    const scenes = asArray(project['scenes']).map((scene, index) => {
      const duration = asNumber(scene['durationSeconds']);
      const visual = isRecord(scene['visual']) ? scene['visual'] : null;
      const approvalRaw = approvals[`${title}::${asString(scene['id'])}`];
      const approval: 'pending' | 'approved' | 'rejected' =
        approvalRaw === 'approved'
          ? 'approved'
          : approvalRaw === 'rejected'
            ? 'rejected'
            : 'pending';
      const entry = {
        id: asString(scene['id'], `scene-${index + 1}`),
        index,
        startSeconds: start,
        location: asString(scene['location']),
        action: asString(scene['action']),
        durationSeconds: duration,
        characterIds: (Array.isArray(scene['characterIds'])
          ? scene['characterIds']
          : []
        ).filter((c): c is string => typeof c === 'string'),
        camera: asString(scene['camera']),
        dialogue: asArray(scene['dialogue']).map((line) => ({
          characterId: asString(line['characterId']),
          text: asString(line['text']),
        })),
        visualKind: visual ? asString(visual['kind']) : '',
        visualPath: visual ? asString(visual['path']) : '',
        visualPresent: visual
          ? mediaExists(root, asString(visual['path']))
          : false,
        approval,
      };
      start += duration;
      return entry;
    });
    const issues = continuityIssues(root, project, new Set(byId.keys()));
    const unapproved = scenes
      .filter((s) => s.approval !== 'approved')
      .map((s) => s.id);
    const continuity = isRecord(library['continuity'])
      ? library['continuity']
      : {};
    selected = {
      path: chosen.rel,
      title,
      width: asNumber(project['width']),
      height: asNumber(project['height']),
      fps: asNumber(project['fps']),
      targetDurationSeconds: asNumber(project['targetDurationSeconds']),
      plannedSeconds: start,
      characters: [...byId.values()],
      settings: asArray(library['settings']).map((s) => ({
        id: asString(s['id']),
        name: asString(s['name']),
        description: asString(s['description']),
      })),
      wardrobes: asArray(library['wardrobes']).map((w) => ({
        id: asString(w['id']),
        name: asString(w['name']),
        description: asString(w['description']),
        characterId: asString(w['characterId']),
      })),
      scenes,
      continuity: {
        facts: (Array.isArray(continuity['facts'])
          ? continuity['facts']
          : []
        ).filter((f): f is string => typeof f === 'string'),
        characterState: isRecord(continuity['characterState'])
          ? Object.fromEntries(
              Object.entries(continuity['characterState']).filter(
                (entry): entry is [string, string] => {
                  const value: unknown = entry[1];
                  return typeof value === 'string';
                },
              ),
            )
          : {},
        issues,
      },
      readiness: {
        allApproved: scenes.length > 0 && unapproved.length === 0,
        unapproved,
        issues,
        canQueueRender: scenes.length > 0 && unapproved.length === 0,
      },
    };
  }

  return {
    projects: found.projects.map((p) => ({
      path: p.rel,
      title: asString(p.data['title']),
      scenes: asArray(p.data['scenes']).length,
      characters: asArray(p.data['characters']).length,
      targetDurationSeconds: asNumber(p.data['targetDurationSeconds']),
      plannedSeconds: asArray(p.data['scenes']).reduce(
        (sum, s) => sum + asNumber(s['durationSeconds']),
        0,
      ),
    })),
    libraryPath: found.library?.rel ?? null,
    modelsPath: found.models?.rel ?? null,
    jobsPath: found.jobs?.rel ?? null,
    selected,
    models,
    jobs: asArray(found.jobs?.data['jobs'])
      .slice(-20)
      .reverse()
      .map((job) => ({
        id: asString(job['id']),
        kind: asString(job['kind']),
        label: asString(job['label']),
        status: asString(job['status']),
        detail: asString(job['detail']),
        updatedAt: asString(job['updatedAt']),
      })),
  };
}

function loadProjectEntry(root: string, projectPath: string) {
  const abs = resolveIdePath(root, projectPath);
  const data = readJsonFile(abs);
  if (!data || !isProject(data)) {
    throw new IdeError('Projeto de vídeo não encontrado no workspace.', 404);
  }
  return { abs, data };
}

function libraryEntryForWrite(root: string, projectAbs: string) {
  const found = discoverVideoFiles(root);
  if (found.library) return found.library;
  const abs = path.join(path.dirname(projectAbs), 'production-library.json');
  return { rel: toRel(root, abs), abs, data: emptyLibrary() };
}

function cleanText(value: unknown, field: string, max = 500): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    throw new IdeError(`Campo ${field} inválido.`, 400);
  }
  return value.trim();
}

/** Approve/reject one scene — same approval map the engine enforces. */
export function setVideoSceneApproval(
  root: string,
  projectPath: string,
  sceneId: string,
  approval: string,
): { sceneId: string; approval: string } {
  if (!['approved', 'rejected', 'pending'].includes(approval)) {
    throw new IdeError('Aprovação inválida.', 400);
  }
  const project = loadProjectEntry(root, projectPath);
  if (!asArray(project.data['scenes']).some((s) => s['id'] === sceneId)) {
    throw new IdeError('Cena não encontrada.', 404);
  }
  const library = libraryEntryForWrite(root, project.abs);
  const approvals = isRecord(library.data['approvals'])
    ? library.data['approvals']
    : {};
  approvals[`${asString(project.data['title'])}::${sceneId}`] = approval;
  library.data['approvals'] = approvals;
  writeJsonAtomic(library.abs, library.data);
  return { sceneId, approval };
}

/** Storyboard editing: move, add or remove a scene in the project file. */
export function editVideoStoryboard(
  root: string,
  projectPath: string,
  action: Json,
): { scenes: number } {
  const project = loadProjectEntry(root, projectPath);
  const scenes = asArray(project.data['scenes']);
  const kind = asString(action['kind']);
  if (kind === 'move') {
    const index = scenes.findIndex((s) => s['id'] === action['sceneId']);
    const delta = action['direction'] === 'up' ? -1 : 1;
    const target = index + delta;
    if (index < 0 || target < 0 || target >= scenes.length) {
      throw new IdeError('Não dá pra mover essa cena pra aí.', 400);
    }
    [scenes[index], scenes[target]] = [scenes[target], scenes[index]];
  } else if (kind === 'add') {
    const duration = asNumber(action['durationSeconds'], 10);
    if (duration <= 0 || duration > 600) {
      throw new IdeError('Duração da cena inválida.', 400);
    }
    const used = new Set(scenes.map((s) => asString(s['id'])));
    let n = scenes.length + 1;
    while (used.has(`scene-${String(n).padStart(3, '0')}`)) n++;
    scenes.push({
      id: `scene-${String(n).padStart(3, '0')}`,
      location: cleanText(action['location'], 'local'),
      action: cleanText(action['action'], 'ação', 1000),
      durationSeconds: duration,
      characterIds: (Array.isArray(action['characterIds'])
        ? action['characterIds']
        : []
      ).filter((c): c is string => typeof c === 'string'),
      dialogue: [],
    });
  } else if (kind === 'remove') {
    const index = scenes.findIndex((s) => s['id'] === action['sceneId']);
    if (index < 0) throw new IdeError('Cena não encontrada.', 404);
    scenes.splice(index, 1);
  } else {
    throw new IdeError('Ação de storyboard inválida.', 400);
  }
  project.data['scenes'] = scenes;
  writeJsonAtomic(project.abs, project.data);
  return { scenes: scenes.length };
}

/** Add a character to the permanent production library (dedup by id). */
export function addVideoCharacter(
  root: string,
  projectPath: string,
  input: Json,
): { id: string } {
  const name = cleanText(input['name'], 'nome', 120);
  const id =
    name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'personagem';
  const project = loadProjectEntry(root, projectPath);
  const library = libraryEntryForWrite(root, project.abs);
  const characters = asArray(library.data['characters']);
  if (
    characters.some((c) => c['id'] === id) ||
    asArray(project.data['characters']).some((c) => c['id'] === id)
  ) {
    throw new IdeError('Personagem já existe na biblioteca/projeto.', 409);
  }
  characters.push({
    id,
    name,
    description: cleanText(input['description'], 'descrição', 1000),
    ...(asString(input['wardrobe']).trim()
      ? { wardrobe: asString(input['wardrobe']).trim().slice(0, 300) }
      : {}),
    references: [],
  });
  library.data['characters'] = characters;
  writeJsonAtomic(library.abs, library.data);
  return { id };
}

/**
 * Queue a render in the engine job file. Hard gates: explicit user
 * confirmation and every scene approved. The job stays "queued" until
 * the engine/agent actually runs it — the panel never fakes a render.
 */
export function queueVideoRender(
  root: string,
  projectPath: string,
  confirm: unknown,
): { jobId: string; status: string } {
  if (confirm !== true) {
    throw new IdeError(
      'Renderização precisa da sua confirmação explícita.',
      400,
    );
  }
  const state = getVideoStudioState(root, projectPath);
  const selected = state.selected;
  if (!selected || selected.path !== projectPath) {
    throw new IdeError('Projeto de vídeo não encontrado no workspace.', 404);
  }
  if (!selected.readiness.canQueueRender) {
    throw new IdeError(
      `Renderização bloqueada: cenas sem aprovação (${selected.readiness.unapproved.join(', ') || 'nenhuma cena'}).`,
      409,
    );
  }
  const found = discoverVideoFiles(root);
  const project = loadProjectEntry(root, projectPath);
  const jobsAbs =
    found.jobs?.abs ?? path.join(path.dirname(project.abs), 'jobs.json');
  const data = found.jobs?.data ?? { version: 1, jobs: [] };
  const jobs = asArray(data['jobs']);
  if (
    jobs.some(
      (j) =>
        j['kind'] === 'render' &&
        (j['status'] === 'queued' || j['status'] === 'running') &&
        asString(j['label']).includes(selected.title),
    )
  ) {
    throw new IdeError('Já existe renderização na fila pra esse projeto.', 409);
  }
  const now = new Date().toISOString();
  const jobId = randomUUID();
  jobs.push({
    id: jobId,
    kind: 'render',
    label: `Renderizar ${selected.title} (${selected.plannedSeconds}s)`,
    status: 'queued',
    createdAt: now,
    updatedAt: now,
    detail:
      'Na fila do Video Engine — agente/motor executa e registra a evidência.',
  });
  data['jobs'] = jobs;
  writeJsonAtomic(jobsAbs, data);
  return { jobId, status: 'queued' };
}

/** Resolve a preview media file inside the workspace (whitelisted types). */
export function resolveVideoMedia(
  root: string,
  rel: string,
): { abs: string; contentType: string; size: number } {
  const abs = resolveIdePath(root, rel);
  const contentType = MEDIA_TYPES[path.extname(abs).toLowerCase()];
  if (!contentType) throw new IdeError('Tipo de mídia não suportado.', 415);
  let stat: fs.Stats;
  try {
    stat = fs.statSync(abs);
  } catch {
    throw new IdeError('Mídia não encontrada.', 404);
  }
  if (!stat.isFile() || stat.size > MAX_MEDIA_BYTES) {
    throw new IdeError('Mídia inválida ou grande demais.', 413);
  }
  return { abs, contentType, size: stat.size };
}
