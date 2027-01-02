/**
 * @license
 * Copyright 2027 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import { describe, expect, it } from 'vitest';
import { evaluateSpatialContinuity } from './spatialContinuity.js';
import { compileProjectLipSync } from './lipSync.js';
import { createProject } from './types.js';
import type { SpatialSceneDefinition } from './spatial3d.js';
describe('spatial and dialogue continuity', () => {
  it('reports camera drift and stable shared object identity', () => {
    const scene: SpatialSceneDefinition = {
      version: 1,
      units: 'meters',
      width: 64,
      height: 64,
      background: { r: 0, g: 0, b: 0 },
      camera: {
        position: { x: 0, y: 0, z: 4 },
        target: { x: 0, y: 0, z: 0 },
        focalLengthMm: 50,
        sensorWidthMm: 36,
        near: 0.1,
        far: 100,
      },
      materials: [],
      meshes: [],
      objects: [{ id: 'prop', meshId: 'mesh' }],
      lighting: {
        lights: [],
        exposure: 0,
        whiteBalanceKelvin: 6500,
        ambientOcclusion: {
          enabled: false,
          strength: 0,
          radius: 1,
          samples: 1,
        },
        shadows: { enabled: false, soft: false, samples: 1, bias: 0.001 },
        toneMapping: 'aces',
      },
    };
    const b = {
      ...scene,
      camera: { ...scene.camera, position: { x: 4, y: 0, z: 4 } },
    };
    const report = evaluateSpatialContinuity(
      [
        { id: 'a', spatialScene: scene },
        { id: 'b', spatialScene: b },
      ],
      { strict: true },
    );
    expect(report.transitions[0].sharedObjectIds).toContain('prop');
    expect(report.ok).toBe(false);
  });
  it('compiles authored viseme cues into a project timeline', () => {
    const project = createProject({
      title: 'test',
      scenes: [
        {
          id: 's1',
          location: 'x',
          action: 'x',
          durationSeconds: 2,
          characterIds: ['hero'],
          dialogue: [
            {
              characterId: 'hero',
              text: 'Oi',
              startSeconds: 0,
              endSeconds: 1,
              visemes: [
                { timeSeconds: 0.1, viseme: 'oh' },
                { timeSeconds: 0.3, viseme: 'aa' },
              ],
            },
          ],
        },
      ],
    });
    const timeline = compileProjectLipSync(project);
    expect(timeline.cues).toHaveLength(2);
    expect(timeline.ready).toBe(true);
  });
});
