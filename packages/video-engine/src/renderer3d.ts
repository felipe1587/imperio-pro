/**
 * @license
 * Copyright 2027 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  add3,
  clamp,
  cross3,
  hadamard3,
  interpolateCamera,
  mul3,
  normalize3,
  projectPoint,
  rotateEuler,
  sub3,
  V3,
  type SpatialSceneDefinition,
  type Transform3,
  type Vec3,
  validateSpatialScene,
} from './spatial3d.js';
import { evaluateLighting, toneMap, type Triangle3 } from './lighting3d.js';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
export interface Render3DReport {
  width: number;
  height: number;
  triangles: number;
  pixels: number;
  shadowedSamples: number;
  averageAmbientOcclusion: number;
  camera: { focalLengthMm: number; focusDistance: number };
  lighting: {
    lightCount: number;
    shadowMode: 'off' | 'hard' | 'soft';
    ambientOcclusion: boolean;
  };
}
const identity: Transform3 = {
  position: V3(),
  rotation: V3(),
  scale: V3(1, 1, 1),
};
function mergeTransform(
  parent: Partial<Transform3> | undefined,
  child: Partial<Transform3> | undefined,
): Transform3 {
  const p = parent ?? {};
  const c = child ?? {};
  return {
    position: add3(
      p.position ?? identity.position,
      c.position ?? identity.position,
    ),
    rotation: add3(
      p.rotation ?? identity.rotation,
      c.rotation ?? identity.rotation,
    ),
    scale: hadamard3(p.scale ?? identity.scale, c.scale ?? identity.scale),
  };
}
function worldTriangles(scene: SpatialSceneDefinition): Triangle3[] {
  const byMesh = new Map(scene.meshes.map((m) => [m.id, m]));
  const out: Triangle3[] = [];
  for (const object of scene.objects) {
    if (object.visible === false) continue;
    const mesh = byMesh.get(object.meshId);
    if (!mesh) continue;
    const transform = mergeTransform(mesh.transform, object.transform);
    for (let i = 0; i < mesh.indices.length; i += 3) {
      const ia = mesh.indices[i];
      const ib = mesh.indices[i + 1];
      const ic = mesh.indices[i + 2];
      const a = mesh.vertices[ia];
      const b = mesh.vertices[ib];
      const c = mesh.vertices[ic];
      const wa = transformPointLocal(a, transform);
      const wb = transformPointLocal(b, transform);
      const wc = transformPointLocal(c, transform);
      const face = normalize3(cross3(sub3(wb, wa), sub3(wc, wa)));
      out.push({
        a: wa,
        b: wb,
        c: wc,
        normal: face,
        normalA: mesh.normals?.[ia]
          ? transformNormal(mesh.normals[ia], transform)
          : face,
        normalB: mesh.normals?.[ib]
          ? transformNormal(mesh.normals[ib], transform)
          : face,
        normalC: mesh.normals?.[ic]
          ? transformNormal(mesh.normals[ic], transform)
          : face,
        objectId: object.id,
        materialId: mesh.materialId,
      });
    }
  }
  return out;
}
function transformPointLocal(v: Vec3, t: Transform3): Vec3 {
  return add3(t.position, rotateEuler(hadamard3(v, t.scale), t.rotation));
}
function transformNormal(n: Vec3, t: Transform3): Vec3 {
  return normalize3(
    rotateEuler(
      V3(
        n.x / Math.max(1e-6, t.scale.x),
        n.y / Math.max(1e-6, t.scale.y),
        n.z / Math.max(1e-6, t.scale.z),
      ),
      t.rotation,
    ),
  );
}
function encodePpm(width: number, height: number, pixels: Uint8Array): Buffer {
  return Buffer.concat([
    Buffer.from(`P6\n${width} ${height}\n255\n`),
    Buffer.from(pixels),
  ]);
}
export function renderSpatialScene(
  scene: SpatialSceneDefinition,
  timeSeconds = 0,
): { ppm: Buffer; report: Render3DReport } {
  const issues = validateSpatialScene(scene);
  if (issues.length)
    throw new Error(`Invalid spatial scene: ${issues.join(' ')}`);
  const camera = interpolateCamera(scene.camera, timeSeconds);
  const { width, height } = scene;
  const pixels = new Uint8Array(width * height * 3);
  const depth = new Float64Array(width * height);
  depth.fill(Infinity);
  for (let i = 0; i < width * height; i++) {
    pixels[i * 3] = Math.round(clamp(scene.background.r) * 255);
    pixels[i * 3 + 1] = Math.round(clamp(scene.background.g) * 255);
    pixels[i * 3 + 2] = Math.round(clamp(scene.background.b) * 255);
  }
  const materials = new Map(scene.materials.map((m) => [m.id, m]));
  const meshes = new Map(scene.meshes.map((m) => [m.id, m]));
  const triangles = worldTriangles(scene);
  let shaded = 0;
  let shadowed = 0;
  let aoTotal = 0;
  for (const tri of triangles) {
    const object = scene.objects.find((o) => o.id === tri.objectId);
    const mesh = object ? meshes.get(object.meshId) : undefined;
    if (!mesh) continue;
    const material = materials.get(tri.materialId);
    if (!material) continue;
    const verts = [
      { world: tri.a, normal: tri.normalA ?? tri.normal },
      { world: tri.b, normal: tri.normalB ?? tri.normal },
      { world: tri.c, normal: tri.normalC ?? tri.normal },
    ].map((v) => ({
      ...v,
      screen: projectPoint(v.world, camera, width, height),
    }));
    if (verts.some((v) => !v.screen.visible)) continue;
    const [a, b, c] = verts;
    const area =
      (b.screen.x - a.screen.x) * (c.screen.y - a.screen.y) -
      (b.screen.y - a.screen.y) * (c.screen.x - a.screen.x);
    if (Math.abs(area) < 1e-8) continue;
    const minX = Math.max(
      0,
      Math.floor(Math.min(a.screen.x, b.screen.x, c.screen.x)),
    );
    const maxX = Math.min(
      width - 1,
      Math.ceil(Math.max(a.screen.x, b.screen.x, c.screen.x)),
    );
    const minY = Math.max(
      0,
      Math.floor(Math.min(a.screen.y, b.screen.y, c.screen.y)),
    );
    const maxY = Math.min(
      height - 1,
      Math.ceil(Math.max(a.screen.y, b.screen.y, c.screen.y)),
    );
    for (let y = minY; y <= maxY; y++)
      for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5;
        const py = y + 0.5;
        const w0 =
          ((b.screen.x - px) * (c.screen.y - py) -
            (b.screen.y - py) * (c.screen.x - px)) /
          area;
        const w1 =
          ((c.screen.x - px) * (a.screen.y - py) -
            (c.screen.y - py) * (a.screen.x - px)) /
          area;
        const w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const z =
          w0 * a.screen.depth + w1 * b.screen.depth + w2 * c.screen.depth;
        const index = y * width + x;
        if (z >= depth[index]) continue;
        const pos = add3(
          add3(mul3(a.world, w0), mul3(b.world, w1)),
          mul3(c.world, w2),
        );
        const normal = normalize3(
          add3(
            add3(mul3(a.normal, w0), mul3(b.normal, w1)),
            mul3(c.normal, w2),
          ),
        );
        const view = normalize3(sub3(camera.position, pos));
        const result = evaluateLighting(
          {
            position: pos,
            normal,
            viewDirection: view,
            albedo: material.albedo,
            metallic: material.metallic ?? 0,
            roughness: material.roughness ?? 0.65,
            emissive: material.emissive,
          },
          scene.lighting,
          triangles,
          index % 17,
        );
        const mapped = toneMap(result.radiance, scene.lighting.toneMapping);
        depth[index] = z;
        pixels[index * 3] = Math.round(clamp(mapped.r) * 255);
        pixels[index * 3 + 1] = Math.round(clamp(mapped.g) * 255);
        pixels[index * 3 + 2] = Math.round(clamp(mapped.b) * 255);
        shaded++;
        if (result.shadowVisibility < 0.999) shadowed++;
        aoTotal += result.ambientOcclusion;
      }
  }
  const report: Render3DReport = {
    width,
    height,
    triangles: triangles.length,
    pixels: shaded,
    shadowedSamples: shadowed,
    averageAmbientOcclusion: shaded ? aoTotal / shaded : 1,
    camera: {
      focalLengthMm: camera.focalLengthMm,
      focusDistance: camera.focusDistance ?? 0,
    },
    lighting: {
      lightCount: scene.lighting.lights.length,
      shadowMode: !scene.lighting.shadows.enabled
        ? 'off'
        : scene.lighting.shadows.soft
          ? 'soft'
          : 'hard',
      ambientOcclusion: scene.lighting.ambientOcclusion.enabled,
    },
  };
  return { ppm: encodePpm(width, height, pixels), report };
}
export async function renderSpatialSceneToFile(
  scene: SpatialSceneDefinition,
  path: string,
): Promise<Render3DReport> {
  const rendered = renderSpatialScene(scene);
  await writeFile(path, rendered.ppm);
  return rendered.report;
}

/** Renders a deterministic numbered PPM sequence for an authored camera path. */
export async function renderSpatialSceneSequence(
  scene: SpatialSceneDefinition,
  durationSeconds: number,
  fps: number,
  directory: string,
): Promise<{ pattern: string; frameCount: number; reports: Render3DReport[] }> {
  if (
    !Number.isFinite(durationSeconds) ||
    durationSeconds <= 0 ||
    !Number.isFinite(fps) ||
    fps < 1 ||
    fps > 120
  )
    throw new Error('Spatial sequence duration or frame rate is invalid.');
  const frameCount = Math.ceil(durationSeconds * fps);
  if (frameCount > 3600)
    throw new Error(
      'Native spatial sequence exceeds the 3600-frame safety limit.',
    );
  await mkdir(directory, { recursive: true });
  const reports: Render3DReport[] = [];
  for (let frame = 0; frame < frameCount; frame++) {
    const time = frame / fps;
    const rendered = renderSpatialScene(scene, time);
    const path = join(
      directory,
      `frame-${String(frame + 1).padStart(6, '0')}.ppm`,
    );
    await writeFile(path, rendered.ppm);
    reports.push(rendered.report);
  }
  return { pattern: join(directory, 'frame-%06d.ppm'), frameCount, reports };
}
