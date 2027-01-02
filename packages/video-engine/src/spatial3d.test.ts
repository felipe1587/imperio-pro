/**
 * @license
 * Copyright 2027 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import { describe, expect, it } from 'vitest';
import {
  interpolateCamera,
  projectPoint,
  validateSpatialScene,
  V3,
  type SpatialSceneDefinition,
} from './spatial3d.js';
import { renderSpatialScene } from './renderer3d.js';
import { compareLightingRigs } from './lightingContinuity.js';

function fixture(): SpatialSceneDefinition {
  return {
    version: 1,
    units: 'meters',
    width: 64,
    height: 64,
    background: { r: 0.02, g: 0.02, b: 0.03 },
    camera: {
      position: V3(0, 0, 4),
      target: V3(0, 0, 0),
      focalLengthMm: 50,
      sensorWidthMm: 36,
      near: 0.1,
      far: 100,
    },
    materials: [
      { id: 'mat', albedo: { r: 0.8, g: 0.2, b: 0.1 }, roughness: 0.7 },
    ],
    meshes: [
      {
        id: 'triangle',
        materialId: 'mat',
        vertices: [V3(-1, -1, 0), V3(1, -1, 0), V3(0, 1, 0)],
        indices: [0, 1, 2],
      },
    ],
    objects: [{ id: 'hero-mesh', meshId: 'triangle' }],
    lighting: {
      lights: [
        {
          id: 'key',
          type: 'directional',
          color: { r: 1, g: 1, b: 1 },
          intensity: 2,
          direction: V3(0, 0, -1),
          castsShadow: true,
        },
      ],
      exposure: 0,
      whiteBalanceKelvin: 6500,
      ambientOcclusion: { enabled: true, strength: 0.5, radius: 1, samples: 4 },
      shadows: { enabled: true, soft: false, samples: 1, bias: 0.001 },
      toneMapping: 'aces',
    },
  };
}
describe('native spatial engine', () => {
  it('validates authored metre-space scenes', () =>
    expect(validateSpatialScene(fixture())).toEqual([]));
  it('projects world coordinates through a perspective camera', () =>
    expect(projectPoint(V3(0, 0, 0), fixture().camera, 64, 64).visible).toBe(
      true,
    ));
  it('interpolates authored camera keyframes across a shot', () => {
    const camera = fixture().camera;
    camera.keyframes = [
      {
        timeSeconds: 0,
        position: V3(0, 0, 4),
        target: V3(0, 0, 0),
        focalLengthMm: 35,
      },
      {
        timeSeconds: 2,
        position: V3(2, 0, 4),
        target: V3(0, 0, 0),
        focalLengthMm: 70,
      },
    ];
    const middle = interpolateCamera(camera, 1);
    expect(middle.position.x).toBe(1);
    expect(middle.focalLengthMm).toBe(52.5);
  });
  it('rasterizes a local 3D scene into a PPM frame', () => {
    const r = renderSpatialScene(fixture());
    expect(r.ppm.subarray(0, 2).toString()).toBe('P6');
    expect(r.report.triangles).toBe(1);
  });
  it('detects lighting rig drift between shots', () => {
    const a = fixture();
    const b = fixture();
    b.lighting.exposure = 2;
    expect(compareLightingRigs('a', 'b', a, b).ok).toBe(false);
  });
});
