/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 *
 * @license
 */

import { describe, expect, it, vi } from 'vitest';
import { ProviderRegistry } from './providerRegistry.js';

describe('ProviderRegistry', () => {
  it('registers and creates a provider through its typed factory', () => {
    const create = vi.fn((context: { endpoint: string }) => ({
      endpoint: context.endpoint,
    }));
    const registry = new ProviderRegistry<
      { endpoint: string },
      { endpoint: string }
    >();

    registry.register({ id: 'imperio-local', create });

    expect(registry.has('imperio-local')).toBe(true);
    expect(registry.list()).toEqual(['imperio-local']);
    expect(
      registry.create('imperio-local', { endpoint: 'http://127.0.0.1' }),
    ).toEqual({
      endpoint: 'http://127.0.0.1',
    });
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('rejects duplicate IDs instead of replacing an existing provider', () => {
    const registry = new ProviderRegistry<void, string>();
    registry.register({ id: 'imperio-local', create: () => 'local' });

    expect(() =>
      registry.register({ id: 'imperio-local', create: () => 'replacement' }),
    ).toThrow(/already registered/);
    expect(registry.create('imperio-local', undefined)).toBe('local');
  });

  it('fails closed for unknown IDs and invalid registration data', () => {
    const registry = new ProviderRegistry<void, string>();

    expect(() => registry.create('legacy-google', undefined)).toThrow(
      /not registered/,
    );
    expect(() =>
      registry.register({ id: 'Invalid Provider', create: () => 'x' }),
    ).toThrow(/invalid/);
    expect(() =>
      registry.register({ id: 'bad-factory', create: null as never }),
    ).toThrow(/factory/);
  });
});
