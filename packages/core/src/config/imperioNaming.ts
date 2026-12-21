/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Império Pro naming contracts (migration Phase 2, PR-A).
 *
 * Single source for the new on-disk/external names and their legacy
 * Gemini-era counterparts. Rule: new names are written, legacy names are
 * still read (dual-read), and removing a legacy fallback is a separate,
 * explicit operator decision — never a silent rename. Anchor modules
 * (`utils/paths.ts`, `config/constants.ts`, `tools/memoryTool.ts`,
 * extension loading, settings schema) import from here instead of
 * hardcoding either spelling, so the rename cannot drift or duplicate.
 *
 * Canonical names decided by the operator: product "Império CLI",
 * config dir `.imperio`, context file `IMPERIO.md`.
 */

export const IMPERIO_PRODUCT_NAME = 'Império CLI';
export const LEGACY_PRODUCT_NAME = 'Gemini CLI';

export const IMPERIO_DIR_NAME = '.imperio';
export const LEGACY_DIR_NAME = '.gemini';

export const IMPERIO_CONTEXT_FILENAME = 'IMPERIO.md';
export const LEGACY_CONTEXT_FILENAME = 'GEMINI.md';

export const IMPERIO_IGNORE_FILENAME = '.imperioignore';
export const LEGACY_IGNORE_FILENAME = '.geminiignore';

export const IMPERIO_EXTENSION_MANIFEST = 'imperio-extension.json';
export const LEGACY_EXTENSION_MANIFEST = 'gemini-extension.json';

/** Settings key: new spelling wins, legacy spelling still accepted. */
export const IMPERIO_IGNORE_SETTING = 'respectImperioIgnore';
export const LEGACY_IGNORE_SETTING = 'respectGeminiIgnore';

/**
 * Candidate names in read-precedence order (new first). Discovery code
 * checks each in order and uses the first that exists; it must never
 * merge new+legacy silently.
 */
export function contextFilenameCandidates(custom?: string): readonly string[] {
  if (custom !== undefined && typeof custom !== 'string') {
    throw new Error(
      'Custom context filename is set to a non-string value ' +
        '(redacted, fail-closed).',
    );
  }
  // eslint-disable-next-line no-control-regex -- control characters are matched intentionally to reject/strip them (fail-closed sanitization)
  if (custom && /[\u0000-\u001f\u007f]/.test(custom)) {
    // A NUL/newline in a filename is a bad paste or an injection
    // attempt into logs/paths; no real context file carries one.
    throw new Error(
      'Custom context filename contains control characters ' + '(fail-closed).',
    );
  }
  if (custom && custom.trim()) {
    // Return the trimmed spelling that was validated: a padded
    // " CONTEXTO.md " previously passed the blank check but was
    // then looked up verbatim, so the file was never found.
    const trimmed = custom.trim();
    if (
      trimmed === '.' ||
      trimmed === '..' ||
      trimmed.endsWith('/') ||
      trimmed.endsWith('\\') ||
      // "docs/." is the same directory spelling with a prefix:
      // only the bare "." was refused, so discovery tried to
      // read the directory itself as the context file.
      trimmed.split(/[/\\]/).at(-1) === '.'
    ) {
      // A directory spelling is not a context filename: discovery
      // would try to read a directory as the context file.
      throw new Error(
        'Custom context filename is a directory spelling (fail-closed).',
      );
    }
    if (
      trimmed.startsWith('/') ||
      trimmed.startsWith('\\') ||
      /^[a-zA-Z]:/.test(trimmed) ||
      trimmed.split(/[/\\]/).some((segment) => segment === '..')
    ) {
      // Absolute or parent-traversing spellings point discovery
      // outside the workspace: a settings file shipped inside a
      // cloned repo could name a file elsewhere on disk and have
      // it read into the prompt. Subpaths inside the workspace
      // ("docs/IMPERIO.md") stay legitimate.
      throw new Error(
        'Custom context filename escapes the workspace (fail-closed).',
      );
    }
    return [trimmed];
  }
  return [IMPERIO_CONTEXT_FILENAME, LEGACY_CONTEXT_FILENAME];
}

export function ignoreFilenameCandidates(): readonly string[] {
  // Ignore rules are the one dual-read that unions: both files apply
  // during the transition so nothing previously ignored becomes visible.
  return [IMPERIO_IGNORE_FILENAME, LEGACY_IGNORE_FILENAME];
}

export function extensionManifestCandidates(): readonly string[] {
  return [IMPERIO_EXTENSION_MANIFEST, LEGACY_EXTENSION_MANIFEST];
}

export function configDirCandidates(): readonly string[] {
  return [IMPERIO_DIR_NAME, LEGACY_DIR_NAME];
}

/**
 * Env aliases: canonical Império name first, legacy Gemini name as
 * fallback. The legacy API key is only ever consumed by the legacy
 * Google adapter; the Império local provider reads no credential.
 */
export const IMPERIO_ENV_ALIASES: Readonly<Record<string, string>> =
  Object.freeze({
    IMPERIO_API_KEY: 'GEMINI_API_KEY',
  });

