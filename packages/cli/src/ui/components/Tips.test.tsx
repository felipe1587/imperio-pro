/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { render } from '../../test-utils/render.js';
import { Tips } from './Tips.js';
import { describe, it, expect, vi } from 'vitest';
import type { Config } from '@imperio-pro/imperio-pro-core';

describe('Tips', () => {
  it.each([
    { fileCount: 0, description: 'renders all tips when no context file exists' },
    { fileCount: 5, description: 'renders fewer tips when context files exist' },
  ])('$description', async ({ fileCount }) => {
    const config = {
      getContextFileCount: vi.fn().mockReturnValue(fileCount),
    } as unknown as Config;

    const { lastFrame, unmount } = await render(<Tips config={config} />);
    expect(lastFrame()).toMatchSnapshot();
    unmount();
  });
});
