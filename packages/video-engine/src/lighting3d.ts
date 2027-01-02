/**
 * @license
 * Copyright 2027 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  add3,
  clamp,
  color,
  cross3,
  dot3,
  length3,
  mul3,
  normalize3,
  sub3,
  V3,
  type Color3,
  type Light3D,
  type LightingRig3D,
  type Ray3,
  type Vec3,
} from './spatial3d.js';
function addColor(a: Color3, b: Color3): Color3 {
  return color(a.r + b.r, a.g + b.g, a.b + b.b);
}
function scaleColor(a: Color3, s: number): Color3 {
  return color(a.r * s, a.g * s, a.b * s);
}
export interface Triangle3 {
  a: Vec3;
  b: Vec3;
  c: Vec3;
  normal: Vec3;
  normalA?: Vec3;
  normalB?: Vec3;
  normalC?: Vec3;
  objectId: string;
  materialId: string;
}
export interface SurfaceSample3 {
  position: Vec3;
  normal: Vec3;
  viewDirection: Vec3;
  albedo: Color3;
  metallic: number;
  roughness: number;
  emissive?: Color3;
}
export interface LightingResult3 {
  radiance: Color3;
  direct: Color3;
  ambient: Color3;
  shadowVisibility: number;
  ambientOcclusion: number;
}
export function rayTriangle(
  ray: Ray3,
  t: Triangle3,
  maxDistance = Infinity,
): number | null {
  const e1 = sub3(t.b, t.a);
  const e2 = sub3(t.c, t.a);
  const p = cross3(ray.direction, e2);
  const det = dot3(e1, p);
  if (Math.abs(det) < 1e-8) return null;
  const inv = 1 / det;
  const s = sub3(ray.origin, t.a);
  const u = dot3(s, p) * inv;
  if (u < 0 || u > 1) return null;
  const q = cross3(s, e1);
  const v = dot3(ray.direction, q) * inv;
  if (v < 0 || u + v > 1) return null;
  const d = dot3(e2, q) * inv;
  return d > 1e-5 && d < maxDistance ? d : null;
}
export function occluded(
  origin: Vec3,
  direction: Vec3,
  triangles: Triangle3[],
  maxDistance = Infinity,
  bias = 0.001,
): boolean {
  const ray = {
    origin: add3(origin, mul3(normalize3(direction), bias)),
    direction: normalize3(direction),
  };
  return triangles.some((t) => rayTriangle(ray, t, maxDistance) !== null);
}
function temperatureTint(k: number): Color3 {
  const t = k / 100;
  const cl = (v: number) => clamp(v / 255, 0, 1);
  const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
  const g =
    t <= 66
      ? 99.4708025861 * Math.log(t) - 161.1195681661
      : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
  const b =
    t >= 66
      ? 255
      : t <= 19
        ? 0
        : 138.5177312231 * Math.log(t - 10) - 305.044792731;
  const white = color(cl(r), cl(g), cl(b));
  const norm = Math.max(white.r, white.g, white.b, 1e-6);
  return color(
    1 / Math.max(0.25, white.r / norm),
    1 / Math.max(0.25, white.g / norm),
    1 / Math.max(0.25, white.b / norm),
  );
}
function lightVector(
  l: Light3D,
  p: Vec3,
): {
  direction: Vec3;
  distance: number;
  attenuation: number;
  cone: number;
  sample: Vec3;
} {
  if (l.type === 'ambient')
    throw new Error('Ambient lights do not have a direction vector.');
  if (l.type === 'directional')
    return {
      direction: normalize3(mul3(l.direction, -1)),
      distance: Infinity,
      attenuation: 1,
      cone: 1,
      sample: V3(),
    };
  const delta = sub3(l.position, p);
  const distance = length3(delta);
  const direction = normalize3(delta);
  const rangeFall =
    l.type === 'area' ? 1 : Math.pow(clamp(1 - distance / l.range), 2);
  let cone = 1;
  if (l.type === 'spot') {
    const c = dot3(normalize3(l.direction), mul3(direction, -1));
    const outer = Math.cos((l.outerAngleDeg * Math.PI) / 180);
    const inner = Math.cos((l.innerAngleDeg * Math.PI) / 180);
    cone = clamp((c - outer) / Math.max(1e-6, inner - outer));
  }
  return {
    direction,
    distance,
    attenuation: rangeFall / Math.max(1, distance * distance),
    cone,
    sample: l.position,
  };
}
function directBRDF(s: SurfaceSample3, l: Light3D, L: Vec3): Color3 {
  const ndl = Math.max(0, dot3(s.normal, L));
  if (ndl <= 0) return color(0, 0, 0);
  const H = normalize3(add3(L, s.viewDirection));
  const ndv = Math.max(0.001, dot3(s.normal, s.viewDirection));
  const ndh = Math.max(0, dot3(s.normal, H));
  const vdh = Math.max(0, dot3(s.viewDirection, H));
  const rough = clamp(s.roughness, 0.04, 1);
  const a = rough * rough;
  const a2 = a * a;
  const denom = ndh * ndh * (a2 - 1) + 1;
  const D = a2 / (Math.PI * denom * denom + 1e-7);
  const k = ((rough + 1) * (rough + 1)) / 8;
  const G = (ndv / (ndv * (1 - k) + k)) * (ndl / (ndl * (1 - k) + k));
  const f0 = 0.04 * (1 - clamp(s.metallic)) + clamp(s.metallic);
  const F = f0 + (1 - f0) * Math.pow(1 - vdh, 5);
  const spec = (D * G * F) / Math.max(0.001, 4 * ndv * ndl);
  const diffuse = (1 - clamp(s.metallic)) / Math.PI;
  return color(
    (s.albedo.r * diffuse + spec) * l.color.r * ndl,
    (s.albedo.g * diffuse + spec) * l.color.g * ndl,
    (s.albedo.b * diffuse + spec) * l.color.b * ndl,
  );
}
export function estimateAmbientOcclusion(
  position: Vec3,
  normal: Vec3,
  triangles: Triangle3[],
  radius: number,
  samples: number,
): number {
  if (samples <= 0 || radius <= 0) return 1;
  const n = normalize3(normal);
  const t = normalize3(
    cross3(n, Math.abs(n.y) < 0.9 ? V3(0, 1, 0) : V3(1, 0, 0)),
  );
  const b = cross3(n, t);
  let blocked = 0;
  for (let i = 0; i < samples; i++) {
    const u = (i + 0.5) / samples;
    const phi = i * 2.399963229728653;
    const r = Math.sqrt(u);
    const z = Math.sqrt(1 - u);
    const d = normalize3(
      add3(
        add3(mul3(t, r * Math.cos(phi)), mul3(b, r * Math.sin(phi))),
        mul3(n, z),
      ),
    );
    if (occluded(position, d, triangles, radius, 0.002)) blocked++;
  }
  return clamp(1 - blocked / samples);
}
export function evaluateLighting(
  sample: SurfaceSample3,
  rig: LightingRig3D,
  triangles: Triangle3[],
  seed = 0,
): LightingResult3 {
  let direct = color(0, 0, 0);
  let ambient = color(0, 0, 0);
  let visibilitySum = 0;
  let lightCount = 0;
  const ao = rig.ambientOcclusion.enabled
    ? estimateAmbientOcclusion(
        sample.position,
        sample.normal,
        triangles,
        rig.ambientOcclusion.radius,
        Math.max(1, Math.floor(rig.ambientOcclusion.samples)),
      )
    : 1;
  for (const l of rig.lights) {
    if (l.type === 'ambient') {
      ambient = addColor(
        ambient,
        color(
          l.color.r * l.intensity,
          l.color.g * l.intensity,
          l.color.b * l.intensity,
        ),
      );
      continue;
    }
    const count =
      l.type === 'area' && rig.shadows.soft
        ? Math.max(1, Math.floor(rig.shadows.samples))
        : 1;
    for (let i = 0; i < count; i++) {
      let target: Vec3;
      if (l.type === 'area') {
        const a = (((i + seed) * 0.754877666) % 1) - 0.5;
        const b = (((i + seed) * 0.569840296) % 1) - 0.5;
        const axis = normalize3(
          cross3(
            l.direction,
            Math.abs(l.direction.y) < 0.9 ? V3(0, 1, 0) : V3(1, 0, 0),
          ),
        );
        const up = normalize3(cross3(axis, l.direction));
        target = add3(
          l.position,
          add3(mul3(axis, a * l.width), mul3(up, b * l.height)),
        );
      } else
        target =
          l.type === 'directional'
            ? add3(sample.position, mul3(l.direction, -10000))
            : l.position;
      const fake = {
        ...l,
        ...(l.type === 'directional' ? {} : { position: target }),
      } as Light3D;
      const lv = lightVector(fake, sample.position);
      if (lv.cone <= 0) continue;
      const shadowOn = rig.shadows.enabled && l.castsShadow !== false;
      const visible =
        !shadowOn ||
        !occluded(
          sample.position,
          lv.direction,
          triangles,
          lv.distance,
          rig.shadows.bias,
        );
      const vis = visible ? 1 : 0;
      visibilitySum += vis;
      lightCount++;
      if (visible) {
        const c = directBRDF(sample, l, lv.direction);
        const factor = (l.intensity * lv.attenuation * lv.cone) / count;
        direct = addColor(direct, scaleColor(c, factor));
      }
    }
  }
  const aoFactor = 1 - (1 - ao) * clamp(rig.ambientOcclusion.strength);
  ambient = scaleColor(ambient, aoFactor);
  const emissive = sample.emissive ?? color(0, 0, 0);
  const raw = addColor(addColor(direct, ambient), emissive);
  const temp = temperatureTint(rig.whiteBalanceKelvin);
  const exposure = Math.pow(2, rig.exposure);
  const radiance = color(
    raw.r * temp.r * exposure,
    raw.g * temp.g * exposure,
    raw.b * temp.b * exposure,
  );
  return {
    radiance,
    direct,
    ambient,
    shadowVisibility: lightCount ? visibilitySum / lightCount : 1,
    ambientOcclusion: ao,
  };
}
export function toneMap(c: Color3, mode: LightingRig3D['toneMapping']): Color3 {
  const f = (x: number) => {
    x = Math.max(0, x);
    if (mode === 'linear') return clamp(x);
    if (mode === 'reinhard') return x / (1 + x);
    const a = 2.51;
    const b = 0.03;
    const c1 = 2.43;
    const d = 0.59;
    const e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c1 * x + d) + e));
  };
  return color(f(c.r), f(c.g), f(c.b));
}