export function getImperioEnv(
  name: string,
  env: Record<string, string | undefined> = process.env,
): string | undefined {
  if (typeof name !== 'string' || !name) {
    throw new Error('Env name must be a non-empty string (fail-closed).');
  }
  // eslint-disable-next-line no-control-regex -- control characters are matched intentionally to reject/strip them (fail-closed sanitization)
  if (/[\s=\u0000-\u001f\u007f]/.test(name)) {
    // A padded/misspelled name (" IMPERIO_API_KEY ") silently missed
    // both the canonical value and the legacy alias, returning
    // undefined as if no key were configured.
    throw new Error(
      'Env name contains whitespace or control characters (fail-closed).',
    );
  }
  if (!env || typeof env !== 'object' || Array.isArray(env)) {
    throw new Error(
      `${name} cannot be resolved from a non-object env ` +
        '(redacted, fail-closed).',
    );
  }
  // Own-property lookups only: env["toString"] on a plain object
  // resolves through Object.prototype to a function, which was
  // then handed back as if it were a credential value.
  const canonical = Object.hasOwn(env, name) ? env[name] : undefined;
  if (canonical !== undefined && typeof canonical !== 'string') {
    throw new Error(
      `${name} is set to a non-string value (redacted, fail-closed).`,
    );
  }
  if (canonical !== undefined && canonical !== '') {
    // Whitespace refusal is credential-scoped: a generic env value
    // (a path with spaces) is legitimate, an API key never has any.
    const credentialLike =
      Object.hasOwn(IMPERIO_ENV_ALIASES, name) ||
      // Case-insensitive and bare names included: "api_key" and
      // "TOKEN" are credentials too, while "MONKEY" (no separator
      // before KEY) is not.
      /(?:^|_)(?:API_KEY|KEY|TOKEN|SECRET|PASSWORD)$/i.test(name);
    if (canonical.trim() === '' || (credentialLike && /\s/.test(canonical))) {
      // Blank-but-set is a misconfiguration, not a credential and
      // not "unset": returning it handed a whitespace "key" to the
      // legacy adapter, and falling back would resurrect the
      // legacy key the operator meant to replace. Same rule as
      // IMPERIO_PROVIDER in providerSelection. A padded value
      // (" key ") is the same paste error: no credential contains
      // whitespace, so refuse it instead of handing it over.
      throw new Error(
        `${name} is set but blank or whitespace-padded; refusing ` +
          'to use it or fall back to a legacy value (fail-closed).',
      );
    }
    return canonical;
  }
  // Own-property lookup only: IMPERIO_ENV_ALIASES["toString"] and
  // friends resolve through Object.prototype and are not aliases.
  const legacy = Object.hasOwn(IMPERIO_ENV_ALIASES, name)
    ? IMPERIO_ENV_ALIASES[name]
    : undefined;
  const legacyValue =
    legacy && Object.hasOwn(env, legacy) ? env[legacy] : undefined;
  if (legacyValue !== undefined && typeof legacyValue !== 'string') {
    // The canonical value was type-checked above but the legacy
    // fallback was not: a non-string crashed on .trim() below
    // or was handed back as if it were a credential.
    throw new Error(
      `${legacy} is set to a non-string value (redacted, fail-closed).`,
    );
  }
  if (
    legacyValue !== undefined &&
    legacyValue !== '' &&
    /\s/.test(legacyValue)
  ) {
    throw new Error(
      `${legacy} is set but blank or whitespace-padded; refusing ` +
        'to use it as a credential (fail-closed).',
    );
  }
  return legacyValue === '' ? undefined : legacyValue;
}

/** Resolve a settings boolean accepting the legacy key spelling. */
export function resolveRespectIgnore(
  settings: Record<string, unknown> | undefined,
): boolean | undefined {
  if (settings === undefined) {
    return undefined;
  }
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
    // Malformed settings (null, array, string from a bad config
    // merge) silently resolved to "unset" before, letting the
    // caller's default decide instead of failing closed.
    throw new Error(
      'Settings must be an object or undefined (redacted, fail-closed).',
    );
  }
  // Own-property lookups only, same rule as getImperioEnv: an
  // inherited respectGeminiIgnore (prototype chain / polluted
  // prototype) is not a setting the operator wrote and must not
  // resurrect the legacy spelling.
  const current = Object.hasOwn(settings, IMPERIO_IGNORE_SETTING)
    ? settings[IMPERIO_IGNORE_SETTING]
    : undefined;
  if (typeof current === 'boolean') {
    return current;
  }
  if (current !== undefined) {
    // Present but malformed (e.g. the string "false"): the new
    // spelling was explicitly set, so the legacy key must not
    // silently resurrect a value the operator replaced.
    return undefined;
  }
  const legacy = Object.hasOwn(settings, LEGACY_IGNORE_SETTING)
    ? settings[LEGACY_IGNORE_SETTING]
    : undefined;
  return typeof legacy === 'boolean' ? legacy : undefined;
}
