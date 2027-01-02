/**
 * @license
 * Copyright 2027 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  clamp,
  dot3,
  normalize3,
  V3,
  type Light3D,
  type SpatialSceneDefinition,
} from './spatial3d.js';
export interface LightingTransition {
  fromSceneId: string;
  toSceneId: string;
  score: number;
  ok: boolean;
  changedLights: string[];
  shadowDirectionDrift: number;
  exposureDelta: number;
  whiteBalanceDelta: number;
  issues: string[];
}
export interface LightingContinuityReport {
  ok: boolean;
  evaluated: number;
  transitions: LightingTransition[];
  issues: string[];
  basis: 'authored-light-rig';
}
function direction(l: Light3D) {
  return l.type === 'directional' || l.type === 'spot'
    ? normalize3(l.direction)
    : V3();
}
function lightDistance(a: Light3D, b: Light3D): number {
  if (a.type !== b.type) return 1;
  const intensity = Math.abs(Math.log1p(a.intensity) - Math.log1p(b.intensity));
  const colorDelta =
    Math.sqrt(
      (a.color.r - b.color.r) ** 2 +
        (a.color.g - b.color.g) ** 2 +
        (a.color.b - b.color.b) ** 2,
    ) / Math.sqrt(3);
  const dir =
    a.type === 'directional' || a.type === 'spot'
      ? 1 - dot3(direction(a), direction(b))
      : 0;
  const pos =
    'position' in a && 'position' in b
      ? Math.min(
          1,
          Math.sqrt(
            (a.position.x - b.position.x) ** 2 +
              (a.position.y - b.position.y) ** 2 +
              (a.position.z - b.position.z) ** 2,
          ) / 10,
        )
      : 0;
  return clamp(intensity * 0.35 + colorDelta * 0.25 + dir * 0.25 + pos * 0.15);
}
export function compareLightingRigs(
  fromSceneId: string,
  toSceneId: string,
  a: SpatialSceneDefinition,
  b: SpatialSceneDefinition,
  threshold = 0.82,
): LightingTransition {
  const issues: string[] = [];
  const changed: string[] = [];
  const old = new Map(a.lighting.lights.map((l) => [l.id, l]));
  const next = new Map(b.lighting.lights.map((l) => [l.id, l]));
  let scoreSum = 0;
  let count = 0;
  for (const [id, l] of old) {
    const other = next.get(id);
    if (!other) {
      changed.push(id);
      scoreSum += 1;
      count++;
    } else {
      scoreSum += lightDistance(l, other);
      count++;
    }
  }
  for (const [id] of next)
    if (!old.has(id)) {
      changed.push(id);
      scoreSum += 1;
      count++;
    }
  const drift =
    old.size && next.size
      ? Math.max(
          ...[...old.values()]
            .filter((l) => l.type === 'directional' || l.type === 'spot')
            .map((l) => {
              const n = next.get(l.id);
              return n && (n.type === 'directional' || n.type === 'spot')
                ? 1 - dot3(direction(l), direction(n))
                : 1;
            }),
          0,
        )
      : 0;
  const exposureDelta = Math.abs(a.lighting.exposure - b.lighting.exposure);
  const whiteBalanceDelta = Math.abs(
    a.lighting.whiteBalanceKelvin - b.lighting.whiteBalanceKelvin,
  );
  const globalDelta = clamp(
    (exposureDelta / 3) * 0.5 + (whiteBalanceDelta / 6000) * 0.5,
  );
  const lightDelta = count ? scoreSum / count : 0;
  const score = clamp(1 - (lightDelta * 0.8 + globalDelta * 0.2));
  if (changed.length)
    issues.push(`Light inventory changed: ${changed.join(', ')}.`);
  if (drift > 0.12)
    issues.push('Directional light or spotlight direction drifted.');
  if (exposureDelta > 0.75)
    issues.push('Exposure changed by more than 0.75 EV.');
  if (whiteBalanceDelta > 1800)
    issues.push('White balance changed by more than 1800 K.');
  if (score < threshold)
    issues.push('Lighting rig similarity is below the configured threshold.');
  return {
    fromSceneId,
    toSceneId,
    score,
    ok: issues.length === 0,
    changedLights: changed,
    shadowDirectionDrift: drift,
    exposureDelta,
    whiteBalanceDelta,
    issues,
  };
}
export function evaluateLightingContinuity(
  scenes: Array<{ id: string; spatialScene?: SpatialSceneDefinition }>,
  threshold = 0.82,
): LightingContinuityReport {
  const transitions: LightingTransition[] = [];
  const issues: string[] = [];
  for (let i = 1; i < scenes.length; i++) {
    const a = scenes[i - 1];
    const b = scenes[i];
    if (!a.spatialScene && !b.spatialScene) continue;
    if (!a.spatialScene || !b.spatialScene) {
      issues.push(
        `Lighting continuity cannot compare ${a.id} to ${b.id}: one scene has no authored 3D lighting rig.`,
      );
      continue;
    }
    const result = compareLightingRigs(
      a.id,
      b.id,
      a.spatialScene,
      b.spatialScene,
      threshold,
    );
    transitions.push(result);
    for (const issue of result.issues)
      issues.push(`${a.id} → ${b.id}: ${issue}`);
  }
  return {
    ok: issues.length === 0,
    evaluated: transitions.length,
    transitions,
    issues,
    basis: 'authored-light-rig',
  };
}
