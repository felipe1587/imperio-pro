/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 *
 * @license
 */

/** A provider constructor registered under a stable, provider-neutral ID. */
export interface ProviderRegistration<TContext, TProvider> {
  readonly id: string;
  readonly create: (context: TContext) => TProvider;
}

/**
 * Small typed registry for provider construction. Registration is explicit,
 * duplicate IDs fail closed, and unknown IDs never trigger a fallback.
 */
export class ProviderRegistry<TContext, TProvider> {
  private readonly registrations = new Map<
    string,
    ProviderRegistration<TContext, TProvider>
  >();

  register(registration: ProviderRegistration<TContext, TProvider>): this {
    if (!registration || typeof registration !== 'object') {
      throw new TypeError('Provider registration must be an object.');
    }
    const id = registration.id;
    if (typeof id !== 'string' || !/^[a-z][a-z0-9-]{1,63}$/.test(id)) {
      throw new Error('Provider ID is invalid.');
    }
    if (typeof registration.create !== 'function') {
      throw new TypeError('Provider factory must be a function.');
    }
    if (this.registrations.has(id)) {
      throw new Error('Provider is already registered: ' + id);
    }
    this.registrations.set(id, registration);
    return this;
  }

  has(id: string): boolean {
    return this.registrations.has(id);
  }

  create(id: string, context: TContext): TProvider {
    const registration = this.registrations.get(id);
    if (!registration) {
      throw new Error('Provider is not registered: ' + id);
    }
    return registration.create(context);
  }

  list(): readonly string[] {
    return [...this.registrations.keys()];
  }
}
