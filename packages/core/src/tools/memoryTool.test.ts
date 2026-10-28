/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_CONTEXT_FILENAME,
  getAllContextFilenames,
  resetContextFilenames,
  setContextFilenames,
} from './memoryTool.js';

describe('memoryTool filename helpers', () => {
  afterEach(() => {
    resetContextFilenames(DEFAULT_CONTEXT_FILENAME);
  });

  describe('setContextFilenames', () => {
    it('appends to currentContextFilename when a valid new name is provided', () => {
      const newName = 'CUSTOM_CONTEXT.md';
      setContextFilenames(newName);
      expect(getAllContextFilenames()).toEqual([
        newName,
        DEFAULT_CONTEXT_FILENAME,
      ]);
    });

    it('does not update currentContextFilename if the new name is empty or whitespace', () => {
      const initialNames = getAllContextFilenames();
      setContextFilenames('  ');
      expect(getAllContextFilenames()).toEqual(initialNames);

      setContextFilenames('');
      expect(getAllContextFilenames()).toEqual(initialNames);
    });

    it('handles adding an array of filenames', () => {
      const newNames = ['CUSTOM_CONTEXT.md', 'ANOTHER_CONTEXT.md'];
      setContextFilenames(newNames);
      expect(getAllContextFilenames()).toEqual([
        ...newNames,
        DEFAULT_CONTEXT_FILENAME,
      ]);
    });

    it('ensures uniqueness when adding names', () => {
      setContextFilenames(DEFAULT_CONTEXT_FILENAME);
      expect(getAllContextFilenames()).toEqual([DEFAULT_CONTEXT_FILENAME]);

      setContextFilenames(['NEW.md', 'NEW.md']);
      expect(getAllContextFilenames()).toEqual([
        'NEW.md',
        DEFAULT_CONTEXT_FILENAME,
      ]);
    });
  });

  describe('resetContextFilenames', () => {
    it('replaces all filenames with the provided one', () => {
      setContextFilenames('OTHER.md');
      resetContextFilenames('RESET.md');
      expect(getAllContextFilenames()).toEqual(['RESET.md']);
    });

    it('resets to default if no argument provided', () => {
      resetContextFilenames('OTHER.md');
      resetContextFilenames(DEFAULT_CONTEXT_FILENAME);
      expect(getAllContextFilenames()).toEqual([DEFAULT_CONTEXT_FILENAME]);
    });

    it('handles array reset', () => {
      resetContextFilenames(['A.md', 'B.md']);
      expect(getAllContextFilenames()).toEqual(['A.md', 'B.md']);
    });
  });
});
