/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  authorizeConnectorAction,
  CONNECTOR_CATALOG,
  resolveConnectorStates,
} from './connectors.js';

describe('connectors', () => {
  it('catalog covers the requested services without duplicates', () => {
    const ids = CONNECTOR_CATALOG.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of [
      'github',
      'microsoft365',
      'vscode',
      'linkedin',
      'facebook',
      'instagram',
      'kwai',
      'tiktok',
      'youtube',
      'canva',
      'vercel',
      'stripe',
      'open-finance',
      'postgresql',
      'whatsapp',
      'aws-s3',
      'aws',
      'google-cloud',
      'azure',
      'cloudflare',
      'hostinger',
      'netlify',
      'railway',
      'render',
      'digitalocean',
      'registro-br',
      'cloudflare-registrar',
      'namecheap',
      'godaddy',
      'wordpress',
      'gmail',
      // Catálogo expandido: cobertura completa por categoria
      'gitlab',
      'oracle-cloud',
      'heroku',
      'locaweb',
      'porkbun',
      'google-drive',
      'dropbox',
      'cloudflare-r2',
      'jira',
      'x-twitter',
      'threads',
      'vimeo',
      'figma',
      'shopify',
      'sendgrid',
      'microsoft-teams',
      'paypal',
      'mercado-pago',
      'pix-bcb',
      'asaas',
      'dynamodb',
      'bigquery',
      'pinecone',
      'google-analytics',
      'sentry',
      'hubspot',
      'rd-station',
      'meta-ads',
      'ollama',
      'openai',
      'anthropic',
      'elevenlabs',
      'runway',
    ]) {
      expect(ids).toContain(id);
    }
  });

  it('expanded catalog covers every category', () => {
    const categories = new Set(CONNECTOR_CATALOG.map((c) => c.category));
    for (const category of [
      'codigo',
      'deploy',
      'nuvem',
      'hospedagem',
      'dominios',
      'armazenamento',
      'produtividade',
      'social',
      'video',
      'design',
      'site',
      'email',
      'mensageria',
      'financeiro',
      'dados',
      'analytics',
      'observabilidade',
      'crm-marketing',
      'ia',
    ]) {
      expect(categories.has(category as never)).toBe(true);
    }
    expect(CONNECTOR_CATALOG.length).toBeGreaterThanOrEqual(150);
  });

  it('never fakes connection and never exposes credential values', () => {
    const states = resolveConnectorStates({
      env: { GITHUB_TOKEN: 'segredo-que-nao-pode-vazar' },
      mcpServerNames: ['postgres'],
    });
    const byId = new Map(states.map((s) => [s.id, s]));
    expect(byId.get('github')?.state).toBe('connected');
    expect(byId.get('github')?.configuredCredentials).toEqual(['GITHUB_TOKEN']);
    expect(byId.get('postgresql')?.detectedVia).toBe('mcp');
    expect(byId.get('vscode')?.state).toBe('connected');
    expect(byId.get('stripe')?.state).toBe('disconnected');
    expect(byId.get('kwai')?.state).toBe('disconnected');
    expect(JSON.stringify(states)).not.toContain('segredo-que-nao-pode-vazar');
  });

  it('hard lock: publish and pay always require user approval', () => {
    const states = resolveConnectorStates({
      env: {
        INSTAGRAM_ACCESS_TOKEN: 'x',
        STRIPE_SECRET_KEY: 'x',
        DATABASE_URL: 'postgres://x',
      },
    });
    const byId = new Map(states.map((s) => [s.id, s]));
    const publish = authorizeConnectorAction(
      'documentation_writer',
      byId.get('instagram')!,
      'publish',
    );
    expect(publish.allowed).toBe(true);
    expect(publish.requiresUserApproval).toBe(true);
    const pay = authorizeConnectorAction(
      'programmer',
      byId.get('stripe')!,
      'pay',
    );
    expect(pay.allowed).toBe(true);
    expect(pay.requiresUserApproval).toBe(true);
    const read = authorizeConnectorAction(
      'architect',
      byId.get('postgresql')!,
      'read',
    );
    expect(read).toMatchObject({ allowed: true, requiresUserApproval: false });
  });

  it('least privilege: reviewer/supervisor never publish or pay, outsiders denied', () => {
    const states = resolveConnectorStates({
      env: { STRIPE_SECRET_KEY: 'x', YOUTUBE_CLIENT_ID: 'x' },
    });
    const byId = new Map(states.map((s) => [s.id, s]));
    expect(
      authorizeConnectorAction('supervisor', byId.get('stripe')!, 'pay')
        .allowed,
    ).toBe(false);
    expect(
      authorizeConnectorAction(
        'security_reviewer',
        byId.get('youtube')!,
        'publish',
      ).allowed,
    ).toBe(false);
    expect(
      authorizeConnectorAction('optimizer', byId.get('stripe')!, 'read')
        .allowed,
    ).toBe(false);
    const disconnected = resolveConnectorStates({}).find(
      (s) => s.id === 'whatsapp',
    )!;
    expect(
      authorizeConnectorAction('programmer', disconnected, 'publish').allowed,
    ).toBe(false);
  });
});
