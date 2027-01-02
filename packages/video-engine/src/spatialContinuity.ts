/**
 * @license
 * Copyright 2027 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  dot3,
  normalize3,
  sub3,
  length3,
  type SpatialSceneDefinition,
} from './spatial3d.js';
export interface SpatialTransitionReport {
  fromSceneId: string;
  toSceneId: string;
  sharedObjectIds: string[];
  missingObjectIds: string[];
  cameraPositionDrift: number | null;
  cameraDirectionDrift: number | null;
  objectPositionDrift: Record<string, number>;
  score: number;
  ok: boolean;
  issues: string[];
}
export interface SpatialContinuityReport {
  ok: boolean;
  evaluated: number;
  transitions: SpatialTransitionReport[];
  issues: string[];
  basis: 'authored-spatial-scene';
}
type SceneLike = {
  id: string;
  objectIds?: string[];
  spatialScene?: SpatialSceneDefinition;
};
function positions(scene: SpatialSceneDefinition) {
  return new Map(
    scene.objects.map((o) => [
      o.id,
      o.transform?.position ?? { x: 0, y: 0, z: 0 },
    ]),
  );
}
export function evaluateSpatialContinuity(
  scenes: SceneLike[],
  options: {
    maxCameraDriftMeters?: number;
    maxObjectDriftMeters?: number;
    strict?: boolean;
  } = {},
): SpatialContinuityReport {
  const transitions: SpatialTransitionReport[] = [];
  const issues: string[] = [];
  for (let i = 1; i < scenes.length; i++) {
    const a = scenes[i - 1];
    const b = scenes[i];
    const as = a.spatialScene;
    const bs = b.spatialScene;
    if (!as || !bs) continue;
    const am = positions(as);
    const bm = positions(bs);
    const shared = [...am.keys()].filter((id) => bm.has(id));
    const missing = (a.objectIds ?? []).filter(
      (id) => !(b.objectIds ?? []).includes(id),
    );
    const drift: Record<string, number> = {};
    for (const id of shared)
      drift[id] = length3(sub3(am.get(id)!, bm.get(id)!));
    const cp = length3(sub3(as.camera.position, bs.camera.position));
    const cd =
      1 -
      dot3(
        normalize3(sub3(as.camera.target, as.camera.position)),
        normalize3(sub3(bs.camera.target, bs.camera.position)),
      );
    const mo = Math.max(0, ...Object.values(drift));
    const score = Math.max(
      0,
      1 -
        Math.min(1, cp / (options.maxCameraDriftMeters ?? 2)) * 0.35 -
        Math.min(1, mo / (options.maxObjectDriftMeters ?? 1)) * 0.45 -
        Math.min(1, cd) * 0.2,
    );
    const local: string[] = [];
    if (options.strict && cp > (options.maxCameraDriftMeters ?? 2))
      local.push('Camera position changes beyond the continuity threshold.');
    if (options.strict && mo > (options.maxObjectDriftMeters ?? 1))
      local.push(
        'A shared object changes position beyond the continuity threshold.',
      );
    if (missing.length)
      local.push('Object identity leaves the next shot: ' + missing.join(', '));
    transitions.push({
      fromSceneId: a.id,
      toSceneId: b.id,
      sharedObjectIds: shared,
      missingObjectIds: missing,
      cameraPositionDrift: cp,
      cameraDirectionDrift: cd,
      objectPositionDrift: drift,
      score,
      ok: local.length === 0,
      issues: local,
    });
    issues.push(...local.map((x) => a.id + ' -> ' + b.id + ': ' + x));
  }
  return {
    ok: issues.length === 0,
    evaluated: transitions.length,
    transitions,
    issues,
    basis: 'authored-spatial-scene',
  };
}
