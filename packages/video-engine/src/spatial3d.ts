/**
 * @license
 * Copyright 2027 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
export interface Vec2 {
  x: number;
  y: number;
}
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}
export interface Color3 {
  r: number;
  g: number;
  b: number;
}
export interface Transform3 {
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
}
export interface CameraKeyframe3D {
  /** Time from the beginning of the scene, in seconds. */
  timeSeconds: number;
  position: Vec3;
  target: Vec3;
  focalLengthMm?: number;
  focusDistance?: number;
}
export interface Camera3D {
  position: Vec3;
  target: Vec3;
  up?: Vec3;
  focalLengthMm: number;
  sensorWidthMm: number;
  near: number;
  far: number;
  focusDistance?: number;
  fStop?: number;
  /** Optional authored camera path. Keyframes are interpolated deterministically. */
  keyframes?: CameraKeyframe3D[];
}
export interface SpatialMaterial {
  id: string;
  albedo: Color3;
  metallic?: number;
  roughness?: number;
  specular?: number;
  opacity?: number;
  emissive?: Color3;
}
export interface SpatialMesh {
  id: string;
  vertices: Vec3[];
  indices: number[];
  normals?: Vec3[];
  transform?: Partial<Transform3>;
  materialId: string;
}
export interface SpatialObject {
  id: string;
  meshId: string;
  transform?: Partial<Transform3>;
  visible?: boolean;
}
export interface AmbientLight3D {
  id: string;
  type: 'ambient';
  color: Color3;
  intensity: number;
}
export interface DirectionalLight3D {
  id: string;
  type: 'directional';
  color: Color3;
  intensity: number;
  direction: Vec3;
  castsShadow?: boolean;
}
export interface PointLight3D {
  id: string;
  type: 'point';
  color: Color3;
  intensity: number;
  position: Vec3;
  range: number;
  castsShadow?: boolean;
}
export interface SpotLight3D {
  id: string;
  type: 'spot';
  color: Color3;
  intensity: number;
  position: Vec3;
  direction: Vec3;
  range: number;
  innerAngleDeg: number;
  outerAngleDeg: number;
  castsShadow?: boolean;
}
export interface AreaLight3D {
  id: string;
  type: 'area';
  color: Color3;
  intensity: number;
  position: Vec3;
  direction: Vec3;
  width: number;
  height: number;
  castsShadow?: boolean;
}
export type Light3D =
  | AmbientLight3D
  | DirectionalLight3D
  | PointLight3D
  | SpotLight3D
  | AreaLight3D;
export interface LightingRig3D {
  lights: Light3D[];
  exposure: number;
  whiteBalanceKelvin: number;
  ambientOcclusion: {
    enabled: boolean;
    strength: number;
    radius: number;
    samples: number;
  };
  shadows: { enabled: boolean; soft: boolean; samples: number; bias: number };
  toneMapping: 'aces' | 'reinhard' | 'linear';
}
export interface SpatialSceneDefinition {
  version: 1;
  units: 'meters';
  camera: Camera3D;
  materials: SpatialMaterial[];
  meshes: SpatialMesh[];
  objects: SpatialObject[];
  lighting: LightingRig3D;
  background: Color3;
  width: number;
  height: number;
}
export interface Matrix4 {
  values: number[];
}
export interface Ray3 {
  origin: Vec3;
  direction: Vec3;
}
export interface Projection3 {
  x: number;
  y: number;
  depth: number;
  visible: boolean;
}
export const V3 = (x = 0, y = 0, z = 0): Vec3 => ({ x, y, z });
export const add3 = (a: Vec3, b: Vec3): Vec3 =>
  V3(a.x + b.x, a.y + b.y, a.z + b.z);
export const sub3 = (a: Vec3, b: Vec3): Vec3 =>
  V3(a.x - b.x, a.y - b.y, a.z - b.z);
export const mul3 = (a: Vec3, s: number): Vec3 => V3(a.x * s, a.y * s, a.z * s);
export const hadamard3 = (a: Vec3, b: Vec3): Vec3 =>
  V3(a.x * b.x, a.y * b.y, a.z * b.z);
export const dot3 = (a: Vec3, b: Vec3): number =>
  a.x * b.x + a.y * b.y + a.z * b.z;
export const cross3 = (a: Vec3, b: Vec3): Vec3 =>
  V3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
export const length3 = (a: Vec3): number => Math.sqrt(dot3(a, a));
export const normalize3 = (a: Vec3): Vec3 => {
  const n = length3(a);
  return n > 1e-12 ? mul3(a, 1 / n) : V3(0, 0, 0);
};
export const clamp = (v: number, min = 0, max = 1): number =>
  Math.max(min, Math.min(max, v));
