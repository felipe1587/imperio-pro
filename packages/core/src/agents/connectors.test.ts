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
      // Provedores de servidores pesquisados pelo usuário
      'dell',
      'battlehost',
      'eveo',
      'hostdime-brasil',
      'ascenty',
      'equinix',
      'ibm-cloud',
      'hostgator',
      'serverspace',
      'cloudways',
      // GPU / renderização / placa de vídeo
      'runpod',
      'vast-ai',
      'lambda-labs',
      'paperspace',
      'coreweave',
      'modal',
      'fal-ai',
      'banana',
      'saladcloud',
      'tensordock',
      'fluidstack',
      'render-network',
      'octanerender-otoy',
      'sheepit',
      'garagefarm',
      'fox-renderfarm',
      'gpu-local',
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
      'servidores',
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
      'gpu',
    ]) {
      expect(categories.has(category as never)).toBe(true);
    }
    expect(CONNECTOR_CATALOG.length).toBeGreaterThanOrEqual(195);
    // Servidor dedicado/colocation/data center tem categoria própria
    expect(
      CONNECTOR_CATALOG.filter((c) => c.category === 'servidores').length,
    ).toBeGreaterThanOrEqual(6);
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
        EVEO_API_TOKEN: 'x',
      },
      confirmedConnectorIds: ['instagram', 'stripe', 'postgresql', 'eveo'],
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
    // Confirmado: trabalho normal (write) também roda sem pedir de novo.
    const write = authorizeConnectorAction(
      'programmer',
      byId.get('postgresql')!,
      'write',
    );
    expect(write).toMatchObject({
      allowed: true,
      requiresUserApproval: false,
    });
    // Contratar servidor dedicado também para na autorização do usuário,
    // e quem revisa/aprova não contrata.
    const contract = authorizeConnectorAction(
      'programmer',
      byId.get('eveo')!,
      'contract',
    );
    expect(contract.allowed).toBe(true);
    expect(contract.requiresUserApproval).toBe(true);
    expect(
      authorizeConnectorAction('supervisor', byId.get('eveo')!, 'contract')
        .allowed,
    ).toBe(false);
  });

  it('least privilege: reviewer/supervisor never publish or pay, outsiders denied', () => {
    const states = resolveConnectorStates({
      env: { STRIPE_SECRET_KEY: 'x', YOUTUBE_CLIENT_ID: 'x' },
      confirmedConnectorIds: ['stripe', 'youtube'],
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

  it('investigador geral: lê conector confirmado, nunca escreve nem age pra fora', () => {
    const states = resolveConnectorStates({
      env: { DATABASE_URL: 'postgres://x', STRIPE_SECRET_KEY: 'x' },
      confirmedConnectorIds: ['postgresql', 'stripe'],
    });
    const byId = new Map(states.map((c) => [c.id, c]));
    expect(
      authorizeConnectorAction(
        'codebase_investigator',
        byId.get('postgresql')!,
        'read',
      ),
    ).toMatchObject({ allowed: true, requiresUserApproval: false });
    expect(
      authorizeConnectorAction(
        'codebase_investigator',
        byId.get('stripe')!,
        'read',
      ).allowed,
    ).toBe(true);
    for (const action of ['write', 'publish', 'pay', 'message'] as const) {
      expect(
        authorizeConnectorAction(
          'codebase_investigator',
          byId.get('postgresql')!,
          action,
        ).allowed,
      ).toBe(false);
    }
    // Não confirmado: nem o investigador lê.
    const unconfirmed = resolveConnectorStates({
      env: { DATABASE_URL: 'postgres://x' },
    }).find((c) => c.id === 'postgresql')!;
    expect(
      authorizeConnectorAction('codebase_investigator', unconfirmed, 'read')
        .allowed,
    ).toBe(false);
  });

  it('simulação social: só e-mail/mensageria, envio sempre com autorização', () => {
    const states = resolveConnectorStates({
      env: {
        GMAIL_CLIENT_ID: 'x',
        WHATSAPP_ACCESS_TOKEN: 'x',
        STRIPE_SECRET_KEY: 'x',
      },
      confirmedConnectorIds: ['gmail', 'whatsapp', 'stripe'],
    });
    const byId = new Map(states.map((c) => [c.id, c]));
    // Enviar simulação por e-mail/mensagem para na autorização.
    expect(
      authorizeConnectorAction(
        'social_engineering_simulator',
        byId.get('gmail')!,
        'message',
      ),
    ).toMatchObject({ allowed: true, requiresUserApproval: true });
    expect(
      authorizeConnectorAction(
        'social_engineering_simulator',
        byId.get('whatsapp')!,
        'publish',
      ),
    ).toMatchObject({ allowed: true, requiresUserApproval: true });
    // Menor privilégio: fora de e-mail/mensageria, sem acesso.
    expect(
      authorizeConnectorAction(
        'social_engineering_simulator',
        byId.get('stripe')!,
        'read',
      ).allowed,
    ).toBe(false);
    // Quem revisa não executa a simulação.
    expect(
      authorizeConnectorAction(
        'security_reviewer',
        byId.get('gmail')!,
        'message',
      ).allowed,
    ).toBe(false);
    expect(
      authorizeConnectorAction('supervisor', byId.get('whatsapp')!, 'publish')
        .allowed,
    ).toBe(false);
  });
});

describe('connectors confirmation gate', () => {
  it('credential present but unconfirmed: no agent accesses, not even read', () => {
    const states = resolveConnectorStates({
      env: { DATABASE_URL: 'postgres://x', GITHUB_TOKEN: 'x' },
    });
    const pg = states.find((c) => c.id === 'postgresql')!;
    expect(pg.state).toBe('connected');
    expect(pg.confirmedByUser).toBe(false);
    expect(pg.accessReleased).toBe(false);
    for (const action of ['read', 'write', 'publish'] as const) {
      const auth = authorizeConnectorAction('programmer', pg, action);
      expect(auth.allowed).toBe(false);
      expect(auth.reason).toContain('confirmação');
    }
    // Local também espera confirmação.
    const vscode = states.find((c) => c.id === 'vscode')!;
    expect(vscode.accessReleased).toBe(false);
    expect(authorizeConnectorAction('programmer', vscode, 'read').allowed).toBe(
      false,
    );
  });

  it('after user confirms, agents work alone; external impact still asks', () => {
    const states = resolveConnectorStates({
      env: { DATABASE_URL: 'postgres://x' },
      confirmedConnectorIds: ['postgresql', 'vscode'],
    });
    const pg = states.find((c) => c.id === 'postgresql')!;
    expect(pg.accessReleased).toBe(true);
    expect(authorizeConnectorAction('programmer', pg, 'read')).toMatchObject({
      allowed: true,
      requiresUserApproval: false,
    });
    expect(authorizeConnectorAction('programmer', pg, 'write')).toMatchObject({
      allowed: true,
      requiresUserApproval: false,
    });
    const vscode = states.find((c) => c.id === 'vscode')!;
    expect(vscode.accessReleased).toBe(true);
  });
});
