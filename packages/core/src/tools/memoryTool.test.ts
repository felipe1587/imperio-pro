/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_CONTEXT_FILENAME,
  getAllImperioMdFilenames,
  resetImperioMdFilename,
  setImperioMdFilename,
} from './memoryTool.js';

describe('memoryTool filename helpers', () => {
  afterEach(() => {
    resetImperioMdFilename(DEFAULT_CONTEXT_FILENAME);
  });

  describe('setImperioMdFilename', () => {
    it('appends to currentImperioMdFilename when a valid new name is provided', () => {
      const newName = 'CUSTOM_CONTEXT.md';
      setImperioMdFilename(newName);
      expect(getAllImperioMdFilenames()).toEqual([
        newName,
        DEFAULT_CONTEXT_FILENAME,
      ]);
    });

    it('does not update currentImperioMdFilename if the new name is empty or whitespace', () => {
      const initialNames = getAllImperioMdFilenames();
      setImperioMdFilename('  ');
      expect(getAllImperioMdFilenames()).toEqual(initialNames);

      setImperioMdFilename('');
      expect(getAllImperioMdFilenames()).toEqual(initialNames);
    });

    it('handles adding an array of filenames', () => {
      const newNames = ['CUSTOM_CONTEXT.md', 'ANOTHER_CONTEXT.md'];
      setImperioMdFilename(newNames);
      expect(getAllImperioMdFilenames()).toEqual([
        ...newNames,
        DEFAULT_CONTEXT_FILENAME,
      ]);
    });

    it('ensures uniqueness when adding names', () => {
      setImperioMdFilename(DEFAULT_CONTEXT_FILENAME);
      expect(getAllImperioMdFilenames()).toEqual([DEFAULT_CONTEXT_FILENAME]);

      setImperioMdFilename(['NEW.md', 'NEW.md']);
      expect(getAllImperioMdFilenames()).toEqual([
        'NEW.md',
        DEFAULT_CONTEXT_FILENAME,
      ]);
    });
  });

  describe('resetImperioMdFilename', () => {
    it('replaces all filenames with the provided one', () => {
      setImperioMdFilename('OTHER.md');
      resetImperioMdFilename('RESET.md');
      expect(getAllImperioMdFilenames()).toEqual(['RESET.md']);
    });

    it('resets to default if no argument provided', () => {
      resetImperioMdFilename('OTHER.md');
      resetImperioMdFilename(DEFAULT_CONTEXT_FILENAME);
      expect(getAllImperioMdFilenames()).toEqual([DEFAULT_CONTEXT_FILENAME]);
    });

    it('handles array reset', () => {
      resetImperioMdFilename(['A.md', 'B.md']);
      expect(getAllImperioMdFilenames()).toEqual(['A.md', 'B.md']);
    });
  });
});