export const color = (r = 1, g = 1, b = 1): Color3 => ({ r, g, b });
export function rotateEuler(v: Vec3, r: Vec3): Vec3 {
  const cx = Math.cos(r.x);
  const sx = Math.sin(r.x);
  const cy = Math.cos(r.y);
  const sy = Math.sin(r.y);
  const cz = Math.cos(r.z);
  const sz = Math.sin(r.z);
  const x1 = v.x;
  const y1 = v.y * cx - v.z * sx;
  const z1 = v.y * sx + v.z * cx;
  const x2 = x1 * cy + z1 * sy;
  const y2 = y1;
  const z2 = -x1 * sy + z1 * cy;
  return V3(x2 * cz - y2 * sz, x2 * sz + y2 * cz, z2);
}
export function transformPoint(p: Vec3, t: Transform3): Vec3 {
  const scaled = V3(p.x * t.scale.x, p.y * t.scale.y, p.z * t.scale.z);
  return add3(t.position, rotateEuler(scaled, t.rotation));
}
export function transformDirection(p: Vec3, t: Transform3): Vec3 {
  return normalize3(rotateEuler(p, t.rotation));
}
export function lookAtBasis(camera: Camera3D): {
  right: Vec3;
  up: Vec3;
  forward: Vec3;
} {
  const forward = normalize3(sub3(camera.target, camera.position));
  const right = normalize3(cross3(forward, camera.up ?? V3(0, 1, 0)));
  const up = normalize3(cross3(right, forward));
  return { right, up, forward };
}
export function interpolateCamera(
  camera: Camera3D,
  timeSeconds: number,
): Camera3D {
  const keys = camera.keyframes ?? [];
  if (keys.length === 0) return camera;
  if (timeSeconds <= keys[0].timeSeconds) return { ...camera, ...keys[0] };
  const last = keys[keys.length - 1];
  if (timeSeconds >= last.timeSeconds) return { ...camera, ...last };
  let index = 0;
  while (index < keys.length - 1 && keys[index + 1].timeSeconds < timeSeconds)
    index++;
  const a = keys[index];
  const b = keys[index + 1];
  const span = b.timeSeconds - a.timeSeconds;
  const t = span > 0 ? (timeSeconds - a.timeSeconds) / span : 1;
  const lerp = (x: number, y: number) => x + (y - x) * t;
  const vec = (x: Vec3, y: Vec3) =>
    V3(lerp(x.x, y.x), lerp(x.y, y.y), lerp(x.z, y.z));
  return {
    ...camera,
    position: vec(a.position, b.position),
    target: vec(a.target, b.target),
    focalLengthMm:
      a.focalLengthMm !== undefined && b.focalLengthMm !== undefined
        ? lerp(a.focalLengthMm, b.focalLengthMm)
        : (a.focalLengthMm ?? b.focalLengthMm ?? camera.focalLengthMm),
    focusDistance:
      a.focusDistance !== undefined && b.focusDistance !== undefined
        ? lerp(a.focusDistance, b.focusDistance)
        : (a.focusDistance ?? b.focusDistance ?? camera.focusDistance),
  };
}
export function projectPoint(
  point: Vec3,
  camera: Camera3D,
  width: number,
  height: number,
): Projection3 {
  const b = lookAtBasis(camera);
  const rel = sub3(point, camera.position);
  const z = dot3(rel, b.forward);
  const focal = (camera.focalLengthMm / camera.sensorWidthMm) * width;
  if (z < camera.near || z > camera.far)
    return { x: 0, y: 0, depth: z, visible: false };
  return {
    x: width / 2 + (dot3(rel, b.right) * focal) / z,
    y: height / 2 - (dot3(rel, b.up) * focal) / z,
    depth: z,
    visible: true,
  };
}
export function validateSpatialScene(scene: SpatialSceneDefinition): string[] {
  const errors: string[] = [];
  const finite = (v: number) => Number.isFinite(v);
  if (scene.version !== 1 || scene.units !== 'meters')
    errors.push('Spatial scene must use version 1 and metres.');
  if (
    !Number.isInteger(scene.width) ||
    scene.width < 16 ||
    scene.width > 4096 ||
    !Number.isInteger(scene.height) ||
    scene.height < 16 ||
    scene.height > 4096
  )
    errors.push('Spatial output dimensions must be integers in 16..4096.');
  const c = scene.camera;
  const vector = (v: Vec3) => [v.x, v.y, v.z].every(finite);
  if (
    ![c.focalLengthMm, c.sensorWidthMm, c.near, c.far].every(finite) ||
    c.focalLengthMm <= 0 ||
    c.sensorWidthMm <= 0 ||
    c.near <= 0 ||
    c.far <= c.near ||
    !vector(c.position) ||
    !vector(c.target) ||
    length3(sub3(c.target, c.position)) < 1e-6
  )
    errors.push('Camera lens, pose, sensor and clipping planes are invalid.');
  if (c.keyframes) {
    let previous = -Infinity;
    for (const key of c.keyframes) {
      if (
        !finite(key.timeSeconds) ||
        key.timeSeconds < 0 ||
        key.timeSeconds <= previous ||
        !vector(key.position) ||
        !vector(key.target) ||
        length3(sub3(key.target, key.position)) < 1e-6 ||
        (key.focalLengthMm !== undefined &&
          (!finite(key.focalLengthMm) || key.focalLengthMm <= 0)) ||
        (key.focusDistance !== undefined &&
          (!finite(key.focusDistance) || key.focusDistance <= 0))
      )
        errors.push(
          'Camera keyframes must have increasing non-negative times and valid poses/lens values.',
        );
      previous = key.timeSeconds;
    }
  }
  if (
    ![scene.background.r, scene.background.g, scene.background.b].every(finite)
  )
    errors.push('Background colour must be finite.');
  const ids = new Set<string>();
  for (const m of scene.materials) {
    if (!m.id || ids.has(m.id))
      errors.push('Material IDs must be non-empty and unique.');
    ids.add(m.id);
    if (
      ![
        m.albedo.r,
        m.albedo.g,
        m.albedo.b,
        m.roughness ?? 0.5,
        m.metallic ?? 0,
      ].every(finite)
    )
      errors.push('Material contains non-finite values.');
    if (
      (m.roughness ?? 0.5) < 0 ||
      (m.roughness ?? 0.5) > 1 ||
      (m.metallic ?? 0) < 0 ||
      (m.metallic ?? 0) > 1
    )
      errors.push('Material roughness and metallic must be in 0..1.');
  }
  const meshIds = new Set<string>();
  for (const m of scene.meshes) {
    if (!m.id || meshIds.has(m.id))
      errors.push('Mesh IDs must be non-empty and unique.');
    meshIds.add(m.id);
    if (
      m.vertices.length < 3 ||
      m.indices.length < 3 ||
      m.indices.length % 3 !== 0 ||
      m.indices.some(
        (i) => !Number.isInteger(i) || i < 0 || i >= m.vertices.length,
      ) ||
      m.vertices.some((v) => !vector(v))
    )
      errors.push('Mesh indices or vertices are invalid.');
    if (
      m.normals &&
      (m.normals.length !== m.vertices.length ||
        m.normals.some((v) => !vector(v)))
    )
      errors.push('Mesh normals must match vertices and be finite.');
    if (!scene.materials.some((x) => x.id === m.materialId))
      errors.push('Mesh references an unknown material.');
  }
  const objectIds = new Set<string>();
  for (const o of scene.objects) {
    if (!o.id || objectIds.has(o.id))
      errors.push('Object IDs must be non-empty and unique.');
    objectIds.add(o.id);
    if (!meshIds.has(o.meshId))
      errors.push('Object references an unknown mesh.');
    const t = o.transform;
    if (
      t &&
      t.scale &&
      [t.scale.x, t.scale.y, t.scale.z].some(
        (v) => !finite(v) || Math.abs(v) < 1e-8,
      )
    )
      errors.push('Object transform scale must be finite and non-zero.');
  }
  const lightIds = new Set<string>();
  for (const l of scene.lighting.lights) {
    if (!l.id || lightIds.has(l.id))
      errors.push('Light IDs must be non-empty and unique.');
    lightIds.add(l.id);
    if (
      !finite(l.intensity) ||
      l.intensity < 0 ||
      ![l.color.r, l.color.g, l.color.b].every(finite)
    )
      errors.push(
        'Light intensity and colour must be finite and non-negative.',
      );
    if ('position' in l && !vector(l.position))
      errors.push('Light position must be finite.');
    if (
      'direction' in l &&
      (!vector(l.direction) || length3(l.direction) < 1e-8)
    )
      errors.push('Light direction must be finite and non-zero.');
    if ('range' in l && (!finite(l.range) || l.range <= 0))
      errors.push('Local light range must be positive.');
    if (
      l.type === 'area' &&
      (!finite(l.width) || !finite(l.height) || l.width <= 0 || l.height <= 0)
    )
      errors.push('Area light dimensions must be positive.');
    if (
      l.type === 'spot' &&
      (!finite(l.innerAngleDeg) ||
        !finite(l.outerAngleDeg) ||
        l.innerAngleDeg < 0 ||
        l.outerAngleDeg <= l.innerAngleDeg ||
        l.outerAngleDeg >= 90)
    )
      errors.push('Spot light cone angles are invalid.');
  }
  const ao = scene.lighting.ambientOcclusion;
  const sh = scene.lighting.shadows;
  if (
    !finite(ao.strength) ||
    ao.strength < 0 ||
    ao.strength > 1 ||
    !finite(ao.radius) ||
    ao.radius < 0 ||
    !Number.isInteger(ao.samples) ||
    ao.samples < 1 ||
    ao.samples > 64
  )
    errors.push('Ambient-occlusion settings are invalid.');
  if (
    !finite(sh.bias) ||
    sh.bias < 0 ||
    !Number.isInteger(sh.samples) ||
    sh.samples < 1 ||
    sh.samples > 64
  )
    errors.push('Shadow settings are invalid.');
  if (
    !finite(scene.lighting.exposure) ||
    !finite(scene.lighting.whiteBalanceKelvin) ||
    scene.lighting.whiteBalanceKelvin < 1000 ||
    scene.lighting.whiteBalanceKelvin > 40000
  )
    errors.push('Exposure or white balance is invalid.');
  return [...new Set(errors)];
}
