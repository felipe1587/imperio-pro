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
import { contextFilenameCandidates } from '../config/imperioNaming.js';

// Default state is the dual-read candidate list (IMPERIO.md first,
// legacy GEMINI.md still read), not just the canonical filename.
const DEFAULT_FILENAMES = [...contextFilenameCandidates()];

describe('memoryTool filename helpers', () => {
  afterEach(() => {
    // No argument restores the true dual-read default; passing only
    // DEFAULT_CONTEXT_FILENAME would narrow state for the next test.
    resetImperioMdFilename();
  });

  describe('setImperioMdFilename', () => {
    it('appends to currentImperioMdFilename when a valid new name is provided', () => {
      const newName = 'CUSTOM_CONTEXT.md';
      setImperioMdFilename(newName);
      expect(getAllImperioMdFilenames()).toEqual([
        newName,
        ...DEFAULT_FILENAMES,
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
        ...DEFAULT_FILENAMES,
      ]);
    });

    it('ensures uniqueness when adding names', () => {
      // Already in the default list: adding it again is a no-op.
      setImperioMdFilename(DEFAULT_CONTEXT_FILENAME);
      expect(getAllImperioMdFilenames()).toEqual(DEFAULT_FILENAMES);

      setImperioMdFilename(['NEW.md', 'NEW.md']);
      expect(getAllImperioMdFilenames()).toEqual([
        'NEW.md',
        ...DEFAULT_FILENAMES,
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
      resetImperioMdFilename();
      expect(getAllImperioMdFilenames()).toEqual(DEFAULT_FILENAMES);
    });

    it('handles array reset', () => {
      resetImperioMdFilename(['A.md', 'B.md']);
      expect(getAllImperioMdFilenames()).toEqual(['A.md', 'B.md']);
    });
  });
});
