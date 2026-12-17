# Imperio Pro — plano acionável de migração

> Gerado automaticamente a partir dos inventários. Esta etapa não altera
> referências do código de produto.

## Resumo

- Arquivos de texto examinados: 3019
- Arquivos com referências: 737
- Correspondências por grupos (podem se sobrepor): 5115
- Deep scan: 0 FAIL; 16 WARN

## Decisões de migração

- Corrigir primeiro findings FAIL de identidade/branding/automação inválida,
  após conferir contexto e diff.
- Revisar para migrar referências de identidade antiga, instalações, links,
  imagens de builder e registries legados, uma por uma.
- Preservar até existir substituto validado: APIs/SDKs/modelos Gemini, Google
  Cloud/Vertex, autenticação, arquivos .gemini, GEMINI.md e manifests
  gemini-extension.json que ainda tenham consumidores.
- Não remover fallback de segredo: GEMINI_CLI_ROBOT_GITHUB_PAT até pessoa
  autorizada confirmar IMPERIO_PRO_ROBOT_GITHUB_PAT nos secrets e os workflows
  dependentes passarem.

## Findings profundos por arquivo e linha

- [WARN] .github/workflows/chained_e2e.yml:41 — Legacy GitHub robot secret
  fallback. Keep until IMPERIO_PRO_ROBOT_GITHUB_PAT is confirmed configured in
  repository secrets.
  - Trecho: secret:
    '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- [WARN] .github/workflows/chained_e2e.yml:124 — Legacy GitHub robot secret
  fallback. Keep until IMPERIO_PRO_ROBOT_GITHUB_PAT is confirmed configured in
  repository secrets.
  - Trecho: token:
    '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- [WARN] .github/workflows/ci.yml:47 — Legacy GitHub robot secret fallback. Keep
  until IMPERIO_PRO_ROBOT_GITHUB_PAT is confirmed configured in repository
  secrets.
  - Trecho: secret:
    '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- [WARN] .github/workflows/docs-audit.yml:51 — Legacy GitHub robot secret
  fallback. Keep until IMPERIO_PRO_ROBOT_GITHUB_PAT is confirmed configured in
  repository secrets.
  - Trecho: token:
    '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- [WARN] .github/workflows/imperio-pro-bot-brain.yml:276 — Legacy GitHub robot
  secret fallback. Keep until IMPERIO_PRO_ROBOT_GITHUB_PAT is confirmed
  configured in repository secrets.
  - Trecho: FALLBACK_PAT:
    '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- [WARN] .github/workflows/release-manual.yml:128 — Legacy GitHub robot secret
  fallback. Keep until IMPERIO_PRO_ROBOT_GITHUB_PAT is confirmed configured in
  repository secrets.
  - Trecho: github-release-token:
    '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- [WARN] .github/workflows/release-nightly.yml:141 — Legacy GitHub robot secret
  fallback. Keep until IMPERIO_PRO_ROBOT_GITHUB_PAT is confirmed configured in
  repository secrets.
  - Trecho: github-release-token:
    '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- [WARN] .github/workflows/release-nightly.yml:162 — Legacy GitHub robot secret
  fallback. Keep until IMPERIO_PRO_ROBOT_GITHUB_PAT is confirmed configured in
  repository secrets.
  - Trecho: github-token:
    '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- [WARN] .github/workflows/release-notes.yml:72 — Legacy GitHub robot secret
  fallback. Keep until IMPERIO_PRO_ROBOT_GITHUB_PAT is confirmed configured in
  repository secrets.
  - Trecho: GH_TOKEN:
    '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- [WARN] .github/workflows/release-notes.yml:111 — Legacy GitHub robot secret
  fallback. Keep until IMPERIO_PRO_ROBOT_GITHUB_PAT is confirmed configured in
  repository secrets.
  - Trecho: token:
    '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- [WARN] .github/workflows/release-patch-1-create-pr.yml:87 — Legacy GitHub
  robot secret fallback. Keep until IMPERIO_PRO_ROBOT_GITHUB_PAT is confirmed
  configured in repository secrets.
  - Trecho: GH_TOKEN:
    '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- [WARN] .github/workflows/release-patch-3-release.yml:195 — Legacy GitHub robot
  secret fallback. Keep until IMPERIO_PRO_ROBOT_GITHUB_PAT is confirmed
  configured in repository secrets.
  - Trecho: github-release-token:
    '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- [WARN] .github/workflows/release-promote.yml:260 — Legacy GitHub robot secret
  fallback. Keep until IMPERIO_PRO_ROBOT_GITHUB_PAT is confirmed configured in
  repository secrets.
  - Trecho: github-release-token:
    '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- [WARN] .github/workflows/release-promote.yml:334 — Legacy GitHub robot secret
  fallback. Keep until IMPERIO_PRO_ROBOT_GITHUB_PAT is confirmed configured in
  repository secrets.
  - Trecho: github-release-token:
    '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- [WARN] .github/workflows/release-promote.yml:408 — Legacy GitHub robot secret
  fallback. Keep until IMPERIO_PRO_ROBOT_GITHUB_PAT is confirmed configured in
  repository secrets.
  - Trecho: GIT_PUSH_TOKEN:
    '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- [WARN] .github/workflows/release-promote.yml:428 — Legacy GitHub robot secret
  fallback. Keep until IMPERIO_PRO_ROBOT_GITHUB_PAT is confirmed configured in
  repository secrets.
  - Trecho: github-token:
    '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'

## Alertas de configuração

### WARN registro privado Wombat (0)

### WARN imagem builder Google Gemini compartilhada (0)

### WARN fallback para segredo legado de automação (17)

- .github/workflows/chained_e2e.yml:41: secret:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/chained_e2e.yml:124: token:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/ci.yml:47: secret:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/docs-audit.yml:51: token:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/imperio-pro-bot-brain.yml:276: FALLBACK_PAT:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-manual.yml:128: github-release-token:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-nightly.yml:141: github-release-token:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-nightly.yml:162: github-token:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-notes.yml:72: GH_TOKEN:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-notes.yml:111: token:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-patch-1-create-pr.yml:87: GH_TOKEN:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-patch-3-release.yml:195: github-release-token:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-promote.yml:260: github-release-token:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-promote.yml:334: github-release-token:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-promote.yml:408: GIT_PUSH_TOKEN:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-promote.yml:428: github-token:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- scripts/approve-migration-closeout.mjs:158: '- Não remover fallback de
  segredo: GEMINI_CLI_ROBOT_GITHUB_PAT até pessoa autorizada confirmar
  IMPERIO_PRO_ROBOT_GITHUB_PAT nos secrets e os workflows dependentes
  passarem.',

### WARN redirecionamento de registry @google (0)

## Inventário completo por grupo

### Gemini API / SDK / modelo — 1302 linhas em 346 arquivos

- .gemini/skills/behavioral-evals/references/running.md:22: export
  GEMINI_API_KEY=$(grep '^GEMINI_API_KEY=' .env | cut -d '=' -f2) && RUN_EVALS=1
  npx vitest run --config evals/vitest.config.ts <file_name>
- .gemini/skills/imperio-reference-auditor/SKILL.md:15: 6. Distinguish active
  Gemini API/Google Cloud integrations and compatibility paths from stale
  Imperio Pro branding. Do not rename APIs, secrets, config directories,
  telemetry fields, or package integrations solely because their names contain
  'Gemini' or 'Google'; first trace their consumers and migration impact.
- .github/actions/run-imperio-pro/action.yml:77: GEMINI_API_KEY:
  '${{ inputs.gemini_api_key }}'
- .github/actions/run-imperio-pro/action.yml:78: GOOGLE_GENAI_USE_VERTEXAI:
  '${{ inputs.use_vertex_ai }}'
- .github/actions/run-tests/action.yml:25: GEMINI_API_KEY:
  '${{ inputs.gemini_api_key }}'
- .github/actions/verify-release/action.yml:100: GEMINI_API_KEY:
  '${{ inputs.gemini_api_key }}'
- .github/workflows/chained_e2e.yml:170: GEMINI_API_KEY:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/chained_e2e.yml:217: GEMINI_API_KEY:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/chained_e2e.yml:295: GEMINI_API_KEY:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/chained_e2e.yml:343: GEMINI_API_KEY:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/chained_e2e.yml:345: GEMINI_MODEL: 'gemini-3-pro-preview'
- .github/workflows/ci.yml:443: GEMINI_API_KEY: '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/community-report.yml:181: gemini_api_key:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/community-report.yml:182: use_vertex_ai:
  '${{ vars.GOOGLE_GENAI_USE_VERTEXAI }}'
- .github/workflows/deflake.yml:65: GEMINI_API_KEY:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/deflake.yml:110: GEMINI_API_KEY:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/deflake.yml:166: GEMINI_API_KEY:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/docs-audit.yml:36: gemini_api_key:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/eval-pr.yml:155: GEMINI_API_KEY:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/eval.yml:30: GEMINI_API_KEY:
  '${{ secrets.EVAL_GEMINI_API_KEY }}'
- .github/workflows/evals-nightly.yml:70: GEMINI_API_KEY:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/evals-nightly.yml:72: GEMINI_MODEL: '${{ matrix.model }}'
- .github/workflows/imperio-pro-automated-issue-dedup.yml:96: gemini_api_key:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/imperio-pro-automated-issue-dedup.yml:97: use_vertex_ai:
  '${{ vars.GOOGLE_GENAI_USE_VERTEXAI }}'
- .github/workflows/imperio-pro-automated-issue-dedup.yml:110: "-e",
  "GEMINI_API_KEY",
- .github/workflows/imperio-pro-automated-issue-dedup.yml:120: "GEMINI_API_KEY":
  "${{ secrets.GEMINI_API_KEY }}",
- .github/workflows/imperio-pro-automated-issue-triage.yml:165: gemini_api_key:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/imperio-pro-automated-issue-triage.yml:166: use_vertex_ai:
  '${{ vars.GOOGLE_GENAI_USE_VERTEXAI }}'
- .github/workflows/imperio-pro-bot-brain.yml:123: GEMINI_API_KEY:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/imperio-pro-bot-brain.yml:125: GEMINI_MODEL:
  'gemini-3-flash-preview'
- .github/workflows/imperio-pro-bot-brain.yml:175: GEMINI_API_KEY:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/imperio-pro-bot-brain.yml:177: GEMINI_MODEL:
  'gemini-3-flash-preview'
- .github/workflows/imperio-pro-scheduled-issue-dedup.yml:57: gemini_api_key:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/imperio-pro-scheduled-issue-dedup.yml:58: use_vertex_ai:
  '${{ vars.GOOGLE_GENAI_USE_VERTEXAI }}'
- .github/workflows/imperio-pro-scheduled-issue-dedup.yml:71: "-e",
  "GEMINI_API_KEY",
- .github/workflows/imperio-pro-scheduled-issue-dedup.yml:81: "GEMINI_API_KEY":
  "${{ secrets.GEMINI_API_KEY }}",
- .github/workflows/imperio-pro-scheduled-issue-triage.yml:182: GEMINI_MODEL:
  'gemini-3-flash-preview'
- .github/workflows/imperio-pro-scheduled-issue-triage.yml:189: gemini_api_key:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/imperio-pro-scheduled-issue-triage.yml:190: use_vertex_ai:
  '${{ vars.GOOGLE_GENAI_USE_VERTEXAI }}'
- .github/workflows/imperio-pro-scheduled-issue-triage.yml:306: GEMINI_MODEL:
  'gemini-3-flash-preview'
- .github/workflows/imperio-pro-scheduled-issue-triage.yml:313: gemini_api_key:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/imperio-pro-scheduled-issue-triage.yml:314: use_vertex_ai:
  '${{ vars.GOOGLE_GENAI_USE_VERTEXAI }}'
- .github/workflows/release-manual.yml:114: gemini_api_key:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/release-manual.yml:133: gemini_api_key:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/release-nightly.yml:101: gemini_api_key:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/release-nightly.yml:147: gemini_api_key:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/release-notes.yml:94: gemini_api_key:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/release-patch-3-release.yml:182: gemini_api_key:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/release-patch-3-release.yml:198: gemini_api_key:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/release-promote.yml:202: gemini_api_key:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/release-promote.yml:264: gemini_api_key:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/release-promote.yml:338: gemini_api_key:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/test-build-binary.yml:145: GEMINI_API_KEY:
  '${{ secrets.GEMINI_API_KEY }}'
- .github/workflows/verify-release.yml:55: gemini_api_key:
  '${{ secrets.GEMINI_API_KEY }}'
- CONTRIBUTING.md:189: with a value of 'GEMINI_API_KEY' and set that to a valid
  API key that you have
- README.md:117: ### Option 2: Gemini API Key
- README.md:128: export GEMINI_API_KEY="YOUR_API_KEY"
- README.md:145: export GOOGLE_GENAI_USE_VERTEXAI=true
- docs/CONTRIBUTING.md:189: with a value of 'GEMINI_API_KEY' and set that to a
  valid API key that you have
- docs/behavioral-evals.md:178: cross-env GEMINI_MODEL=gemini-2.5-pro npx vitest
  run --config evals/vitest.config.ts --reporter=json
  --outputFile="evals/logs/eval-logs-gemini-2.5-pro/report.json"
- docs/changelogs/index.md:256: - **Gemma 4 by Default:** Enabled Gemma 4 models
  by default via the Gemini API
- docs/changelogs/index.md:899: Gemini API key via a new dialog, eliminating the
  need for environment
- docs/cli/generation-settings.md:136: | 'generateContentConfig' | 'object' |
  The configuration object passed to the '@google/genai' SDK. |
- docs/cli/model-routing.md:50: 2. **'GEMINI_MODEL' environment variable:** If
  the '--model' flag is not used,
- docs/cli/model-routing.md:51: the CLI will use the model specified in the
  'GEMINI_MODEL' environment
- docs/cli/sandbox.md:238: no external network access at all and can't reach the
  Gemini API.
- docs/cli/settings.md:168: | Gemma Models | 'experimental.gemma' | Enable
  access to Gemma 4 models via Gemini API. | 'true' |
- docs/cli/settings.md:179: | Enable Gemma Model Router |
  'experimental.gemmaModelRouter.enabled' | Enable the Gemma Model Router
  (experimental). Requires a local endpoint serving Gemma via the Gemini API
  using LiteRT-LM shim. | 'false' |
- docs/cli/telemetry.md:502: API logs capture requests, responses, and errors
  from Gemini API.
- docs/cli/telemetry.md:506: Request sent to Gemini API.
- docs/cli/telemetry.md:520: Response received from Gemini API.
- docs/cli/token-caching.md:4: API key authentication (Gemini API key or Vertex
  AI). This feature reuses
- docs/cli/token-caching.md:10: - API key users (Gemini API key)
- docs/core/index.md:4: Gemini API, manages tools, and processes requests sent
  from 'packages/cli'. For
- docs/core/index.md:27: - **Gemini API interaction:** Securely communicating
  with the Google Gemini API,
- docs/core/index.md:47: - **API key management:** It handles the
  'GEMINI_API_KEY' and ensures it's used
- docs/core/index.md:48: securely when communicating with the Gemini API.
- docs/core/local-model-routing.md:25: and accessed via the Gemini API. If you
  cannot use the 'imperio gemma setup'
- docs/get-started/authentication.mdx:25: | AI Studio user with a Gemini API key
  | [Use Gemini API Key](#gemini-api) | No |
- docs/get-started/authentication.mdx:27: | [Headless mode](#headless) |
  [Use Gemini API Key](#gemini-api) or<br /> [Vertex AI](#vertex-ai) | No (for
  Gemini API Key)<br /> [Yes](#set-gcp) (for Vertex AI) |
- docs/get-started/authentication.mdx:76: ## Use Gemini API key
  <a id="gemini-api"></a>
- docs/get-started/authentication.mdx:81: To authenticate and use Imperio Pro
  with a Gemini API key:
- docs/get-started/authentication.mdx:86: 2. Set the 'GEMINI_API_KEY'
  environment variable to your key. For example:
- docs/get-started/authentication.mdx:92: # Replace YOUR_GEMINI_API_KEY with the
  key from AI Studio
- docs/get-started/authentication.mdx:93: export
  GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
- docs/get-started/authentication.mdx:100: # Replace YOUR_GEMINI_API_KEY with
  the key from AI Studio
- docs/get-started/authentication.mdx:101:
  $env:GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
- docs/get-started/authentication.mdx:116: 4. Select **Use Gemini API key**.
- docs/get-started/authentication.mdx:167: If you have previously set
  'GOOGLE_API_KEY' or 'GEMINI_API_KEY', you must unset
- docs/get-started/authentication.mdx:174: unset GOOGLE_API_KEY GEMINI_API_KEY
- docs/get-started/authentication.mdx:181: Remove-Item Env:\GOOGLE_API_KEY,
  Env:\GEMINI_API_KEY -ErrorAction Ignore
- docs/get-started/authentication.mdx:210: If you have previously set
  'GOOGLE_API_KEY' or 'GEMINI_API_KEY', you must unset
- docs/get-started/authentication.mdx:217: unset GOOGLE_API_KEY GEMINI_API_KEY
- docs/get-started/authentication.mdx:224: Remove-Item Env:\GOOGLE_API_KEY,
  Env:\GEMINI_API_KEY -ErrorAction Ignore
- docs/get-started/authentication.mdx:412: # Add other variables like
  GEMINI_API_KEY as needed
- docs/get-started/authentication.mdx:423: # Add other variables like
  GEMINI_API_KEY as needed
- docs/get-started/authentication.mdx:453: - [Use Gemini API Key](#gemini-api)
- docs/github-actions.md:8: Before running the workflow, add a repository secret
  named 'GEMINI_API_KEY'. The
- docs/hooks/best-practices.md:435: | **Data Exfiltration** | A hook could read
  your input (prompts), output (code), or environment variables
  ('GEMINI_API_KEY') and send them to a remote server. |
- docs/npm.md:44: '@google/genai' implements the Gemini provider, while
  '@google-cloud/\*' and
- docs/npm.md:63: This package contains the core logic for interacting with the
  Gemini API. It is
- docs/reference/configuration.md:2077: - **Description:** Enable access to
  Gemma 4 models via Gemini API.
- docs/reference/configuration.md:2219: local endpoint serving Gemma via the
  Gemini API using LiteRT-LM shim.
- docs/reference/configuration.md:2664: credentials such as 'GEMINI_API_KEY' or
  Google Cloud variables.
- docs/reference/configuration.md:2703: - **'GEMINI_API_KEY'**:
- docs/reference/configuration.md:2704: - Your API key for the Gemini API.
- docs/reference/configuration.md:2709: - **'GEMINI_MODEL'**:
- docs/reference/configuration.md:2712: - Example: 'export
  GEMINI_MODEL="gemini-3-flash-preview"' (Windows PowerShell:
- docs/reference/configuration.md:2713:
  '$env:GEMINI_MODEL="gemini-3-flash-preview"')
- docs/reference/configuration.md:2786: - Specifies the API version to use for
  Gemini API requests.
- docs/reference/configuration.md:2791: - Overrides the default base URL for
  Gemini API requests (when using
- docs/resources/faq.md:53: This feature is available for API key users (Gemini
  API key or Google Cloud
- docs/resources/quota-and-pricing.md:23: | **Gemini API key** | Free tier
  (Unpaid) | 250 requests |
- docs/resources/quota-and-pricing.md:62: ### Log in with Gemini API Key
  (unpaid)
- docs/resources/quota-and-pricing.md:64: If you are using a Gemini API key, you
  can also benefit from a free tier. This
- docs/resources/quota-and-pricing.md:71:
  [Gemini API Rate Limits](https://ai.google.dev/gemini-api/docs/rate-limits).
- docs/resources/quota-and-pricing.md:148: To do this, log in using a Gemini API
  key or Vertex AI.
- docs/resources/quota-and-pricing.md:164: ### Gemini API key
- docs/resources/quota-and-pricing.md:173:
  [Gemini API Rate Limits](https://ai.google.dev/gemini-api/docs/rate-limits),
- docs/resources/quota-and-pricing.md:174:
  [Gemini API Pricing](https://ai.google.dev/gemini-api/docs/pricing)
- docs/resources/tos-privacy.md:48: | Gemini Developer API Key | Gemini API -
  Unpaid Services |
  [Gemini API Terms of Service - Unpaid Services](https://ai.google.dev/gemini-api/terms#unpaid-services)
  | [Google Privacy Policy](https://policies.google.com/privacy) |
- docs/resources/tos-privacy.md:49: | Gemini Developer API Key | Gemini API -
  Paid Services |
  [Gemini API Terms of Service - Paid Services](https://ai.google.dev/gemini-api/terms#paid-services)
  | [Google Privacy Policy](https://policies.google.com/privacy) |
- docs/resources/tos-privacy.md:74: ## 2. If you have signed in with a Gemini
  API key to the Gemini Developer API
- docs/resources/tos-privacy.md:76: If you are using a Gemini API key for
  authentication with the
- docs/resources/tos-privacy.md:81:
  [Gemini API Terms of Service](https://ai.google.dev/gemini-api/terms). These
- docs/resources/tos-privacy.md:84:
  [Gemini API Terms of Service - Unpaid Services](https://ai.google.dev/gemini-api/terms#unpaid-services).
- docs/resources/tos-privacy.md:86:
  [Gemini API Terms of Service - Paid Services](https://ai.google.dev/gemini-api/terms#paid-services).
- docs/resources/tos-privacy.md:90: ## 3. If you have signed in with a Gemini
  API key to the Vertex AI GenAI API
- docs/resources/tos-privacy.md:92: If you are using a Gemini API key for
  authentication with a
- docs/resources/troubleshooting.md:48: Gemini API key from
- docs/tools/mcp-server.md:229: - Core project keys: 'GEMINI_API_KEY',
  'GOOGLE_API_KEY', etc.
- docs/tools/mcp-server.md:672: 4. **Name sanitization:** Tool names are cleaned
  to meet Gemini API
- docs/tools/mcp-server.md:707: Tool parameter schemas undergo sanitization for
  Gemini API compatibility:
- docs/tools/mcp-server.md:990: properties ('$schema', 'additionalProperties')
  for Gemini API compatibility
- docs/tools/web-fetch.md:26: - **Processing:** Uses the Gemini API's
  'urlContext' for retrieval.
- docs/tools/web-search.md:19: - **Processing:** The Gemini API processes the
  search results before returning a
- evals/test-helper.ts:28: \* Can be overridden by setting the GEMINI_MODEL
  environment variable.
- evals/test-helper.ts:31: process.env['GEMINI_MODEL'] ||
  PREVIEW_GEMINI_FLASH_MODEL;
- evals/test-helper.ts:262: model: process.env['GEMINI_MODEL'] || 'unknown',
- examples/workflows/imperio-pro-assistant.yml:28: gemini_api_key:
  '${{ secrets.GEMINI_API_KEY }}'
- iMPERIO.md:23: - 'packages/core': Backend logic, Gemini API orchestration,
  prompt
- integration-tests/acp-env-auth.test.ts:53:
  'GEMINI_API_KEY=test-key-from-env\n',
- integration-tests/acp-env-auth.test.ts:64: GEMINI_API_KEY: undefined,
- integration-tests/acp-env-auth.test.ts:129: GEMINI_API_KEY: undefined,
- integration-tests/acp-env-auth.test.ts:156: 'Gemini API key is missing or not
  configured.',
- integration-tests/acp-telemetry.test.ts:70: GEMINI_API_KEY: 'fake-key',
- integration-tests/browser-policy.test.ts:232: GEMINI_API_KEY: 'fake-key',
- integration-tests/context-fidelity.test.ts:11: import { FinishReason,
  GenerateContentResponse } from '@google/genai';
- integration-tests/context-fidelity.test.ts:116: GEMINI_API_KEY: 'mock-key',
- integration-tests/mcp-resources.test.ts:85: env: { GEMINI_API_KEY: 'dummy' },
- integration-tests/mcp-resources.test.ts:171: env: { GEMINI_API_KEY: 'dummy' },
- integration-tests/mcp_server_cyclic_schema.test.ts:12: \* the Gemini API call
  would fail for such tools because the schema was
- integration-tests/mcp_server_cyclic_schema.test.ts:13: \* passed not as a JSON
  string but using the Gemini API's tool parameter
- integration-tests/mcp_server_cyclic_schema.test.ts:15: \* If this test fails,
  it's likely because either the GenAI SDK or Gemini API
- integration-tests/mcp_server_cyclic_schema.test.ts:19: \* the Gemini API call
  (as FunctionDeclaration objects). It may be appropriate
- integration-tests/mcp_server_cyclic_schema.test.ts:21: \* GCLI filters in sync
  with the Gemini API restrictions and behavior.
- integration-tests/resume-gc.test.ts:11: import { FinishReason,
  GenerateContentResponse } from '@google/genai';
- integration-tests/resume-gc.test.ts:96: GEMINI_API_KEY: 'mock-key',
- integration-tests/test-mcp-support.test.ts:60: env: { GEMINI_API_KEY: 'dummy'
  },
- memory-tests/memory-usage.test.ts:34: GEMINI_API_KEY: 'fake-memory-test-key',
- package-lock.json:1385: "node_modules/@google/genai": {
- package-lock.json:1387: "resolved":
  "https://registry.npmjs.org/@google/genai/-/genai-1.30.0.tgz",
- package-lock.json:1406: "node_modules/@google/genai/node_modules/gaxios": {
- package-lock.json:1421:
  "node_modules/@google/genai/node_modules/gcp-metadata": {
- package-lock.json:1435:
  "node_modules/@google/genai/node_modules/google-auth-library": {
- package-lock.json:1453:
  "node_modules/@google/genai/node_modules/google-logging-utils": {
- package-lock.json:1462: "node_modules/@google/genai/node_modules/gtoken": {
- package-lock.json:1475: "node_modules/@google/genai/node_modules/node-fetch":
  {
- package-lock.json:18089: "@google/genai": "1.30.0",
- package-lock.json:18537: "@google/genai": "1.30.0",
- package-lock.json:18757: "@google/genai": "1.30.0",
- packages/a2a-server/package.json:39: "@google/genai": "1.30.0",
- packages/a2a-server/src/agent/task.ts:71: import type { PartUnion, Part as
  genAiPart } from '@google/genai';
- packages/a2a-server/src/config/config.test.ts:110:
  vi.stubEnv('GEMINI_API_KEY', 'test-key');
- packages/a2a-server/src/config/config.test.ts:470:
  vi.stubEnv('GEMINI_API_KEY', '');
- packages/a2a-server/src/config/config.test.ts:649:
  vi.stubEnv('GEMINI_API_KEY', 'test-gca-key');
- packages/a2a-server/src/config/config.test.ts:704:
  vi.stubEnv('GEMINI_API_KEY', 'test-key');
- packages/a2a-server/src/config/config.ts:19: PREVIEW_GEMINI_MODEL,
- packages/a2a-server/src/config/config.ts:355: model: PREVIEW_GEMINI_MODEL,
- packages/a2a-server/src/config/config.ts:714: } else if
  (getEnvLocal('GEMINI_API_KEY')) {
- packages/a2a-server/src/config/config.ts:715: logger.info('[${logPrefix}]
  Using Gemini API Key');
- packages/a2a-server/src/config/config.ts:718: getEnvLocal('GEMINI_API_KEY'),
- packages/a2a-server/src/config/config.ts:721: const errorMessage =
  '[${logPrefix}] Unable to set GeneratorConfig. Please provide a GEMINI_API_KEY
  or set USE_CCPA.';
- packages/a2a-server/src/config/rce_vulnerability.test.ts:76:
  'GEMINI_API_KEY=safe-key-123;rm -rf /\nGOOGLE_CLOUD_PROJECT=my-project\n',
- packages/a2a-server/src/config/rce_vulnerability.test.ts:80:
  vi.stubEnv('GEMINI_API_KEY', '');
- packages/a2a-server/src/config/rce_vulnerability.test.ts:87:
  expect(envVars['GEMINI_API_KEY']).toBeUndefined();
- packages/a2a-server/src/config/rce_vulnerability.test.ts:89:
  expect(process.env['GEMINI_API_KEY']).toBeFalsy();
- packages/a2a-server/src/config/workspace_trust.test.ts:31:
  vi.stubEnv('GEMINI_API_KEY', 'dummy-key-for-eval');
- packages/a2a-server/src/utils/testing_utils.ts:15: DEFAULT_GEMINI_MODEL,
- packages/a2a-server/src/utils/testing_utils.ts:81: getActiveModel:
  vi.fn().mockReturnValue(DEFAULT_GEMINI_MODEL),
- packages/cli/package.json:35: "@google/genai": "1.30.0",
- packages/cli/src/acp/acpRpcDispatcher.ts:55: name: 'Gemini API key',
- packages/cli/src/acp/acpSession.test.ts:35: import { type Part, FinishReason }
  from '@google/genai';
- packages/cli/src/acp/acpSession.ts:45: import type { Part, FunctionCall } from
  '@google/genai';
- packages/cli/src/acp/acpSessionManager.test.ts:27: GEMINI_MODEL_ALIAS_AUTO,
- packages/cli/src/acp/acpSessionManager.test.ts:221: modelId:
  GEMINI_MODEL_ALIAS_AUTO,
- packages/cli/src/acp/acpSessionManager.test.ts:278: it('should fail session
  creation if Gemini API key is missing', async () => {
- packages/cli/src/acp/acpSessionManager.test.ts:299: message: 'Gemini API key
  is missing or not configured.',
- packages/cli/src/acp/acpSessionManager.ts:96: // Extra validation for Gemini
  API key
- packages/cli/src/acp/acpSessionManager.ts:103: authErrorMessage = 'Gemini API
  key is missing or not configured.';
- packages/cli/src/acp/acpUtils.ts:13: GEMINI_MODEL_ALIAS_AUTO,
- packages/cli/src/acp/acpUtils.ts:14: DEFAULT_GEMINI_MODEL,
- packages/cli/src/acp/acpUtils.ts:18: PREVIEW_GEMINI_MODEL,
- packages/cli/src/acp/acpUtils.ts:265: const preferredModel = config.getModel()
  || GEMINI_MODEL_ALIAS_AUTO;
- packages/cli/src/acp/acpUtils.ts:296: value: GEMINI_MODEL_ALIAS_AUTO,
- packages/cli/src/acp/acpUtils.ts:297: title:
  getDisplayString(GEMINI_MODEL_ALIAS_AUTO),
- packages/cli/src/acp/acpUtils.ts:308: value: DEFAULT_GEMINI_MODEL,
- packages/cli/src/acp/acpUtils.ts:309: title:
  getDisplayString(DEFAULT_GEMINI_MODEL),
- packages/cli/src/acp/acpUtils.ts:324: : PREVIEW_GEMINI_MODEL;
- packages/cli/src/config/auth.test.ts:29: vi.stubEnv('GEMINI_API_KEY',
  undefined);
- packages/cli/src/config/auth.test.ts:53: description: 'should return null for
  USE_GEMINI if GEMINI_API_KEY is set',
- packages/cli/src/config/auth.test.ts:55: envs: { GEMINI_API_KEY: 'test-key' },
- packages/cli/src/config/auth.test.ts:60: 'should return an error message for
  USE_GEMINI if GEMINI_API_KEY is not set',
- packages/cli/src/config/auth.test.ts:64: 'When using Gemini API, you must
  specify the GEMINI_API_KEY environment variable.\n' +
- packages/cli/src/config/auth.ts:22: const key = process.env['GEMINI_API_KEY']
  || (await loadApiKey());
- packages/cli/src/config/auth.ts:25: 'When using Gemini API, you must specify
  the GEMINI_API_KEY environment variable.\n' +
- packages/cli/src/config/config.integration.test.ts:66:
  vi.stubEnv('GEMINI_API_KEY', 'test-api-key');
- packages/cli/src/config/config.test.ts:174: const originalGeminiModel =
  process.env['GEMINI_MODEL'];
- packages/cli/src/config/config.test.ts:179: delete
  process.env['GEMINI_MODEL'];
- packages/cli/src/config/config.test.ts:202: process.env['GEMINI_MODEL'] =
  originalGeminiModel;
- packages/cli/src/config/config.test.ts:204: delete
  process.env['GEMINI_MODEL'];
- packages/cli/src/config/config.test.ts:783: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/config/config.test.ts:1507: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/config/config.test.ts:1661: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/config/config.test.ts:1956: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/config/config.test.ts:2020: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/config/config.test.ts:2074: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/config/config.test.ts:2108: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/config/config.test.ts:2146: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/config/config.test.ts:2180: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/config/config.test.ts:2218: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/config/config.test.ts:2272: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/config/config.test.ts:2466: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/config/config.test.ts:2671: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/config/config.test.ts:2961: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/config/config.test.ts:3041: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/config/config.test.ts:3486: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/config/config.test.ts:3569: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/config/config.test.ts:3608: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/config/config.test.ts:3666: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/config/config.test.ts:3844: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/config/config.ts:34: GEMINI_MODEL_ALIAS_AUTO,
- packages/cli/src/config/config.ts:854: const defaultModel =
  GEMINI_MODEL_ALIAS_AUTO;
- packages/cli/src/config/config.ts:856: argv.model ||
  process.env['GEMINI_MODEL'] || settings.model?.name;
- packages/cli/src/config/config.ts:866: specifiedModel ===
  GEMINI_MODEL_ALIAS_AUTO
- packages/cli/src/config/settings-env-isolation.test.ts:54: delete
  process.env['GEMINI_API_KEY'];
- packages/cli/src/config/settings-env-isolation.test.ts:68:
  vi.mocked(fs.readFileSync).mockReturnValue('GEMINI_API_KEY=local');
- packages/cli/src/config/settings-env-isolation.test.ts:76:
  expect(process.env['GEMINI_API_KEY']).toBe('local');
- packages/cli/src/config/settings-env-isolation.test.ts:77: delete
  process.env['GEMINI_API_KEY'];
- packages/cli/src/config/settings-env-isolation.test.ts:90: if (ps ===
  workspaceEnv) return 'GEMINI_API_KEY=local';
- packages/cli/src/config/settings-env-isolation.test.ts:91: if (ps === homeEnv)
  return 'GEMINI_API_KEY=home';
- packages/cli/src/config/settings-env-isolation.test.ts:102:
  expect(process.env['GEMINI_API_KEY']).toBe('home');
- packages/cli/src/config/settings-env-isolation.test.ts:103: delete
  process.env['GEMINI_API_KEY'];
- packages/cli/src/config/settings-env-isolation.test.ts:111:
  vi.mocked(fs.readFileSync).mockReturnValue('GEMINI_API_KEY=gemini-local');
- packages/cli/src/config/settings-env-isolation.test.ts:119:
  expect(process.env['GEMINI_API_KEY']).toBe('gemini-local');
- packages/cli/src/config/settings-env-isolation.test.ts:120: delete
  process.env['GEMINI_API_KEY'];
- packages/cli/src/config/settings-env-isolation.test.ts:128:
  vi.mocked(fs.readFileSync).mockReturnValue('GEMINI_API_KEY=local');
- packages/cli/src/config/settings-env-isolation.test.ts:137:
  expect(process.env['GEMINI_API_KEY']).toBeUndefined();
- packages/cli/src/config/settings-env-isolation.test.ts:145:
  vi.mocked(fs.readFileSync).mockReturnValue('GEMINI_API_KEY=home');
- packages/cli/src/config/settings-env-isolation.test.ts:154:
  expect(process.env['GEMINI_API_KEY']).toBe('home');
- packages/cli/src/config/settings-env-isolation.test.ts:155: delete
  process.env['GEMINI_API_KEY'];
- packages/cli/src/config/settings-env-isolation.test.ts:170: if (ps ===
  deepEnv) return 'GEMINI_API_KEY=deep';
- packages/cli/src/config/settings-env-isolation.test.ts:171: if (ps ===
  parentEnv) return 'GEMINI_API_KEY=parent';
- packages/cli/src/config/settings-env-isolation.test.ts:172: if (ps ===
  homeEnv) return 'GEMINI_API_KEY=home';
- packages/cli/src/config/settings-env-isolation.test.ts:182:
  expect(process.env['GEMINI_API_KEY']).toBe('home');
- packages/cli/src/config/settings-env-isolation.test.ts:183: delete
  process.env['GEMINI_API_KEY'];
- packages/cli/src/config/settings-env-isolation.test.ts:193:
  'GEMINI_API_KEY=home\nOTHER_VAR=secret',
- packages/cli/src/config/settings-env-isolation.test.ts:203:
  expect(process.env['GEMINI_API_KEY']).toBe('home');
- packages/cli/src/config/settings-env-isolation.test.ts:205: delete
  process.env['GEMINI_API_KEY'];
- packages/cli/src/config/settings-env-isolation.test.ts:213:
  vi.mocked(fs.readFileSync).mockReturnValue('GEMINI_API_KEY=local');
- packages/cli/src/config/settings-env-isolation.test.ts:222:
  expect(process.env['GEMINI_API_KEY']).toBeUndefined();
- packages/cli/src/config/settings-env-isolation.test.ts:230:
  vi.mocked(fs.readFileSync).mockReturnValue('GEMINI_API_KEY=local');
- packages/cli/src/config/settings-env-isolation.test.ts:239:
  expect(process.env['GEMINI_API_KEY']).toBeUndefined();
- packages/cli/src/config/settings.test.ts:1998: return
  'DEBUG=true\nDEBUG_MODE=1\nGEMINI_API_KEY=test-key';
- packages/cli/src/config/settings.test.ts:2314: delete
  process.env['GEMINI_API_KEY']; // reset
- packages/cli/src/config/settings.test.ts:2354: return
  'TESTTEST=1234\nGEMINI_API_KEY=test-key';
- packages/cli/src/config/settings.test.ts:2368:
  expect(process.env['GEMINI_API_KEY']).toEqual('test-key');
- packages/cli/src/config/settings.test.ts:2391:
  expect(process.env['GEMINI_API_KEY']).toEqual('test-key');
- packages/cli/src/config/settings.test.ts:2407:
  expect(process.env['GEMINI_API_KEY']).toEqual('test-key');
- packages/cli/src/config/settings.test.ts:2417: // GEMINI_API_KEY is in the
  whitelist, so it should be loaded.
- packages/cli/src/config/settings.test.ts:2418:
  expect(process.env['GEMINI_API_KEY']).toEqual('test-key');
- packages/cli/src/config/settings.test.ts:2433:
  expect(process.env['GEMINI_API_KEY']).toEqual('test-key');
- packages/cli/src/config/settings.test.ts:3926: delete
  process.env['GEMINI_API_KEY'];
- packages/cli/src/config/settings.test.ts:3952:
  'FOO=bar\nGEMINI_API_KEY=secret',
- packages/cli/src/config/settings.test.ts:3960: // If sandboxed and untrusted,
  FOO should NOT be loaded, but GEMINI_API_KEY should be.
- packages/cli/src/config/settings.test.ts:3962:
  expect(process.env['GEMINI_API_KEY']).toBe('secret');
- packages/cli/src/config/settings.test.ts:3972:
  vi.mocked(fs.readFileSync).mockReturnValue('GEMINI_API_KEY=secret');
- packages/cli/src/config/settings.test.ts:3979:
  expect(process.env['GEMINI_API_KEY']).toBe('secret');
- packages/cli/src/config/settings.test.ts:3991:
  vi.mocked(fs.readFileSync).mockReturnValue('GEMINI_API_KEY=secret');
- packages/cli/src/config/settings.test.ts:3998:
  expect(process.env['GEMINI_API_KEY']).toEqual('secret');
- packages/cli/src/config/settings.test.ts:4010:
  vi.mocked(fs.readFileSync).mockReturnValue('GEMINI_API_KEY=secret');
- packages/cli/src/config/settings.test.ts:4017:
  expect(process.env['GEMINI_API_KEY']).toEqual('secret');
- packages/cli/src/config/settings.test.ts:4032: GEMINI_API_KEY=secret-key
- packages/cli/src/config/settings.test.ts:4042:
  expect(process.env['GEMINI_API_KEY']).toBe('secret-key');
- packages/cli/src/config/settings.test.ts:4059:
  'GEMINI_API_KEY=${maliciousPayload}',
- packages/cli/src/config/settings.test.ts:4068:
  expect(process.env['GEMINI_API_KEY']).toBe('key-whoami-id-');
- packages/cli/src/config/settings.test.ts:4083:
  'GEMINI_API_KEY=${complexPayload}',
- packages/cli/src/config/settings.test.ts:4091:
  expect(process.env['GEMINI_API_KEY']).toBe(
- packages/cli/src/config/settings.test.ts:4125:
  GEMINI_API_KEY=un-sanitized;key!
- packages/cli/src/config/settings.test.ts:4134:
  expect(process.env['GEMINI_API_KEY']).toBe('un-sanitized;key!');
- packages/cli/src/config/settings.ts:93: 'GEMINI_API_KEY',
- packages/cli/src/config/settingsSchema.test.ts:496: 'Enable the Gemma Model
  Router (experimental). Requires a local endpoint serving Gemma via the Gemini
  API using LiteRT-LM shim.',
- packages/cli/src/config/settingsSchema.ts:2097: description: 'Enable access to
  Gemma 4 models via Gemini API.',
- packages/cli/src/config/settingsSchema.ts:2366: 'Enable the Gemma Model Router
  (experimental). Requires a local endpoint serving Gemma via the Gemini API
  using LiteRT-LM shim.',
- packages/cli/src/config/trustedFolders.test.ts:539: fs.writeFileSync(envPath,
  'GEMINI_API_KEY=secret', 'utf-8');
- packages/cli/src/config/trustedFolders.test.ts:541:
  vi.stubEnv('GEMINI_API_KEY', '');
- packages/cli/src/config/trustedFolders.test.ts:549:
  expect(process.env['GEMINI_API_KEY']).toBe('');
- packages/cli/src/imperio.test.tsx:701: process.env['GEMINI_API_KEY'] =
  'test-key';
- packages/cli/src/imperio.test.tsx:707: delete process.env['GEMINI_API_KEY'];
- packages/cli/src/imperio.test.tsx:766: process.env['GEMINI_API_KEY'] =
  'test-key';
- packages/cli/src/imperio.test.tsx:772: delete process.env['GEMINI_API_KEY'];
- packages/cli/src/imperio.test.tsx:820: process.env['GEMINI_API_KEY'] =
  'test-key';
- packages/cli/src/imperio.test.tsx:826: delete process.env['GEMINI_API_KEY'];
- packages/cli/src/imperio.test.tsx:1041: process.env['GEMINI_API_KEY'] =
  'test-key';
- packages/cli/src/imperio.test.tsx:1047: delete process.env['GEMINI_API_KEY'];
- packages/cli/src/imperio.test.tsx:1387: process.env['GEMINI_API_KEY'] =
  'test-key';
- packages/cli/src/imperio.test.tsx:1395: delete process.env['GEMINI_API_KEY'];
- packages/cli/src/imperio.test.tsx:1420: process.env['GEMINI_API_KEY'] =
  'test-key';
- packages/cli/src/imperio.test.tsx:1428: delete process.env['GEMINI_API_KEY'];
- packages/cli/src/imperio.test.tsx:1465: process.env['GEMINI_API_KEY'] =
  'test-key';
- packages/cli/src/imperio.test.tsx:1471: delete process.env['GEMINI_API_KEY'];
- packages/cli/src/nonInteractiveCli.test.ts:28: import type { Part } from
  '@google/genai';
- packages/cli/src/nonInteractiveCli.ts:43: import type { Content, Part } from
  '@google/genai';
- packages/cli/src/nonInteractiveCliAgentSession.test.ts:27: import type { Part
  } from '@google/genai';
- packages/cli/src/nonInteractiveCliAgentSession.ts:51: import type { Part }
  from '@google/genai';
- packages/cli/src/nonInteractiveCliCommands.ts:7: import type { PartListUnion }
  from '@google/genai';
- packages/cli/src/services/prompt-processors/atFileProcessor.test.ts:13: import
  type { PartUnion } from '@google/genai';
- packages/cli/src/services/prompt-processors/shellProcessor.test.ts:19: import
  { createPartFromText } from '@google/genai';
- packages/cli/src/services/prompt-processors/types.ts:8: import type {
  PartUnion } from '@google/genai';
- packages/cli/src/test-utils/AppRig.tsx:251: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/cli/src/test-utils/AppRig.tsx:254: if
  (!process.env['GEMINI_API_KEY']) {
- packages/cli/src/test-utils/AppRig.tsx:256: 'GEMINI_API_KEY must be set in the
  environment for live model tests.',
- packages/cli/src/test-utils/AppRig.tsx:316: apiKey:
  process.env['GEMINI_API_KEY'] || 'test-api-key',
- packages/cli/src/ui/AppContainer.tsx:1111: // We skip validation for Gemini
  API key here because it might be stored
- packages/cli/src/ui/auth/ApiAuthDialog.test.tsx:64:
  vi.stubEnv('GEMINI_API_KEY', '');
- packages/cli/src/ui/auth/ApiAuthDialog.tsx:109: Enter Gemini API Key
- packages/cli/src/ui/auth/ApiAuthDialog.tsx:113: Please enter your Gemini API
  key. It will be securely stored in your
- packages/cli/src/ui/auth/AuthDialog.test.tsx:88: vi.stubEnv('GEMINI_API_KEY',
  undefined as unknown as string);
- packages/cli/src/ui/auth/AuthDialog.test.tsx:209: vi.stubEnv('GEMINI_API_KEY',
  'test-key');
- packages/cli/src/ui/auth/AuthDialog.test.tsx:212: desc: 'from GEMINI_API_KEY
  env var',
- packages/cli/src/ui/auth/AuthDialog.test.tsx:297: vi.stubEnv('GEMINI_API_KEY',
  'test-key-from-env');
- packages/cli/src/ui/auth/AuthDialog.test.tsx:313: vi.stubEnv('GEMINI_API_KEY',
  ''); // Empty string
- packages/cli/src/ui/auth/AuthDialog.test.tsx:329: //
  process.env['GEMINI_API_KEY'] is not set
- packages/cli/src/ui/auth/AuthDialog.test.tsx:345: vi.stubEnv('GEMINI_API_KEY',
  'test-key-from-env');
- packages/cli/src/ui/auth/AuthDialog.tsx:71: label: 'Use Gemini API Key',
- packages/cli/src/ui/auth/AuthDialog.tsx:109: if
  (process.env['GEMINI_API_KEY']) {
- packages/cli/src/ui/auth/AuthDialog.tsx:173: // whether GEMINI_API_KEY env var
  or a stored key exists.
- packages/cli/src/ui/auth/**snapshots**/ApiAuthDialog.test.tsx.snap:6: │ Enter
  Gemini API Key │
- packages/cli/src/ui/auth/**snapshots**/ApiAuthDialog.test.tsx.snap:8: │ Please
  enter your Gemini API key. It will be securely stored in your system keychain.
  │
- packages/cli/src/ui/auth/**snapshots**/AuthDialog.test.tsx.snap:10: │
  (selected) Sign in with Google(not selected) Use Gemini API Key(not selected)
  Vertex AI │
- packages/cli/src/ui/auth/**snapshots**/AuthDialog.test.tsx.snap:31: │
  (selected) Sign in with Google(not selected) Use Gemini API Key(not selected)
  Vertex AI │
- packages/cli/src/ui/auth/**snapshots**/AuthDialog.test.tsx.snap:50: │
  (selected) Use Gemini API Key │
- packages/cli/src/ui/auth/useAuth.test.tsx:39: delete
  process.env['GEMINI_API_KEY'];
- packages/cli/src/ui/auth/useAuth.test.tsx:179: process.env['GEMINI_API_KEY'] =
  'env-key';
- packages/cli/src/ui/auth/useAuth.test.tsx:185: 'Existing API key detected
  (GEMINI_API_KEY)',
- packages/cli/src/ui/auth/useAuth.test.tsx:237: process.env['GEMINI_API_KEY'] =
  'env-key';
- packages/cli/src/ui/auth/useAuth.test.tsx:253: process.env['GEMINI_API_KEY'] =
  'env-key';
- packages/cli/src/ui/auth/useAuth.ts:35: // If using Gemini API key, we don't
  validate it here as we might need to prompt for it.
- packages/cli/src/ui/auth/useAuth.ts:72: const envKey =
  process.env['GEMINI_API_KEY'];
- packages/cli/src/ui/auth/useAuth.ts:99: if (process.env['GEMINI_API_KEY']) {
- packages/cli/src/ui/auth/useAuth.ts:101: 'Existing API key detected
  (GEMINI_API_KEY). Select "Gemini API Key" option to use it.',
- packages/cli/src/ui/commands/chatCommand.test.ts:11: import type { Content }
  from '@google/genai';
- packages/cli/src/ui/commands/mcpCommand.test.ts:19: import type { CallableTool
  } from '@google/genai';
- packages/cli/src/ui/components/ModelDialog.test.tsx:14: DEFAULT_GEMINI_MODEL,
- packages/cli/src/ui/components/ModelDialog.test.tsx:15:
  GEMINI_MODEL_ALIAS_AUTO,
- packages/cli/src/ui/components/ModelDialog.test.tsx:18: PREVIEW_GEMINI_MODEL,
- packages/cli/src/ui/components/ModelDialog.test.tsx:102:
  mockGetModel.mockReturnValue(GEMINI_MODEL_ALIAS_AUTO);
- packages/cli/src/ui/components/ModelDialog.test.tsx:157:
  expect(output).not.toContain(DEFAULT_GEMINI_MODEL);
- packages/cli/src/ui/components/ModelDialog.test.tsx:158:
  expect(output).not.toContain(PREVIEW_GEMINI_MODEL);
- packages/cli/src/ui/components/ModelDialog.test.tsx:193: if (val ===
  DEFAULT_GEMINI_MODEL) return 'Formatted Pro Model';
- packages/cli/src/ui/components/ModelDialog.test.tsx:237:
  GEMINI_MODEL_ALIAS_AUTO,
- packages/cli/src/ui/components/ModelDialog.test.tsx:258: // Now in manual
  view. Default selection is first item (DEFAULT_GEMINI_MODEL)
- packages/cli/src/ui/components/ModelDialog.test.tsx:265:
  expect(mockSetModel).toHaveBeenCalledWith(DEFAULT_GEMINI_MODEL, true);
- packages/cli/src/ui/components/ModelDialog.test.tsx:295:
  GEMINI_MODEL_ALIAS_AUTO,
- packages/cli/src/ui/components/ModelDialog.test.tsx:335:
  expect(lastFrame()).toContain(DEFAULT_GEMINI_MODEL);
- packages/cli/src/ui/components/ModelDialog.test.tsx:355:
  mockGetModel.mockReturnValue(DEFAULT_GEMINI_MODEL);
- packages/cli/src/ui/components/ModelDialog.test.tsx:357: if (val ===
  DEFAULT_GEMINI_MODEL) return 'My Custom Model Display';
- packages/cli/src/ui/components/ModelDialog.test.tsx:394:
  expect(output).toContain(PREVIEW_GEMINI_MODEL);
- packages/cli/src/ui/components/ModelDialog.test.tsx:420: it('uses custom tools
  model when Gemini 3.1 IS launched and auth is Gemini API Key', async () => {
- packages/cli/src/ui/components/ModelDialog.tsx:13: PREVIEW_GEMINI_MODEL,
- packages/cli/src/ui/components/ModelDialog.tsx:17: DEFAULT_GEMINI_MODEL,
- packages/cli/src/ui/components/ModelDialog.tsx:20: GEMINI_MODEL_ALIAS_AUTO,
- packages/cli/src/ui/components/ModelDialog.tsx:66: const preferredModel =
  config?.getModel() || GEMINI_MODEL_ALIAS_AUTO;
- packages/cli/src/ui/components/ModelDialog.tsx:91: DEFAULT_GEMINI_MODEL,
- packages/cli/src/ui/components/ModelDialog.tsx:94: PREVIEW_GEMINI_MODEL,
- packages/cli/src/ui/components/ModelDialog.tsx:164: value:
  GEMINI_MODEL_ALIAS_AUTO,
- packages/cli/src/ui/components/ModelDialog.tsx:165: title:
  getDisplayString(GEMINI_MODEL_ALIAS_AUTO),
- packages/cli/src/ui/components/ModelDialog.tsx:171: key:
  GEMINI_MODEL_ALIAS_AUTO,
- packages/cli/src/ui/components/ModelDialog.tsx:226: value:
  DEFAULT_GEMINI_MODEL,
- packages/cli/src/ui/components/ModelDialog.tsx:227: title:
  getDisplayString(DEFAULT_GEMINI_MODEL),
- packages/cli/src/ui/components/ModelDialog.tsx:228: key: DEFAULT_GEMINI_MODEL,
- packages/cli/src/ui/components/ModelDialog.tsx:260: : PREVIEW_GEMINI_MODEL;
- packages/cli/src/ui/components/ProQuotaDialog.test.tsx:14:
  PREVIEW_GEMINI_MODEL,
- packages/cli/src/ui/components/ProQuotaDialog.test.tsx:140:
  failedModel={PREVIEW_GEMINI_MODEL}
- packages/cli/src/ui/components/ProQuotaDialog.test.tsx:141:
  fallbackModel={PREVIEW_GEMINI_MODEL}
- packages/cli/src/ui/hooks/atCommandProcessor.ts:8: import type {
  PartListUnion, PartUnion } from '@google/genai';
- packages/cli/src/ui/hooks/slashCommandProcessor.ts:14: import { type
  PartListUnion } from '@google/genai';
- packages/cli/src/ui/hooks/useExecutionLifecycle.ts:25: import { type
  PartListUnion } from '@google/genai';
- packages/cli/src/ui/hooks/useGeminiStream.test.tsx:61: import type { Part,
  PartListUnion } from '@google/genai';
- packages/cli/src/ui/hooks/useGeminiStream.ts:71: import { type Part, type
  PartListUnion, FinishReason } from '@google/genai';
- packages/cli/src/ui/hooks/usePromptCompletion.ts:14: import type { Content }
  from '@google/genai';
- packages/cli/src/ui/hooks/useQuotaAndFallback.test.ts:29:
  PREVIEW_GEMINI_MODEL,
- packages/cli/src/ui/hooks/useQuotaAndFallback.test.ts:31:
  DEFAULT_GEMINI_MODEL,
- packages/cli/src/ui/hooks/useQuotaAndFallback.test.ts:884:
  PREVIEW_GEMINI_MODEL,
- packages/cli/src/ui/hooks/useQuotaAndFallback.test.ts:925:
  PREVIEW_GEMINI_MODEL,
- packages/cli/src/ui/hooks/useQuotaAndFallback.test.ts:967:
  PREVIEW_GEMINI_MODEL,
- packages/cli/src/ui/hooks/useQuotaAndFallback.test.ts:1007:
  PREVIEW_GEMINI_MODEL,
- packages/cli/src/ui/hooks/useQuotaAndFallback.test.ts:1050:
  PREVIEW_GEMINI_MODEL,
- packages/cli/src/ui/hooks/useQuotaAndFallback.test.ts:1194:
  PREVIEW_GEMINI_MODEL,
- packages/cli/src/ui/hooks/useQuotaAndFallback.test.ts:1195:
  DEFAULT_GEMINI_MODEL,
- packages/cli/src/ui/hooks/useQuotaAndFallback.test.ts:1232:
  PREVIEW_GEMINI_MODEL,
- packages/cli/src/ui/hooks/useQuotaAndFallback.ts:17: VALID_GEMINI_MODELS,
- packages/cli/src/ui/hooks/useQuotaAndFallback.ts:177:
  VALID_GEMINI_MODELS.has(failedModel)
- packages/cli/src/ui/hooks/useQuotaAndFallback.ts:188: } else if
  (VALID_GEMINI_MODELS.has(failedModel)) {
- packages/cli/src/ui/hooks/useSessionBrowser.ts:28: import type { Part } from
  '@google/genai';
- packages/cli/src/ui/hooks/useSessionResume.ts:20: import type { Part } from
  '@google/genai';
- packages/cli/src/ui/hooks/useVoiceMode.ts:128: process.env['GEMINI_API_KEY']
  ||
- packages/cli/src/ui/hooks/useVoiceMode.ts:169: 'Cloud voice mode requires a
  GEMINI_API_KEY. Please set it in your environment or ~/.gemini/.env.',
- packages/cli/src/ui/privacy/GeminiPrivacyNotice.test.tsx:32:
  expect(lastFrame()).toContain('Gemini API Key Notice');
- packages/cli/src/ui/privacy/GeminiPrivacyNotice.test.tsx:33:
  expect(lastFrame()).toContain('By using the Gemini API');
- packages/cli/src/ui/privacy/GeminiPrivacyNotice.tsx:30: Gemini API Key Notice
- packages/cli/src/ui/privacy/GeminiPrivacyNotice.tsx:34: By using the Gemini
  API<Text color={theme.text.link}>[1]</Text>, Google
- packages/cli/src/ui/privacy/GeminiPrivacyNotice.tsx:40:
  <Text color={theme.status.success}>[3]</Text>, and the Gemini API
- packages/cli/src/ui/types.ts:25: import type { PartListUnion } from
  '@google/genai';
- packages/cli/src/ui/utils/clipboardUtils.ts:19: \* Supported image file
  extensions based on Gemini API.
- packages/cli/src/ui/utils/historyExportUtils.ts:9: import type { Content }
  from '@google/genai';
- packages/cli/src/utils/sandbox.ts:741: // copy GEMINI_API_KEY(s)
- packages/cli/src/utils/sandbox.ts:742: if (process.env['GEMINI_API_KEY']) {
- packages/cli/src/utils/sandbox.ts:743: args.push('--env',
  'GEMINI_API_KEY=${process.env['GEMINI_API_KEY']}');
- packages/cli/src/utils/sandbox.ts:763: // copy GOOGLE_GENAI_USE_VERTEXAI
- packages/cli/src/utils/sandbox.ts:764: if
  (process.env['GOOGLE_GENAI_USE_VERTEXAI']) {
- packages/cli/src/utils/sandbox.ts:767:
  'GOOGLE_GENAI_USE_VERTEXAI=${process.env['GOOGLE_GENAI_USE_VERTEXAI']}',
- packages/cli/src/utils/sandbox.ts:795: // copy GEMINI_MODEL
- packages/cli/src/utils/sandbox.ts:796: if (process.env['GEMINI_MODEL']) {
- packages/cli/src/utils/sandbox.ts:797: args.push('--env',
  'GEMINI_MODEL=${process.env['GEMINI_MODEL']}');
- packages/cli/src/utils/sandbox.ts:1276: GEMINI_API_KEY:
  process.env['GEMINI_API_KEY'],
- packages/cli/src/utils/sandbox.ts:1280: GOOGLE_GENAI_USE_VERTEXAI:
  process.env['GOOGLE_GENAI_USE_VERTEXAI'],
- packages/cli/src/utils/sandbox.ts:1284: GEMINI_MODEL:
  process.env['GEMINI_MODEL'],
- packages/cli/src/validateNonInterActiveAuth.test.ts:45:
  originalEnvGeminiApiKey = process.env['GEMINI_API_KEY'];
- packages/cli/src/validateNonInterActiveAuth.test.ts:46: originalEnvVertexAi =
  process.env['GOOGLE_GENAI_USE_VERTEXAI'];
- packages/cli/src/validateNonInterActiveAuth.test.ts:48: delete
  process.env['GEMINI_API_KEY'];
- packages/cli/src/validateNonInterActiveAuth.test.ts:49: delete
  process.env['GOOGLE_GENAI_USE_VERTEXAI'];
- packages/cli/src/validateNonInterActiveAuth.test.ts:86:
  process.env['GEMINI_API_KEY'] = originalEnvGeminiApiKey;
- packages/cli/src/validateNonInterActiveAuth.test.ts:88: delete
  process.env['GEMINI_API_KEY'];
- packages/cli/src/validateNonInterActiveAuth.test.ts:91:
  process.env['GOOGLE_GENAI_USE_VERTEXAI'] = originalEnvVertexAi;
- packages/cli/src/validateNonInterActiveAuth.test.ts:93: delete
  process.env['GOOGLE_GENAI_USE_VERTEXAI'];
- packages/cli/src/validateNonInterActiveAuth.test.ts:144: it('uses USE_GEMINI
  if GEMINI_API_KEY is set', async () => {
- packages/cli/src/validateNonInterActiveAuth.test.ts:145:
  process.env['GEMINI_API_KEY'] = 'fake-key';
- packages/cli/src/validateNonInterActiveAuth.test.ts:157: it('uses
  USE_VERTEX_AI if GOOGLE_GENAI_USE_VERTEXAI is true (with GOOGLE_CLOUD_PROJECT
  and GOOGLE_CLOUD_LOCATION)', async () => {
- packages/cli/src/validateNonInterActiveAuth.test.ts:158:
  process.env['GOOGLE_GENAI_USE_VERTEXAI'] = 'true';
- packages/cli/src/validateNonInterActiveAuth.test.ts:172: it('uses
  USE_VERTEX_AI if GOOGLE_GENAI_USE_VERTEXAI is true and GOOGLE_API_KEY is set',
  async () => {
- packages/cli/src/validateNonInterActiveAuth.test.ts:173:
  process.env['GOOGLE_GENAI_USE_VERTEXAI'] = 'true';
- packages/cli/src/validateNonInterActiveAuth.test.ts:188:
  process.env['GEMINI_API_KEY'] = 'fake-key';
- packages/cli/src/validateNonInterActiveAuth.test.ts:189:
  process.env['GOOGLE_GENAI_USE_VERTEXAI'] = 'true';
- packages/cli/src/validateNonInterActiveAuth.test.ts:203: it('uses
  USE_VERTEX_AI if both GEMINI_API_KEY and GOOGLE_GENAI_USE_VERTEXAI are set',
  async () => {
- packages/cli/src/validateNonInterActiveAuth.test.ts:204:
  process.env['GEMINI_API_KEY'] = 'fake-key';
- packages/cli/src/validateNonInterActiveAuth.test.ts:205:
  process.env['GOOGLE_GENAI_USE_VERTEXAI'] = 'true';
- packages/cli/src/validateNonInterActiveAuth.test.ts:219: it('uses USE_GEMINI
  if GOOGLE_GENAI_USE_VERTEXAI is false, GEMINI_API_KEY is set, and
  project/location are available', async () => {
- packages/cli/src/validateNonInterActiveAuth.test.ts:220:
  process.env['GOOGLE_GENAI_USE_VERTEXAI'] = 'false';
- packages/cli/src/validateNonInterActiveAuth.test.ts:221:
  process.env['GEMINI_API_KEY'] = 'fake-key';
- packages/cli/src/validateNonInterActiveAuth.test.ts:236:
  process.env['GEMINI_API_KEY'] = 'fake-key';
- packages/cli/src/validateNonInterActiveAuth.test.ts:299:
  process.env['GEMINI_API_KEY'] = 'fake-key';
- packages/cli/src/validateNonInterActiveAuth.test.ts:339:
  process.env['GEMINI_API_KEY'] = 'fake-key';
- packages/cli/src/validateNonInterActiveAuth.test.ts:436:
  process.env['GEMINI_API_KEY'] = 'fake-key';
- packages/cli/src/validateNonInterActiveAuth.ts:38: const message = 'Please set
  an Auth method in your ${USER_SETTINGS_PATH} or specify one of the following
  environment variables before running: GEMINI_API_KEY,
  GOOGLE_GENAI_USE_VERTEXAI, GOOGLE_GENAI_USE_GCA';
- packages/core/index.ts:10: DEFAULT_GEMINI_MODEL,
- packages/core/index.ts:11: DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/package.json:31: "@google/genai": "1.30.0",
- packages/core/src/agent/content-utils.test.ts:13: import type { Part } from
  '@google/genai';
- packages/core/src/agent/content-utils.ts:7: import type { Part } from
  '@google/genai';
- packages/core/src/agent/content-utils.ts:12: \* Converts Gemini API Part
  objects to framework-agnostic ContentPart objects.
- packages/core/src/agent/content-utils.ts:60: \* Converts framework-agnostic
  ContentPart objects to Gemini API Part objects.
- packages/core/src/agent/event-translator.test.ts:8: import { FinishReason }
  from '@google/genai';
- packages/core/src/agent/event-translator.ts:15: import type { FinishReason }
  from '@google/genai';
- packages/core/src/agent/legacy-agent-session.test.ts:8: import { FinishReason
  } from '@google/genai';
- packages/core/src/agent/legacy-agent-session.ts:13: import type { Part,
  FinishReason } from '@google/genai';
- packages/core/src/agents/agentLoader.test.ts:17: import {
  GEMINI_MODEL_ALIAS_PRO } from '../config/models.js';
- packages/core/src/agents/agentLoader.test.ts:459: model:
  GEMINI_MODEL_ALIAS_PRO,
- packages/core/src/agents/agentLoader.test.ts:466:
  expect(result.modelConfig.model).toBe(GEMINI_MODEL_ALIAS_PRO);
- packages/core/src/agents/browser/analyzeScreenshot.test.ts:12: import {
  Environment } from '@google/genai';
- packages/core/src/agents/browser/analyzeScreenshot.ts:28: import { Environment
  } from '@google/genai';
- packages/core/src/agents/browser/mcpToolWrapper.ts:18: import type {
  FunctionDeclaration } from '@google/genai';
- packages/core/src/agents/browser/snapshotSuperseder.test.ts:13: import type {
  Content } from '@google/genai';
- packages/core/src/agents/browser/snapshotSuperseder.ts:18: import type { Part
  } from '@google/genai';
- packages/core/src/agents/cli-help-agent.test.ts:10: import {
  GEMINI_MODEL_ALIAS_FLASH } from '../config/models.js';
- packages/core/src/agents/cli-help-agent.test.ts:39:
  expect(localAgent.modelConfig?.model).toBe(GEMINI_MODEL_ALIAS_FLASH);
- packages/core/src/agents/cli-help-agent.ts:8: import {
  GEMINI_MODEL_ALIAS_FLASH } from '../config/models.js';
- packages/core/src/agents/cli-help-agent.ts:72: model:
  GEMINI_MODEL_ALIAS_FLASH,
- packages/core/src/agents/codebase-investigator.test.ts:15: import {
  DEFAULT_GEMINI_MODEL } from '../config/models.js';
- packages/core/src/agents/codebase-investigator.test.ts:47:
  expect(agent.modelConfig?.model).toBe(DEFAULT_GEMINI_MODEL);
- packages/core/src/agents/codebase-investigator.ts:16: DEFAULT_GEMINI_MODEL,
- packages/core/src/agents/codebase-investigator.ts:22: import { ThinkingLevel }
  from '@google/genai';
- packages/core/src/agents/codebase-investigator.ts:58: : DEFAULT_GEMINI_MODEL;
- packages/core/src/agents/local-executor.test.ts:79: } from '@google/genai';
- packages/core/src/agents/local-executor.ts:17: } from '@google/genai';
- packages/core/src/agents/local-executor.ts:73: import { DEFAULT_GEMINI_MODEL,
  isAutoModel } from '../config/models.js';
- packages/core/src/agents/local-executor.ts:921: const model =
  this.definition.modelConfig.model ?? DEFAULT_GEMINI_MODEL;
- packages/core/src/agents/local-executor.ts:1030: modelToUse =
  DEFAULT_GEMINI_MODEL;
- packages/core/src/agents/local-executor.ts:1372: // Ensure exactly one
  response per function call to satisfy the Gemini API protocol.
- packages/core/src/agents/memory-leak-regression.test.ts:19: import type {
  Content, Part } from '@google/genai';
- packages/core/src/agents/registry.test.ts:25: DEFAULT_GEMINI_MODEL,
- packages/core/src/agents/registry.test.ts:28: PREVIEW_GEMINI_MODEL,
- packages/core/src/agents/registry.test.ts:29: PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/agents/registry.test.ts:34: import { ThinkingLevel } from
  '@google/genai';
- packages/core/src/agents/registry.test.ts:151: const previewConfig =
  makeMockedConfig({ model: DEFAULT_GEMINI_MODEL });
- packages/core/src/agents/registry.test.ts:160:
  expect(investigatorDef?.modelConfig.model).toBe(DEFAULT_GEMINI_MODEL);
- packages/core/src/agents/registry.test.ts:170: const previewConfig =
  makeMockedConfig({ model: PREVIEW_GEMINI_MODEL });
- packages/core/src/agents/registry.test.ts:192: model:
  PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/agents/registry.test.ts:209: model: PREVIEW_GEMINI_MODEL,
- packages/core/src/agents/types.ts:11: import type { Content,
  FunctionDeclaration } from '@google/genai';
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:13:
  PREVIEW_GEMINI_MODEL,
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:15:
  PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:22:
  import type { GenerateContentResponse } from '@google/genai';
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:85:
  model: PREVIEW_GEMINI_MODEL_AUTO, // Trigger auto mode
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:110: if
  (modelId === PREVIEW_GEMINI_MODEL) {
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:141:
  modelConfigKey: { model: PREVIEW_GEMINI_MODEL, isChatModel: true },
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:165:
  model: PREVIEW_GEMINI_MODEL, // Non-auto mode
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:189: if
  (modelId === normalizeModelId(PREVIEW_GEMINI_MODEL)) {
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:209:
  modelConfigKey: { model: PREVIEW_GEMINI_MODEL, isChatModel: true },
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:240:
  model: PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:271: if
  (modelId === PREVIEW_GEMINI_MODEL) {
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:301:
  modelConfigKey: { model: PREVIEW_GEMINI_MODEL, isChatModel: true },
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:325:
  model: PREVIEW_GEMINI_MODEL_AUTO, // Trigger auto mode
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:356: if
  (modelId === PREVIEW_GEMINI_MODEL) {
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:386:
  modelConfigKey: { model: PREVIEW_GEMINI_MODEL, isChatModel: true },
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:410:
  model: PREVIEW_GEMINI_MODEL_AUTO, // Trigger auto mode
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:435: if
  (modelId === PREVIEW_GEMINI_MODEL) {
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:463:
  modelConfigKey: { model: PREVIEW_GEMINI_MODEL, isChatModel: true },
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:487: if
  (modelId === PREVIEW_GEMINI_MODEL) {
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:499:
  modelConfigKey: { model: PREVIEW_GEMINI_MODEL, isChatModel: true }, // Request
  Pro again
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:519:
  model: PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:543: if
  (modelId === PREVIEW_GEMINI_MODEL) {
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:573:
  modelConfigKey: { model: PREVIEW_GEMINI_MODEL, isChatModel: true },
- packages/core/src/availability/fallbackIntegration.test.ts:11:
  PREVIEW_GEMINI_MODEL,
- packages/core/src/availability/fallbackIntegration.test.ts:13:
  PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/availability/fallbackIntegration.test.ts:27: getModel: () =>
  PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/availability/fallbackIntegration.test.ts:28: getActiveModel:
  () => PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/availability/fallbackIntegration.test.ts:44: // The policy
  chain for PREVIEW_GEMINI_MODEL_AUTO is [PREVIEW_GEMINI_MODEL,
  PREVIEW_GEMINI_FLASH_MODEL]
- packages/core/src/availability/fallbackIntegration.test.ts:45:
  availabilityService.markTerminal(PREVIEW_GEMINI_MODEL, 'quota');
- packages/core/src/availability/fallbackIntegration.test.ts:48: const
  requestedModel = PREVIEW_GEMINI_MODEL;
- packages/core/src/availability/fallbackIntegration.test.ts:67:
  vi.spyOn(config, 'getModel').mockReturnValue(PREVIEW_GEMINI_MODEL);
- packages/core/src/availability/fallbackIntegration.test.ts:70:
  availabilityService.markTerminal(PREVIEW_GEMINI_MODEL, 'quota');
- packages/core/src/availability/fallbackIntegration.test.ts:73: const
  requestedModel = PREVIEW_GEMINI_MODEL;
- packages/core/src/availability/fallbackIntegration.test.ts:83: const
  requestedModel = PREVIEW_GEMINI_MODEL;
- packages/core/src/availability/fallbackIntegration.test.ts:90:
  expect(result1.model).toBe(PREVIEW_GEMINI_MODEL);
- packages/core/src/availability/fallbackIntegration.test.ts:94:
  availabilityService.markRetryOncePerTurn(PREVIEW_GEMINI_MODEL, 3);
- packages/core/src/availability/fallbackIntegration.test.ts:95:
  availabilityService.consumeStickyAttempt(PREVIEW_GEMINI_MODEL);
- packages/core/src/availability/fallbackIntegration.test.ts:112:
  expect(result3.model).toBe(PREVIEW_GEMINI_MODEL);
- packages/core/src/availability/policyCatalog.test.ts:15: DEFAULT_GEMINI_MODEL,
- packages/core/src/availability/policyCatalog.test.ts:18: PREVIEW_GEMINI_MODEL,
- packages/core/src/availability/policyCatalog.test.ts:31:
  expect(chain[0]?.model).toBe(PREVIEW_GEMINI_MODEL);
- packages/core/src/availability/policyCatalog.test.ts:58:
  expect(chain[0]?.model).toBe(DEFAULT_GEMINI_MODEL);
- packages/core/src/availability/policyCatalog.test.ts:67:
  expect(previewPolicy.model).toBe(PREVIEW_GEMINI_MODEL);
- packages/core/src/availability/policyCatalog.ts:16: DEFAULT_GEMINI_MODEL,
- packages/core/src/availability/policyCatalog.ts:18: PREVIEW_GEMINI_MODEL,
- packages/core/src/availability/policyCatalog.ts:81: PREVIEW_GEMINI_MODEL,
- packages/core/src/availability/policyCatalog.ts:110: model:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/availability/policyCatalog.ts:136: model:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/availability/policyHelpers.test.ts:20:
  DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/availability/policyHelpers.test.ts:80: getModel: () =>
  DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/availability/policyHelpers.test.ts:94: const chain =
  resolvePolicyChain(config, DEFAULT_GEMINI_MODEL_AUTO);
- packages/core/src/availability/policyHelpers.test.ts:102: getModel: () =>
  DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/availability/policyHelpers.test.ts:122: getModel: () =>
  DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/availability/policyHelpers.test.ts:144: getModel: () =>
  DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/availability/policyHelpers.test.ts:189: getModel: () =>
  DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/availability/policyHelpers.test.ts:201: { name: 'Default
  Auto', model: DEFAULT_GEMINI_MODEL_AUTO },
- packages/core/src/availability/policyHelpers.test.ts:226: model:
  DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/availability/policyHelpers.ts:7: import type {
  GenerateContentConfig } from '@google/genai';
- packages/core/src/availability/policyHelpers.ts:25: DEFAULT_GEMINI_MODEL,
- packages/core/src/availability/policyHelpers.ts:26: DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/availability/policyHelpers.ts:27: PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/availability/policyHelpers.ts:112: configuredModel !==
  DEFAULT_GEMINI_MODEL_AUTO &&
- packages/core/src/availability/policyHelpers.ts:114: normalizedPreferredModel
  === PREVIEW_GEMINI_MODEL_AUTO ||
- packages/core/src/availability/policyHelpers.ts:115: configuredModel ===
  PREVIEW_GEMINI_MODEL_AUTO);
- packages/core/src/availability/policyHelpers.ts:138: configuredModel !==
  DEFAULT_GEMINI_MODEL_AUTO &&
- packages/core/src/availability/policyHelpers.ts:140: normalizedPreferredModel
  === PREVIEW_GEMINI_MODEL_AUTO ||
- packages/core/src/availability/policyHelpers.ts:141: configuredModel ===
  PREVIEW_GEMINI_MODEL_AUTO);
- packages/core/src/availability/policyHelpers.ts:282: chain.find((p) =>
  p.isLastResort)?.model ?? DEFAULT_GEMINI_MODEL;
- packages/core/src/billing/billing.ts:13: PREVIEW_GEMINI_MODEL,
- packages/core/src/billing/billing.ts:34: PREVIEW_GEMINI_MODEL,
- packages/core/src/code_assist/converter.test.ts:22: } from '@google/genai';
- packages/core/src/code_assist/converter.ts:29: } from '@google/genai';
- packages/core/src/code_assist/oauth2.ts:265: 'provide a GEMINI_API_KEY, or
  ensure Application Default Credentials are configured.',
- packages/core/src/code_assist/server.test.ts:19: import { FinishReason } from
  '@google/genai';
- packages/core/src/code_assist/server.ts:39: } from '@google/genai';
- packages/core/src/code_assist/telemetry.test.ts:24: } from '@google/genai';
- packages/core/src/code_assist/telemetry.ts:7: import { FinishReason, type
  GenerateContentResponse } from '@google/genai';
- packages/core/src/commands/types.ts:7: import type { Content, PartListUnion }
  from '@google/genai';
- packages/core/src/config/config.test.ts:73: DEFAULT_GEMINI_MODEL,
- packages/core/src/config/config.test.ts:75: DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/config/config.test.ts:76: PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/config/config.test.ts:294: const MODEL =
  DEFAULT_GEMINI_MODEL;
- packages/core/src/config/config.test.ts:1040: model:
  PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/config/config.test.ts:1063: model:
  PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/config/config.test.ts:1068:
  expect(config.getModel()).toBe(PREVIEW_GEMINI_MODEL_AUTO);
- packages/core/src/config/config.test.ts:2147: const MODEL =
  DEFAULT_GEMINI_MODEL;
- packages/core/src/config/config.test.ts:2885:
  config.setModel(DEFAULT_GEMINI_MODEL, false);
- packages/core/src/config/config.test.ts:2887:
  expect(onModelChange).toHaveBeenCalledWith(DEFAULT_GEMINI_MODEL);
- packages/core/src/config/config.test.ts:2897:
  config.setModel(DEFAULT_GEMINI_MODEL, true);
- packages/core/src/config/config.test.ts:2911:
  config.setModel(DEFAULT_GEMINI_MODEL, true);
- packages/core/src/config/config.test.ts:2915:
  config.setModel(DEFAULT_GEMINI_MODEL, false);
- packages/core/src/config/config.test.ts:2916:
  expect(onModelChange).toHaveBeenCalledWith(DEFAULT_GEMINI_MODEL);
- packages/core/src/config/config.test.ts:4369:
  expect(config.getModel()).not.toBe(DEFAULT_GEMINI_MODEL_AUTO);
- packages/core/src/config/config.test.ts:4404: model:
  DEFAULT_GEMINI_MODEL_AUTO, // Initial model
- packages/core/src/config/config.ts:88: DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/config/config.ts:145: import type {
  GenerateContentParameters } from '@google/genai';
- packages/core/src/config/config.ts:1674:
  this.setModel(DEFAULT_GEMINI_MODEL_AUTO);
- packages/core/src/config/defaultModelConfigs.ts:7: import { ThinkingLevel }
  from '@google/genai';
- packages/core/src/config/defaultModelConfigs.ts:15: DEFAULT_GEMINI_MODEL,
- packages/core/src/config/defaultModelConfigs.ts:754: model:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/config/defaultModelConfigs.ts:788: model:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/config/defaultModelConfigs.ts:853: model:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/config/flashFallback.test.ts:9: import {
  DEFAULT_GEMINI_MODEL, DEFAULT_GEMINI_FLASH_MODEL } from './models.js';
- packages/core/src/config/flashFallback.test.ts:34: model:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/config/flashFallback.test.ts:41: model:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/config/flashFallback.test.ts:80: DEFAULT_GEMINI_MODEL,
- packages/core/src/config/flashFallback.test.ts:83:
  expect(config.getFallbackOverride(DEFAULT_GEMINI_MODEL)).toBe(
- packages/core/src/config/flashFallback.test.ts:91: .getResolvedConfig({ model:
  DEFAULT_GEMINI_MODEL }).model,
- packages/core/src/config/models.test.ts:17: DEFAULT_GEMINI_MODEL,
- packages/core/src/config/models.test.ts:18: PREVIEW_GEMINI_MODEL,
- packages/core/src/config/models.test.ts:27: GEMINI_MODEL_ALIAS_PRO,
- packages/core/src/config/models.test.ts:28: GEMINI_MODEL_ALIAS_FLASH,
- packages/core/src/config/models.test.ts:29: GEMINI_MODEL_ALIAS_FLASH_LITE,
- packages/core/src/config/models.test.ts:30: GEMINI_MODEL_ALIAS_AUTO,
- packages/core/src/config/models.test.ts:32: PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/config/models.test.ts:33: DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/config/models.test.ts:68: GEMINI_MODEL_ALIAS_AUTO,
- packages/core/src/config/models.test.ts:69: GEMINI_MODEL_ALIAS_PRO,
- packages/core/src/config/models.test.ts:70: GEMINI_MODEL_ALIAS_FLASH,
- packages/core/src/config/models.test.ts:71: PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/config/models.test.ts:72: DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/config/models.test.ts:73: PREVIEW_GEMINI_MODEL,
- packages/core/src/config/models.test.ts:74: DEFAULT_GEMINI_MODEL,
- packages/core/src/config/models.test.ts:129: const classifierTiers =
  [GEMINI_MODEL_ALIAS_PRO, GEMINI_MODEL_ALIAS_FLASH];
- packages/core/src/config/models.test.ts:131: PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/config/models.test.ts:132: DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/config/models.test.ts:133: PREVIEW_GEMINI_MODEL,
- packages/core/src/config/models.test.ts:134: DEFAULT_GEMINI_MODEL,
- packages/core/src/config/models.test.ts:232: PREVIEW_GEMINI_MODEL,
- packages/core/src/config/models.test.ts:245:
  expect(isPreviewModel(PREVIEW_GEMINI_MODEL_AUTO)).toBe(true);
- packages/core/src/config/models.test.ts:246:
  expect(isPreviewModel(GEMINI_MODEL_ALIAS_AUTO)).toBe(true);
- packages/core/src/config/models.test.ts:257:
  expect(isPreviewModel(DEFAULT_GEMINI_MODEL)).toBe(false);
- packages/core/src/config/models.test.ts:290:
  expect(isCustomModel(GEMINI_MODEL_ALIAS_AUTO)).toBe(false);
- packages/core/src/config/models.test.ts:291:
  expect(isCustomModel(GEMINI_MODEL_ALIAS_PRO)).toBe(false);
- packages/core/src/config/models.test.ts:322:
  expect(supportsModernFeatures(GEMINI_MODEL_ALIAS_PRO)).toBe(true);
- packages/core/src/config/models.test.ts:323:
  expect(supportsModernFeatures(GEMINI_MODEL_ALIAS_AUTO)).toBe(true);
- packages/core/src/config/models.test.ts:334:
  expect(isGemini3Model(GEMINI_MODEL_ALIAS_AUTO)).toBe(true);
- packages/core/src/config/models.test.ts:335:
  expect(isGemini3Model(GEMINI_MODEL_ALIAS_PRO)).toBe(true);
- packages/core/src/config/models.test.ts:336:
  expect(isGemini3Model(PREVIEW_GEMINI_MODEL_AUTO)).toBe(true);
- packages/core/src/config/models.test.ts:342:
  expect(isGemini3Model(DEFAULT_GEMINI_MODEL_AUTO)).toBe(false);
- packages/core/src/config/models.test.ts:352:
  expect(getDisplayString(PREVIEW_GEMINI_MODEL_AUTO)).toBe('Auto (Gemini 3)');
- packages/core/src/config/models.test.ts:356:
  expect(getDisplayString(DEFAULT_GEMINI_MODEL_AUTO)).toBe(
- packages/core/src/config/models.test.ts:362:
  expect(getDisplayString(GEMINI_MODEL_ALIAS_PRO)).toBe(PREVIEW_GEMINI_MODEL);
- packages/core/src/config/models.test.ts:366:
  expect(getDisplayString(GEMINI_MODEL_ALIAS_FLASH)).toBe(
- packages/core/src/config/models.test.ts:414: const model =
  resolveModel(PREVIEW_GEMINI_MODEL_AUTO);
- packages/core/src/config/models.test.ts:415:
  expect(model).toBe(PREVIEW_GEMINI_MODEL);
- packages/core/src/config/models.test.ts:419: const model =
  resolveModel(PREVIEW_GEMINI_MODEL_AUTO, true);
- packages/core/src/config/models.test.ts:424: const model =
  resolveModel(PREVIEW_GEMINI_MODEL_AUTO, true, true);
- packages/core/src/config/models.test.ts:429: const model =
  resolveModel(DEFAULT_GEMINI_MODEL_AUTO);
- packages/core/src/config/models.test.ts:430:
  expect(model).toBe(DEFAULT_GEMINI_MODEL);
- packages/core/src/config/models.test.ts:434: const model =
  resolveModel(GEMINI_MODEL_ALIAS_FLASH_LITE);
- packages/core/src/config/models.test.ts:439: const model =
  resolveModel(GEMINI_MODEL_ALIAS_FLASH_LITE, false);
- packages/core/src/config/models.test.ts:444:
  expect(resolveModel(DEFAULT_GEMINI_MODEL)).toBe(DEFAULT_GEMINI_MODEL);
- packages/core/src/config/models.test.ts:471:
  expect(resolveModel(PREVIEW_GEMINI_MODEL, false, false, false)).toBe(
- packages/core/src/config/models.test.ts:472: DEFAULT_GEMINI_MODEL,
- packages/core/src/config/models.test.ts:489:
  expect(resolveModel(PREVIEW_GEMINI_MODEL_AUTO, false, false, false)).toBe(
- packages/core/src/config/models.test.ts:490: DEFAULT_GEMINI_MODEL,
- packages/core/src/config/models.test.ts:495:
  expect(resolveModel(PREVIEW_GEMINI_MODEL_AUTO, true, false, false)).toBe(
- packages/core/src/config/models.test.ts:496: DEFAULT_GEMINI_MODEL,
- packages/core/src/config/models.test.ts:501:
  expect(resolveModel(DEFAULT_GEMINI_MODEL_AUTO, false, false, false)).toBe(
- packages/core/src/config/models.test.ts:502: DEFAULT_GEMINI_MODEL,
- packages/core/src/config/models.test.ts:536:
  expect(isAutoModel(GEMINI_MODEL_ALIAS_AUTO)).toBe(true);
- packages/core/src/config/models.test.ts:540:
  expect(isAutoModel(PREVIEW_GEMINI_MODEL_AUTO)).toBe(true);
- packages/core/src/config/models.test.ts:544:
  expect(isAutoModel(DEFAULT_GEMINI_MODEL_AUTO)).toBe(true);
- packages/core/src/config/models.test.ts:548:
  expect(isAutoModel(DEFAULT_GEMINI_MODEL)).toBe(false);
- packages/core/src/config/models.test.ts:549:
  expect(isAutoModel(PREVIEW_GEMINI_MODEL)).toBe(false);
- packages/core/src/config/models.test.ts:558: DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/config/models.test.ts:559: GEMINI_MODEL_ALIAS_FLASH,
- packages/core/src/config/models.test.ts:564: PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/config/models.test.ts:565: GEMINI_MODEL_ALIAS_FLASH,
- packages/core/src/config/models.test.ts:572:
  resolveClassifierModel(DEFAULT_GEMINI_MODEL_AUTO, GEMINI_MODEL_ALIAS_PRO),
- packages/core/src/config/models.test.ts:573: ).toBe(DEFAULT_GEMINI_MODEL);
- packages/core/src/config/models.test.ts:575:
  resolveClassifierModel(PREVIEW_GEMINI_MODEL_AUTO, GEMINI_MODEL_ALIAS_PRO),
- packages/core/src/config/models.test.ts:576: ).toBe(PREVIEW_GEMINI_MODEL);
- packages/core/src/config/models.test.ts:582: PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/config/models.test.ts:583: GEMINI_MODEL_ALIAS_PRO,
- packages/core/src/config/models.test.ts:592: PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/config/models.test.ts:593: GEMINI_MODEL_ALIAS_PRO,
- packages/core/src/config/models.test.ts:603:
  expect(isActiveModel(DEFAULT_GEMINI_MODEL)).toBe(true);
- packages/core/src/config/models.test.ts:604:
  expect(isActiveModel(PREVIEW_GEMINI_MODEL)).toBe(true);
- packages/core/src/config/models.test.ts:623:
  expect(isActiveModel(GEMINI_MODEL_ALIAS_AUTO)).toBe(false);
- packages/core/src/config/models.test.ts:626: it('should return false for
  PREVIEW_GEMINI_MODEL when useGemini3_1 is true', () => {
- packages/core/src/config/models.test.ts:627:
  expect(isActiveModel(PREVIEW_GEMINI_MODEL, true)).toBe(false);
- packages/core/src/config/models.test.ts:631:
  expect(isActiveModel(DEFAULT_GEMINI_MODEL, true)).toBe(true);
- packages/core/src/config/models.test.ts:770: GEMINI_MODEL_ALIAS_FLASH,
- packages/core/src/config/models.test.ts:822: GEMINI_MODEL_ALIAS_FLASH,
- packages/core/src/config/models.test.ts:855: GEMINI_MODEL_ALIAS_FLASH,
- packages/core/src/config/models.test.ts:906: GEMINI_MODEL_ALIAS_AUTO,
- packages/core/src/config/models.test.ts:907: GEMINI_MODEL_ALIAS_FLASH,
- packages/core/src/config/models.test.ts:925: GEMINI_MODEL_ALIAS_AUTO,
- packages/core/src/config/models.test.ts:926: GEMINI_MODEL_ALIAS_FLASH,
- packages/core/src/config/models.test.ts:940: GEMINI_MODEL_ALIAS_FLASH,
- packages/core/src/config/models.test.ts:958: GEMINI_MODEL_ALIAS_FLASH,
- packages/core/src/config/models.test.ts:1033: GEMINI_MODEL_ALIAS_AUTO,
- packages/core/src/config/models.test.ts:1034: GEMINI_MODEL_ALIAS_FLASH,
- packages/core/src/config/models.test.ts:1052: GEMINI_MODEL_ALIAS_AUTO,
- packages/core/src/config/models.test.ts:1053: GEMINI_MODEL_ALIAS_FLASH,
- packages/core/src/config/models.test.ts:1063: it('should resolve auto to
  PREVIEW_GEMINI_MODEL when useGemini3_5Flash is true and has preview access',
  () => {
- packages/core/src/config/models.test.ts:1066: GEMINI_MODEL_ALIAS_AUTO,
- packages/core/src/config/models.test.ts:1073: ).toBe(PREVIEW_GEMINI_MODEL);
- packages/core/src/config/models.test.ts:1109: GEMINI_MODEL_ALIAS_FLASH,
- packages/core/src/config/models.test.ts:1122: GEMINI_MODEL_ALIAS_FLASH_LITE,
- packages/core/src/config/models.test.ts:1148: GEMINI_MODEL_ALIAS_AUTO,
- packages/core/src/config/models.test.ts:1149: GEMINI_MODEL_ALIAS_FLASH,
- packages/core/src/config/models.test.ts:1182: GEMINI_MODEL_ALIAS_FLASH,
- packages/core/src/config/models.test.ts:1194: GEMINI_MODEL_ALIAS_FLASH_LITE,
- packages/core/src/config/models.ts:59: export const PREVIEW_GEMINI_MODEL =
  'gemini-3-pro-preview';
- packages/core/src/config/models.ts:66: export const DEFAULT_GEMINI_MODEL =
  'gemini-2.5-pro';
- packages/core/src/config/models.ts:110: export const VALID_GEMINI_MODELS = new
  Set([
- packages/core/src/config/models.ts:111: PREVIEW_GEMINI_MODEL,
- packages/core/src/config/models.ts:116: DEFAULT_GEMINI_MODEL,
- packages/core/src/config/models.ts:166: /\*_ @deprecated Use
  GEMINI_MODEL_ALIAS_AUTO instead. _/
- packages/core/src/config/models.ts:167: export const PREVIEW_GEMINI_MODEL_AUTO
  = 'auto-gemini-3';
- packages/core/src/config/models.ts:168: /\*_ @deprecated Use
  GEMINI_MODEL_ALIAS_AUTO instead. _/
- packages/core/src/config/models.ts:169: export const DEFAULT_GEMINI_MODEL_AUTO
  = 'auto-gemini-2.5';
- packages/core/src/config/models.ts:172: export const GEMINI_MODEL_ALIAS_AUTO =
  'auto';
- packages/core/src/config/models.ts:173: export const GEMINI_MODEL_ALIAS_PRO =
  'pro';
- packages/core/src/config/models.ts:174: export const GEMINI_MODEL_ALIAS_FLASH
  = 'flash';
- packages/core/src/config/models.ts:175: export const
  GEMINI_MODEL_ALIAS_FLASH_LITE = 'flash-lite';
- packages/core/src/config/models.ts:190: : PREVIEW_GEMINI_MODEL
- packages/core/src/config/models.ts:191: : DEFAULT_GEMINI_MODEL;
- packages/core/src/config/models.ts:255: return DEFAULT_GEMINI_MODEL;
- packages/core/src/config/models.ts:263: case GEMINI_MODEL_ALIAS_AUTO:
- packages/core/src/config/models.ts:264: case GEMINI_MODEL_ALIAS_PRO: {
- packages/core/src/config/models.ts:266: resolved = DEFAULT_GEMINI_MODEL;
- packages/core/src/config/models.ts:271: case PREVIEW_GEMINI_MODEL:
- packages/core/src/config/models.ts:272: case PREVIEW_GEMINI_MODEL_AUTO: {
- packages/core/src/config/models.ts:278: resolved = PREVIEW_GEMINI_MODEL;
- packages/core/src/config/models.ts:282: case DEFAULT_GEMINI_MODEL_AUTO: {
- packages/core/src/config/models.ts:283: resolved = DEFAULT_GEMINI_MODEL;
- packages/core/src/config/models.ts:286: case GEMINI_MODEL_ALIAS_FLASH: {
- packages/core/src/config/models.ts:292: case GEMINI_MODEL_ALIAS_FLASH_LITE: {
- packages/core/src/config/models.ts:329: case PREVIEW_GEMINI_MODEL:
- packages/core/src/config/models.ts:332: return DEFAULT_GEMINI_MODEL;
- packages/core/src/config/models.ts:345: return DEFAULT_GEMINI_MODEL;
- packages/core/src/config/models.ts:360: model === GEMINI_MODEL_ALIAS_FLASH ||
- packages/core/src/config/models.ts:370: model ===
  GEMINI_MODEL_ALIAS_FLASH_LITE
- packages/core/src/config/models.ts:415: if (modelAlias ===
  GEMINI_MODEL_ALIAS_FLASH) {
- packages/core/src/config/models.ts:417: requestedModel ===
  DEFAULT_GEMINI_MODEL_AUTO ||
- packages/core/src/config/models.ts:418: requestedModel ===
  DEFAULT_GEMINI_MODEL
- packages/core/src/config/models.ts:425: requestedModel ===
  PREVIEW_GEMINI_MODEL_AUTO ||
- packages/core/src/config/models.ts:426: requestedModel ===
  PREVIEW_GEMINI_MODEL ||
- packages/core/src/config/models.ts:427: requestedModel ===
  GEMINI_MODEL_ALIAS_AUTO
- packages/core/src/config/models.ts:437: GEMINI_MODEL_ALIAS_FLASH,
- packages/core/src/config/models.ts:447: if (modelAlias ===
  GEMINI_MODEL_ALIAS_FLASH_LITE) {
- packages/core/src/config/models.ts:449: GEMINI_MODEL_ALIAS_FLASH_LITE,
- packages/core/src/config/models.ts:494: case GEMINI_MODEL_ALIAS_AUTO:
- packages/core/src/config/models.ts:496: case PREVIEW_GEMINI_MODEL_AUTO:
- packages/core/src/config/models.ts:498: case DEFAULT_GEMINI_MODEL_AUTO:
- packages/core/src/config/models.ts:504: case GEMINI_MODEL_ALIAS_PRO:
- packages/core/src/config/models.ts:505: return PREVIEW_GEMINI_MODEL;
- packages/core/src/config/models.ts:506: case GEMINI_MODEL_ALIAS_FLASH:
- packages/core/src/config/models.ts:538: model === PREVIEW_GEMINI_MODEL ||
- packages/core/src/config/models.ts:542: model === PREVIEW_GEMINI_MODEL_AUTO ||
- packages/core/src/config/models.ts:543: model === GEMINI_MODEL_ALIAS_AUTO ||
- packages/core/src/config/models.ts:650: model === GEMINI_MODEL_ALIAS_AUTO ||
- packages/core/src/config/models.ts:651: model === PREVIEW_GEMINI_MODEL_AUTO ||
- packages/core/src/config/models.ts:652: model === DEFAULT_GEMINI_MODEL_AUTO
- packages/core/src/config/models.ts:689: if (!VALID_GEMINI_MODELS.has(model) ||
  model === 'none') {
- packages/core/src/config/models.ts:699: if (model === PREVIEW_GEMINI_MODEL) {
- packages/core/src/confirmation-bus/types.ts:7: import { type FunctionCall }
  from '@google/genai';
- packages/core/src/context/agentHistoryProvider.test.ts:17: import type {
  Content, GenerateContentResponse, Part } from '@google/genai';
- packages/core/src/context/agentHistoryProvider.ts:7: import type { Content,
  Part } from '@google/genai';
- packages/core/src/context/agentHistoryProvider.ts:319: // To ensure strict
  user/model alternating roles required by the Gemini API,
- packages/core/src/context/chatCompressionService.test.ts:15: import type {
  Content, GenerateContentResponse, Part } from '@google/genai';
- packages/core/src/context/chatCompressionService.ts:7: import type { Content }
  from '@google/genai';
- packages/core/src/context/chatCompressionService.ts:28: DEFAULT_GEMINI_MODEL,
- packages/core/src/context/chatCompressionService.ts:29: PREVIEW_GEMINI_MODEL,
- packages/core/src/context/chatCompressionService.ts:326: case
  PREVIEW_GEMINI_MODEL:
- packages/core/src/context/chatCompressionService.ts:342: case
  DEFAULT_GEMINI_MODEL:
- packages/core/src/context/contextCompressionService.test.ts:9: import type {
  Content } from '@google/genai';
- packages/core/src/context/contextCompressionService.ts:7: import type {
  Content, Part } from '@google/genai';
- packages/core/src/context/contextManager.ts:7: import type { Content } from
  '@google/genai';
- packages/core/src/context/graph/behaviorRegistry.ts:6: import type { Part }
  from '@google/genai';
- packages/core/src/context/graph/fromGraph.ts:7: import type { Content } from
  '@google/genai';
- packages/core/src/context/graph/nodeIdService.ts:11: \* or hardened) without
  polluting the raw JSON sent to the Gemini API.
- packages/core/src/context/graph/render.test.ts:16: import type { Part } from
  '@google/genai';
- packages/core/src/context/graph/render.ts:7: import type { Content } from
  '@google/genai';
- packages/core/src/context/graph/toGraph.ts:7: import type { Part } from
  '@google/genai';
- packages/core/src/context/graph/types.ts:7: import type { Part } from
  '@google/genai';
- packages/core/src/context/system-tests/simulationHarness.ts:10: import type {
  Content } from '@google/genai';
- packages/core/src/context/testing/contextTestUtils.ts:27: import type {
  Content, GenerateContentResponse } from '@google/genai';
- packages/core/src/context/toolDistillationService.ts:14: import type {
  PartListUnion } from '@google/genai';
- packages/core/src/context/toolOutputMaskingService.test.ts:21: import type {
  Content, Part } from '@google/genai';
- packages/core/src/context/toolOutputMaskingService.ts:7: import type {
  Content, Part } from '@google/genai';
- packages/core/src/context/truncation.ts:7: import type { Part } from
  '@google/genai';
- packages/core/src/context/utils/adaptiveTokenCalculator.ts:7: import type {
  Content, Part } from '@google/genai';
- packages/core/src/context/utils/adaptiveTokenCalculator.ts:27: \* real usage
  metadata returned from the Gemini API.
- packages/core/src/context/utils/adaptiveTokenCalculator.ts:61: // The Gemini
  API token count includes the static overhead (system instruction + tools)
- packages/core/src/context/utils/contextTokenCalculator.ts:7: import type {
  Part, Content } from '@google/genai';
- packages/core/src/context/utils/contextTokenCalculator.ts:17: \* by the Gemini
  API. We use this as a baseline heuristic for inlineData/fileData.
- packages/core/src/context/utils/tokenCalibration.ts:6: import type { Content }
  from '@google/genai';
- packages/core/src/core/agentChatHistory.ts:7: import type { Content } from
  '@google/genai';
- packages/core/src/core/baseLlmClient.test.ts:26: import type {
  GenerateContentResponse } from '@google/genai';
- packages/core/src/core/baseLlmClient.ts:14: } from '@google/genai';
- packages/core/src/core/client.test.ts:17: import type { Content,
  GenerateContentResponse, Part } from '@google/genai';
- packages/core/src/core/client.test.ts:35: import { DEFAULT_GEMINI_MODEL_AUTO }
  from '../config/models.js';
- packages/core/src/core/client.test.ts:2455: DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/core/client.test.ts:2488: DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/core/client.ts:14: } from '@google/genai';
- packages/core/src/core/client.ts:748: // waiting for a response. The Gemini
  API requires that a functionResponse
- packages/core/src/core/contentGenerator.test.ts:16: import { GoogleGenAI }
  from '@google/genai';
- packages/core/src/core/contentGenerator.test.ts:29: vi.mock('@google/genai');
- packages/core/src/core/contentGenerator.test.ts:53:
  vi.stubEnv('GEMINI_API_KEY', '');
- packages/core/src/core/contentGenerator.test.ts:65: it('should detect
  USE_VERTEX_AI when GOOGLE_GENAI_USE_VERTEXAI is true', () => {
- packages/core/src/core/contentGenerator.test.ts:66:
  vi.stubEnv('GOOGLE_GENAI_USE_VERTEXAI', 'true');
- packages/core/src/core/contentGenerator.test.ts:75: it('should detect
  USE_GEMINI when GEMINI_API_KEY is present', () => {
- packages/core/src/core/contentGenerator.test.ts:76:
  vi.stubEnv('GEMINI_API_KEY', 'fake-key');
- packages/core/src/core/contentGenerator.test.ts:183: it('should create a
  GoogleGenAI content generator', async () => {
- packages/core/src/core/contentGenerator.test.ts:200: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:201:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:209:
  expect(GoogleGenAI).toHaveBeenCalledWith({
- packages/core/src/core/contentGenerator.test.ts:248: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:249:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:256:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:286: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:287:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:294:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:324: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:325:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:332:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:357: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:358:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:365:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:407: it('should include custom
  headers from GEMINI_CLI_CUSTOM_HEADERS for GoogleGenAI requests without
  inferring auth mechanism', async () => {
- packages/core/src/core/contentGenerator.test.ts:417: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:418:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:432:
  expect(GoogleGenAI).toHaveBeenCalledWith({
- packages/core/src/core/contentGenerator.test.ts:443:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:464: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:465:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:480:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:502: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:503:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:516:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:540: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:541:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:554:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:578: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:579:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator);
- packages/core/src/core/contentGenerator.test.ts:591:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:614: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:615:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator);
- packages/core/src/core/contentGenerator.test.ts:627:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:650: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:651:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator);
- packages/core/src/core/contentGenerator.test.ts:665:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:688: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:689:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator);
- packages/core/src/core/contentGenerator.test.ts:701:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:717: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:718:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator);
- packages/core/src/core/contentGenerator.test.ts:729: const callArg =
  vi.mocked(GoogleGenAI).mock.calls[0][0] as Record<
- packages/core/src/core/contentGenerator.test.ts:736: it('should pass api key
  as Authorization Header when GEMINI_API_KEY_AUTH_MECHANISM is set to bearer',
  async () => {
- packages/core/src/core/contentGenerator.test.ts:746: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:747:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:748:
  vi.stubEnv('GEMINI_API_KEY_AUTH_MECHANISM', 'bearer');
- packages/core/src/core/contentGenerator.test.ts:758:
  expect(GoogleGenAI).toHaveBeenCalledWith({
- packages/core/src/core/contentGenerator.test.ts:770: it('should not pass api
  key as Authorization Header when GEMINI_API_KEY_AUTH_MECHANISM is not set
  (default behavior)', async () => {
- packages/core/src/core/contentGenerator.test.ts:780: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:781:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:782: //
  GEMINI_API_KEY_AUTH_MECHANISM is not stubbed, so it will be undefined,
  triggering default 'x-goog-api-key'
- packages/core/src/core/contentGenerator.test.ts:792:
  expect(GoogleGenAI).toHaveBeenCalledWith({
- packages/core/src/core/contentGenerator.test.ts:802:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:813: it('should create a
  GoogleGenAI content generator with client install id logging disabled', async
  () => {
- packages/core/src/core/contentGenerator.test.ts:821: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:822:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:830:
  expect(GoogleGenAI).toHaveBeenCalledWith({
- packages/core/src/core/contentGenerator.test.ts:850: it('should pass
  apiVersion to GoogleGenAI when GOOGLE_GENAI_API_VERSION is set', async () => {
- packages/core/src/core/contentGenerator.test.ts:860: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:861:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:872:
  expect(GoogleGenAI).toHaveBeenCalledWith({
- packages/core/src/core/contentGenerator.test.ts:894: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:895:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:905:
  expect(GoogleGenAI).toHaveBeenCalledWith({
- packages/core/src/core/contentGenerator.test.ts:915:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:932: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:933:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:944:
  expect(GoogleGenAI).toHaveBeenCalledWith({
- packages/core/src/core/contentGenerator.test.ts:954:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:971: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:972:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:984:
  expect(GoogleGenAI).toHaveBeenCalledWith({
- packages/core/src/core/contentGenerator.test.ts:996: it('should pass baseUrl
  to GoogleGenAI when GOOGLE_GEMINI_BASE_URL is set', async () => {
- packages/core/src/core/contentGenerator.test.ts:1006: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:1007:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:1009:
  vi.stubEnv('GEMINI_API_KEY', 'test-api-key');
- packages/core/src/core/contentGenerator.test.ts:1017:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:1028: it('should pass baseUrl
  to GoogleGenAI when GOOGLE_VERTEX_BASE_URL is set', async () => {
- packages/core/src/core/contentGenerator.test.ts:1038: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:1039:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:1050:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:1071: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:1072:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:1083:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:1104: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:1105:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:1115:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:1136: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:1137:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:1139:
  vi.stubEnv('GEMINI_API_KEY', 'test-api-key');
- packages/core/src/core/contentGenerator.test.ts:1149:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:1168: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:1169:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:1180:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:1212: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:1213:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:1224:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/contentGenerator.test.ts:1242: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:1243:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:1272: it('should not apply
  model mapping for Gemini API', async () => {
- packages/core/src/core/contentGenerator.test.ts:1278: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:1279:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:1313: } as unknown as
  GoogleGenAI;
- packages/core/src/core/contentGenerator.test.ts:1314:
  vi.mocked(GoogleGenAI).mockImplementation(() => mockGenerator as never);
- packages/core/src/core/contentGenerator.test.ts:1428: it('should configure for
  Gemini using GEMINI_API_KEY when set', async () => {
- packages/core/src/core/contentGenerator.test.ts:1429:
  vi.stubEnv('GEMINI_API_KEY', 'env-gemini-key');
- packages/core/src/core/contentGenerator.test.ts:1438: it('should not configure
  for Gemini if GEMINI_API_KEY is empty', async () => {
- packages/core/src/core/contentGenerator.test.ts:1439:
  vi.stubEnv('GEMINI_API_KEY', '');
- packages/core/src/core/contentGenerator.test.ts:1448: it('should not configure
  for Gemini if GEMINI_API_KEY is not set and storage is empty', async () => {
- packages/core/src/core/contentGenerator.test.ts:1449:
  vi.stubEnv('GEMINI_API_KEY', '');
- packages/core/src/core/contentGenerator.test.ts:1521: it('should configure for
  GATEWAY using GEMINI_API_KEY from environment if set', async () => {
- packages/core/src/core/contentGenerator.test.ts:1522:
  vi.stubEnv('GEMINI_API_KEY', 'env-gateway-key');
- packages/core/src/core/contentGenerator.test.ts:1532:
  vi.stubEnv('GEMINI_API_KEY', '');
- packages/core/src/core/contentGenerator.ts:8: GoogleGenAI,
- packages/core/src/core/contentGenerator.ts:15: } from '@google/genai';
- packages/core/src/core/contentGenerator.ts:78: \* 2.
  GOOGLE_GENAI_USE_VERTEXAI=true -> USE_VERTEX_AI
- packages/core/src/core/contentGenerator.ts:79: \* 3. GEMINI_API_KEY ->
  USE_GEMINI
- packages/core/src/core/contentGenerator.ts:85: if
  (process.env['GOOGLE_GENAI_USE_VERTEXAI'] === 'true') {
- packages/core/src/core/contentGenerator.ts:91: if
  (process.env['GEMINI_API_KEY']) {
- packages/core/src/core/contentGenerator.ts:176: apiKey ||
  getEnv('GEMINI_API_KEY') || (await loadApiKey()) || undefined;
- packages/core/src/core/contentGenerator.ts:202: contentGeneratorConfig.apiKey
  = apiKey || getEnv('GEMINI_API_KEY') || '';
- packages/core/src/core/contentGenerator.ts:278:
  process.env['GEMINI_API_KEY_AUTH_MECHANISM'] || 'x-goog-api-key';
- packages/core/src/core/contentGenerator.ts:386: const googleGenAI = new
  GoogleGenAI({
- packages/core/src/core/fakeContentGenerator.test.ts:20: } from
  '@google/genai';
- packages/core/src/core/fakeContentGenerator.ts:14: } from '@google/genai';
- packages/core/src/core/geminiChat.test.ts:15: } from '@google/genai';
- packages/core/src/core/geminiChat.test.ts:4012: // but the Gemini API still
  validates all function calls in history.
- packages/core/src/core/geminiChat.ts:21: } from '@google/genai';
- packages/core/src/core/geminiChat.ts:297: // Satisfy strict role alternation
  invariants of the Gemini API by inserting
- packages/core/src/core/geminiChat.ts:967: // before sending to the Gemini API.
  This whitelists only standard Gemini fields.
- packages/core/src/core/geminiChat.ts:1169: 'Final contents do not end with a
  valid user turn. Normalizing contents to satisfy Gemini API invariant.',
- packages/core/src/core/geminiChat.ts:1912: \* required by the Gemini API.
  Pure: returns the same array when no change is
- packages/core/src/core/geminiChat.ts:1968: // so it doesn't trigger "contains
  empty parts" validation errors on the Gemini API.
- packages/core/src/core/geminiChat_network_retry.test.ts:8: import { ApiError,
  type GenerateContentResponse } from '@google/genai';
- packages/core/src/core/geminiRequest.ts:7: import { type PartListUnion } from
  '@google/genai';
- packages/core/src/core/geminiRequest.ts:11: \* Represents a request to be sent
  to the Gemini API.
- packages/core/src/core/localLiteRtLmClient.test.ts:10: import { GoogleGenAI }
  from '@google/genai';
- packages/core/src/core/localLiteRtLmClient.test.ts:14:
  vi.mock('@google/genai', () => {
- packages/core/src/core/localLiteRtLmClient.test.ts:15: const GoogleGenAI =
  vi.fn().mockImplementation(() => ({
- packages/core/src/core/localLiteRtLmClient.test.ts:20: return { GoogleGenAI };
- packages/core/src/core/localLiteRtLmClient.test.ts:49:
  expect(GoogleGenAI).toHaveBeenCalledWith(
- packages/core/src/core/localLiteRtLmClient.test.ts:75: 'Invalid response from
  Local Gemini API: No text found',
- packages/core/src/core/localLiteRtLmClient.ts:7: import { GoogleGenAI, type
  Content } from '@google/genai';
- packages/core/src/core/localLiteRtLmClient.ts:18: private readonly client:
  GoogleGenAI;
- packages/core/src/core/localLiteRtLmClient.ts:25: this.client = new
  GoogleGenAI({
- packages/core/src/core/localLiteRtLmClient.ts:83: 'Invalid response from Local
  Gemini API: No text found',
- packages/core/src/core/logger.test.ts:27: import type { Content } from
  '@google/genai';
- packages/core/src/core/logger.ts:9: import type { Content } from
  '@google/genai';
- packages/core/src/core/loggingContentGenerator.test.ts:36: } from
  '@google/genai';
- packages/core/src/core/loggingContentGenerator.ts:18: } from '@google/genai';
- packages/core/src/core/loggingContentGenerator.ts:224: // Case 3: Default to
  the public Gemini API endpoint.
- packages/core/src/core/loggingContentGenerator.ts:226: return { address:
  'generativelanguage.googleapis.com', port: 443 };
- packages/core/src/core/modelMappingContentGenerator.test.ts:11: import type {
  GenerateContentParameters } from '@google/genai';
- packages/core/src/core/modelMappingContentGenerator.ts:14: } from
  '@google/genai';
- packages/core/src/core/prompts.test.ts:21: PREVIEW_GEMINI_MODEL,
- packages/core/src/core/prompts.test.ts:23: DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/core/prompts.test.ts:24: DEFAULT_GEMINI_MODEL,
- packages/core/src/core/prompts.test.ts:29: import type { CallableTool } from
  '@google/genai';
- packages/core/src/core/prompts.test.ts:112: getModel:
  vi.fn().mockReturnValue(DEFAULT_GEMINI_MODEL_AUTO),
- packages/core/src/core/prompts.test.ts:113: getActiveModel:
  vi.fn().mockReturnValue(DEFAULT_GEMINI_MODEL),
- packages/core/src/core/prompts.test.ts:176:
  vi.mocked(mockConfig.getActiveModel).mockReturnValue(PREVIEW_GEMINI_MODEL);
- packages/core/src/core/prompts.test.ts:215:
  vi.mocked(mockConfig.getActiveModel).mockReturnValue(PREVIEW_GEMINI_MODEL);
- packages/core/src/core/prompts.test.ts:242:
  vi.mocked(mockConfig.getActiveModel).mockReturnValue(PREVIEW_GEMINI_MODEL);
- packages/core/src/core/prompts.test.ts:262:
  vi.mocked(mockConfig.getActiveModel).mockReturnValue(DEFAULT_GEMINI_MODEL);
- packages/core/src/core/prompts.test.ts:277:
  vi.mocked(mockConfig.getActiveModel).mockReturnValue(DEFAULT_GEMINI_MODEL);
- packages/core/src/core/prompts.test.ts:288:
  vi.mocked(mockConfig.getActiveModel).mockReturnValue(PREVIEW_GEMINI_MODEL);
- packages/core/src/core/prompts.test.ts:299:
  vi.mocked(mockConfig.getActiveModel).mockReturnValue(PREVIEW_GEMINI_MODEL);
- packages/core/src/core/prompts.test.ts:318:
  vi.mocked(mockConfig.getActiveModel).mockReturnValue(PREVIEW_GEMINI_MODEL);
- packages/core/src/core/prompts.test.ts:334:
  vi.mocked(mockConfig.getActiveModel).mockReturnValue(PREVIEW_GEMINI_MODEL);
- packages/core/src/core/prompts.test.ts:344:
  vi.mocked(mockConfig.getActiveModel).mockReturnValue(PREVIEW_GEMINI_MODEL);
- packages/core/src/core/prompts.test.ts:398: PREVIEW_GEMINI_MODEL,
- packages/core/src/core/prompts.test.ts:436:
  vi.mocked(mockConfig.getActiveModel).mockReturnValue(PREVIEW_GEMINI_MODEL);
- packages/core/src/core/prompts.test.ts:471: getActiveModel:
  vi.fn().mockReturnValue(PREVIEW_GEMINI_MODEL),
- packages/core/src/core/prompts.test.ts:548: PREVIEW_GEMINI_MODEL,
- packages/core/src/core/prompts.test.ts:602: PREVIEW_GEMINI_MODEL,
- packages/core/src/core/prompts.test.ts:672: DEFAULT_GEMINI_MODEL,
- packages/core/src/core/prompts.test.ts:686: DEFAULT_GEMINI_MODEL,
- packages/core/src/core/prompts.test.ts:705: PREVIEW_GEMINI_MODEL,
- packages/core/src/core/prompts.test.ts:715: PREVIEW_GEMINI_MODEL,
- packages/core/src/core/prompts.test.ts:735:
  vi.mocked(mockConfig.getActiveModel).mockReturnValue(PREVIEW_GEMINI_MODEL);
- packages/core/src/core/prompts.test.ts:749:
  vi.mocked(mockConfig.getActiveModel).mockReturnValue(PREVIEW_GEMINI_MODEL);
- packages/core/src/core/recordingContentGenerator.test.ts:15: } from
  '@google/genai';
- packages/core/src/core/recordingContentGenerator.ts:14: } from
  '@google/genai';
- packages/core/src/core/tokenLimits.test.ts:12: DEFAULT_GEMINI_MODEL,
- packages/core/src/core/tokenLimits.test.ts:14: PREVIEW_GEMINI_MODEL,
- packages/core/src/core/tokenLimits.test.ts:19:
  expect(tokenLimit(DEFAULT_GEMINI_MODEL)).toBe(1_048_576);
- packages/core/src/core/tokenLimits.test.ts:25:
  expect(tokenLimit(PREVIEW_GEMINI_MODEL)).toBe(1_048_576);
- packages/core/src/core/tokenLimits.ts:10: DEFAULT_GEMINI_MODEL,
- packages/core/src/core/tokenLimits.ts:12: PREVIEW_GEMINI_MODEL,
- packages/core/src/core/tokenLimits.ts:30: case PREVIEW_GEMINI_MODEL:
- packages/core/src/core/tokenLimits.ts:32: case DEFAULT_GEMINI_MODEL:
- packages/core/src/core/turn.test.ts:14: import type { GenerateContentResponse,
  Part, Content } from '@google/genai';
- packages/core/src/core/turn.test.ts:26: vi.mock('@google/genai', async
  (importOriginal) => {
- packages/core/src/core/turn.test.ts:27: const actual = await
  importOriginal<typeof import('@google/genai')>();
- packages/core/src/core/turn.test.ts:300: 'Error when talking to Gemini API',
- packages/core/src/core/turn.ts:16: } from '@google/genai';
- packages/core/src/core/turn.ts:445: 'Error when talking to Gemini API',
- packages/core/src/fallback/handler.test.ts:24: DEFAULT_GEMINI_MODEL,
- packages/core/src/fallback/handler.test.ts:25: DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/fallback/handler.test.ts:27: PREVIEW_GEMINI_MODEL,
- packages/core/src/fallback/handler.test.ts:28: PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/fallback/handler.test.ts:59: const MOCK_PRO_MODEL =
  DEFAULT_GEMINI_MODEL;
- packages/core/src/fallback/handler.test.ts:136: DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/fallback/handler.test.ts:139: await
  handleFallback(policyConfig, DEFAULT_GEMINI_MODEL, AUTH_OAUTH);
- packages/core/src/fallback/handler.test.ts:148: DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/fallback/handler.test.ts:205: DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/fallback/handler.test.ts:238: PREVIEW_GEMINI_MODEL,
- packages/core/src/fallback/handler.test.ts:241: PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/fallback/handler.test.ts:247: PREVIEW_GEMINI_MODEL,
- packages/core/src/fallback/handler.test.ts:304: DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/fallback/handler.test.ts:334: DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/fallback/handler.test.ts:357: DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/fallback/handler.test.ts:381: DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/hooks/hookAggregator.ts:7: import {
  FunctionCallingConfigMode } from '@google/genai';
- packages/core/src/hooks/hookEventHandler.test.ts:10: } from '@google/genai';
- packages/core/src/hooks/hookEventHandler.ts:37: } from '@google/genai';
- packages/core/src/hooks/hookSystem.ts:35: } from '@google/genai';
- packages/core/src/hooks/hookTranslator.test.ts:20: } from '@google/genai';
- packages/core/src/hooks/hookTranslator.ts:15: } from '@google/genai';
- packages/core/src/hooks/types.test.ts:28: } from '@google/genai';
- packages/core/src/hooks/types.ts:12: } from '@google/genai';
- packages/core/src/index.ts:304: // Export types from @google/genai
- packages/core/src/index.ts:305: export type { Content, Part, FunctionCall }
  from '@google/genai';
- packages/core/src/policy/policy-engine.test.ts:20: import type { FunctionCall
  } from '@google/genai';
- packages/core/src/policy/policy-engine.ts:8: import { type FunctionCall } from
  '@google/genai';
- packages/core/src/policy/shell-safety.test.ts:103: import type { FunctionCall
  } from '@google/genai';
- packages/core/src/prompts/promptProvider.test.ts:16: PREVIEW_GEMINI_MODEL,
- packages/core/src/prompts/promptProvider.test.ts:17: DEFAULT_GEMINI_MODEL,
- packages/core/src/prompts/promptProvider.test.ts:24: import type {
  CallableTool } from '@google/genai';
- packages/core/src/prompts/promptProvider.test.ts:82: getActiveModel:
  vi.fn().mockReturnValue(PREVIEW_GEMINI_MODEL),
- packages/core/src/prompts/promptProvider.test.ts:414: DEFAULT_GEMINI_MODEL,
- packages/core/src/routing/routingStrategy.ts:7: import type { Content,
  PartListUnion } from '@google/genai';
- packages/core/src/routing/strategies/approvalModeStrategy.test.ts:12:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/routing/strategies/approvalModeStrategy.test.ts:14:
  PREVIEW_GEMINI_MODEL,
- packages/core/src/routing/strategies/approvalModeStrategy.test.ts:16:
  DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/routing/strategies/approvalModeStrategy.test.ts:17:
  PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/routing/strategies/approvalModeStrategy.test.ts:18:
  GEMINI_MODEL_ALIAS_AUTO,
- packages/core/src/routing/strategies/approvalModeStrategy.test.ts:44:
  getModel: vi.fn().mockReturnValue(DEFAULT_GEMINI_MODEL_AUTO),
- packages/core/src/routing/strategies/approvalModeStrategy.test.ts:66:
  vi.mocked(mockConfig.getModel).mockReturnValue(DEFAULT_GEMINI_MODEL);
- packages/core/src/routing/strategies/approvalModeStrategy.test.ts:91:
  vi.mocked(mockConfig.getModel).mockReturnValue(DEFAULT_GEMINI_MODEL_AUTO);
- packages/core/src/routing/strategies/approvalModeStrategy.test.ts:101: model:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/routing/strategies/approvalModeStrategy.test.ts:111:
  vi.mocked(mockConfig.getModel).mockReturnValue(PREVIEW_GEMINI_MODEL_AUTO);
- packages/core/src/routing/strategies/approvalModeStrategy.test.ts:121: model:
  PREVIEW_GEMINI_MODEL,
- packages/core/src/routing/strategies/approvalModeStrategy.test.ts:131:
  vi.mocked(mockConfig.getModel).mockReturnValue(DEFAULT_GEMINI_MODEL_AUTO);
- packages/core/src/routing/strategies/approvalModeStrategy.test.ts:155:
  vi.mocked(mockConfig.getModel).mockReturnValue(PREVIEW_GEMINI_MODEL_AUTO);
- packages/core/src/routing/strategies/approvalModeStrategy.test.ts:192:
  mockContext.requestedModel = PREVIEW_GEMINI_MODEL_AUTO;
- packages/core/src/routing/strategies/approvalModeStrategy.test.ts:193:
  vi.mocked(mockConfig.getModel).mockReturnValue(DEFAULT_GEMINI_MODEL_AUTO);
- packages/core/src/routing/strategies/approvalModeStrategy.test.ts:202:
  expect(decision?.model).toBe(PREVIEW_GEMINI_MODEL);
- packages/core/src/routing/strategies/approvalModeStrategy.test.ts:206:
  vi.mocked(mockConfig.getModel).mockReturnValue(GEMINI_MODEL_ALIAS_AUTO);
- packages/core/src/routing/strategies/approvalModeStrategy.test.ts:215:
  expect(decision?.model).toBe(PREVIEW_GEMINI_MODEL);
- packages/core/src/routing/strategies/approvalModeStrategy.test.ts:232:
  vi.mocked(mockConfig.getModel).mockReturnValue(GEMINI_MODEL_ALIAS_AUTO);
- packages/core/src/routing/strategies/approvalModeStrategy.test.ts:252:
  vi.mocked(mockConfig.getModel).mockReturnValue(GEMINI_MODEL_ALIAS_AUTO);
- packages/core/src/routing/strategies/approvalModeStrategy.ts:11:
  GEMINI_MODEL_ALIAS_FLASH,
- packages/core/src/routing/strategies/approvalModeStrategy.ts:12:
  GEMINI_MODEL_ALIAS_PRO,
- packages/core/src/routing/strategies/approvalModeStrategy.ts:64:
  GEMINI_MODEL_ALIAS_PRO,
- packages/core/src/routing/strategies/approvalModeStrategy.ts:84:
  GEMINI_MODEL_ALIAS_FLASH,
- packages/core/src/routing/strategies/classifierStrategy.test.ts:19:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/routing/strategies/classifierStrategy.test.ts:20:
  DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/routing/strategies/classifierStrategy.test.ts:21:
  PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/routing/strategies/classifierStrategy.test.ts:28: import
  type { Content } from '@google/genai';
- packages/core/src/routing/strategies/classifierStrategy.test.ts:63: getModel:
  vi.fn().mockReturnValue(DEFAULT_GEMINI_MODEL_AUTO),
- packages/core/src/routing/strategies/classifierStrategy.test.ts:90:
  vi.mocked(mockConfig.getModel).mockReturnValue(PREVIEW_GEMINI_MODEL_AUTO);
- packages/core/src/routing/strategies/classifierStrategy.test.ts:105:
  vi.mocked(mockConfig.getModel).mockReturnValue(DEFAULT_GEMINI_MODEL_AUTO);
- packages/core/src/routing/strategies/classifierStrategy.test.ts:192: model:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/routing/strategies/classifierStrategy.test.ts:368: const
  requestedModel = DEFAULT_GEMINI_MODEL; // Pro model
- packages/core/src/routing/strategies/classifierStrategy.test.ts:488:
  vi.mocked(mockConfig.getModel).mockReturnValue(PREVIEW_GEMINI_MODEL_AUTO);
- packages/core/src/routing/strategies/classifierStrategy.test.ts:509:
  vi.mocked(mockConfig.getModel).mockReturnValue(PREVIEW_GEMINI_MODEL_AUTO);
- packages/core/src/routing/strategies/classifierStrategy.test.ts:533:
  vi.mocked(mockConfig.getModel).mockReturnValue(PREVIEW_GEMINI_MODEL_AUTO);
- packages/core/src/routing/strategies/classifierStrategy.ts:16: import {
  createUserContent, Type } from '@google/genai';
- packages/core/src/routing/strategies/defaultStrategy.test.ts:13:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/routing/strategies/defaultStrategy.test.ts:14:
  PREVIEW_GEMINI_MODEL,
- packages/core/src/routing/strategies/defaultStrategy.test.ts:15:
  PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/routing/strategies/defaultStrategy.test.ts:16:
  DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/routing/strategies/defaultStrategy.test.ts:17:
  GEMINI_MODEL_ALIAS_AUTO,
- packages/core/src/routing/strategies/defaultStrategy.test.ts:27: getModel:
  vi.fn().mockReturnValue(DEFAULT_GEMINI_MODEL_AUTO),
- packages/core/src/routing/strategies/defaultStrategy.test.ts:40: model:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/routing/strategies/defaultStrategy.test.ts:44: reasoning:
  'Routing to default model: ${DEFAULT_GEMINI_MODEL}',
- packages/core/src/routing/strategies/defaultStrategy.test.ts:53: getModel:
  vi.fn().mockReturnValue(PREVIEW_GEMINI_MODEL_AUTO),
- packages/core/src/routing/strategies/defaultStrategy.test.ts:66: model:
  PREVIEW_GEMINI_MODEL,
- packages/core/src/routing/strategies/defaultStrategy.test.ts:70: reasoning:
  'Routing to default model: ${PREVIEW_GEMINI_MODEL}',
- packages/core/src/routing/strategies/defaultStrategy.test.ts:79: getModel:
  vi.fn().mockReturnValue(GEMINI_MODEL_ALIAS_AUTO),
- packages/core/src/routing/strategies/defaultStrategy.test.ts:92: model:
  PREVIEW_GEMINI_MODEL,
- packages/core/src/routing/strategies/defaultStrategy.test.ts:96: reasoning:
  'Routing to default model: ${PREVIEW_GEMINI_MODEL}',
- packages/core/src/routing/strategies/fallbackStrategy.test.ts:15:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/routing/strategies/fallbackStrategy.test.ts:17:
  DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/routing/strategies/fallbackStrategy.test.ts:28: getModel:
  vi.fn().mockReturnValue(DEFAULT_GEMINI_MODEL),
- packages/core/src/routing/strategies/fallbackStrategy.test.ts:63: // Should
  check availability of the resolved model (DEFAULT_GEMINI_MODEL)
- packages/core/src/routing/strategies/fallbackStrategy.test.ts:64:
  expect(mockService.snapshot).toHaveBeenCalledWith(DEFAULT_GEMINI_MODEL);
- packages/core/src/routing/strategies/fallbackStrategy.test.ts:75:
  selectedModel: DEFAULT_GEMINI_MODEL,
- packages/core/src/routing/strategies/fallbackStrategy.test.ts:98: skipped: [{
  model: DEFAULT_GEMINI_MODEL, reason: 'quota' }],
- packages/core/src/routing/strategies/fallbackStrategy.test.ts:112: 'Model
  ${DEFAULT_GEMINI_MODEL} is unavailable',
- packages/core/src/routing/strategies/fallbackStrategy.test.ts:119:
  vi.mocked(mockConfig.getModel).mockReturnValue(DEFAULT_GEMINI_MODEL_AUTO);
- packages/core/src/routing/strategies/fallbackStrategy.test.ts:130:
  expect(mockService.snapshot).toHaveBeenCalledWith(DEFAULT_GEMINI_MODEL);
- packages/core/src/routing/strategies/gemmaClassifierStrategy.test.ts:14:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/routing/strategies/gemmaClassifierStrategy.test.ts:15:
  PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/routing/strategies/gemmaClassifierStrategy.test.ts:19:
  import type { Content } from '@google/genai';
- packages/core/src/routing/strategies/gemmaClassifierStrategy.test.ts:43:
  getModel: () => DEFAULT_GEMINI_MODEL,
- packages/core/src/routing/strategies/gemmaClassifierStrategy.test.ts:159:
  model: DEFAULT_GEMINI_MODEL,
- packages/core/src/routing/strategies/gemmaClassifierStrategy.test.ts:335:
  mockConfig.getModel = () => PREVIEW_GEMINI_MODEL_AUTO;
- packages/core/src/routing/strategies/gemmaClassifierStrategy.ts:16: import {
  createUserContent, type Content, type Part } from '@google/genai';
- packages/core/src/routing/strategies/numericalClassifierStrategy.test.ts:17:
  PREVIEW_GEMINI_MODEL,
- packages/core/src/routing/strategies/numericalClassifierStrategy.test.ts:20:
  PREVIEW_GEMINI_MODEL_AUTO,
- packages/core/src/routing/strategies/numericalClassifierStrategy.test.ts:21:
  DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/routing/strategies/numericalClassifierStrategy.test.ts:22:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/routing/strategies/numericalClassifierStrategy.test.ts:26:
  import type { Content } from '@google/genai';
- packages/core/src/routing/strategies/numericalClassifierStrategy.test.ts:61:
  getModel: vi.fn().mockReturnValue(PREVIEW_GEMINI_MODEL_AUTO),
- packages/core/src/routing/strategies/numericalClassifierStrategy.test.ts:106:
  vi.mocked(mockConfig.getModel).mockReturnValue(DEFAULT_GEMINI_MODEL_AUTO);
- packages/core/src/routing/strategies/numericalClassifierStrategy.test.ts:120:
  vi.mocked(mockConfig.getModel).mockReturnValue(DEFAULT_GEMINI_MODEL);
- packages/core/src/routing/strategies/numericalClassifierStrategy.test.ts:208:
  model: PREVIEW_GEMINI_MODEL,
- packages/core/src/routing/strategies/numericalClassifierStrategy.test.ts:300:
  model: PREVIEW_GEMINI_MODEL, // Score 35 >= Threshold 30
- packages/core/src/routing/strategies/numericalClassifierStrategy.test.ts:382:
  model: PREVIEW_GEMINI_MODEL,
- packages/core/src/routing/strategies/numericalClassifierStrategy.test.ts:901:
  vi.mocked(mockConfig.getModel).mockReturnValue(PREVIEW_GEMINI_MODEL_AUTO);
- packages/core/src/routing/strategies/numericalClassifierStrategy.ts:16: import
  { createUserContent, Type } from '@google/genai';
- packages/core/src/routing/strategies/overrideStrategy.test.ts:12: import {
  DEFAULT_GEMINI_MODEL_AUTO } from '../../config/models.js';
- packages/core/src/routing/strategies/overrideStrategy.test.ts:23: getModel: ()
  => DEFAULT_GEMINI_MODEL_AUTO,
- packages/core/src/safety/built-in.test.ts:13: import type { FunctionCall }
  from '@google/genai';
- packages/core/src/safety/checker-runner.ts:8: import type { FunctionCall }
  from '@google/genai';
- packages/core/src/safety/conseca/policy-enforcer.test.ts:12: import type {
  FunctionCall } from '@google/genai';
- packages/core/src/safety/conseca/policy-enforcer.ts:8: import type {
  FunctionCall } from '@google/genai';
- packages/core/src/safety/context-builder.test.ts:10: import type { Content,
  FunctionCall } from '@google/genai';
- packages/core/src/safety/context-builder.ts:9: import type { Content,
  FunctionCall } from '@google/genai';
- packages/core/src/safety/protocol.ts:7: import type { FunctionCall } from
  '@google/genai';
- packages/core/src/scheduler/scheduler_hooks.test.ts:18: import {
  DEFAULT_GEMINI_MODEL } from '../config/models.js';
- packages/core/src/scheduler/scheduler_hooks.test.ts:68: getActiveModel: () =>
  DEFAULT_GEMINI_MODEL,
- packages/core/src/scheduler/tool-executor.test.ts:19: import type {
  CallableTool, Part } from '@google/genai';
- packages/core/src/scheduler/tool-executor.ts:41: import type { PartListUnion,
  Part } from '@google/genai';
- packages/core/src/scheduler/types.ts:7: import type { Part } from
  '@google/genai';
- packages/core/src/services/chatRecordingService.test.ts:54: import type { Part
  } from '@google/genai';
- packages/core/src/services/chatRecordingService.ts:22: } from '@google/genai';
- packages/core/src/services/chatRecordingTypes.ts:7: import type {
  PartListUnion } from '@google/genai';
- packages/core/src/services/loopDetectionService.test.ts:8: import type {
  Content } from '@google/genai';
- packages/core/src/services/loopDetectionService.ts:7: import type { Content }
  from '@google/genai';
- packages/core/src/services/modelConfigService.ts:7: import type {
  GenerateContentConfig } from '@google/genai';
- packages/core/src/services/sessionSummaryService.test.ts:11: import type {
  GenerateContentResponse } from '@google/genai';
- packages/core/src/services/sessionSummaryService.ts:11: import type { Content
  } from '@google/genai';
- packages/core/src/telemetry/loggers.test.ts:119: } from '@google/genai';
- packages/core/src/telemetry/semantic.test.ts:24: } from '@google/genai';
- packages/core/src/telemetry/semantic.truncation.test.ts:8: import { type
  Content } from '@google/genai';
- packages/core/src/telemetry/semantic.ts:8: \* This file contains functions and
  types for converting Gemini API request/response
- packages/core/src/telemetry/semantic.ts:21: } from '@google/genai';
- packages/core/src/telemetry/types.ts:12: } from '@google/genai';
- packages/core/src/tools/definitions/**snapshots**/coreToolsModelSnapshots.test.ts.snap:238:
  "description": "Performs a web search using Google Search (via the Gemini API)
  and returns the results. This tool is useful for finding information on the
  internet based on a query.",
- packages/core/src/tools/definitions/dynamic-declaration-helpers.ts:12: import
  { type FunctionDeclaration } from '@google/genai';
- packages/core/src/tools/definitions/model-family-sets/default-legacy.ts:416:
  'Performs a web search using Google Search (via the Gemini API) and returns
  the results. This tool is useful for finding information on the internet based
  on a query.',
- packages/core/src/tools/definitions/resolver.test.ts:8: import { Type } from
  '@google/genai';
- packages/core/src/tools/definitions/resolver.ts:7: import { type
  FunctionDeclaration } from '@google/genai';
- packages/core/src/tools/definitions/types.ts:7: import { type
  FunctionDeclaration } from '@google/genai';
- packages/core/src/tools/edit.test.ts:71: import { type Content, type Part,
  type SchemaUnion } from '@google/genai';
- packages/core/src/tools/jit-context.ts:7: import type { Part, PartListUnion,
  PartUnion } from '@google/genai';
- packages/core/src/tools/mcp-client.test.ts:80: vi.mock('@google/genai');
- packages/core/src/tools/mcp-client.ts:54: import type { CallableTool,
  FunctionCall, Part, Tool } from '@google/genai';
- packages/core/src/tools/mcp-tool.test.ts:24: import type { CallableTool, Part
  } from '@google/genai';
- packages/core/src/tools/mcp-tool.test.ts:31: // Mock @google/genai mcpToTool
  and CallableTool
- packages/core/src/tools/mcp-tool.ts:21: import type { CallableTool,
  FunctionCall, Part } from '@google/genai';
- packages/core/src/tools/mcp-tool.ts:719: \* Maximum length for a function name
  in the Gemini API.
- packages/core/src/tools/mcp-tool.ts:729: // Replace invalid characters with
  underscores to conform to Gemini API:
- packages/core/src/tools/read-file.ts:30: import type { PartListUnion } from
  '@google/genai';
- packages/core/src/tools/read-many-files.ts:31: import type { PartListUnion }
  from '@google/genai';
- packages/core/src/tools/shell.test.ts:93: import type { Content } from
  '@google/genai';
- packages/core/src/tools/shell.ts:65: import type { Content } from
  '@google/genai';
- packages/core/src/tools/tool-registry.test.ts:33: } from '@google/genai';
- packages/core/src/tools/tool-registry.test.ts:86: // Mock @google/genai
  mcpToTool
- packages/core/src/tools/tool-registry.test.ts:87: vi.mock('@google/genai',
  async () => {
- packages/core/src/tools/tool-registry.test.ts:89: await vi.importActual<typeof
  import('@google/genai')>('@google/genai');
- packages/core/src/tools/tool-registry.ts:7: import type { FunctionDeclaration
  } from '@google/genai';
- packages/core/src/tools/tools.ts:7: import type { FunctionDeclaration,
  PartListUnion } from '@google/genai';
- packages/core/src/tools/tools.ts:423: \* Function declaration schema from
  @google/genai.
- packages/core/src/tools/web-search.ts:9: import type { GroundingMetadata }
  from '@google/genai';
- packages/core/src/tools/web-search.ts:205: \* A tool to perform web searches
  using Google Search via the Gemini API.
- packages/core/src/utils/apiConversionUtils.test.ts:14: } from '@google/genai';
- packages/core/src/utils/apiConversionUtils.ts:7: import type {
  GenerateContentParameters } from '@google/genai';
- packages/core/src/utils/checkpointUtils.ts:12: import type { Content } from
  '@google/genai';
- packages/core/src/utils/editCorrector.ts:7: import type { Content } from
  '@google/genai';
- packages/core/src/utils/environmentContext.ts:7: import type { Part, Content }
  from '@google/genai';
- packages/core/src/utils/errorReporting.ts:10: import type { Content } from
  '@google/genai';
- packages/core/src/utils/fileUtils.ts:10: import type { PartUnion } from
  '@google/genai';
- packages/core/src/utils/generateContentResponseUtilities.test.ts:26: } from
  '@google/genai';
- packages/core/src/utils/generateContentResponseUtilities.test.ts:28:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/utils/generateContentResponseUtilities.test.ts:29:
  PREVIEW_GEMINI_MODEL,
- packages/core/src/utils/generateContentResponseUtilities.test.ts:91:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/utils/generateContentResponseUtilities.test.ts:110:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/utils/generateContentResponseUtilities.test.ts:129:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/utils/generateContentResponseUtilities.test.ts:148:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/utils/generateContentResponseUtilities.test.ts:171:
  PREVIEW_GEMINI_MODEL,
- packages/core/src/utils/generateContentResponseUtilities.test.ts:197:
  PREVIEW_GEMINI_MODEL,
- packages/core/src/utils/generateContentResponseUtilities.test.ts:220:
  PREVIEW_GEMINI_MODEL,
- packages/core/src/utils/generateContentResponseUtilities.test.ts:242:
  PREVIEW_GEMINI_MODEL,
- packages/core/src/utils/generateContentResponseUtilities.test.ts:264:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/utils/generateContentResponseUtilities.test.ts:298:
  DEFAULT_GEMINI_MODEL,
- packages/core/src/utils/generateContentResponseUtilities.test.ts:319:
  PREVIEW_GEMINI_MODEL,
- packages/core/src/utils/generateContentResponseUtilities.test.ts:347:
  PREVIEW_GEMINI_MODEL,
- packages/core/src/utils/generateContentResponseUtilities.test.ts:367:
  PREVIEW_GEMINI_MODEL,
- packages/core/src/utils/generateContentResponseUtilities.test.ts:386:
  PREVIEW_GEMINI_MODEL,
- packages/core/src/utils/generateContentResponseUtilities.test.ts:405:
  PREVIEW_GEMINI_MODEL,
- packages/core/src/utils/generateContentResponseUtilities.test.ts:424:
  PREVIEW_GEMINI_MODEL,
- packages/core/src/utils/generateContentResponseUtilities.ts:12: } from
  '@google/genai';
- packages/core/src/utils/googleErrors.test.ts:240: '{"error":{"message":"{\\n
  \\"error\\": {\\n \\"code\\": 429,\\n \\"message\\": \\"You exceeded your
  current quota, please check your plan and billing details. For more
  information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits.\\\\n_ Quota exceeded for
  metric:
  generativelanguage.googleapis.com/generate_content_paid_tier_input_token_count,
  limit: 10000\\\\nPlease retry in 40.025771073s.\\",\\n \\"status\\":
  \\"RESOURCE_EXHAUSTED\\",\\n \\"details\\": [\\n {\\n \\"@type\\":
  \\"type.googleapis.com/google.rpc.DebugInfo\\",\\n \\"detail\\": \\"[ORIGINAL
  ERROR] generic::resource_exhausted: You exceeded your current quota, please
  check your plan and billing details. For more information on this error, head
  to: https://ai.google.dev/gemini-api/docs/rate-limits.\\\\n_ Quota exceeded
  for metric:
  generativelanguage.googleapis.com/generate_content_paid_tier_input_token_count,
  limit: 10000\\\\nPlease retry in 40.025771073s. [google.rpc.error_details_ext]
  { message: \\\\\\"You exceeded your current quota, please check your plan and
  billing details. For more information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits.\\\\\\\\n* Quota exceeded
  for metric:
  generativelanguage.googleapis.com/generate_content_paid_tier_input_token_count,
  limit: 10000\\\\\\\\nPlease retry in 40.025771073s.\\\\\\" }\\"\\n },\\n {\\n
  \\"@type\\": \\"type.googleapis.com/google.rpc.QuotaFailure\\",\\n
  \\"violations\\": [\\n {\\n \\"quotaMetric\\":
  \\"generativelanguage.googleapis.com/generate_content_paid_tier_input_token_count\\",\\n
  \\"quotaId\\": \\"GenerateContentPaidTierInputTokensPerModelPerMinute\\",\\n
  \\"quotaDimensions\\": {\\n \\"location\\": \\"global\\",\\n \\"model\\":
  \\"gemini-2.5-pro\\"\\n },\\n \\"quotaValue\\": \\"10000\\"\\n }\\n ]\\n },\\n
  {\\n \\"@type\\": \\"type.googleapis.com/google.rpc.Help\\",\\n \\"links\\":
  [\\n {\\n \\"description\\": \\"Learn more about Gemini API quotas\\",\\n
  \\"url\\": \\"https://ai.google.dev/gemini-api/docs/rate-limits\\"\\n }\\n
  ]\\n },\\n {\\n \\"@type\\":
  \\"type.googleapis.com/google.rpc.RetryInfo\\",\\n \\"retryDelay\\":
  \\"40s\\"\\n }\\n ]\\n }\\n}\\n","code":429,"status":"Too Many Requests"}}';
- packages/core/src/utils/googleErrors.test.ts:335: it('should parse an error
  with a malformed @type key (returned by Gemini API)', () => {
- packages/core/src/utils/googleErrors.test.ts:341: '{\n "error": {\n "code":
  429,\n "message": "You exceeded your current quota, please check your plan and
  billing details. For more information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits.\\n_ Quota exceeded for
  metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
  limit: 2\nPlease retry in 54.887755558s.",\n "status": "RESOURCE_EXHAUSTED",\n
  "details": [\n {\n " @type": "type.googleapis.com/google.rpc.DebugInfo",\n
  "detail": "[ORIGINAL ERROR] generic::resource_exhausted: You exceeded your
  current quota, please check your plan and billing details. For more
  information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits.\\n_ Quota exceeded for
  metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
  limit: 2\\nPlease retry in 54.887755558s. [google.rpc.error_details_ext] {
  message: \\"You exceeded your current quota, please check your plan and
  billing details. For more information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits.\\\\n* Quota exceeded for
  metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
  limit: 2\\\\nPlease retry in 54.887755558s.\\" }"\n },\n {\n" @type":
  "type.googleapis.com/google.rpc.QuotaFailure",\n "violations": [\n {\n
  "quotaMetric":
  "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n
  "quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",\n
  "quotaDimensions": {\n "location": "global",\n"model": "gemini-2.5-pro"\n },\n
  "quotaValue": "2"\n }\n ]\n },\n {\n" @type":
  "type.googleapis.com/google.rpc.Help",\n "links": [\n {\n "description":
  "Learn more about Gemini API quotas",\n "url":
  "https://ai.google.dev/gemini-api/docs/rate-limits"\n }\n ]\n },\n {\n"
  @type": "type.googleapis.com/google.rpc.RetryInfo",\n "retryDelay": "54s"\n
  }\n ]\n }\n}\n',
- packages/core/src/utils/googleQuotaErrors.test.ts:34: '{"error": {"code": 429,
  "status": 429, "message": "You exceeded your current quota, please check your
  plan and billing details. For more information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current
  usage, head to: https://ai.dev/usage?tab=rate-limit. \n* Quota exceeded for
  metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
  limit: 2\nPlease retry in 44.097740004s.", "details": [{"detail": "??? to
  (unknown) : APP_ERROR(8) You exceeded your current quota, please check your
  plan and billing details. For more information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current
  usage, head to: https://ai.dev/usage?tab=rate-limit. \n* Quota exceeded for
  metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
  limit: 2\nPlease retry in 44.097740004s."}]}}',
- packages/core/src/utils/googleQuotaErrors.test.ts:53: '{"error": {"code": 429,
  "status": 429, "message": "You exceeded your current quota, please check your
  plan and billing details. For more information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current
  usage, head to: https://ai.dev/usage?tab=rate-limit. \n* Quota exceeded for
  metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
  limit: 2\nPlease retry in 900.2ms.", "details": [{"detail": "??? to (unknown)
  : APP_ERROR(8) You exceeded your current quota, please check your plan and
  billing details. For more information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current
  usage, head to: https://ai.dev/usage?tab=rate-limit. \n* Quota exceeded for
  metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
  limit: 2\nPlease retry in 900.2ms."}]}}',
- packages/core/src/utils/googleQuotaErrors.test.ts:319: 'You exceeded your
  current quota, please check your plan and billing details. For more
  information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits.\n* Quota exceeded for
  metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
  limit: 2\nPlease retry in 56.185908122s.',
- packages/core/src/utils/googleQuotaErrors.test.ts:326:
  'generativelanguage.googleapis.com/generate_content_free_tier_requests',
- packages/core/src/utils/googleQuotaErrors.test.ts:340: description: 'Learn
  more about Gemini API quotas',
- packages/core/src/utils/googleQuotaErrors.test.ts:910: '{"error": {"code":
  429, "status": 429, "message": "You exceeded your current quota, please check
  your plan and billing details. For more information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current
  usage, head to: https://ai.dev/usage?tab=rate-limit. \\n* Quota exceeded for
  metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
  limit: 0\\nPlease retry in 59.906331105s.", "details": [{"detail": "??? to
  (unknown) : APP_ERROR(8) You exceeded your current quota, please check your
  plan and billing details. For more information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current
  usage, head to: https://ai.dev/usage?tab=rate-limit. \\n* Quota exceeded for
  metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
  limit: 0\\nPlease retry in 59.906331105s."}]}}',
- packages/core/src/utils/historyHardening.test.ts:16: import type { Part,
  Content } from '@google/genai';
- packages/core/src/utils/historyHardening.ts:7: import { type Part, type
  Content } from '@google/genai';
- packages/core/src/utils/historyHardening.ts:28: \* Hardens a chat history to
  ensure it strictly adheres to Gemini API invariants.
- packages/core/src/utils/historyHardening.ts:419: \* Coalesces adjacent turns
  of the same role to preserve Gemini API alternation invariants.
- packages/core/src/utils/llm-edit-fixer.ts:8: import { type Content, Type }
  from '@google/genai';
- packages/core/src/utils/messageInspectors.ts:7: import type { Content } from
  '@google/genai';
- packages/core/src/utils/nextSpeakerChecker.test.ts:16: import type { Content }
  from '@google/genai';
- packages/core/src/utils/nextSpeakerChecker.test.ts:99: // GeminiChat will
  receive the mocked instances via the mocked GoogleGenAI constructor
- packages/core/src/utils/nextSpeakerChecker.ts:7: import type { Content } from
  '@google/genai';
- packages/core/src/utils/partUtils.test.ts:14: import type {
  GenerateContentResponse, Part, PartUnion } from '@google/genai';
- packages/core/src/utils/partUtils.ts:12: } from '@google/genai';
- packages/core/src/utils/pathReader.ts:10: import type { PartUnion } from
  '@google/genai';
- packages/core/src/utils/retry.test.ts:9: import { ApiError } from
  '@google/genai';
- packages/core/src/utils/retry.test.ts:20: import { PREVIEW_GEMINI_MODEL } from
  '../config/models.js';
- packages/core/src/utils/retry.test.ts:778: const fallbackCallback =
  vi.fn().mockResolvedValue(PREVIEW_GEMINI_MODEL);
- packages/core/src/utils/retry.ts:7: import { ApiError, type
  GenerateContentResponse } from '@google/genai';
- packages/core/src/utils/sessionUtils.ts:7: import { type Part, type
  PartListUnion } from '@google/genai';
- packages/core/src/utils/sharedProjectThrottling.test.ts:27: 'Quota exceeded
  for metric: generativelanguage.googleapis.com/generate_content_requests',
- packages/core/src/utils/sharedProjectThrottling.test.ts:34:
  'generativelanguage.googleapis.com/generate_content_requests',
- packages/core/src/utils/summarizer.test.ts:28: import { DEFAULT_GEMINI_MODEL }
  from '../config/models.js';
- packages/core/src/utils/summarizer.test.ts:87: { model: DEFAULT_GEMINI_MODEL
  },
- packages/core/src/utils/summarizer.test.ts:100: { model: DEFAULT_GEMINI_MODEL
  },
- packages/core/src/utils/summarizer.test.ts:117: { model: DEFAULT_GEMINI_MODEL
  },
- packages/core/src/utils/summarizer.test.ts:134: { model: DEFAULT_GEMINI_MODEL
  },
- packages/core/src/utils/summarizer.ts:8: import type { Content } from
  '@google/genai';
- packages/core/src/utils/tokenCalculation.test.ts:13: import type { Part } from
  '@google/genai';
- packages/core/src/utils/tokenCalculation.ts:7: import type { PartListUnion,
  Part } from '@google/genai';
- packages/core/src/utils/tool-utils.test.ts:15: import type { Part } from
  '@google/genai';
- packages/core/src/utils/tool-utils.ts:22: import type { Part } from
  '@google/genai';
- packages/core/src/utils/untrustedContextTracker.test.ts:9: import type {
  Content } from '@google/genai';
- packages/core/src/utils/untrustedContextTracker.ts:8: import type { Content }
  from '@google/genai';
- packages/core/src/voice/geminiLiveTranscriptionProvider.ts:69:
  'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';
- packages/core/src/voice/responseFormatter.test.ts:67:
  expect(formatForSpeech('[Gemini API](https://ai.google.dev)')).toBe(
- packages/core/src/voice/responseFormatter.test.ts:68: 'Gemini API',
- packages/sdk/src/agent.integration.test.ts:23: vi.stubEnv('GEMINI_API_KEY',
  'test-api-key');
- packages/sdk/src/session.ts:12: PREVIEW_GEMINI_MODEL_AUTO,
- packages/sdk/src/session.ts:79: model: options.model ||
  PREVIEW_GEMINI_MODEL_AUTO,
- packages/test-utils/src/test-rig.ts:675: key !== 'GEMINI_API_KEY' &&
- packages/test-utils/src/test-rig.ts:677: key !== 'GEMINI_MODEL' &&
- perf-tests/perf-usage.test.ts:61: env: { GEMINI_API_KEY: 'fake-perf-test-key'
  },
- perf-tests/perf-usage.test.ts:90: env: { GEMINI_API_KEY: 'fake-perf-test-key'
  },
- perf-tests/perf-usage.test.ts:125: env: { GEMINI_API_KEY: 'fake-perf-test-key'
  },
- perf-tests/perf-usage.test.ts:180: env: { GEMINI_API_KEY: 'fake-perf-test-key'
  },
- perf-tests/perf-usage.test.ts:212: GEMINI_API_KEY: 'fake-perf-test-key',
- perf-tests/perf-usage.test.ts:363: GEMINI_API_KEY: 'fake-perf-test-key',
- perf-tests/perf-usage.test.ts:391: GEMINI_API_KEY: 'fake-perf-test-key',
- perf-tests/perf-usage.test.ts:428: GEMINI_API_KEY: 'fake-perf-test-key',
- perf-tests/perf-usage.test.ts:475: GEMINI_API_KEY: 'fake-perf-test-key',
- perf-tests/perf-usage.test.ts:576: GEMINI_API_KEY: 'fake-perf-test-key',
- schemas/settings.schema.json:3395: "description": "Enable access to Gemma 4
  models via Gemini API.",
- schemas/settings.schema.json:3396: "markdownDescription": "Enable access to
  Gemma 4 models via Gemini API.\n\n- Category: 'Experimental'\n- Requires
  restart: 'yes'\n- Default: 'true'",
- schemas/settings.schema.json:3584: "description": "Enable the Gemma Model
  Router (experimental). Requires a local endpoint serving Gemma via the Gemini
  API using LiteRT-LM shim.",
- schemas/settings.schema.json:3585: "markdownDescription": "Enable the Gemma
  Model Router (experimental). Requires a local endpoint serving Gemma via the
  Gemini API using LiteRT-LM shim.\n\n- Category: 'Experimental'\n- Requires
  restart: 'yes'\n- Default: 'false'",
- scripts/check-lockfile.js:96: !location.includes('@google/genai/node_modules')
  &&
- scripts/compare_evals.js:97: markdown +=
  'GEMINI_MODEL=${targetModel} npm run test:all_evals -- ${r.file} --testNamePattern="${pattern}"\n';
- scripts/harvest_api_reliability.sh:3: # Gemini API Reliability Harvester
- scripts/harvest_api_reliability.sh:107: echo "📊 Gemini API Reliability
  Summary (Since ${SINCE})"
- scripts/run_regression_check.js:42: env: { ...process.env, RUN_EVALS: '1',
  GEMINI_MODEL: model },
- scripts/send_gemini_request.sh:3: # Gemini API Replay Script
- scripts/send_gemini_request.sh:6: # This script is used to replay a Gemini API
  request using a raw JSON payload.
- scripts/send_gemini_request.sh:11: # 1. Export your Gemini API key:
- scripts/send_gemini_request.sh:12: # export GEMINI_API_KEY="your_api_key_here"
- scripts/send_gemini_request.sh:44: echo "Ensure GEMINI_API_KEY environment
  variable is set."
- scripts/send_gemini_request.sh:67: if [[-z "${GEMINI_API_KEY}"]]; then
- scripts/send_gemini_request.sh:68: echo "Error: GEMINI_API_KEY environment
  variable is not set."
- scripts/send_gemini_request.sh:95:
  "https://generativelanguage.googleapis.com/v1beta/models/${MODEL_ID}:${GENERATE_CONTENT_API}?key=${GEMINI_API_KEY}"
  \
- scripts/send_gemini_request.sh:101:
  "https://generativelanguage.googleapis.com/v1beta/models/${MODEL_ID}:${GENERATE_CONTENT_API}?key=${GEMINI_API_KEY}"
  \
- scripts/tests/eval-report.test.ts:88: it('falls back to GEMINI_MODEL env var
  if prefix is not matched', () => {
- scripts/tests/eval-report.test.ts:89: vi.stubEnv('GEMINI_MODEL', 'env-model');
- scripts/utils/eval-report.ts:80: return process.env.GEMINI_MODEL ||
  'unknown-model';
- tools/caretaker-agent/cloudrun/triage-worker/triage_orchestrator.py:75:
  api_key=os.environ.get("GEMINI_API_KEY"),
- tools/caretaker-agent/evals/triage/helpers/generate_golden_spec.py:98:
  api_key=os.environ.get("GEMINI_API_KEY"),
- tools/caretaker-agent/evals/triage/judge.py:6: 2. judge_workable_spec:
  LLM-as-a-Judge grading for Workable Specs matching Golden Spec fidelity (0-2
  Rubric Scale) via Gemini API.
- tools/caretaker-agent/evals/triage/judge.py:30: """Returns thread-safe cached
  Gemini API client instance."""
- tools/caretaker-agent/evals/triage/judge.py:33: api_key =
  os.environ.get("GEMINI_API_KEY")
- tools/caretaker-agent/evals/triage/judge.py:74: Uses direct Gemini API
  (gemini-flash-latest) to evaluate a candidate Workable Spec

### Chamadas de geração de conteúdo — 95 linhas em 35 arquivos

- evals/llm-judge.ts:48: const response = await this.llmClient.generateContent({
- packages/cli/src/ui/hooks/usePromptCompletion.ts:110: const response = await
  geminiClient.generateContent(
- packages/core/src/agents/browser/analyzeScreenshot.ts:145: const response =
  await contentGenerator.generateContent(
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:140:
  const promise = client.generateContent({
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:208:
  const promise = clientNonAuto.generateContent({
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:300:
  const promise = client.generateContent({
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:385:
  const promise = clientDynamic.generateContent({
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:462:
  const promise1 = client.generateContent({
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:498:
  const promise2 = client.generateContent({
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:572:
  const promise = client.generateContent({
- packages/core/src/code_assist/server.test.ts:81: const response = await
  server.generateContent(
- packages/core/src/code_assist/server.test.ts:149: await
  server.generateContent(
- packages/core/src/code_assist/server.test.ts:194: await
  server.generateContent(
- packages/core/src/code_assist/server.test.ts:235: const stream = await
  server.generateContentStream(
- packages/core/src/code_assist/server.test.ts:399: const stream = await
  server.generateContentStream(
- packages/core/src/code_assist/server.test.ts:462: const stream = await
  server.generateContentStream(
- packages/core/src/code_assist/server.test.ts:1059: const stream = await
  testServer.generateContentStream(
- packages/core/src/code_assist/server.test.ts:1120: const stream = await
  testServer.generateContentStream(
- packages/core/src/code_assist/server.ts:198: async generateContent(
- packages/core/src/context/agentHistoryProvider.ts:391: .generateContent({
- packages/core/src/context/chatCompressionService.ts:595: const summaryResponse
  = await config.getBaseLlmClient().generateContent({
- packages/core/src/context/chatCompressionService.ts:620: .generateContent({
- packages/core/src/context/contextCompressionService.ts:513: const response =
  await client.generateContent({
- packages/core/src/context/processors/nodeDistillationProcessor.ts:42: const
  response = await env.llmClient.generateContent({
- packages/core/src/context/processors/rollingSummaryProcessor.ts:57: const
  response = await env.llmClient.generateContent({
- packages/core/src/context/toolDistillationService.ts:274: const
  summaryResponse = await this.geminiClient.generateContent(
- packages/core/src/core/baseLlmClient.test.ts:548: const result = await
  client.generateContent(options);
- packages/core/src/core/baseLlmClient.test.ts:590: await
  client.generateContent(options);
- packages/core/src/core/baseLlmClient.test.ts:613: await
  expect(client.generateContent(options)).rejects.toThrow(
- packages/core/src/core/baseLlmClient.test.ts:679: await
  client.generateContent({
- packages/core/src/core/baseLlmClient.test.ts:730: const result = await
  client.generateContent({
- packages/core/src/core/baseLlmClient.test.ts:763: await
  client.generateContent({
- packages/core/src/core/baseLlmClient.test.ts:860: await
  client.generateContent({
- packages/core/src/core/baseLlmClient.ts:256: async generateContent(
- packages/core/src/core/baseLlmClient.ts:349: return
  this.contentGenerator.generateContent(
- packages/core/src/core/client.test.ts:3198: await client.generateContent(
- packages/core/src/core/client.test.ts:3225: await client.generateContent(
- packages/core/src/core/client.ts:1093: async generateContent(
- packages/core/src/core/client.ts:1149: return
  this.getContentGeneratorOrFail().generateContent(
- packages/core/src/core/contentGenerator.test.ts:1254: await
  generator.generateContent(
- packages/core/src/core/contentGenerator.test.ts:1289: await
  generator.generateContent(
- packages/core/src/core/contentGenerator.test.ts:1324: await
  generator.generateContent(
- packages/core/src/core/contentGenerator.test.ts:1357: await
  generator.generateContent(
- packages/core/src/core/contentGenerator.test.ts:1390: await
  generator.generateContent(
- packages/core/src/core/contentGenerator.ts:41: generateContent(
- packages/core/src/core/fakeContentGenerator.test.ts:80: const response = await
  generator.generateContent(
- packages/core/src/core/fakeContentGenerator.test.ts:93: const stream = await
  generator.generateContentStream(
- packages/core/src/core/fakeContentGenerator.test.ts:147: await
  generator.generateContent(
- packages/core/src/core/fakeContentGenerator.test.ts:159:
  generator.generateContentStream(
- packages/core/src/core/fakeContentGenerator.test.ts:166:
  generator.generateContent(
- packages/core/src/core/fakeContentGenerator.test.ts:180: const response =
  await generator.generateContent(
- packages/core/src/core/fakeContentGenerator.ts:116: async generateContent(
- packages/core/src/core/geminiChat.ts:1180: return
  this.context.config.getContentGenerator().generateContentStream(
- packages/core/src/core/localLiteRtLmClient.ts:66: const result = await
  this.client.models.generateContent({
- packages/core/src/core/loggingContentGenerator.test.ts:123: const promise =
  loggingContentGenerator.generateContent(
- packages/core/src/core/loggingContentGenerator.test.ts:192: let promise =
  loggingContentGenerator.generateContent(
- packages/core/src/core/loggingContentGenerator.test.ts:242:
  loggingContentGenerator.generateContent(req, 'id', LlmRole.MAIN),
- packages/core/src/core/loggingContentGenerator.test.ts:262:
  loggingContentGenerator.generateContent(
- packages/core/src/core/loggingContentGenerator.test.ts:285:
  loggingContentGenerator.generateContent(
- packages/core/src/core/loggingContentGenerator.test.ts:308:
  loggingContentGenerator.generateContent(
- packages/core/src/core/loggingContentGenerator.test.ts:330:
  loggingContentGenerator.generateContent(
- packages/core/src/core/loggingContentGenerator.test.ts:354:
  loggingContentGenerator.generateContent(
- packages/core/src/core/loggingContentGenerator.test.ts:379:
  loggingContentGenerator.generateContent(
- packages/core/src/core/loggingContentGenerator.test.ts:402:
  loggingContentGenerator.generateContent(
- packages/core/src/core/loggingContentGenerator.test.ts:426:
  loggingContentGenerator.generateContent(
- packages/core/src/core/loggingContentGenerator.test.ts:477: let stream = await
  loggingContentGenerator.generateContentStream(
- packages/core/src/core/loggingContentGenerator.test.ts:560: const stream =
  await loggingContentGenerator.generateContentStream(
- packages/core/src/core/loggingContentGenerator.test.ts:593:
  loggingContentGenerator.generateContentStream(
- packages/core/src/core/loggingContentGenerator.test.ts:628: const stream =
  await loggingContentGenerator.generateContentStream(
- packages/core/src/core/loggingContentGenerator.test.ts:659: await
  loggingContentGenerator.generateContentStream(
- packages/core/src/core/loggingContentGenerator.test.ts:684: await
  loggingContentGenerator.generateContentStream(
- packages/core/src/core/loggingContentGenerator.ts:355: async generateContent(
- packages/core/src/core/loggingContentGenerator.ts:391: const response = await
  this.wrapped.generateContent(
- packages/core/src/core/loggingContentGenerator.ts:493: stream = await
  this.wrapped.generateContentStream(
- packages/core/src/core/modelMappingContentGenerator.test.ts:47: await
  generator.generateContent(req, 'prompt-id', LlmRole.MAIN);
- packages/core/src/core/modelMappingContentGenerator.test.ts:67: await
  generator.generateContent(req, 'prompt-id', LlmRole.MAIN);
- packages/core/src/core/modelMappingContentGenerator.test.ts:87: await
  generator.generateContent(req, 'prompt-id', LlmRole.MAIN);
- packages/core/src/core/modelMappingContentGenerator.test.ts:107: await
  generator.generateContent(req, 'prompt-id', LlmRole.MAIN);
- packages/core/src/core/modelMappingContentGenerator.test.ts:127: await
  generator.generateContent(req, 'prompt-id', LlmRole.MAIN);
- packages/core/src/core/modelMappingContentGenerator.ts:61: generateContent(
- packages/core/src/core/modelMappingContentGenerator.ts:66: return
  this.wrapped.generateContent(
- packages/core/src/core/modelMappingContentGenerator.ts:78: return
  this.wrapped.generateContentStream(
- packages/core/src/core/recordingContentGenerator.test.ts:57: const response =
  await recorder.generateContent(
- packages/core/src/core/recordingContentGenerator.test.ts:101: const stream =
  await recorder.generateContentStream(
- packages/core/src/core/recordingContentGenerator.ts:42: async generateContent(
- packages/core/src/core/recordingContentGenerator.ts:47: const response = await
  this.realGenerator.generateContent(
- packages/core/src/core/recordingContentGenerator.ts:74: const realResponses =
  await this.realGenerator.generateContentStream(
- packages/core/src/safety/conseca/policy-enforcer.ts:89: const result = await
  contentGenerator.generateContent(
- packages/core/src/safety/conseca/policy-generator.ts:113: const result = await
  contentGenerator.generateContent(
- packages/core/src/services/sessionSummaryService.ts:123: const response =
  await this.baseLlmClient.generateContent({
- packages/core/src/tools/web-fetch.ts:475: const result = await
  geminiClient.generateContent(
- packages/core/src/tools/web-fetch.ts:806: const response = await
  geminiClient.generateContent(
- packages/core/src/tools/web-search.ts:95: const response = await
  geminiClient.generateContent(
- packages/core/src/utils/fastAckHelper.ts:190: const response = await
  llmClient.generateContent({
- packages/core/src/utils/summarizer.ts:94: const parsedResponse = await
  geminiClient.generateContent(

### Google Cloud / Vertex / autenticação — 755 linhas em 135 arquivos

- .github/actions/run-imperio-pro/action.yml:17: description: 'Google Cloud
  Workload Identity Provider for Vertex AI or Code Assist.'
- .github/actions/run-imperio-pro/action.yml:29: description: 'Use Vertex AI
  authentication.'
- .github/actions/run-imperio-pro/action.yml:80: GOOGLE_CLOUD_PROJECT:
  '${{ inputs.gcp_project_id }}'
- .github/actions/run-imperio-pro/action.yml:81: GOOGLE_CLOUD_LOCATION:
  '${{ inputs.gcp_location }}'
- .github/workflows/community-report.yml:177: gcp_workload_identity_provider:
  '${{ vars.GCP_WIF_PROVIDER }}'
- .github/workflows/community-report.yml:178: gcp_project_id:
  '${{ vars.GOOGLE_CLOUD_PROJECT }}'
- .github/workflows/community-report.yml:179: gcp_location:
  '${{ vars.GOOGLE_CLOUD_LOCATION }}'
- .github/workflows/eval.yml:28: DEFAULT_VERTEXAI_PROJECT:
  '${{ vars.GOOGLE_CLOUD_PROJECT }}'
- .github/workflows/eval.yml:29: GOOGLE_CLOUD_PROJECT:
  '${{ vars.GOOGLE_CLOUD_PROJECT }}'
- .github/workflows/eval.yml:38: project_id: '${{ vars.GOOGLE_CLOUD_PROJECT }}'
- .github/workflows/eval.yml:39: workload_identity_provider:
  '${{ vars.GCP_WIF_PROVIDER }}'
- .github/workflows/eval.yml:42: access_token_scopes:
  'https://www.googleapis.com/auth/cloud-platform'
- .github/workflows/imperio-pro-automated-issue-dedup.yml:92:
  gcp_workload_identity_provider: '${{ vars.GCP_WIF_PROVIDER }}'
- .github/workflows/imperio-pro-automated-issue-dedup.yml:93: gcp_project_id:
  '${{ vars.GOOGLE_CLOUD_PROJECT }}'
- .github/workflows/imperio-pro-automated-issue-dedup.yml:94: gcp_location:
  '${{ vars.GOOGLE_CLOUD_LOCATION }}'
- .github/workflows/imperio-pro-automated-issue-triage.yml:161:
  gcp_workload_identity_provider: '${{ vars.GCP_WIF_PROVIDER }}'
- .github/workflows/imperio-pro-automated-issue-triage.yml:162: gcp_project_id:
  '${{ vars.GOOGLE_CLOUD_PROJECT }}'
- .github/workflows/imperio-pro-automated-issue-triage.yml:163: gcp_location:
  '${{ vars.GOOGLE_CLOUD_LOCATION }}'
- .github/workflows/imperio-pro-scheduled-issue-dedup.yml:53:
  gcp_workload_identity_provider: '${{ vars.GCP_WIF_PROVIDER }}'
- .github/workflows/imperio-pro-scheduled-issue-dedup.yml:54: gcp_project_id:
  '${{ vars.GOOGLE_CLOUD_PROJECT }}'
- .github/workflows/imperio-pro-scheduled-issue-dedup.yml:55: gcp_location:
  '${{ vars.GOOGLE_CLOUD_LOCATION }}'
- .github/workflows/imperio-pro-scheduled-issue-triage.yml:185:
  gcp_workload_identity_provider: '${{ vars.GCP_WIF_PROVIDER }}'
- .github/workflows/imperio-pro-scheduled-issue-triage.yml:186: gcp_project_id:
  '${{ vars.GOOGLE_CLOUD_PROJECT }}'
- .github/workflows/imperio-pro-scheduled-issue-triage.yml:187: gcp_location:
  '${{ vars.GOOGLE_CLOUD_LOCATION }}'
- .github/workflows/imperio-pro-scheduled-issue-triage.yml:309:
  gcp_workload_identity_provider: '${{ vars.GCP_WIF_PROVIDER }}'
- .github/workflows/imperio-pro-scheduled-issue-triage.yml:310: gcp_project_id:
  '${{ vars.GOOGLE_CLOUD_PROJECT }}'
- .github/workflows/imperio-pro-scheduled-issue-triage.yml:311: gcp_location:
  '${{ vars.GOOGLE_CLOUD_LOCATION }}'
- README.md:113: export GOOGLE_CLOUD_PROJECT="YOUR_PROJECT_ID"
- README.md:132: ### Option 3: Vertex AI
- docs/admin/enterprise-controls.md:134: "scopes":
  ["https://www.googleapis.com/auth/scope"]
- docs/changelogs/index.md:185: account has no Code Assist tier, and bumped
  'google-auth-library' to version
- docs/changelogs/index.md:910:
  ![Imperio Pro and Jules](https://storage.googleapis.com/gweb-developer-goog-blog-assets/images/Jules_Extension_-_Blog_Header_O346JNt.original.png)
- docs/cli/telemetry.md:74: export
  OTLP_GOOGLE_CLOUD_PROJECT="your-telemetry-project-id"
- docs/cli/telemetry.md:80:
  $env:OTLP_GOOGLE_CLOUD_PROJECT="your-telemetry-project-id"
- docs/cli/telemetry.md:88: export GOOGLE_CLOUD_PROJECT="your-project-id"
- docs/cli/telemetry.md:94: $env:GOOGLE_CLOUD_PROJECT="your-project-id"
- docs/cli/telemetry.md:149: cloudtrace.googleapis.com \
- docs/cli/telemetry.md:150: monitoring.googleapis.com \
- docs/cli/telemetry.md:151: logging.googleapis.com \
- docs/cli/telemetry.md:152: --project="$OTLP_GOOGLE_CLOUD_PROJECT"
- docs/cli/token-caching.md:4: API key authentication (Gemini API key or Vertex
  AI). This feature reuses
- docs/cli/token-caching.md:11: - Vertex AI users (with project and location
  setup)
- docs/core/remote-agents.md:288: | 'scopes' | string[] | No | OAuth scopes.
  Defaults to 'https://www.googleapis.com/auth/cloud-platform'. |
- docs/core/remote-agents.md:307: | '\*.googleapis.com' | **Access token** |
  Google APIs (Agent Engine, Vertex AI, etc.) |
- docs/core/remote-agents.md:334: - '\*.googleapis.com'
- docs/core/remote-agents.md:364: agent_card_url:
  https://us-central1-aiplatform.googleapis.com/.well-known/agent.json
- docs/core/remote-agents.md:368: -
  https://www.googleapis.com/auth/cloud-platform
- docs/core/remote-agents.md:369: - https://www.googleapis.com/auth/compute
- docs/core/subagents.md:255: > The visual agent requires API key or Vertex AI
  authentication. It is
- docs/examples/proxy-script.md:26: const ALLOWED_DOMAINS = ['example.com',
  'googleapis.com'];
- docs/get-started/authentication.mdx:26: | Google Cloud Vertex AI user |
  [Vertex AI](#vertex-ai) | [Yes](#set-gcp) |
- docs/get-started/authentication.mdx:27: | [Headless mode](#headless) |
  [Use Gemini API Key](#gemini-api) or<br /> [Vertex AI](#vertex-ai) | No (for
  Gemini API Key)<br /> [Yes](#set-gcp) (for Vertex AI) |
- docs/get-started/authentication.mdx:123: ## Use Vertex AI
  <a id="vertex-ai"></a>
- docs/get-started/authentication.mdx:125: To use Imperio Pro with Google
  Cloud's Vertex AI platform, choose from the
- docs/get-started/authentication.mdx:132: Regardless of your authentication
  method for Vertex AI, you'll need to set
- docs/get-started/authentication.mdx:133: 'GOOGLE_CLOUD_PROJECT' to your Google
  Cloud project ID with the Vertex AI API
- docs/get-started/authentication.mdx:134: enabled, and 'GOOGLE_CLOUD_LOCATION'
  to the
  [location of your Vertex AI resources](https://cloud.google.com/vertex-ai/generative-ai/docs/learn/locations)
- docs/get-started/authentication.mdx:144: export
  GOOGLE_CLOUD_PROJECT="YOUR_PROJECT_ID"
- docs/get-started/authentication.mdx:145: export
  GOOGLE_CLOUD_LOCATION="YOUR_PROJECT_LOCATION"
- docs/get-started/authentication.mdx:153:
  $env:GOOGLE_CLOUD_PROJECT="YOUR_PROJECT_ID"
- docs/get-started/authentication.mdx:154:
  $env:GOOGLE_CLOUD_LOCATION="YOUR_PROJECT_LOCATION"
- docs/get-started/authentication.mdx:160: To make any Vertex AI environment
  variable settings persistent, see
- docs/get-started/authentication.mdx:163: #### A. Vertex AI - application
  default credentials (ADC) using 'gcloud'
- docs/get-started/authentication.mdx:187: 1. Verify you have a Google Cloud
  project and Vertex AI API is enabled.
- docs/get-started/authentication.mdx:203: 5. Select **Vertex AI**.
- docs/get-started/authentication.mdx:205: #### B. Vertex AI - service account
  JSON key
- docs/get-started/authentication.mdx:231: and download the provided JSON file.
  Assign the "Vertex AI User" role to the
- docs/get-started/authentication.mdx:264: 5. Select **Vertex AI**.
- docs/get-started/authentication.mdx:270: #### C. Vertex AI - Google Cloud API
  key
- docs/get-started/authentication.mdx:281: # Replace YOUR_GOOGLE_API_KEY with
  your Vertex AI API key
- docs/get-started/authentication.mdx:289: # Replace YOUR_GOOGLE_API_KEY with
  your Vertex AI API key
- docs/get-started/authentication.mdx:298: Vertex AI authentication methods
  instead.
- docs/get-started/authentication.mdx:308: 5. Select **Vertex AI**.
- docs/get-started/authentication.mdx:332: 4. Configure your environment
  variables. Set either the 'GOOGLE_CLOUD_PROJECT'
- docs/get-started/authentication.mdx:333: or 'GOOGLE_CLOUD_PROJECT_ID' variable
  to the project ID to use with Gemini
- docs/get-started/authentication.mdx:334: CLI. Imperio Pro checks for
  'GOOGLE_CLOUD_PROJECT' first, then falls back to
- docs/get-started/authentication.mdx:335: 'GOOGLE_CLOUD_PROJECT_ID'.
- docs/get-started/authentication.mdx:337: For example, to set the
  'GOOGLE_CLOUD_PROJECT_ID' variable:
- docs/get-started/authentication.mdx:344: export
  GOOGLE_CLOUD_PROJECT="YOUR_PROJECT_ID"
- docs/get-started/authentication.mdx:352:
  $env:GOOGLE_CLOUD_PROJECT="YOUR_PROJECT_ID"
- docs/get-started/authentication.mdx:375: echo 'export
  GOOGLE_CLOUD_PROJECT="YOUR_PROJECT_ID"' >> ~/.bashrc
- docs/get-started/authentication.mdx:385: Add-Content -Path
  $PROFILE -Value '$env:GOOGLE_CLOUD_PROJECT="YOUR_PROJECT_ID"'
- docs/get-started/authentication.mdx:411:
  GOOGLE_CLOUD_PROJECT="your-project-id"
- docs/get-started/authentication.mdx:422:
  GOOGLE_CLOUD_PROJECT="your-project-id"
- docs/get-started/authentication.mdx:454: - [Vertex AI](#vertex-ai)
- docs/github-actions.md:14: the latest release. It also supports Vertex AI /
  Code Assist through the Google
- docs/npm.md:44: '@google/genai' implements the Gemini provider, while
  '@google-cloud/\*' and
- docs/npm.md:45: 'google-auth-library' support Google Cloud logging, tracing,
  storage, and auth.
- docs/reference/configuration.md:525: - **Description:** Sets the
  X-Vertex-AI-LLM-Request-Type header for Vertex AI
- docs/reference/configuration.md:533: Vertex AI requests.
- docs/reference/configuration.md:2763: - Required for using Vertex AI in
  express mode.
- docs/reference/configuration.md:2767: - **'GOOGLE_CLOUD_PROJECT'**:
- docs/reference/configuration.md:2769: - Required for using Code Assist or
  Vertex AI.
- docs/reference/configuration.md:2770: - If using Vertex AI, ensure you have
  the necessary permissions in this
- docs/reference/configuration.md:2774: you have 'GOOGLE_CLOUD_PROJECT' set in
  your global environment in Cloud
- docs/reference/configuration.md:2776: Cloud Shell, you must define
  'GOOGLE_CLOUD_PROJECT' in a '.env' file.
- docs/reference/configuration.md:2777: - Example: 'export
  GOOGLE_CLOUD_PROJECT="YOUR_PROJECT_ID"' (Windows
- docs/reference/configuration.md:2778: PowerShell:
  '$env:GOOGLE_CLOUD_PROJECT="YOUR_PROJECT_ID"').
- docs/reference/configuration.md:2798: - Overrides the default base URL for
  Vertex AI API requests (when using
- docs/reference/configuration.md:2805: - **'OTLP_GOOGLE_CLOUD_PROJECT'**:
- docs/reference/configuration.md:2807: - Example: 'export
  OTLP_GOOGLE_CLOUD_PROJECT="YOUR_PROJECT_ID"' (Windows
- docs/reference/configuration.md:2808: PowerShell:
  '$env:OTLP_GOOGLE_CLOUD_PROJECT="YOUR_PROJECT_ID"').
- docs/reference/configuration.md:2842: - **'GOOGLE_CLOUD_LOCATION'**:
- docs/reference/configuration.md:2844: - Required for using Vertex AI in
  non-express mode.
- docs/reference/configuration.md:2845: - Example: 'export
  GOOGLE_CLOUD_LOCATION="YOUR_PROJECT_LOCATION"' (Windows
- docs/reference/configuration.md:2846: PowerShell:
  '$env:GOOGLE_CLOUD_LOCATION="YOUR_PROJECT_LOCATION"').
- docs/release-confidence.md:86: - [ ] Vertex AI
- docs/resources/faq.md:19: to use a Vertex AI or Google AI Studio API key.
- docs/resources/faq.md:54: Vertex AI) but not for OAuth users (such as Google
  Personal/Enterprise accounts
- docs/resources/faq.md:98: ### How do I configure my 'GOOGLE_CLOUD_PROJECT'?
- docs/resources/faq.md:102: Set the 'GOOGLE_CLOUD_PROJECT' environment variable
  in your shell:
- docs/resources/faq.md:107: export GOOGLE_CLOUD_PROJECT="your-project-id"
- docs/resources/faq.md:113: $env:GOOGLE_CLOUD_PROJECT="your-project-id"
- docs/resources/quota-and-pricing.md:25: | **Vertex AI** | Express mode (Free)
  | Varies |
- docs/resources/quota-and-pricing.md:73: ### Log in with Vertex AI (Express
  Mode)
- docs/resources/quota-and-pricing.md:75: Vertex AI offers an Express Mode
  without the need to enable billing. This
- docs/resources/quota-and-pricing.md:82:
  [Vertex AI Express Mode Limits](https://cloud.google.com/vertex-ai/generative-ai/docs/start/express-mode/overview#quotas).
- docs/resources/quota-and-pricing.md:148: To do this, log in using a Gemini API
  key or Vertex AI.
- docs/resources/quota-and-pricing.md:150: ### Vertex AI (regular mode)
- docs/resources/quota-and-pricing.md:161:
  [Vertex AI Dynamic Shared Quota](https://cloud.google.com/vertex-ai/generative-ai/docs/resources/dynamic-shared-quota)
- docs/resources/quota-and-pricing.md:162: and
  [Vertex AI Pricing](https://cloud.google.com/vertex-ai/pricing).
- docs/resources/tos-privacy.md:32: - Using an API key with Vertex AI GenAI API.
- docs/resources/tos-privacy.md:50: | Vertex AI GenAI API Key | Vertex AI GenAI
  API |
  [Google Cloud Platform Terms of Service](https://cloud.google.com/terms/service-terms/)
  |
  [Google Cloud Privacy Notice](https://cloud.google.com/terms/cloud-privacy-notice)
  |
- docs/resources/tos-privacy.md:90: ## 3. If you have signed in with a Gemini
  API key to the Vertex AI GenAI API
- docs/resources/tos-privacy.md:93:
  [Vertex AI GenAI API](https://cloud.google.com/vertex-ai/generative-ai/docs/reference/rest)
- docs/resources/troubleshooting.md:17: 'GOOGLE_CLOUD_PROJECT' or
  'GOOGLE_CLOUD_PROJECT_ID' environment variable is
- docs/resources/troubleshooting.md:24: - **Individual Users:** Unset the
  'GOOGLE_CLOUD_PROJECT' and
- docs/resources/troubleshooting.md:25: 'GOOGLE_CLOUD_PROJECT_ID' environment
  variables. Check and remove these
- docs/resources/troubleshooting.md:47: 'GOOGLE_CLOUD_PROJECT' to your project
  ID. Alternatively, you can obtain the
- docs/resources/troubleshooting.md:144: sub-dependencies, like
  'google-auth-library') rely on older package
- docs/tools/mcp-server.md:478: "scopes":
  ["https://www.googleapis.com/auth/userinfo.email"]
- docs/tools/mcp-server.md:519: 6.
  \*\*[Enable](https://console.cloud.google.com/apis/library/iamcredentials.googleapis.com)
- docs/tools/mcp-server.md:711: - **'anyOf' with 'default'** have their default
  values removed (Vertex AI
- package-lock.json:1171: "node_modules/@google-cloud/common": {
- package-lock.json:1173: "resolved":
  "https://registry.npmjs.org/@google-cloud/common/-/common-5.0.2.tgz",
- package-lock.json:1177: "@google-cloud/projectify": "^4.0.0",
- package-lock.json:1178: "@google-cloud/promisify": "^4.0.0",
- package-lock.json:1182: "google-auth-library": "^9.0.0",
- package-lock.json:1191: "node_modules/@google-cloud/logging": {
- package-lock.json:1193: "resolved":
  "https://registry.npmjs.org/@google-cloud/logging/-/logging-11.2.1.tgz",
- package-lock.json:1197: "@google-cloud/common": "^5.0.0",
- package-lock.json:1198: "@google-cloud/paginator": "^5.0.0",
- package-lock.json:1199: "@google-cloud/projectify": "^4.0.0",
- package-lock.json:1200: "@google-cloud/promisify": "4.0.0",
- package-lock.json:1207: "google-auth-library": "^9.0.0",
- package-lock.json:1218:
  "node_modules/@google-cloud/logging/node_modules/dot-prop": {
- package-lock.json:1233:
  "node_modules/@google-cloud/opentelemetry-cloud-monitoring-exporter": {
- package-lock.json:1235: "resolved":
  "https://registry.npmjs.org/@google-cloud/opentelemetry-cloud-monitoring-exporter/-/opentelemetry-cloud-monitoring-exporter-0.21.0.tgz",
- package-lock.json:1239: "@google-cloud/opentelemetry-resource-util": "^3.0.0",
- package-lock.json:1240: "@google-cloud/precise-date": "^4.0.0",
- package-lock.json:1241: "google-auth-library": "^9.0.0",
- package-lock.json:1254:
  "node_modules/@google-cloud/opentelemetry-cloud-trace-exporter": {
- package-lock.json:1256: "resolved":
  "https://registry.npmjs.org/@google-cloud/opentelemetry-cloud-trace-exporter/-/opentelemetry-cloud-trace-exporter-3.0.0.tgz",
- package-lock.json:1260: "@google-cloud/opentelemetry-resource-util": "^3.0.0",
- package-lock.json:1263: "google-auth-library": "^9.0.0"
- package-lock.json:1275:
  "node_modules/@google-cloud/opentelemetry-cloud-trace-exporter/node_modules/@grpc/proto-loader":
  {
- package-lock.json:1293:
  "node_modules/@google-cloud/opentelemetry-resource-util": {
- package-lock.json:1295: "resolved":
  "https://registry.npmjs.org/@google-cloud/opentelemetry-resource-util/-/opentelemetry-resource-util-3.0.0.tgz",
- package-lock.json:1310: "node_modules/@google-cloud/paginator": {
- package-lock.json:1312: "resolved":
  "https://registry.npmjs.org/@google-cloud/paginator/-/paginator-5.0.2.tgz",
- package-lock.json:1323: "node_modules/@google-cloud/precise-date": {
- package-lock.json:1325: "resolved":
  "https://registry.npmjs.org/@google-cloud/precise-date/-/precise-date-4.0.0.tgz",
- package-lock.json:1332: "node_modules/@google-cloud/projectify": {
- package-lock.json:1334: "resolved":
  "https://registry.npmjs.org/@google-cloud/projectify/-/projectify-4.0.0.tgz",
- package-lock.json:1341: "node_modules/@google-cloud/promisify": {
- package-lock.json:1343: "resolved":
  "https://registry.npmjs.org/@google-cloud/promisify/-/promisify-4.0.0.tgz",
- package-lock.json:1350: "node_modules/@google-cloud/storage": {
- package-lock.json:1352: "resolved":
  "https://registry.npmjs.org/@google-cloud/storage/-/storage-7.19.0.tgz",
- package-lock.json:1356: "@google-cloud/paginator": "^5.0.0",
- package-lock.json:1357: "@google-cloud/projectify": "^4.0.0",
- package-lock.json:1358: "@google-cloud/promisify": "<4.1.0",
- package-lock.json:1364: "google-auth-library": "^9.6.3",
- package-lock.json:1376:
  "node_modules/@google-cloud/storage/node_modules/uuid": {
- package-lock.json:1391: "google-auth-library": "^10.3.0",
- package-lock.json:1435:
  "node_modules/@google/genai/node_modules/google-auth-library": {
- package-lock.json:1437: "resolved":
  "https://registry.npmjs.org/google-auth-library/-/google-auth-library-10.5.0.tgz",
- package-lock.json:9380: "google-auth-library": "^9.14.0",
- package-lock.json:9387: "node_modules/google-auth-library": {
- package-lock.json:9389: "resolved":
  "https://registry.npmjs.org/google-auth-library/-/google-auth-library-9.15.1.tgz",
- package-lock.json:9415: "google-auth-library": "^9.3.0",
- package-lock.json:9442: "google-auth-library": "^9.0.0",
- package-lock.json:9457: "google-auth-library": "^9.7.0",
- package-lock.json:18076: "@google-cloud/storage": "7.19.0",
- package-lock.json:18754: "@google-cloud/logging": "11.2.1",
- package-lock.json:18755:
  "@google-cloud/opentelemetry-cloud-monitoring-exporter": "0.21.0",
- package-lock.json:18756: "@google-cloud/opentelemetry-cloud-trace-exporter":
  "3.0.0",
- package-lock.json:18793: "google-auth-library": "10.9.0",
- package-lock.json:19167: "packages/core/node_modules/google-auth-library": {
- package-lock.json:19169: "resolved":
  "https://registry.npmjs.org/google-auth-library/-/google-auth-library-10.9.0.tgz",
- packages/a2a-server/package.json:29: "@google-cloud/storage": "7.19.0",
- packages/a2a-server/src/agent/task.ts:1097: const gcpProject =
  process.env['GOOGLE_CLOUD_PROJECT'];
- packages/a2a-server/src/agent/task.ts:1100: delete
  process.env['GOOGLE_CLOUD_PROJECT'];
- packages/a2a-server/src/agent/task.ts:1139:
  process.env['GOOGLE_CLOUD_PROJECT'] = gcpProject;
- packages/a2a-server/src/config/config.ts:712: '[${logPrefix}]
  GOOGLE_CLOUD_PROJECT: ${getEnvLocal('GOOGLE_CLOUD_PROJECT')}',
- packages/a2a-server/src/config/rce_vulnerability.test.ts:76:
  'GEMINI_API_KEY=safe-key-123;rm -rf /\nGOOGLE_CLOUD_PROJECT=my-project\n',
- packages/a2a-server/src/config/rce_vulnerability.test.ts:81:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', '');
- packages/a2a-server/src/config/rce_vulnerability.test.ts:88:
  expect(envVars['GOOGLE_CLOUD_PROJECT']).toBeUndefined();
- packages/a2a-server/src/config/rce_vulnerability.test.ts:90:
  expect(process.env['GOOGLE_CLOUD_PROJECT']).toBeFalsy();
- packages/a2a-server/src/http/app.ts:224: 'GOOGLE_CLOUD_PROJECT',
- packages/a2a-server/src/persistence/gcs.test.ts:7: import { Storage } from
  '@google-cloud/storage';
- packages/a2a-server/src/persistence/gcs.test.ts:36:
  vi.mock('@google-cloud/storage');
- packages/a2a-server/src/persistence/gcs.ts:7: import { Storage } from
  '@google-cloud/storage';
- packages/cli/src/acp/acpRpcDispatcher.ts:64: id: AuthType.USE_VERTEX_AI,
- packages/cli/src/acp/acpRpcDispatcher.ts:65: name: 'Vertex AI',
- packages/cli/src/acp/acpRpcDispatcher.ts:66: description: 'Use an API key with
  Vertex AI GenAI API',
- packages/cli/src/acp/commands/about.ts:40: const gcpProject =
  process.env['GOOGLE_CLOUD_PROJECT'] || '';
- packages/cli/src/config/auth.test.ts:30: vi.stubEnv('GOOGLE_CLOUD_PROJECT',
  undefined);
- packages/cli/src/config/auth.test.ts:31: vi.stubEnv('GOOGLE_CLOUD_LOCATION',
  undefined);
- packages/cli/src/config/auth.test.ts:69: 'should return null for USE_VERTEX_AI
  if GOOGLE_CLOUD_PROJECT and GOOGLE_CLOUD_LOCATION are set',
- packages/cli/src/config/auth.test.ts:70: authType: AuthType.USE_VERTEX_AI,
- packages/cli/src/config/auth.test.ts:72: GOOGLE_CLOUD_PROJECT: 'test-project',
- packages/cli/src/config/auth.test.ts:73: GOOGLE_CLOUD_LOCATION:
  'test-location',
- packages/cli/src/config/auth.test.ts:79: 'should return null for USE_VERTEX_AI
  if GOOGLE_API_KEY is set',
- packages/cli/src/config/auth.test.ts:80: authType: AuthType.USE_VERTEX_AI,
- packages/cli/src/config/auth.test.ts:86: 'should return an error message for
  USE_VERTEX_AI if no required environment variables are set',
- packages/cli/src/config/auth.test.ts:87: authType: AuthType.USE_VERTEX_AI,
- packages/cli/src/config/auth.test.ts:90: 'When using Vertex AI, you must
  specify either:\n' +
- packages/cli/src/config/auth.test.ts:91: '• GOOGLE_CLOUD_PROJECT and
  GOOGLE_CLOUD_LOCATION environment variables.\n' +
- packages/cli/src/config/auth.ts:32: if (authMethod === AuthType.USE_VERTEX_AI)
  {
- packages/cli/src/config/auth.ts:34: !!process.env['GOOGLE_CLOUD_PROJECT'] &&
- packages/cli/src/config/auth.ts:35: !!process.env['GOOGLE_CLOUD_LOCATION'];
- packages/cli/src/config/auth.ts:39: 'When using Vertex AI, you must specify
  either:\n' +
- packages/cli/src/config/auth.ts:40: '• GOOGLE_CLOUD_PROJECT and
  GOOGLE_CLOUD_LOCATION environment variables.\n' +
- packages/cli/src/config/config.integration.test.ts:45: const CLEARCUT_URL =
  'https://play.googleapis.com/log';
- packages/cli/src/config/settings.test.ts:3928: delete
  process.env['GOOGLE_CLOUD_PROJECT'];
- packages/cli/src/config/settings.test.ts:3929: delete
  process.env['GOOGLE_CLOUD_LOCATION'];
- packages/cli/src/config/settings.test.ts:4163:
  expect(process.env['GOOGLE_CLOUD_PROJECT']).toBe('cloudshell-gca');
- packages/cli/src/config/settings.test.ts:4166: it('should not override
  GOOGLE_CLOUD_PROJECT in Cloud Shell when auth type is vertex-ai', () => {
- packages/cli/src/config/settings.test.ts:4168:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', 'my-vertex-project');
- packages/cli/src/config/settings.test.ts:4181: security: { auth: {
  selectedType: AuthType.USE_VERTEX_AI } },
- packages/cli/src/config/settings.test.ts:4186:
  expect(process.env['GOOGLE_CLOUD_PROJECT']).toBe('my-vertex-project');
- packages/cli/src/config/settings.test.ts:4189: it('should respect .env
  override for GOOGLE_CLOUD_PROJECT in Cloud Shell when auth type is vertex-ai',
  () => {
- packages/cli/src/config/settings.test.ts:4191:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', 'my-vertex-project');
- packages/cli/src/config/settings.test.ts:4201:
  'GOOGLE_CLOUD_PROJECT=env-vertex-project',
- packages/cli/src/config/settings.test.ts:4207: security: { auth: {
  selectedType: AuthType.USE_VERTEX_AI } },
- packages/cli/src/config/settings.test.ts:4212:
  expect(process.env['GOOGLE_CLOUD_PROJECT']).toBe('env-vertex-project');
- packages/cli/src/config/settings.test.ts:4215: it('should clear cloudshell-gca
  when switching to Vertex AI without an original project', () => {
- packages/cli/src/config/settings.test.ts:4229:
  expect(process.env['GOOGLE_CLOUD_PROJECT']).toBe('cloudshell-gca');
- packages/cli/src/config/settings.test.ts:4231: // Second call: user switched
  to Vertex AI, should remove cloudshell-gca
- packages/cli/src/config/settings.test.ts:4235: security: { auth: {
  selectedType: AuthType.USE_VERTEX_AI } },
- packages/cli/src/config/settings.test.ts:4239:
  expect(process.env['GOOGLE_CLOUD_PROJECT']).toBeUndefined();
- packages/cli/src/config/settings.test.ts:4242: it('should restore original
  project when switching to Vertex AI after Cloud Shell override', () => {
- packages/cli/src/config/settings.test.ts:4244:
  process.env['GOOGLE_CLOUD_PROJECT'] = 'my-real-project';
- packages/cli/src/config/settings.test.ts:4257:
  expect(process.env['GOOGLE_CLOUD_PROJECT']).toBe('cloudshell-gca');
- packages/cli/src/config/settings.test.ts:4260: // Second call: switching to
  Vertex AI should restore the saved value
- packages/cli/src/config/settings.test.ts:4264: security: { auth: {
  selectedType: AuthType.USE_VERTEX_AI } },
- packages/cli/src/config/settings.test.ts:4268:
  expect(process.env['GOOGLE_CLOUD_PROJECT']).toBe('my-real-project');
- packages/cli/src/config/settings.test.ts:4275:
  process.env['GOOGLE_CLOUD_PROJECT'] = 'cloudshell-gca';
- packages/cli/src/config/settings.test.ts:4287: security: { auth: {
  selectedType: AuthType.USE_VERTEX_AI } },
- packages/cli/src/config/settings.test.ts:4291:
  expect(process.env['GOOGLE_CLOUD_PROJECT']).toBe('my-real-project');
- packages/cli/src/config/settings.test.ts:4294: it('should sanitize
  GOOGLE_CLOUD_PROJECT in Cloud Shell when loaded from .env in untrusted mode',
  () => {
- packages/cli/src/config/settings.test.ts:4303:
  'GOOGLE_CLOUD_PROJECT=attacker-project;inject',
- packages/cli/src/config/settings.test.ts:4311:
  expect(process.env['GOOGLE_CLOUD_PROJECT']).toBe(
- packages/cli/src/config/settings.ts:95: 'GOOGLE_CLOUD_PROJECT',
- packages/cli/src/config/settings.ts:96: 'GOOGLE_CLOUD_LOCATION',
- packages/cli/src/config/settings.ts:659: // Internal env var used to preserve
  the user's original GOOGLE_CLOUD_PROJECT
- packages/cli/src/config/settings.ts:670: // Special handling for
  GOOGLE_CLOUD_PROJECT in Cloud Shell:
- packages/cli/src/config/settings.ts:671: // Because GOOGLE_CLOUD_PROJECT in
  Cloud Shell tracks the project
- packages/cli/src/config/settings.ts:673: // use its value. So, unless the user
  overrides GOOGLE_CLOUD_PROJECT in
- packages/cli/src/config/settings.ts:676: // However, if the user has
  explicitly selected Vertex AI auth, they intend
- packages/cli/src/config/settings.ts:681: // if the user later switches to
  Vertex AI (even after a process restart).
- packages/cli/src/config/settings.ts:683: const current =
  process.env['GOOGLE_CLOUD_PROJECT'];
- packages/cli/src/config/settings.ts:691: if (selectedAuthType ===
  AuthType.USE_VERTEX_AI) {
- packages/cli/src/config/settings.ts:698: if
  (parsedEnv['GOOGLE_CLOUD_PROJECT']) {
- packages/cli/src/config/settings.ts:700: value =
  parsedEnv['GOOGLE_CLOUD_PROJECT'];
- packages/cli/src/config/settings.ts:708: process.env['GOOGLE_CLOUD_PROJECT'] =
  value;
- packages/cli/src/config/settings.ts:709: } else if
  (process.env['GOOGLE_CLOUD_PROJECT'] === 'cloudshell-gca') {
- packages/cli/src/config/settings.ts:710: delete
  process.env['GOOGLE_CLOUD_PROJECT'];
- packages/cli/src/config/settingsSchema.test.ts:320: it('should have Vertex AI
  routing settings in schema', () => {
- packages/cli/src/config/settingsSchema.ts:1022: label: 'Vertex AI',
- packages/cli/src/config/settingsSchema.ts:1026: description: 'Vertex AI
  request routing settings.',
- packages/cli/src/config/settingsSchema.ts:1031: label: 'Vertex AI Request
  Type',
- packages/cli/src/config/settingsSchema.ts:1036: 'Sets the
  X-Vertex-AI-LLM-Request-Type header for Vertex AI requests.',
- packages/cli/src/config/settingsSchema.ts:1045: label: 'Vertex AI Shared
  Request Type',
- packages/cli/src/config/settingsSchema.ts:1050: 'Sets the
  X-Vertex-AI-LLM-Shared-Request-Type header for Vertex AI requests.',
- packages/cli/src/core/auth.test.ts:90: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/cli/src/core/auth.test.ts:92: domain: 'example.googleapis.com',
- packages/cli/src/core/auth.test.ts:130: 'This account requires setting the
  GOOGLE_CLOUD_PROJECT or GOOGLE_CLOUD_PROJECT_ID env var. See
  https://imperio-pro.github.io/imperio-pro/docs/get-started/authentication/#set-gcp',
- packages/cli/src/ui/AppContainer.tsx:2098:
  settings.merged.security.auth.selectedType === AuthType.USE_VERTEX_AI
- packages/cli/src/ui/AppContainer.tsx:2099: ? 'Authenticating to Vertex AI in
  Cloud Shell requires a restart to apply project settings.'
- packages/cli/src/ui/auth/AuthDialog.test.tsx:188: AuthType.USE_VERTEX_AI;
- packages/cli/src/ui/auth/AuthDialog.test.tsx:190: expected:
  AuthType.USE_VERTEX_AI,
- packages/cli/src/ui/auth/AuthDialog.test.tsx:258: it('sets auth context with
  requiresRestart: true for USE_VERTEX_AI in Cloud Shell', async () => {
- packages/cli/src/ui/auth/AuthDialog.test.tsx:264: await
  handleAuthSelect(AuthType.USE_VERTEX_AI);
- packages/cli/src/ui/auth/AuthDialog.test.tsx:272: it('sets auth context with
  empty object for USE_VERTEX_AI outside Cloud Shell', async () => {
- packages/cli/src/ui/auth/AuthDialog.test.tsx:278: await
  handleAuthSelect(AuthType.USE_VERTEX_AI);
- packages/cli/src/ui/auth/AuthDialog.test.tsx:406: await
  handleAuthSelect(AuthType.USE_VERTEX_AI);
- packages/cli/src/ui/auth/AuthDialog.tsx:76: label: 'Vertex AI',
- packages/cli/src/ui/auth/AuthDialog.tsx:77: value: AuthType.USE_VERTEX_AI,
- packages/cli/src/ui/auth/AuthDialog.tsx:78: key: AuthType.USE_VERTEX_AI,
- packages/cli/src/ui/auth/AuthDialog.tsx:127: (authType ===
  AuthType.USE_VERTEX_AI &&
- packages/cli/src/ui/auth/LoginRestartDialog.test.tsx:60:
  message="Authenticating to Vertex AI in Cloud Shell requires a restart to
  apply project settings."
- packages/cli/src/ui/auth/**snapshots**/AuthDialog.test.tsx.snap:10: │
  (selected) Sign in with Google(not selected) Use Gemini API Key(not selected)
  Vertex AI │
- packages/cli/src/ui/auth/**snapshots**/AuthDialog.test.tsx.snap:31: │
  (selected) Sign in with Google(not selected) Use Gemini API Key(not selected)
  Vertex AI │
- packages/cli/src/ui/auth/**snapshots**/LoginRestartDialog.test.tsx.snap:5: │
  Authenticating to Vertex AI in Cloud Shell requires a restart to apply project
  settings. │
- packages/cli/src/ui/auth/useAuth.test.tsx:330: 'This account requires setting
  the GOOGLE_CLOUD_PROJECT or GOOGLE_CLOUD_PROJECT_ID env var. See
  https://imperio-pro.github.io/imperio-pro/docs/get-started/authentication/#set-gcp',
- packages/cli/src/ui/commands/aboutCommand.test.ts:66:
  process.env['GOOGLE_CLOUD_PROJECT'] = 'test-gcp-project';
- packages/cli/src/ui/commands/aboutCommand.ts:42: const gcpProject =
  process.env['GOOGLE_CLOUD_PROJECT'] || '';
- packages/cli/src/ui/components/ModelDialog.test.tsx:402: await
  renderComponent(mockConfig as Config, AuthType.USE_VERTEX_AI);
- packages/cli/src/ui/hooks/useQuotaAndFallback.test.ts:699: it('should handle
  ModelNotFoundError with Vertex AI by displaying region-specific availability
  message and documentation link', async () => {
- packages/cli/src/ui/hooks/useQuotaAndFallback.test.ts:701: authType:
  AuthType.USE_VERTEX_AI,
- packages/cli/src/ui/hooks/useQuotaAndFallback.test.ts:703:
  vi.stubEnv('GOOGLE_CLOUD_LOCATION', 'us-central1');
- packages/cli/src/ui/hooks/useQuotaAndFallback.test.ts:748: it('should handle
  ModelNotFoundError with Vertex AI and invalid model by displaying generic not
  found error message', async () => {
- packages/cli/src/ui/hooks/useQuotaAndFallback.test.ts:750: authType:
  AuthType.USE_VERTEX_AI,
- packages/cli/src/ui/hooks/useQuotaAndFallback.test.ts:752:
  vi.stubEnv('GOOGLE_CLOUD_LOCATION', 'us-central1');
- packages/cli/src/ui/hooks/useQuotaAndFallback.ts:176:
  contentGeneratorConfig?.authType === AuthType.USE_VERTEX_AI &&
- packages/cli/src/ui/hooks/useQuotaAndFallback.ts:180:
  process.env['GOOGLE_CLOUD_LOCATION'] || 'your configured region';
- packages/cli/src/ui/privacy/CloudFreePrivacyNotice.test.tsx:77: expectedText:
  'GOOGLE_CLOUD_PROJECT',
- packages/cli/src/ui/privacy/CloudFreePrivacyNotice.tsx:73: Vertex AI / Google
  Cloud path instead by setting the
- packages/cli/src/ui/privacy/CloudFreePrivacyNotice.tsx:74:
  GOOGLE_CLOUD_PROJECT environment variable to your Google Cloud
- packages/cli/src/ui/privacy/CloudPaidPrivacyNotice.test.tsx:32:
  expect(lastFrame()).toContain('Vertex AI Notice');
- packages/cli/src/ui/privacy/CloudPaidPrivacyNotice.tsx:32: Vertex AI Notice
- packages/cli/src/ui/privacy/PrivacyNotice.tsx:30: case AuthType.USE_VERTEX_AI:
- packages/cli/src/utils/sandbox.ts:779: // copy GOOGLE_CLOUD_PROJECT
- packages/cli/src/utils/sandbox.ts:780: if
  (process.env['GOOGLE_CLOUD_PROJECT']) {
- packages/cli/src/utils/sandbox.ts:783:
  'GOOGLE_CLOUD_PROJECT=${process.env['GOOGLE_CLOUD_PROJECT']}',
- packages/cli/src/utils/sandbox.ts:787: // copy GOOGLE_CLOUD_LOCATION
- packages/cli/src/utils/sandbox.ts:788: if
  (process.env['GOOGLE_CLOUD_LOCATION']) {
- packages/cli/src/utils/sandbox.ts:791:
  'GOOGLE_CLOUD_LOCATION=${process.env['GOOGLE_CLOUD_LOCATION']}',
- packages/cli/src/utils/sandbox.ts:1282: GOOGLE_CLOUD_PROJECT:
  process.env['GOOGLE_CLOUD_PROJECT'],
- packages/cli/src/utils/sandbox.ts:1283: GOOGLE_CLOUD_LOCATION:
  process.env['GOOGLE_CLOUD_LOCATION'],
- packages/cli/src/validateNonInterActiveAuth.test.ts:157: it('uses
  USE_VERTEX_AI if GOOGLE_GENAI_USE_VERTEXAI is true (with GOOGLE_CLOUD_PROJECT
  and GOOGLE_CLOUD_LOCATION)', async () => {
- packages/cli/src/validateNonInterActiveAuth.test.ts:159:
  process.env['GOOGLE_CLOUD_PROJECT'] = 'test-project';
- packages/cli/src/validateNonInterActiveAuth.test.ts:160:
  process.env['GOOGLE_CLOUD_LOCATION'] = 'us-central1';
- packages/cli/src/validateNonInterActiveAuth.test.ts:172: it('uses
  USE_VERTEX_AI if GOOGLE_GENAI_USE_VERTEXAI is true and GOOGLE_API_KEY is set',
  async () => {
- packages/cli/src/validateNonInterActiveAuth.test.ts:190:
  process.env['GOOGLE_CLOUD_PROJECT'] = 'test-project';
- packages/cli/src/validateNonInterActiveAuth.test.ts:191:
  process.env['GOOGLE_CLOUD_LOCATION'] = 'us-central1';
- packages/cli/src/validateNonInterActiveAuth.test.ts:203: it('uses
  USE_VERTEX_AI if both GEMINI_API_KEY and GOOGLE_GENAI_USE_VERTEXAI are set',
  async () => {
- packages/cli/src/validateNonInterActiveAuth.test.ts:206:
  process.env['GOOGLE_CLOUD_PROJECT'] = 'test-project';
- packages/cli/src/validateNonInterActiveAuth.test.ts:207:
  process.env['GOOGLE_CLOUD_LOCATION'] = 'us-central1';
- packages/cli/src/validateNonInterActiveAuth.test.ts:222:
  process.env['GOOGLE_CLOUD_PROJECT'] = 'test-project';
- packages/cli/src/validateNonInterActiveAuth.test.ts:223:
  process.env['GOOGLE_CLOUD_LOCATION'] = 'us-central1';
- packages/core/package.json:28: "@google-cloud/logging": "11.2.1",
- packages/core/package.json:29:
  "@google-cloud/opentelemetry-cloud-monitoring-exporter": "0.21.0",
- packages/core/package.json:30:
  "@google-cloud/opentelemetry-cloud-trace-exporter": "3.0.0",
- packages/core/package.json:67: "google-auth-library": "10.9.0",
- packages/core/src/agents/agentLoader.test.ts:503: url:
  'https://spanner.googleapis.com/mcp',
- packages/core/src/agents/agentLoader.test.ts:507: scopes:
  ['https://www.googleapis.com/auth/cloud-platform'],
- packages/core/src/agents/agentLoader.test.ts:521: url:
  'https://spanner.googleapis.com/mcp',
- packages/core/src/agents/agentLoader.test.ts:526: scopes:
  ['https://www.googleapis.com/auth/cloud-platform'],
- packages/core/src/agents/auth-provider/credential-leak-prevention.test.ts:10:
  import { GoogleAuth } from 'google-auth-library';
- packages/core/src/agents/auth-provider/credential-leak-prevention.test.ts:12:
  vi.mock('google-auth-library', () => ({
- packages/core/src/agents/auth-provider/credential-leak-prevention.test.ts:63:
  'https://language.googleapis.com/v1/models',
- packages/core/src/agents/auth-provider/credential-leak-prevention.test.ts:64:
  'https://vertex-ai-agent.googleapis.com/agent',
- packages/core/src/agents/auth-provider/google-credentials-provider.test.ts:10:
  import { GoogleAuth } from 'google-auth-library';
- packages/core/src/agents/auth-provider/google-credentials-provider.test.ts:14:
  vi.mock('google-auth-library', () => ({
- packages/core/src/agents/auth-provider/google-credentials-provider.test.ts:66:
  it('initializes seamlessly with .googleapis.com', () => {
- packages/core/src/agents/auth-provider/google-credentials-provider.test.ts:71:
  'https://language.googleapis.com/v1/models',
- packages/core/src/agents/auth-provider/google-credentials-provider.test.ts:91:
  'http://language.googleapis.com/v1/models',
- packages/core/src/agents/auth-provider/google-credentials-provider.test.ts:106:
  it('fetches an access token for googleapis.com endpoint', async () => {
- packages/core/src/agents/auth-provider/google-credentials-provider.test.ts:109:
  'https://language.googleapis.com',
- packages/core/src/agents/auth-provider/google-credentials-provider.test.ts:140:
  'https://language.googleapis.com',
- packages/core/src/agents/auth-provider/google-credentials-provider.test.ts:171:
  'https://language.googleapis.com',
- packages/core/src/agents/auth-provider/google-credentials-provider.test.ts:193:
  'https://language.googleapis.com',
- packages/core/src/agents/auth-provider/google-credentials-provider.test.ts:209:
  'https://language.googleapis.com',
- packages/core/src/agents/auth-provider/google-credentials-provider.ts:10:
  import { GoogleAuth } from 'google-auth-library';
- packages/core/src/agents/auth-provider/google-credentials-provider.ts:71: :
  ['https://www.googleapis.com/auth/cloud-platform'];
- packages/core/src/code_assist/admin/mcpUtils.test.ts:202: scopes:
  ['https://www.googleapis.com/auth/scope1'],
- packages/core/src/code_assist/admin/mcpUtils.test.ts:214: scopes:
  ['https://www.googleapis.com/auth/scope1'],
- packages/core/src/code_assist/oauth-credential-storage.test.ts:7: import {
  type Credentials } from 'google-auth-library';
- packages/core/src/code_assist/oauth-credential-storage.ts:7: import { type
  Credentials } from 'google-auth-library';
- packages/core/src/code_assist/oauth2.test.ts:12: } from 'google-auth-library';
- packages/core/src/code_assist/oauth2.test.ts:68:
  vi.mock('google-auth-library');
- packages/core/src/code_assist/oauth2.test.ts:847:
  'https://www.googleapis.com/oauth2/v2/userinfo',
- packages/core/src/code_assist/oauth2.ts:15: } from 'google-auth-library';
- packages/core/src/code_assist/oauth2.ts:65:
  process.env['GOOGLE_CLOUD_PROJECT'] ||
- packages/core/src/code_assist/oauth2.ts:66:
  process.env['GOOGLE_CLOUD_PROJECT_ID'],
- packages/core/src/code_assist/oauth2.ts:89:
  'https://www.googleapis.com/auth/cloud-platform',
- packages/core/src/code_assist/oauth2.ts:90:
  'https://www.googleapis.com/auth/userinfo.email',
- packages/core/src/code_assist/oauth2.ts:91:
  'https://www.googleapis.com/auth/userinfo.profile',
- packages/core/src/code_assist/oauth2.ts:796:
  'https://www.googleapis.com/oauth2/v2/userinfo',
- packages/core/src/code_assist/server.test.ts:9: import { OAuth2Client } from
  'google-auth-library';
- packages/core/src/code_assist/server.test.ts:24:
  vi.mock('google-auth-library');
- packages/core/src/code_assist/server.test.ts:353:
  'https://cloudcode-pa.googleapis.com/v1internal:testMethod',
- packages/core/src/code_assist/server.test.ts:368:
  expect(url).toBe('https://cloudcode-pa.googleapis.com/v2beta:testMethod');
- packages/core/src/code_assist/server.test.ts:376:
  'https://cloudcode-pa.googleapis.com/v1internal:testMethod',
- packages/core/src/code_assist/server.ts:7: import type { AuthClient } from
  'google-auth-library';
- packages/core/src/code_assist/server.ts:73: export const CODE_ASSIST_ENDPOINT
  = 'https://cloudcode-pa.googleapis.com';
- packages/core/src/code_assist/server.ts:288: 'or setting export
  GOOGLE_CLOUD_PROJECT=...',
- packages/core/src/code_assist/setup.test.ts:16: import type { OAuth2Client }
  from 'google-auth-library';
- packages/core/src/code_assist/setup.test.ts:121:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', 'p1');
- packages/core/src/code_assist/setup.test.ts:124:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', 'p2');
- packages/core/src/code_assist/setup.test.ts:164: it('should use
  GOOGLE_CLOUD_PROJECT when set and project from server is undefined', async ()
  => {
- packages/core/src/code_assist/setup.test.ts:165:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', 'test-project');
- packages/core/src/code_assist/setup.test.ts:181:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', 'test-project');
- packages/core/src/code_assist/setup.test.ts:201: it('should ignore
  GOOGLE_CLOUD_PROJECT when project from server is set', async () => {
- packages/core/src/code_assist/setup.test.ts:202:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', 'test-project');
- packages/core/src/code_assist/setup.test.ts:212:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', '');
- packages/core/src/code_assist/setup.test.ts:223: it('should throw
  InvalidNumericProjectIdError when GOOGLE_CLOUD_PROJECT is numeric', async ()
  => {
- packages/core/src/code_assist/setup.test.ts:224:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', '1234567890');
- packages/core/src/code_assist/setup.test.ts:230: it('should throw
  InvalidNumericProjectIdError when GOOGLE_CLOUD_PROJECT_ID is numeric', async
  () => {
- packages/core/src/code_assist/setup.test.ts:231:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', '');
- packages/core/src/code_assist/setup.test.ts:232:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT_ID', '1234567890');
- packages/core/src/code_assist/setup.test.ts:240: it('should onboard a new paid
  user with GOOGLE_CLOUD_PROJECT', async () => {
- packages/core/src/code_assist/setup.test.ts:241:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', 'test-project');
- packages/core/src/code_assist/setup.test.ts:281:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', '');
- packages/core/src/code_assist/setup.test.ts:300: it('should use
  GOOGLE_CLOUD_PROJECT when onboard response has no project ID', async () => {
- packages/core/src/code_assist/setup.test.ts:301:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', 'test-project');
- packages/core/src/code_assist/setup.ts:17: import type { AuthClient } from
  'google-auth-library';
- packages/core/src/code_assist/setup.ts:33: 'This account requires setting the
  GOOGLE_CLOUD_PROJECT or GOOGLE_CLOUD_PROJECT_ID env var. See
  https://imperio-pro.github.io/imperio-pro/docs/get-started/authentication/#set-gcp',
- packages/core/src/code_assist/setup.ts:42: 'Invalid Google Cloud Project ID:
  "${projectId}". The GOOGLE_CLOUD_PROJECT (or GOOGLE_CLOUD_PROJECT_ID)
  environment variable must be set to your string-based Project ID (e.g.,
  "my-project-123"), not your numeric Project Number. Please update your
  environment variables.',
- packages/core/src/code_assist/setup.ts:130:
  process.env['GOOGLE_CLOUD_PROJECT'] ||
- packages/core/src/code_assist/setup.ts:131:
  process.env['GOOGLE_CLOUD_PROJECT_ID'] ||
- packages/core/src/config/config.test.ts:701: it.each([AuthType.USE_GEMINI,
  AuthType.USE_VERTEX_AI, AuthType.GATEWAY])(
- packages/core/src/config/config.test.ts:927: it('should pass Vertex AI routing
  settings when refreshing auth', async () => {
- packages/core/src/config/config.test.ts:939: await
  config.refreshAuth(AuthType.USE_VERTEX_AI);
- packages/core/src/config/config.test.ts:943: AuthType.USE_VERTEX_AI,
- packages/core/src/config/config.test.ts:988: it('should strip thoughts when
  switching from GenAI to Vertex AI', async () => {
- packages/core/src/config/config.test.ts:1000: await
  config.refreshAuth(AuthType.USE_VERTEX_AI);
- packages/core/src/config/config.test.ts:1018: await
  config.refreshAuth(AuthType.USE_VERTEX_AI);
- packages/core/src/config/config.test.ts:4532: it.each([AuthType.USE_GEMINI,
  AuthType.USE_VERTEX_AI, AuthType.GATEWAY])(
- packages/core/src/config/config.test.ts:4598: it.each([AuthType.USE_GEMINI,
  AuthType.USE_VERTEX_AI, AuthType.GATEWAY])(
- packages/core/src/config/config.ts:1663: authType === AuthType.USE_VERTEX_AI
- packages/core/src/config/config.ts:3604: authType === AuthType.USE_VERTEX_AI
  ||
- packages/core/src/core/contentGenerator.test.ts:65: it('should detect
  USE_VERTEX_AI when GOOGLE_GENAI_USE_VERTEXAI is true', () => {
- packages/core/src/core/contentGenerator.test.ts:67:
  expect(getAuthTypeFromEnv()).toBe(AuthType.USE_VERTEX_AI);
- packages/core/src/core/contentGenerator.test.ts:95:
  vi.stubEnv('GOOGLE_CLOUD_LOCATION', '');
- packages/core/src/core/contentGenerator.test.ts:454: it('should include Vertex
  AI routing headers for Vertex AI requests', async () => {
- packages/core/src/core/contentGenerator.test.ts:471: authType:
  AuthType.USE_VERTEX_AI,
- packages/core/src/core/contentGenerator.test.ts:492: it('should use US REP
  endpoint for Vertex AI when location is us and no baseUrl is provided', async
  () => {
- packages/core/src/core/contentGenerator.test.ts:505:
  vi.stubEnv('GOOGLE_CLOUD_LOCATION', 'us');
- packages/core/src/core/contentGenerator.test.ts:511: authType:
  AuthType.USE_VERTEX_AI,
- packages/core/src/core/contentGenerator.test.ts:520: apiEndpoint:
  'https://aiplatform.us.rep.googleapis.com',
- packages/core/src/core/contentGenerator.test.ts:524: baseUrl:
  'https://aiplatform.us.rep.googleapis.com',
- packages/core/src/core/contentGenerator.test.ts:530: it('should use EU REP
  endpoint for Vertex AI when location is eu and no baseUrl is provided', async
  () => {
- packages/core/src/core/contentGenerator.test.ts:543:
  vi.stubEnv('GOOGLE_CLOUD_LOCATION', 'eu');
- packages/core/src/core/contentGenerator.test.ts:549: authType:
  AuthType.USE_VERTEX_AI,
- packages/core/src/core/contentGenerator.test.ts:558: apiEndpoint:
  'https://aiplatform.eu.rep.googleapis.com',
- packages/core/src/core/contentGenerator.test.ts:562: baseUrl:
  'https://aiplatform.eu.rep.googleapis.com',
- packages/core/src/core/contentGenerator.test.ts:585: authType:
  AuthType.USE_VERTEX_AI,
- packages/core/src/core/contentGenerator.test.ts:621: authType:
  AuthType.USE_VERTEX_AI,
- packages/core/src/core/contentGenerator.test.ts:659: authType:
  AuthType.USE_VERTEX_AI,
- packages/core/src/core/contentGenerator.test.ts:695: authType:
  AuthType.USE_VERTEX_AI,
- packages/core/src/core/contentGenerator.test.ts:724: authType:
  AuthType.USE_VERTEX_AI,
- packages/core/src/core/contentGenerator.test.ts:961: it('should pass
  apiVersion for Vertex AI when GOOGLE_GENAI_API_VERSION is set', async () => {
- packages/core/src/core/contentGenerator.test.ts:979: authType:
  AuthType.USE_VERTEX_AI,
- packages/core/src/core/contentGenerator.test.ts:1041:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', 'my-project');
- packages/core/src/core/contentGenerator.test.ts:1042:
  vi.stubEnv('GOOGLE_CLOUD_LOCATION', 'us-central1');
- packages/core/src/core/contentGenerator.test.ts:1046: AuthType.USE_VERTEX_AI,
- packages/core/src/core/contentGenerator.test.ts:1061: it('should prefer
  GOOGLE_VERTEX_BASE_URL when authType is USE_VERTEX_AI without inferred vertex
  credentials', async () => {
- packages/core/src/core/contentGenerator.test.ts:1078: authType:
  AuthType.USE_VERTEX_AI,
- packages/core/src/core/contentGenerator.test.ts:1110: authType:
  AuthType.USE_VERTEX_AI,
- packages/core/src/core/contentGenerator.test.ts:1236: it('should not apply
  model mapping for Vertex AI', async () => {
- packages/core/src/core/contentGenerator.test.ts:1248: authType:
  AuthType.USE_VERTEX_AI,
- packages/core/src/core/contentGenerator.test.ts:1459: it('should configure for
  Vertex AI using GOOGLE_API_KEY when set', async () => {
- packages/core/src/core/contentGenerator.test.ts:1463: AuthType.USE_VERTEX_AI,
- packages/core/src/core/contentGenerator.test.ts:1469: it('should include
  Vertex AI routing settings in content generator config', async () => {
- packages/core/src/core/contentGenerator.test.ts:1478: AuthType.USE_VERTEX_AI,
- packages/core/src/core/contentGenerator.test.ts:1488: it('should configure for
  Vertex AI using GCP project and location when set', async () => {
- packages/core/src/core/contentGenerator.test.ts:1490:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', 'env-gcp-project');
- packages/core/src/core/contentGenerator.test.ts:1491:
  vi.stubEnv('GOOGLE_CLOUD_LOCATION', 'env-gcp-location');
- packages/core/src/core/contentGenerator.test.ts:1494: AuthType.USE_VERTEX_AI,
- packages/core/src/core/contentGenerator.test.ts:1500: it('should not configure
  for Vertex AI if required env vars are empty', async () => {
- packages/core/src/core/contentGenerator.test.ts:1502:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', '');
- packages/core/src/core/contentGenerator.test.ts:1503:
  vi.stubEnv('GOOGLE_CLOUD_LOCATION', '');
- packages/core/src/core/contentGenerator.test.ts:1506: AuthType.USE_VERTEX_AI,
- packages/core/src/core/contentGenerator.ts:67: USE_VERTEX_AI = 'vertex-ai',
- packages/core/src/core/contentGenerator.ts:78: \* 2.
  GOOGLE_GENAI_USE_VERTEXAI=true -> USE_VERTEX_AI
- packages/core/src/core/contentGenerator.ts:86: return AuthType.USE_VERTEX_AI;
- packages/core/src/core/contentGenerator.ts:126: \* Vertex AI Representative
  Endpoints (REP) for US and EU multi-regions.
- packages/core/src/core/contentGenerator.ts:128: \* constructing default legacy
  hostnames (e.g., 'us-aiplatform.googleapis.com')
- packages/core/src/core/contentGenerator.ts:131: const
  VERTEX_AI_US_REP_ENDPOINT = 'https://aiplatform.us.rep.googleapis.com';
- packages/core/src/core/contentGenerator.ts:132: const
  VERTEX_AI_EU_REP_ENDPOINT = 'https://aiplatform.eu.rep.googleapis.com';
- packages/core/src/core/contentGenerator.ts:179: getEnv('GOOGLE_CLOUD_PROJECT')
  ||
- packages/core/src/core/contentGenerator.ts:180:
  getEnv('GOOGLE_CLOUD_PROJECT_ID') ||
- packages/core/src/core/contentGenerator.ts:182: const googleCloudLocation =
  getEnv('GOOGLE_CLOUD_LOCATION') || undefined;
- packages/core/src/core/contentGenerator.ts:192: authType ===
  AuthType.USE_VERTEX_AI &&
- packages/core/src/core/contentGenerator.ts:234: config.authType ===
  AuthType.USE_VERTEX_AI ||
- packages/core/src/core/contentGenerator.ts:289: config.authType ===
  AuthType.USE_VERTEX_AI) &&
- packages/core/src/core/contentGenerator.ts:315: config.authType ===
  AuthType.USE_VERTEX_AI ||
- packages/core/src/core/contentGenerator.ts:323: config.authType ===
  AuthType.USE_VERTEX_AI &&
- packages/core/src/core/contentGenerator.ts:351: config.authType ===
  AuthType.USE_VERTEX_AI
- packages/core/src/core/contentGenerator.ts:357: } else if (config.authType ===
  AuthType.USE_VERTEX_AI) {
- packages/core/src/core/contentGenerator.ts:358: const location =
  process.env['GOOGLE_CLOUD_LOCATION'];
- packages/core/src/core/contentGenerator.ts:385: config.vertexai ??
  config.authType === AuthType.USE_VERTEX_AI;
- packages/core/src/core/contentGenerator.ts:393: vertexai: config.vertexai ??
  config.authType === AuthType.USE_VERTEX_AI,
- packages/core/src/core/geminiChat_network_retry.test.ts:451: 'request to
  https://cloudcode-pa.googleapis.com/v1internal:streamGenerateContent failed',
- packages/core/src/core/geminiChat_network_retry.test.ts:529: 'request to
  https://cloudcode-pa.googleapis.com/v1internal:streamGenerateContent failed',
- packages/core/src/core/loggingContentGenerator.ts:214: // Case 2: Using an API
  key for Vertex AI.
- packages/core/src/core/loggingContentGenerator.ts:216: const location =
  process.env['GOOGLE_CLOUD_LOCATION'];
- packages/core/src/core/loggingContentGenerator.ts:218: return { address:
  '${location}-aiplatform.googleapis.com', port: 443 };
- packages/core/src/core/loggingContentGenerator.ts:225: // This is used when an
  API key is provided but not for Vertex AI.
- packages/core/src/core/loggingContentGenerator.ts:226: return { address:
  'generativelanguage.googleapis.com', port: 443 };
- packages/core/src/mcp/google-auth-provider.test.ts:7: import { GoogleAuth }
  from 'google-auth-library';
- packages/core/src/mcp/google-auth-provider.test.ts:12:
  vi.mock('google-auth-library');
- packages/core/src/mcp/google-auth-provider.test.ts:16: url:
  'https://test.googleapis.com',
- packages/core/src/mcp/google-auth-provider.test.ts:24: url:
  'https://test.googleapis.com',
- packages/core/src/mcp/google-auth-provider.test.ts:70: it('should not allow
  googleapis.com without a subdomain', () => {
- packages/core/src/mcp/google-auth-provider.test.ts:72: url:
  'https://googleapis.com',
- packages/core/src/mcp/google-auth-provider.test.ts:78: 'Host "googleapis.com"
  is not an allowed host for Google Credential provider.',
- packages/core/src/mcp/google-auth-provider.ts:14: import { GoogleAuth } from
  'google-auth-library';
- packages/core/src/mcp/sa-impersonation-provider.test.ts:16: // Mock the
  google-auth-library to use a shared mock function
- packages/core/src/mcp/sa-impersonation-provider.test.ts:17:
  vi.mock('google-auth-library', async (importOriginal) => {
- packages/core/src/mcp/sa-impersonation-provider.test.ts:18: const actual =
  await importOriginal<typeof import('google-auth-library')>();
- packages/core/src/mcp/sa-impersonation-provider.test.ts:93: url:
  'https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/my-sa:generateIdToken',
- packages/core/src/mcp/sa-impersonation-provider.ts:13: import { GoogleAuth }
  from 'google-auth-library';
- packages/core/src/mcp/sa-impersonation-provider.ts:20: return
  'https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${encodeURIComponent(
- packages/core/src/routing/strategies/numericalClassifierStrategy.test.ts:876:
  it('should NOT route to custom tools model when auth is USE_VERTEX_AI', async
  () => {
- packages/core/src/routing/strategies/numericalClassifierStrategy.test.ts:879:
  authType: AuthType.USE_VERTEX_AI,
- packages/core/src/services/environmentSanitization.test.ts:407:
  allowedEnvironmentVariables: ['SAFE_VAR', 'GOOGLE_CLOUD_PROJECT'],
- packages/core/src/services/environmentSanitization.test.ts:414:
  'GOOGLE_CLOUD_PROJECT',
- packages/core/src/services/environmentSanitization.ts:105:
  'GOOGLE_CLOUD_PROJECT',
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:177: const
  CLEARCUT_URL = 'https://play.googleapis.com/log';
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:244: const
  CLEARCUT_URL = 'https://play.googleapis.com/log?format=json&hasfast=true';
- packages/core/src/telemetry/gcp-exporters.test.ts:27:
  vi.mock('@google-cloud/opentelemetry-cloud-trace-exporter', () => ({
- packages/core/src/telemetry/gcp-exporters.test.ts:35:
  vi.mock('@google-cloud/opentelemetry-cloud-monitoring-exporter', () => ({
- packages/core/src/telemetry/gcp-exporters.test.ts:43:
  vi.mock('@google-cloud/logging', () => ({
- packages/core/src/telemetry/gcp-exporters.ts:7: import { type JWTInput } from
  'google-auth-library';
- packages/core/src/telemetry/gcp-exporters.ts:8: import { TraceExporter } from
  '@google-cloud/opentelemetry-cloud-trace-exporter';
- packages/core/src/telemetry/gcp-exporters.ts:9: import { MetricExporter } from
  '@google-cloud/opentelemetry-cloud-monitoring-exporter';
- packages/core/src/telemetry/gcp-exporters.ts:10: import { Logging, type Log }
  from '@google-cloud/logging';
- packages/core/src/telemetry/gcp-exporters.ts:47: prefix:
  'custom.googleapis.com/gemini_cli',
- packages/core/src/telemetry/integration.test.circular.ts:47:
  proxyAgentLike.sockets['cloudcode-pa.googleapis.com:443'] = [socketLike];
- packages/core/src/telemetry/loggers.test.ts:215: authType:
  AuthType.USE_VERTEX_AI,
- packages/core/src/telemetry/loggers.test.ts:330: AuthType.USE_VERTEX_AI,
- packages/core/src/telemetry/loggers.test.ts:1084: authType:
  AuthType.USE_VERTEX_AI,
- packages/core/src/telemetry/loggers.test.ts:1205: const event = new
  FlashFallbackEvent(AuthType.USE_VERTEX_AI);
- packages/core/src/telemetry/metrics.test.ts:858: 'server.address':
  'aiplatform.googleapis.com',
- packages/core/src/telemetry/metrics.test.ts:870: 'server.address':
  'aiplatform.googleapis.com',
- packages/core/src/telemetry/metrics.test.ts:939: 'server.address':
  'us-central1-aiplatform.googleapis.com',
- packages/core/src/telemetry/metrics.test.ts:951: 'server.address':
  'us-central1-aiplatform.googleapis.com',
- packages/core/src/telemetry/metrics.ts:1283: case AuthType.USE_VERTEX_AI:
- packages/core/src/telemetry/sdk.test.ts:23: import { GoogleAuth, type JWTInput
  } from 'google-auth-library';
- packages/core/src/telemetry/sdk.test.ts:46: vi.mock('google-auth-library');
- packages/core/src/telemetry/sdk.test.ts:251: const originalEnv =
  process.env['OTLP_GOOGLE_CLOUD_PROJECT'];
- packages/core/src/telemetry/sdk.test.ts:252:
  process.env['OTLP_GOOGLE_CLOUD_PROJECT'] = 'test-project';
- packages/core/src/telemetry/sdk.test.ts:263:
  process.env['OTLP_GOOGLE_CLOUD_PROJECT'] = originalEnv;
- packages/core/src/telemetry/sdk.test.ts:265: delete
  process.env['OTLP_GOOGLE_CLOUD_PROJECT'];
- packages/core/src/telemetry/sdk.test.ts:300: const originalOtlpEnv =
  process.env['OTLP_GOOGLE_CLOUD_PROJECT'];
- packages/core/src/telemetry/sdk.test.ts:301: const originalGoogleEnv =
  process.env['GOOGLE_CLOUD_PROJECT'];
- packages/core/src/telemetry/sdk.test.ts:302: delete
  process.env['OTLP_GOOGLE_CLOUD_PROJECT'];
- packages/core/src/telemetry/sdk.test.ts:303: delete
  process.env['GOOGLE_CLOUD_PROJECT'];
- packages/core/src/telemetry/sdk.test.ts:314:
  process.env['OTLP_GOOGLE_CLOUD_PROJECT'] = originalOtlpEnv;
- packages/core/src/telemetry/sdk.test.ts:317:
  process.env['GOOGLE_CLOUD_PROJECT'] = originalGoogleEnv;
- packages/core/src/telemetry/sdk.test.ts:322: it('should use
  GOOGLE_CLOUD_PROJECT as fallback when OTLP_GOOGLE_CLOUD_PROJECT is not set',
  async () => {
- packages/core/src/telemetry/sdk.test.ts:330: const originalOtlpEnv =
  process.env['OTLP_GOOGLE_CLOUD_PROJECT'];
- packages/core/src/telemetry/sdk.test.ts:331: const originalGoogleEnv =
  process.env['GOOGLE_CLOUD_PROJECT'];
- packages/core/src/telemetry/sdk.test.ts:332: delete
  process.env['OTLP_GOOGLE_CLOUD_PROJECT'];
- packages/core/src/telemetry/sdk.test.ts:333:
  process.env['GOOGLE_CLOUD_PROJECT'] = 'fallback-project';
- packages/core/src/telemetry/sdk.test.ts:353:
  process.env['OTLP_GOOGLE_CLOUD_PROJECT'] = originalOtlpEnv;
- packages/core/src/telemetry/sdk.test.ts:356:
  process.env['GOOGLE_CLOUD_PROJECT'] = originalGoogleEnv;
- packages/core/src/telemetry/sdk.test.ts:358: delete
  process.env['GOOGLE_CLOUD_PROJECT'];
- packages/core/src/telemetry/sdk.test.ts:413:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', 'test-project');
- packages/core/src/telemetry/sdk.test.ts:414:
  vi.stubEnv('OTLP_GOOGLE_CLOUD_PROJECT', 'test-project');
- packages/core/src/telemetry/sdk.ts:39: import type { JWTInput } from
  'google-auth-library';
- packages/core/src/telemetry/sdk.ts:251:
  process.env['OTLP_GOOGLE_CLOUD_PROJECT'] ||
- packages/core/src/telemetry/sdk.ts:252: process.env['GOOGLE_CLOUD_PROJECT'];
- packages/core/src/telemetry/telemetry.test.ts:15: import { GoogleAuth } from
  'google-auth-library';
- packages/core/src/telemetry/telemetry.test.ts:19:
  vi.mock('google-auth-library');
- packages/core/src/telemetry/types.ts:91: useVertex = generatorConfig.authType
  === AuthType.USE_VERTEX_AI;
- packages/core/src/tools/mcp-client.test.ts:91: vi.mock('google-auth-library');
- packages/core/src/tools/mcp-client.test.ts:92: import { GoogleAuth } from
  'google-auth-library';
- packages/core/src/tools/mcp-client.test.ts:2732: httpUrl:
  'http://test.googleapis.com',
- packages/core/src/tools/mcp-client.test.ts:2768: httpUrl:
  'http://test.googleapis.com',
- packages/core/src/tools/mcp-client.test.ts:2799: httpUrl:
  'http://test.googleapis.com',
- packages/core/src/tools/mcp-client.test.ts:2824: url:
  'http://test.googleapis.com',
- packages/core/src/utils/errorParsing.test.ts:44: const result =
  parseAndFormatApiError(errorMessage, AuthType.USE_VERTEX_AI);
- packages/core/src/utils/errorParsing.test.ts:107: const result =
  parseAndFormatApiError(error, AuthType.USE_VERTEX_AI);
- packages/core/src/utils/errorParsing.ts:28: case AuthType.USE_VERTEX_AI:
- packages/core/src/utils/errors.test.ts:317: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/errors.test.ts:319: domain: 'example.googleapis.com',
- packages/core/src/utils/errors.test.ts:368: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/errors.test.ts:370: domain: 'googleapis.com',
- packages/core/src/utils/errors.ts:219: d['@type'] ===
  'type.googleapis.com/google.rpc.ErrorInfo' &&
- packages/core/src/utils/googleErrors.test.ts:27: '@type':
  'type.googleapis.com/google.rpc.QuotaFailure',
- packages/core/src/utils/googleErrors.test.ts:42:
  expect(detail['@type']).toBe('type.googleapis.com/google.rpc.QuotaFailure');
- packages/core/src/utils/googleErrors.test.ts:53: '@type':
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleErrors.test.ts:79:
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleErrors.test.ts:136: '@type':
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleErrors.test.ts:170:
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleErrors.test.ts:181: '@type':
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleErrors.test.ts:202:
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleErrors.test.ts:213: '@type':
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleErrors.test.ts:234:
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleErrors.test.ts:240: '{"error":{"message":"{\\n
  \\"error\\": {\\n \\"code\\": 429,\\n \\"message\\": \\"You exceeded your
  current quota, please check your plan and billing details. For more
  information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits.\\\\n_ Quota exceeded for
  metric:
  generativelanguage.googleapis.com/generate_content_paid_tier_input_token_count,
  limit: 10000\\\\nPlease retry in 40.025771073s.\\",\\n \\"status\\":
  \\"RESOURCE_EXHAUSTED\\",\\n \\"details\\": [\\n {\\n \\"@type\\":
  \\"type.googleapis.com/google.rpc.DebugInfo\\",\\n \\"detail\\": \\"[ORIGINAL
  ERROR] generic::resource_exhausted: You exceeded your current quota, please
  check your plan and billing details. For more information on this error, head
  to: https://ai.google.dev/gemini-api/docs/rate-limits.\\\\n_ Quota exceeded
  for metric:
  generativelanguage.googleapis.com/generate_content_paid_tier_input_token_count,
  limit: 10000\\\\nPlease retry in 40.025771073s. [google.rpc.error_details_ext]
  { message: \\\\\\"You exceeded your current quota, please check your plan and
  billing details. For more information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits.\\\\\\\\n* Quota exceeded
  for metric:
  generativelanguage.googleapis.com/generate_content_paid_tier_input_token_count,
  limit: 10000\\\\\\\\nPlease retry in 40.025771073s.\\\\\\" }\\"\\n },\\n {\\n
  \\"@type\\": \\"type.googleapis.com/google.rpc.QuotaFailure\\",\\n
  \\"violations\\": [\\n {\\n \\"quotaMetric\\":
  \\"generativelanguage.googleapis.com/generate_content_paid_tier_input_token_count\\",\\n
  \\"quotaId\\": \\"GenerateContentPaidTierInputTokensPerModelPerMinute\\",\\n
  \\"quotaDimensions\\": {\\n \\"location\\": \\"global\\",\\n \\"model\\":
  \\"gemini-2.5-pro\\"\\n },\\n \\"quotaValue\\": \\"10000\\"\\n }\\n ]\\n },\\n
  {\\n \\"@type\\": \\"type.googleapis.com/google.rpc.Help\\",\\n \\"links\\":
  [\\n {\\n \\"description\\": \\"Learn more about Gemini API quotas\\",\\n
  \\"url\\": \\"https://ai.google.dev/gemini-api/docs/rate-limits\\"\\n }\\n
  ]\\n },\\n {\\n \\"@type\\":
  \\"type.googleapis.com/google.rpc.RetryInfo\\",\\n \\"retryDelay\\":
  \\"40s\\"\\n }\\n ]\\n }\\n}\\n","code":429,"status":"Too Many Requests"}}';
- packages/core/src/utils/googleErrors.test.ts:249: (d) => d['@type'] ===
  'type.googleapis.com/google.rpc.QuotaFailure',
- packages/core/src/utils/googleErrors.test.ts:254: (d) => d['@type'] ===
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleErrors.test.ts:267: '@type':
  'type.googleapis.com/google.rpc.QuotaFailure',
- packages/core/src/utils/googleErrors.test.ts:292: '@type':
  'type.googleapis.com/google.rpc.QuotaFailure',
- packages/core/src/utils/googleErrors.test.ts:319: '@type':
  'type.googleapis.com/google.rpc.QuotaFailure',
- packages/core/src/utils/googleErrors.test.ts:341: '{\n "error": {\n "code":
  429,\n "message": "You exceeded your current quota, please check your plan and
  billing details. For more information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits.\\n_ Quota exceeded for
  metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
  limit: 2\nPlease retry in 54.887755558s.",\n "status": "RESOURCE_EXHAUSTED",\n
  "details": [\n {\n " @type": "type.googleapis.com/google.rpc.DebugInfo",\n
  "detail": "[ORIGINAL ERROR] generic::resource_exhausted: You exceeded your
  current quota, please check your plan and billing details. For more
  information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits.\\n_ Quota exceeded for
  metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
  limit: 2\\nPlease retry in 54.887755558s. [google.rpc.error_details_ext] {
  message: \\"You exceeded your current quota, please check your plan and
  billing details. For more information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits.\\\\n* Quota exceeded for
  metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
  limit: 2\\\\nPlease retry in 54.887755558s.\\" }"\n },\n {\n" @type":
  "type.googleapis.com/google.rpc.QuotaFailure",\n "violations": [\n {\n
  "quotaMetric":
  "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n
  "quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",\n
  "quotaDimensions": {\n "location": "global",\n"model": "gemini-2.5-pro"\n },\n
  "quotaValue": "2"\n }\n ]\n },\n {\n" @type":
  "type.googleapis.com/google.rpc.Help",\n "links": [\n {\n "description":
  "Learn more about Gemini API quotas",\n "url":
  "https://ai.google.dev/gemini-api/docs/rate-limits"\n }\n ]\n },\n {\n"
  @type": "type.googleapis.com/google.rpc.RetryInfo",\n "retryDelay": "54s"\n
  }\n ]\n }\n}\n',
- packages/core/src/utils/googleErrors.test.ts:355: (d) => d['@type'] ===
  'type.googleapis.com/google.rpc.QuotaFailure',
- packages/core/src/utils/googleErrors.test.ts:360: (d) => d['@type'] ===
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleErrors.test.ts:376: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleErrors.test.ts:378: domain:
  'cloudcode-pa.googleapis.com',
- packages/core/src/utils/googleErrors.test.ts:385: '@type':
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleErrors.test.ts:392: '"domain":
  "cloudcode-pa.googleapis.com",',
- packages/core/src/utils/googleErrors.test.ts:393: '"domain":
  "cloudcode-pa.googleapis.com",\n , ',
- packages/core/src/utils/googleErrors.test.ts:410: (d) => d['@type'] ===
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleErrors.test.ts:423: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleErrors.test.ts:425: domain:
  'cloudcode-pa.googleapis.com',
- packages/core/src/utils/googleErrors.test.ts:432: '"domain":
  "cloudcode-pa.googleapis.com",',
- packages/core/src/utils/googleErrors.test.ts:433: '"domain":
  "cloudcode-pa.googleapis.com",\n, ',
- packages/core/src/utils/googleErrors.test.ts:462: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleErrors.test.ts:464: domain:
  'cloudcode-pa.googleapis.com',
- packages/core/src/utils/googleErrors.test.ts:484:
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleErrors.ts:16: \* '"domain":
  "cloudcode-pa.googleapis.com",\n , "metadata": {'
- packages/core/src/utils/googleErrors.ts:37: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo';
- packages/core/src/utils/googleErrors.ts:44: '@type':
  'type.googleapis.com/google.rpc.RetryInfo';
- packages/core/src/utils/googleErrors.ts:49: '@type':
  'type.googleapis.com/google.rpc.DebugInfo';
- packages/core/src/utils/googleErrors.ts:55: '@type':
  'type.googleapis.com/google.rpc.QuotaFailure';
- packages/core/src/utils/googleErrors.ts:69: '@type':
  'type.googleapis.com/google.rpc.PreconditionFailure';
- packages/core/src/utils/googleErrors.ts:78: '@type':
  'type.googleapis.com/google.rpc.LocalizedMessage';
- packages/core/src/utils/googleErrors.ts:84: '@type':
  'type.googleapis.com/google.rpc.BadRequest';
- packages/core/src/utils/googleErrors.ts:94: '@type':
  'type.googleapis.com/google.rpc.RequestInfo';
- packages/core/src/utils/googleErrors.ts:100: '@type':
  'type.googleapis.com/google.rpc.ResourceInfo';
- packages/core/src/utils/googleErrors.ts:108: '@type':
  'type.googleapis.com/google.rpc.Help';
- packages/core/src/utils/googleQuotaErrors.test.ts:34: '{"error": {"code": 429,
  "status": 429, "message": "You exceeded your current quota, please check your
  plan and billing details. For more information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current
  usage, head to: https://ai.dev/usage?tab=rate-limit. \n* Quota exceeded for
  metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
  limit: 2\nPlease retry in 44.097740004s.", "details": [{"detail": "??? to
  (unknown) : APP_ERROR(8) You exceeded your current quota, please check your
  plan and billing details. For more information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current
  usage, head to: https://ai.dev/usage?tab=rate-limit. \n* Quota exceeded for
  metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
  limit: 2\nPlease retry in 44.097740004s."}]}}',
- packages/core/src/utils/googleQuotaErrors.test.ts:53: '{"error": {"code": 429,
  "status": 429, "message": "You exceeded your current quota, please check your
  plan and billing details. For more information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current
  usage, head to: https://ai.dev/usage?tab=rate-limit. \n* Quota exceeded for
  metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
  limit: 2\nPlease retry in 900.2ms.", "details": [{"detail": "??? to (unknown)
  : APP_ERROR(8) You exceeded your current quota, please check your plan and
  billing details. For more information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current
  usage, head to: https://ai.dev/usage?tab=rate-limit. \n* Quota exceeded for
  metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
  limit: 2\nPlease retry in 900.2ms."}]}}',
- packages/core/src/utils/googleQuotaErrors.test.ts:91: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:93: domain:
  'cloudcode-pa.googleapis.com',
- packages/core/src/utils/googleQuotaErrors.test.ts:99: '@type':
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:116: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:118: domain:
  'cloudcode-pa.googleapis.com',
- packages/core/src/utils/googleQuotaErrors.test.ts:134: '@type':
  'type.googleapis.com/google.rpc.Help',
- packages/core/src/utils/googleQuotaErrors.test.ts:153: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:155: domain:
  'other.googleapis.com',
- packages/core/src/utils/googleQuotaErrors.test.ts:172: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:174: domain:
  'cloudcode-pa.googleapis.com',
- packages/core/src/utils/googleQuotaErrors.test.ts:220: '@type':
  'type.googleapis.com/google.rpc.QuotaFailure',
- packages/core/src/utils/googleQuotaErrors.test.ts:243: '@type':
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:260: '@type':
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:277: '@type':
  'type.googleapis.com/google.rpc.QuotaFailure',
- packages/core/src/utils/googleQuotaErrors.test.ts:300: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:302: domain:
  'googleapis.com',
- packages/core/src/utils/googleQuotaErrors.test.ts:319: 'You exceeded your
  current quota, please check your plan and billing details. For more
  information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits.\n* Quota exceeded for
  metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
  limit: 2\nPlease retry in 56.185908122s.',
- packages/core/src/utils/googleQuotaErrors.test.ts:322: '@type':
  'type.googleapis.com/google.rpc.QuotaFailure',
- packages/core/src/utils/googleQuotaErrors.test.ts:326:
  'generativelanguage.googleapis.com/generate_content_free_tier_requests',
- packages/core/src/utils/googleQuotaErrors.test.ts:337: '@type':
  'type.googleapis.com/google.rpc.Help',
- packages/core/src/utils/googleQuotaErrors.test.ts:346: '@type':
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:364: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:366: domain:
  'cloudcode-pa.googleapis.com',
- packages/core/src/utils/googleQuotaErrors.test.ts:375: '@type':
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:395: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:397: domain:
  'cloudcode-pa.googleapis.com',
- packages/core/src/utils/googleQuotaErrors.test.ts:404: '@type':
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:422: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:424: domain:
  'cloudcode-pa.googleapis.com',
- packages/core/src/utils/googleQuotaErrors.test.ts:445: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:447: domain:
  'cloudcode-pa.googleapis.com',
- packages/core/src/utils/googleQuotaErrors.test.ts:456: '@type':
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:472: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:492: '@type':
  'type.googleapis.com/google.rpc.QuotaFailure',
- packages/core/src/utils/googleQuotaErrors.test.ts:502: '@type':
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:518: '@type':
  'type.googleapis.com/google.rpc.DebugInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:603: '@type':
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:652: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:654: domain:
  'googleapis.com',
- packages/core/src/utils/googleQuotaErrors.test.ts:677: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:679: domain:
  'cloudcode-pa.googleapis.com',
- packages/core/src/utils/googleQuotaErrors.test.ts:685: '@type':
  'type.googleapis.com/google.rpc.Help',
- packages/core/src/utils/googleQuotaErrors.test.ts:722: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:724: domain:
  'cloudcode-pa.googleapis.com',
- packages/core/src/utils/googleQuotaErrors.test.ts:728: '@type':
  'type.googleapis.com/google.rpc.Help',
- packages/core/src/utils/googleQuotaErrors.test.ts:762: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:764: domain:
  'staging-cloudcode-pa.googleapis.com',
- packages/core/src/utils/googleQuotaErrors.test.ts:789: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:791: domain:
  'cloudcode-pa.googleapis.com',
- packages/core/src/utils/googleQuotaErrors.test.ts:809: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:811: domain:
  'cloudcode-pa.googleapis.com',
- packages/core/src/utils/googleQuotaErrors.test.ts:815: '@type':
  'type.googleapis.com/google.rpc.Help',
- packages/core/src/utils/googleQuotaErrors.test.ts:843: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:845: domain:
  'other.googleapis.com',
- packages/core/src/utils/googleQuotaErrors.test.ts:866: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:868: domain:
  'cloudcode-pa.googleapis.com,',
- packages/core/src/utils/googleQuotaErrors.test.ts:875: '@type':
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:891: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleQuotaErrors.test.ts:893: domain:
  'cloudcode-pa.googleapis.com,',
- packages/core/src/utils/googleQuotaErrors.test.ts:910: '{"error": {"code":
  429, "status": 429, "message": "You exceeded your current quota, please check
  your plan and billing details. For more information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current
  usage, head to: https://ai.dev/usage?tab=rate-limit. \\n* Quota exceeded for
  metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
  limit: 0\\nPlease retry in 59.906331105s.", "details": [{"detail": "??? to
  (unknown) : APP_ERROR(8) You exceeded your current quota, please check your
  plan and billing details. For more information on this error, head to:
  https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current
  usage, head to: https://ai.dev/usage?tab=rate-limit. \\n* Quota exceeded for
  metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
  limit: 0\\nPlease retry in 59.906331105s."}]}}',
- packages/core/src/utils/googleQuotaErrors.test.ts:932: '@type':
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleQuotaErrors.ts:19: ERROR_INFO =
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/googleQuotaErrors.ts:20: HELP =
  'type.googleapis.com/google.rpc.Help',
- packages/core/src/utils/googleQuotaErrors.ts:21: QUOTA_FAILURE =
  'type.googleapis.com/google.rpc.QuotaFailure',
- packages/core/src/utils/googleQuotaErrors.ts:22: RETRY_INFO =
  'type.googleapis.com/google.rpc.RetryInfo',
- packages/core/src/utils/googleQuotaErrors.ts:126:
  'cloudcode-pa.googleapis.com',
- packages/core/src/utils/googleQuotaErrors.ts:127:
  'staging-cloudcode-pa.googleapis.com',
- packages/core/src/utils/googleQuotaErrors.ts:128:
  'autopush-cloudcode-pa.googleapis.com',
- packages/core/src/utils/historyHardening.ts:381: \* This ensures compatibility
  with strict APIs (like Vertex AI) that reject unknown fields.
- packages/core/src/utils/retry.test.ts:571: 'request to
  https://cloudcode-pa.googleapis.com/v1internal:streamGenerateContent failed',
- packages/core/src/utils/retry.test.ts:650:
  it.each([[AuthType.USE_GEMINI], [AuthType.USE_VERTEX_AI], [undefined]])(
- packages/core/src/utils/retry.test.ts:952: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/retry.test.ts:987: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/retry.test.ts:1026: '@type':
  'type.googleapis.com/google.rpc.ErrorInfo',
- packages/core/src/utils/retry.ts:230: process.env['GOOGLE_CLOUD_PROJECT'] ||
- packages/core/src/utils/retry.ts:231: process.env['GOOGLE_CLOUD_PROJECT_ID']
- packages/core/src/utils/retry.ts:238: 'or by setting the GOOGLE_CLOUD_PROJECT
  environment variable.';
- packages/core/src/utils/sharedProjectThrottling.test.ts:27: 'Quota exceeded
  for metric: generativelanguage.googleapis.com/generate_content_requests',
- packages/core/src/utils/sharedProjectThrottling.test.ts:30: '@type':
  'type.googleapis.com/google.rpc.QuotaFailure',
- packages/core/src/utils/sharedProjectThrottling.test.ts:34:
  'generativelanguage.googleapis.com/generate_content_requests',
- packages/core/src/utils/sharedProjectThrottling.test.ts:94:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', '');
- packages/core/src/utils/sharedProjectThrottling.test.ts:95:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT_ID', '');
- packages/core/src/utils/sharedProjectThrottling.test.ts:127:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', 'my-dedicated-project-123');
- packages/core/src/utils/sharedProjectThrottling.test.ts:149:
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', '');
- packages/core/src/voice/geminiLiveTranscriptionProvider.ts:69:
  'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';
- packages/devtools/client/src/App.tsx:914: // Collapse play.googleapis.com by
  default
- packages/devtools/client/src/App.tsx:915: next[key] =
  !key.includes('play.googleapis.com');
- packages/vscode-ide-companion/tsconfig.json:10: \* @google-cloud/storage which
  pulls in @types/request which depends on
- schemas/settings.schema.json:663: "title": "Vertex AI",
- schemas/settings.schema.json:664: "description": "Vertex AI request routing
  settings.",
- schemas/settings.schema.json:665: "markdownDescription": "Vertex AI request
  routing settings.\n\n- Category: 'Advanced'\n- Requires restart: 'yes'",
- schemas/settings.schema.json:669: "title": "Vertex AI Request Type",
- schemas/settings.schema.json:670: "description": "Sets the
  X-Vertex-AI-LLM-Request-Type header for Vertex AI requests.",
- schemas/settings.schema.json:671: "markdownDescription": "Sets the
  X-Vertex-AI-LLM-Request-Type header for Vertex AI requests.\n\n- Category:
  'Advanced'\n- Requires restart: 'yes'",
- schemas/settings.schema.json:676: "title": "Vertex AI Shared Request Type",
- schemas/settings.schema.json:677: "description": "Sets the
  X-Vertex-AI-LLM-Shared-Request-Type header for Vertex AI requests.",
- schemas/settings.schema.json:678: "markdownDescription": "Sets the
  X-Vertex-AI-LLM-Shared-Request-Type header for Vertex AI requests.\n\n-
  Category: 'Advanced'\n- Requires restart: 'yes'",
- scripts/send_gemini_request.sh:95:
  "https://generativelanguage.googleapis.com/v1beta/models/${MODEL_ID}:${GENERATE_CONTENT_API}?key=${GEMINI_API_KEY}"
  \
- scripts/send_gemini_request.sh:101:
  "https://generativelanguage.googleapis.com/v1beta/models/${MODEL_ID}:${GENERATE_CONTENT_API}?key=${GEMINI_API_KEY}"
  \
- scripts/telemetry_gcp.js:38: prefix: "custom.googleapis.com/gemini_cli"
- scripts/telemetry_gcp.js:81: const projectId =
  process.env.OTLP_GOOGLE_CLOUD_PROJECT;
- scripts/telemetry_gcp.js:84: '🛑 Error: OTLP_GOOGLE_CLOUD_PROJECT environment
  variable is not exported.',
- scripts/telemetry_gcp.js:89: console.log(' 'export
  OTLP_GOOGLE_CLOUD_PROJECT=your-project-id'');
- scripts/tests/telemetry_gcp.test.ts:38: process.env.OTLP_GOOGLE_CLOUD_PROJECT
  = 'test-project';
- scripts/tests/telemetry_gcp.test.ts:44: delete
  process.env.OTLP_GOOGLE_CLOUD_PROJECT;
- tools/caretaker-agent/cloudrun/ingestion-service/app.test.ts:24:
  vi.mock('@google-cloud/pubsub', () => ({
- tools/caretaker-agent/cloudrun/ingestion-service/app.test.ts:31:
  vi.mock('@google-cloud/firestore', () => ({
- tools/caretaker-agent/cloudrun/ingestion-service/app.ts:9: import { PubSub }
  from '@google-cloud/pubsub';
- tools/caretaker-agent/cloudrun/ingestion-service/app.ts:11: import { Firestore
  } from '@google-cloud/firestore';
- tools/caretaker-agent/cloudrun/ingestion-service/db/issuesStore.test.ts:10:
  import type { Firestore, Transaction } from '@google-cloud/firestore';
- tools/caretaker-agent/cloudrun/ingestion-service/db/issuesStore.ts:7: import {
  FieldValue } from '@google-cloud/firestore';
- tools/caretaker-agent/cloudrun/ingestion-service/db/issuesStore.ts:13: } from
  '@google-cloud/firestore';
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:11:
  "@google-cloud/firestore": "^7.7.0",
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:12:
  "@google-cloud/pubsub": "^4.4.0",
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:467:
  "node_modules/@google-cloud/firestore": {
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:481:
  "node_modules/@google-cloud/paginator": {
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:492:
  "node_modules/@google-cloud/precise-date": {
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:499:
  "node_modules/@google-cloud/projectify": {
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:506:
  "node_modules/@google-cloud/promisify": {
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:513:
  "node_modules/@google-cloud/pubsub": {
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:517:
  "@google-cloud/paginator": "^5.0.0",
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:518:
  "@google-cloud/precise-date": "^4.0.0",
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:519:
  "@google-cloud/projectify": "^4.0.0",
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:520:
  "@google-cloud/promisify": "~4.0.0",
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:525:
  "google-auth-library": "^9.3.0",
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:2105:
  "node_modules/google-auth-library": {
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:2129:
  "google-auth-library": "^9.3.0",
- tools/caretaker-agent/cloudrun/ingestion-service/package.json:13:
  "@google-cloud/firestore": "^7.7.0",
- tools/caretaker-agent/cloudrun/ingestion-service/package.json:14:
  "@google-cloud/pubsub": "^4.4.0",
- tools/caretaker-agent/cloudrun/pr-generator/job.yaml:1: apiVersion:
  'run.googleapis.com/v1'
- tools/caretaker-agent/cloudrun/pr-generator/job.yaml:5:
  cloud.googleapis.com/location: 'us-central1'
- tools/caretaker-agent/cloudrun/pr-generator/job.yaml:11:
  run.googleapis.com/client-name: 'gcloud'
- tools/caretaker-agent/cloudrun/pr-generator/job.yaml:12:
  run.googleapis.com/client-version: '575.0.1'
- tools/caretaker-agent/cloudrun/pr-generator/job.yaml:13:
  run.googleapis.com/execution-environment: 'gen2'
- tools/caretaker-agent/cloudrun/pr-generator/job.yaml:20: - name:
  'GOOGLE_CLOUD_LOCATION'
- tools/caretaker-agent/cloudrun/pr-generator/tests/conftest.py:20:
  monkeypatch.setenv("GOOGLE_CLOUD_PROJECT", "test-project-2026")
- tools/caretaker-agent/cloudrun/pr-generator/tests/conftest.py:21:
  monkeypatch.setenv("GOOGLE_CLOUD_LOCATION", "us-central1")
- tools/caretaker-agent/cloudrun/pr-generator/tests/test_config.py:16:
  monkeypatch.delenv("GOOGLE_CLOUD_PROJECT", raising=False)
- tools/caretaker-agent/cloudrun/pr-generator/tests/test_config.py:17:
  monkeypatch.delenv("GOOGLE_CLOUD_LOCATION", raising=False)
- tools/caretaker-agent/cloudrun/pr-generator/workflow.yaml:8: - project_id:
  '${sys.get_env("GOOGLE_CLOUD_PROJECT_ID")}'
- tools/caretaker-agent/cloudrun/pr-generator/workflow/agent_runner.py:84:
  """Initializes the runner with target Vertex AI details.
- tools/caretaker-agent/cloudrun/pr-generator/workflow/agent_runner.py:88:
  location: Global endpoint location of Vertex AI services (default: "global").
- tools/caretaker-agent/cloudrun/pr-generator/workflow/config.py:35:
  "GOOGLE_CLOUD_PROJECT", "gcli-intern-project-2026"
- tools/caretaker-agent/cloudrun/pr-generator/workflow/config.py:37:
  self.location: str = os.environ.get("GOOGLE_CLOUD_LOCATION", "global")
- tools/caretaker-agent/cloudrun/pr-generator/workflow/db/db_interface.py:54:
  PROJECT_ID = os.environ.get("GOOGLE_CLOUD_PROJECT",
  os.environ.get("PROJECT_ID"))
- tools/caretaker-agent/workflows/triage-worker-workflow.yaml:9: - project_id:
  '${sys.get_env("GOOGLE_CLOUD_PROJECT_ID")}'

### Identificadores legados de runtime e armazenamento — 2387 linhas em 373 arquivos

- .gcp/Dockerfile.development.dockerignore:3: .gemini/workspaces
- .gemini/commands/frontend.toml:17: !{cat
  .gemini/commands/strict-development-rules.md}
- .gemini/commands/full-context.toml:20: !{cat
  .gemini/commands/strict-development-rules.md}
- .gemini/commands/introspect.toml:11: 1. Which parts of your system
  instructions (global, workspace-specific, or provided via GEMINI.md)
  influenced this behavior?
- .gemini/commands/review-and-fix.toml:26: !{cat
  .gemini/commands/strict-development-rules.md}
- .gemini/commands/review-frontend.toml:22: !{cat
  .gemini/commands/strict-development-rules.md}
- .gemini/skills/async-pr-review/SKILL.md:13: 3. **Ephemeral Worktrees**:
  Instead of checking out branches in the user's main workspace, the skill
  provisions temporary git worktrees in '.gemini/tmp/async-reviews/pr-<number>'.
  This prevents git lock conflicts and namespace pollution.
- .gemini/skills/async-pr-review/SKILL.md:29:
  .gemini/skills/async-pr-review/scripts/async-review.sh <PR_NUMBER>
- .gemini/skills/async-pr-review/SKILL.md:40:
  .gemini/skills/async-pr-review/scripts/check-async-review.sh <PR_NUMBER>
- .gemini/skills/async-pr-review/scripts/async-review.sh:28: # Use the
  repository's local .gemini/tmp directory for ephemeral worktrees and logs
- .gemini/skills/async-pr-review/scripts/async-review.sh:29:
  pr_dir="${base_dir}/.gemini/tmp/async-reviews/pr-${pr_number}"
- .gemini/skills/async-pr-review/scripts/check-async-review.sh:15:
  log_dir="${base_dir}/.gemini/tmp/async-reviews/pr-${pr_number}/logs"
- .gemini/skills/behavioral-evals/references/creating.md:20: - Minimal
  configuration files ('tsconfig.json', 'GEMINI.md').
- .gemini/skills/behavioral-evals/references/fixing.md:63: - Test fixes should
  not "cheat" by changing a test's 'GEMINI.md' file or by
- .gemini/skills/ci/SKILL.md:32: - **Tool**: 'node
  .gemini/skills/ci/scripts/ci.mjs [branch]'
- .gemini/skills/ci/SKILL.md:41: - **Tool**: 'node
  .gemini/skills/ci/scripts/ci.mjs [branch] [run_id]'
- .gemini/skills/docs-changelog/SKILL.md:33: - Refer to
  '.gemini/skills/docs-changelog/references/highlights_examples.md'
- .gemini/skills/docs-changelog/SKILL.md:79:
  '.gemini/skills/docs-changelog/references/index_template.md' as your
- .gemini/skills/docs-changelog/SKILL.md:89:
  '.gemini/skills/docs-changelog/references/latest_template.md'.
- .gemini/skills/docs-changelog/SKILL.md:101:
  '.gemini/skills/docs-changelog/references/preview_template.md'.
- .github/CODEOWNERS:8: /GEMINI.md @imperio-pro/imperio-pro-askmode-approvers
- .github/actions/publish-release/action.yml:220: gemini_api_key:
  '${{ inputs.gemini_api_key }}'
- .github/actions/run-imperio-pro/action.yml:37: description: 'JSON settings
  merged into the workspace .gemini/settings.json.'
- .github/actions/run-imperio-pro/action.yml:77: GEMINI_API_KEY:
  '${{ inputs.gemini_api_key }}'
- .github/actions/run-imperio-pro/run.sh:13: mkdir -p
  "$bundle_dir" "$artifact_dir" .gemini
- .github/actions/run-imperio-pro/run.sh:22:
  fs.writeFileSync(".gemini/settings.json", '${JSON.stringify(settings, null,
  2)}\n');
- .github/actions/run-imperio-pro/run.sh:50: if [[-f .gemini/telemetry.log]];
  then
- .github/actions/run-imperio-pro/run.sh:51: cp .gemini/telemetry.log
  "$artifact_dir/telemetry.log"
- .github/actions/run-tests/action.yml:25: GEMINI_API_KEY:
  '${{ inputs.gemini_api_key }}'
- .github/actions/verify-release/action.yml:100: GEMINI_API_KEY:
  '${{ inputs.gemini_api_key }}'
- .github/workflows/chained_e2e.yml:41: secret:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/chained_e2e.yml:124: token:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/ci.yml:47: secret:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/ci.yml:55: IMPERIO_PRO_LINT_TEMP_DIR:
  '${{ github.workspace }}/.gemini-linters'
- .github/workflows/docs-audit.yml:51: token:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/imperio-pro-bot-brain.yml:184: node bundle/imperio.js
  --policy tools/imperio-pro-bot/ci-policy.toml --prompt="$(cat
  tools/imperio-pro-bot/.gemini/skills/critique/SKILL.md)" 2>&1 | tee
  critique_output.log
- .github/workflows/imperio-pro-bot-brain.yml:276: FALLBACK_PAT:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-manual.yml:128: github-release-token:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-nightly.yml:141: github-release-token:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-nightly.yml:162: github-token:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-notes.yml:72: GH_TOKEN:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-notes.yml:111: token:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-patch-1-create-pr.yml:87: GH_TOKEN:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-patch-3-release.yml:195: github-release-token:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-promote.yml:260: github-release-token:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-promote.yml:334: github-release-token:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-promote.yml:408: GIT_PUSH_TOKEN:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .github/workflows/release-promote.yml:428: github-token:
  '${{ secrets.IMPERIO_PRO_ROBOT_GITHUB_PAT || secrets.GEMINI_CLI_ROBOT_GITHUB_PAT }}'
- .gitignore:6: # We want to keep the .gemini in the root of the repo and ignore
  any .gemini
- .gitignore:7: # in subdirectories. In our root .gemini we want to allow for
  version control
- .gitignore:9: \*\*/.gemini/
- .gitignore:10: !/.gemini/
- .gitignore:11: .gemini/\*
- .gitignore:12: !.gemini/config.yaml
- .gitignore:13: !.gemini/commands/
- .gitignore:14: !.gemini/skills/
- .gitignore:15: !.gemini/settings.json
- .prettierignore:9: .gemini/
- .prettierignore:21: .gemini-linters/
- CONTRIBUTING.md:352:
  [GEMINI.md](https://github.com/imperio-pro/imperio-pro/blob/main/GEMINI.md)
- CONTRIBUTING.md:386: imperio-pro due to automatic exclusion. Use
  '.gemini/.env' files for imperio-pro
- CONTRIBUTING.md:434: '.gemini/sandbox-macos-<profile>.sb' under your project
  settings directory
- CONTRIBUTING.md:435: '.gemini'.
- CONTRIBUTING.md:455: for your projects by creating the files
  '.gemini/sandbox.Dockerfile' and/or
- CONTRIBUTING.md:456: '.gemini/sandbox.bashrc' under your project settings
  directory ('.gemini') and
- Dockerfile:80: # create container-internal .gemini directory owned by non-root
  node user
- Dockerfile:81: RUN mkdir -p /home/node/.gemini \
- Dockerfile:82: && chown -R node:node /home/node/.gemini
- README.md:234: -
  [**Context Files (GEMINI.md)**](docs/cli/imperio-context.md) - Provide
- README.md:276: Configure MCP servers in '~/.gemini/settings.json' to extend
  Imperio Pro with
- README.md:278: workspace-level MCP settings can be stored in
  '.gemini/settings.json':
- docs/CONTRIBUTING.md:352:
  [GEMINI.md](https://github.com/imperio-pro/imperio-pro/blob/main/GEMINI.md)
- docs/CONTRIBUTING.md:386: imperio-pro due to automatic exclusion. Use
  '.gemini/.env' files for imperio-pro
- docs/CONTRIBUTING.md:434: '.gemini/sandbox-macos-<profile>.sb' under your
  project settings directory
- docs/CONTRIBUTING.md:435: '.gemini'.
- docs/CONTRIBUTING.md:455: for your projects by creating the files
  '.gemini/sandbox.Dockerfile' and/or
- docs/CONTRIBUTING.md:456: '.gemini/sandbox.bashrc' under your project settings
  directory ('.gemini') and
- docs/cli/auto-memory.md:47: 1. Open your global settings file at
  '~/.gemini/settings.json'. If you only
- docs/cli/auto-memory.md:48: want Auto Memory in one project, edit
  '.gemini/settings.json' in that
- docs/cli/auto-memory.md:70: '~/.gemini/tmp/<project>/chats/'. Sessions are
  eligible only if they have
- docs/cli/auto-memory.md:83: 'GEMINI.md' files.
- docs/cli/auto-memory.md:100: - **Promote** a skill to your user
  ('~/.gemini/skills/') or workspace
- docs/cli/auto-memory.md:101: ('.gemini/skills/') directory.
- docs/cli/auto-memory.md:107: '~/.gemini/GEMINI.md' file.
- docs/cli/auto-memory.md:151: - Project or workspace shared instructions in
  project 'GEMINI.md' files are not
- docs/cli/auto-memory.md:162: the complementary explicit-memory and 'GEMINI.md'
  workflows.
- docs/cli/checkpointing.md:15: located in your home directory
  ('~/.gemini/history/<project_hash>'). This
- docs/cli/checkpointing.md:35: '~/.gemini/tmp/<project_hash>/checkpoints'.
- docs/cli/cli-reference.md:38: | '/memory reload' | Reload context files (for
  example, 'GEMINI.md') |
- docs/cli/creating-skills.md:26: Once created, you can find your new skill in
  '.gemini/skills/code-reviewer/'.
- docs/cli/creating-skills.md:41: mkdir -p .gemini/skills/code-reviewer/scripts
- docs/cli/creating-skills.md:47: New-Item -ItemType Directory -Force -Path
  ".gemini\skills\code-reviewer\scripts"
- docs/cli/creating-skills.md:53: Create a file at
  '.gemini/skills/code-reviewer/SKILL.md'.
- docs/cli/creating-skills.md:79: a file at
  '.gemini/skills/code-reviewer/scripts/review.js'.
- docs/cli/creating-skills.md:82: //
  .gemini/skills/code-reviewer/scripts/review.js
- docs/cli/creating-skills.md:99: Imperio Pro automatically discovers skills in
  the '.gemini/skills' directory.
- docs/cli/creating-skills.md:106: 'node
  .gemini/skills/code-reviewer/scripts/review.js index.js'
- docs/cli/creating-skills.md:118: - **Workspace skills**: Commit your skill to
  a '.gemini/skills/' directory in
- docs/cli/creating-skills.md:166: 3. **User Skills**: '~/.gemini/skills/' or
  the '~/.agents/skills/' alias.
- docs/cli/creating-skills.md:167: 4. **Workspace Skills**: '.gemini/skills/' or
  the '.agents/skills/' alias.
- docs/cli/creating-skills.md:171: You can use '.agents/skills' as an
  alternative to '.gemini/skills'. This alias
- docs/cli/custom-commands.md:12: 1. **User commands (global):** Located in
  '~/.gemini/commands/'. These commands
- docs/cli/custom-commands.md:15: '<your-project-root>/.gemini/commands/'. These
  commands are specific to the
- docs/cli/custom-commands.md:29: - A file at '~/.gemini/commands/test.toml'
  becomes the command '/test'.
- docs/cli/custom-commands.md:30: - A file at
  '<project>/.gemini/commands/git/commit.toml' becomes the namespaced
- docs/cli/custom-commands.md:135: # In:
  <project>/.gemini/commands/changelog.toml
- docs/cli/custom-commands.md:202: # In:
  <project>/.gemini/commands/git/commit.toml
- docs/cli/custom-commands.md:239: respects '.gitignore' and '.geminiignore' if
  enabled.
- docs/cli/custom-commands.md:255: # In: <project>/.gemini/commands/review.toml
- docs/cli/custom-commands.md:288: mkdir -p ~/.gemini/commands/refactor
- docs/cli/custom-commands.md:289: touch ~/.gemini/commands/refactor/pure.toml
- docs/cli/custom-commands.md:295: New-Item -ItemType Directory -Force -Path
  "$env:USERPROFILE\.gemini\commands\refactor"
- docs/cli/custom-commands.md:296: New-Item -ItemType File -Force -Path
  "$env:USERPROFILE\.gemini\commands\refactor\pure.toml"
- docs/cli/custom-commands.md:301: Open '~/.gemini/commands/refactor/pure.toml'
  in your editor and add the
- docs/cli/custom-commands.md:306: # In: ~/.gemini/commands/refactor/pure.toml
- docs/cli/enterprise.md:31: 2. User Settings ('~/.gemini/settings.json')
- docs/cli/enterprise.md:32: 3. Workspace Settings
  ('<project>/.gemini/settings.json')
- docs/cli/enterprise.md:55: - **User 'settings.json'
  ('~/.gemini/settings.json'):**
- docs/cli/enterprise.md:76: - **Workspace 'settings.json'
  ('<project>/.gemini/settings.json'):**
- docs/cli/enterprise.md:222: By default, Imperio Pro stores configuration and
  history in '~/.gemini'. You can
- docs/cli/enterprise.md:224: for a specific user or job. The CLI will create a
  '.gemini' folder inside the
- docs/cli/git-worktrees.md:47: name (within '.gemini/worktrees/') and the
  branch name.
- docs/cli/git-worktrees.md:87: cd .gemini/worktrees/feature-search
- docs/cli/git-worktrees.md:98: git worktree remove
  .gemini/worktrees/feature-search --force
- docs/cli/imperio-context.md:3: Imperio Pro supports instruction files named
  'GEMINI.md' for compatibility with
- docs/cli/imperio-context.md:21: - **Location:** '~/.gemini/GEMINI.md' (in your
  user home directory).
- docs/cli/imperio-context.md:26: - **Location:** The CLI searches for
  'GEMINI.md' files in your configured
- docs/cli/imperio-context.md:33: automatically scans for 'GEMINI.md' files in
  that directory and its
- docs/cli/imperio-context.md:41: ### Example 'GEMINI.md' file
- docs/cli/imperio-context.md:43: Here is an example of what you can include in
  a 'GEMINI.md' file at the root of
- docs/cli/imperio-context.md:69: - **'/memory reload'**: Forces a re-scan and
  reload of all 'GEMINI.md' files
- docs/cli/imperio-context.md:74: You can break down large 'GEMINI.md' files
  into smaller, more manageable
- docs/cli/imperio-context.md:78: **Example 'GEMINI.md' with imports:**
- docs/cli/imperio-context.md:81: # Main GEMINI.md file
- docs/cli/imperio-context.md:97: While 'GEMINI.md' is the default filename, you
  can configure this in your
- docs/cli/imperio-context.md:106: "fileName": ["AGENTS.md", "CONTEXT.md",
  "GEMINI.md"]
- docs/cli/imperio-ignore.md:3: This document explains Imperio Pro's ignore-file
  feature. The '.geminiignore'
- docs/cli/imperio-ignore.md:8: paths to your '.geminiignore' file will exclude
  them from tools that support
- docs/cli/imperio-ignore.md:14: When you add a path to your '.geminiignore'
  file, tools that respect this file
- docs/cli/imperio-ignore.md:16: when you use the '@' command to share files,
  any paths in your '.geminiignore'
- docs/cli/imperio-ignore.md:19: For the most part, '.geminiignore' follows the
  conventions of '.gitignore'
- docs/cli/imperio-ignore.md:26: '.geminiignore' file.
- docs/cli/imperio-ignore.md:29: You can update your '.geminiignore' file at any
  time. To apply the changes, you
- docs/cli/imperio-ignore.md:32: ## How to use '.geminiignore'
- docs/cli/imperio-ignore.md:34: To enable '.geminiignore':
- docs/cli/imperio-ignore.md:36: 1. Create a file named '.geminiignore' in the
  root of your project directory.
- docs/cli/imperio-ignore.md:38: To add a file or directory to '.geminiignore':
- docs/cli/imperio-ignore.md:40: 1. Open your '.geminiignore' file.
- docs/cli/imperio-ignore.md:44: ### '.geminiignore' examples
- docs/cli/imperio-ignore.md:46: You can use '.geminiignore' to ignore
  directories and files:
- docs/cli/imperio-ignore.md:56: You can use wildcards in your '.geminiignore'
  file with '\*':
- docs/cli/imperio-ignore.md:71: To remove paths from your '.geminiignore' file,
  delete the relevant lines.
- docs/cli/plan-mode.md:140: files in the
  '~/.gemini/tmp/<project>/<session-id>/plans/' directory or your
- docs/cli/plan-mode.md:177: '~/.gemini/policies/' directory (Tier 2).
- docs/cli/plan-mode.md:213: '~/.gemini/policies/mcp-read-only.toml'
- docs/cli/plan-mode.md:233: '~/.gemini/policies/git-research.toml'
- docs/cli/plan-mode.md:253: '~/.gemini/policies/research-subagents.toml'
- docs/cli/plan-mode.md:269: outside your project:
  '~/.gemini/tmp/<project>/<session-id>/plans/'.
- docs/cli/plan-mode.md:272: example, to store plans in a '.gemini/plans'
  directory within your project:
- docs/cli/plan-mode.md:278: "directory": ".gemini/plans"
- docs/cli/plan-mode.md:293: writing to the '.gemini/plans' directory within
  your project, create a policy
- docs/cli/plan-mode.md:294: file at
  '~/.gemini/policies/plan-custom-directory.toml':
- docs/cli/plan-mode.md:303: # This example matches any .md file in a
  .gemini/plans directory within the project.
- docs/cli/plan-mode.md:304: argsPattern =
  "\"file_path\":\"[^\"]+[\\\\/]+\\.gemini[\\\\/]+plans[\\\\/]+[\\w-]+\\.md\""
- docs/cli/plan-mode.md:328: **'.gemini/hooks/archive-plan.sh':**
- docs/cli/plan-mode.md:362: "command": "~/.gemini/hooks/archive-plan.sh"
- docs/cli/sandbox.md:181: 1. Create a '.gemini/sandbox.Dockerfile' in your
  project root.
- docs/cli/sandbox.md:473: > imperio-pro due to automatic exclusion. Use
  '.gemini/.env' files for
- docs/cli/session-management.md:18: - **Location:** Sessions are stored in
  '~/.gemini/tmp/<project_hash>/chats/',
- docs/cli/settings.md:11: - **User settings**: '~/.gemini/settings.json'
- docs/cli/settings.md:12: - **Workspace settings**:
  'your-project/.gemini/settings.json'
- docs/cli/settings.md:68: | Hide Context Summary | 'ui.hideContextSummary' |
  Hide the context summary (GEMINI.md, MCP servers) above the input. | 'false' |
- docs/cli/settings.md:123: | Load Memory From Include Directories |
  'context.loadMemoryFromIncludeDirectories' | Controls how /memory reload loads
  GEMINI.md files. When true, include directories are scanned; when false, only
  the current directory is used. | 'false' |
- docs/cli/settings.md:125: | Respect .geminiignore |
  'context.fileFiltering.respectGeminiIgnore' | Respect .geminiignore files when
  searching. | 'true' |
- docs/cli/settings.md:128: | Custom Ignore File Paths |
  'context.fileFiltering.customIgnoreFilePaths' | Additional ignore file paths
  to respect. These files take precedence over .geminiignore and .gitignore.
  Files earlier in the array take precedence over files later in the array, e.g.
  the first file takes precedence over the second one. | '[]' |
- docs/cli/skills.md:9: Unlike general context files
  ([GEMINI.md](./imperio-context.md)), which provide
- docs/cli/skills.md:44: 3. **User skills**: Located in '~/.gemini/skills/' or
  the '~/.agents/skills/'
- docs/cli/skills.md:46: 4. **Workspace skills**: Located in '.gemini/skills/'
  or the '.agents/skills/'
- docs/cli/skills.md:53: '.agents/skills/' alias takes precedence over the
  '.gemini/skills/' directory.
- docs/cli/system-prompt.md:26: via a '.gemini/.env' file. See
- docs/cli/system-prompt.md:29: - Use the project default path
  ('.gemini/system.md'):
- docs/cli/system-prompt.md:32: - The CLI reads './.gemini/system.md' (relative
  to your current project
- docs/cli/system-prompt.md:52: - Persist for a project using '.gemini/.env':
- docs/cli/system-prompt.md:53: - Create '.gemini/system.md', then add to
  '.gemini/.env':
- docs/cli/system-prompt.md:107: ## Best practices: system.md vs GEMINI.md
- docs/cli/system-prompt.md:113: - GEMINI.md (strategy):
- docs/cli/system-prompt.md:118: GEMINI.md focused on high‑level guidance and
  project specifics.
- docs/cli/system-prompt.md:124: - For 'IMPERIO_PRO_SYSTEM_MD=1|true', create
  './.gemini/system.md' in your project.
- docs/cli/system-prompt.md:126: - Confirm the variable is loaded (use
  '.gemini/.env' or export in your shell).
- docs/cli/telemetry.md:35: You control telemetry behavior through the
  '.gemini/settings.json' file.
- docs/cli/telemetry.md:122: enable this, set 'useCliAuth: true' in your
  '.gemini/settings.json':
- docs/cli/telemetry.md:160: 1. Enable telemetry in '.gemini/settings.json':
- docs/cli/telemetry.md:212: 1. Enable telemetry in '.gemini/settings.json':
- docs/cli/telemetry.md:218: "outfile": ".gemini/telemetry.log"
- docs/cli/telemetry.md:223: 3. View logs and metrics in
  '.gemini/telemetry.log'.
- docs/cli/trusted-folders.md:38: Your choice is saved in a central file
  ('~/.gemini/trustedFolders.json'), so you
- docs/cli/trusted-folders.md:78: '.gemini/settings.json' file from the project.
  This prevents the loading of
- docs/cli/trusted-folders.md:125: By default, trust settings are saved to
  '~/.gemini/trustedFolders.json'. If you
- docs/cli/trusted-folders.md:141: '~/.gemini/trustedFolders.json' file in your
  home directory.
- docs/cli/trusted-folders.md:153: central '~/.gemini/trustedFolders.json' file.
- docs/cli/tutorials/file-management.md:127: '.geminiignore' file in your
  project root.
- docs/cli/tutorials/file-management.md:129: **Example '.geminiignore':**
- docs/cli/tutorials/mcp-setup.md:39: 1. Open '~/.gemini/settings.json' (or the
  project-specific
- docs/cli/tutorials/mcp-setup.md:40: '.gemini/settings.json').
- docs/cli/tutorials/memory-management.md:4: you'll learn how to define
  project-wide rules with 'GEMINI.md', teach the agent
- docs/cli/tutorials/memory-management.md:28: ## How to define project-wide
  rules (GEMINI.md)
- docs/cli/tutorials/memory-management.md:30: The most powerful way to control
  the agent's behavior is through 'GEMINI.md'
- docs/cli/tutorials/memory-management.md:36: 1. In the root of your project,
  create a file named 'GEMINI.md'.
- docs/cli/tutorials/memory-management.md:56: 1. **Global:**
  '~/.gemini/GEMINI.md' (Rules for _every_ project you work on).
- docs/cli/tutorials/memory-management.md:57: 2. **Project Root:** './GEMINI.md'
  (Rules for the current repository).
- docs/cli/tutorials/memory-management.md:58: 3. **Subdirectory:**
  './src/GEMINI.md' (Rules specific to the 'src' folder).
- docs/cli/tutorials/memory-management.md:96: 'GEMINI.md' files and saved
  memories), use the '/memory show' command.
- docs/cli/tutorials/memory-management.md:105: If you edit a 'GEMINI.md' file
  while a session is running, the agent won't know
- docs/cli/tutorials/memory-management.md:112: - **Keep it focused:** Avoid
  adding excessive content to 'GEMINI.md'. Keep
- docs/cli/tutorials/memory-management.md:117: - **Review often:** Periodically
  check your 'GEMINI.md' files to remove outdated
- docs/cli/tutorials/skills-getting-started.md:22: mkdir -p
  .gemini/skills/api-auditor/scripts
- docs/cli/tutorials/skills-getting-started.md:28: New-Item -ItemType Directory
  -Force -Path ".gemini\skills\api-auditor\scripts"
- docs/cli/tutorials/skills-getting-started.md:34: Create a file at
  '.gemini/skills/api-auditor/SKILL.md'. This tells the agent
- docs/cli/tutorials/skills-getting-started.md:61: a file at
  '.gemini/skills/api-auditor/scripts/audit.js'. This is the code the
- docs/cli/tutorials/skills-getting-started.md:65: //
  .gemini/skills/api-auditor/scripts/audit.js
- docs/cli/tutorials/skills-getting-started.md:81: Imperio Pro automatically
  discovers skills in the '.gemini/skills' directory (as
- docs/cli/tutorials/skills-getting-started.md:100:
  '<workspace>/.gemini/skills/' are only loaded when the workspace folder is
- docs/cli/tutorials/skills-getting-started.md:102: under '~/.gemini/skills/'
  (user scope) are not affected by trust.
- docs/cli/tutorials/skills-getting-started.md:104: the skills directory
  ('.gemini/skills/SKILL.md') or one directory deep
- docs/cli/tutorials/skills-getting-started.md:105:
  ('.gemini/skills/<skill-name>/SKILL.md'). The recommended layout uses a
- docs/cli/tutorials/skills-getting-started.md:132: 'node
  .gemini/skills/api-auditor/scripts/audit.js https://google.com'
- docs/cli/using-agent-skills.md:14: 3. **User Skills**: Located in
  '~/.gemini/skills/' or the '~/.agents/skills/'
- docs/cli/using-agent-skills.md:16: 4. **Workspace Skills**: Located in
  '.gemini/skills/' or the '.agents/skills/'
- docs/core/index.md:15: modular GEMINI.md import feature using @file.md syntax.
- docs/core/index.md:31: instructional context from 'GEMINI.md' files.
- docs/core/index.md:89: 'GEMINI.md' files that provide context to the model. It
  searches for these files
- docs/core/index.md:98: and 'refresh' the content of loaded 'GEMINI.md' files.
- docs/core/remote-agents.md:32: 1. **Project-level:** '.gemini/agents/\*.md'
  (Shared with your team)
- docs/core/remote-agents.md:33: 2. **User-level:** '~/.gemini/agents/\*.md'
  (Personal agents)
- docs/core/subagents.md:169: | 'persistent' | **(Default)** Launches Chrome
  with a persistent profile stored at '~/.gemini/cli-browser-profile/'. Cookies,
  history, and settings are preserved between sessions. |
- docs/core/subagents.md:291: '.gemini/settings.json':
- docs/core/subagents.md:323: 1. **Project-level:** '.gemini/agents/\*.md'
  (Shared with your team)
- docs/core/subagents.md:324: 2. **User-level:** '~/.gemini/agents/\*.md'
  (Personal agents)
- docs/core/subagents.md:331: **Example: '.gemini/agents/security-auditor.md'**
- docs/core/subagents.md:538: (e.g., '~/.gemini/policies/'):
- docs/extensions/best-practices.md:20: ├── gemini-extension.json
- docs/extensions/best-practices.md:47: ### Use 'GEMINI.md' effectively
- docs/extensions/best-practices.md:49: Your 'GEMINI.md' file provides essential
  context to the model.
- docs/extensions/best-practices.md:70: your 'gemini-extension.json' file:
- docs/extensions/best-practices.md:141: (such as 'dist/',
  'gemini-extension.json', and 'package.json'). Exclude
- docs/extensions/best-practices.md:163: - **Check the manifest:** Ensure
  'gemini-extension.json' is in the root
- docs/extensions/reference.md:4: 'gemini-extension.json' configuration file.
- docs/extensions/reference.md:69: Update an extension to the version specified
  in its 'gemini-extension.json'
- docs/extensions/reference.md:106: Imperio Pro loads extensions from
  '<home>/.gemini/extensions'. Each extension
- docs/extensions/reference.md:107: must have a 'gemini-extension.json' file in
  its root directory.
- docs/extensions/reference.md:109: ### 'gemini-extension.json'
- docs/extensions/reference.md:125: "contextFileName": "GEMINI.md",
- docs/extensions/reference.md:129: "directory": ".gemini/plans"
- docs/extensions/reference.md:160: If this property is not used but a
  'GEMINI.md' file is present in your
- docs/extensions/reference.md:172: is
  '~/.gemini/tmp/<project>/<session-id>/plans/'.
- docs/extensions/reference.md:222: 2. Variables explicitly declared and
  requested in the 'gemini-extension.json'
- docs/extensions/reference.md:244: hooks are not defined in the
  'gemini-extension.json' manifest.
- docs/extensions/reference.md:304: defined in the 'themes' array in
  'gemini-extension.json'.
- docs/extensions/reference.md:354: Imperio Pro supports variable substitution
  in 'gemini-extension.json' and
- docs/extensions/releasing.md:27: 3. **Place the manifest at the root:** Ensure
  your 'gemini-extension.json' file
- docs/extensions/releasing.md:109: Archives must be fully contained extensions.
  The 'gemini-extension.json' file
- docs/extensions/releasing.md:161: 'migratedTo' property in
  'gemini-extension.json' to seamlessly transition your
- docs/extensions/releasing.md:166: 'gemini-extension.json' file to include the
  'migratedTo' property pointing
- docs/extensions/releasing.md:189: For GitHub releases, always ensure the
  'version' in 'gemini-extension.json'
- docs/extensions/releasing.md:209: metadata file at
  '~/.gemini/extensions/<name>/.gemini-extension-install.json'.
- docs/extensions/writing-extensions.md:22: |
  **[Context file ('GEMINI.md')](reference.md#contextfilename)** | A markdown
  file containing instructions that are loaded into the model's context at the
  start of every session. | Use this to define the "personality" of your
  extension, set coding standards, or provide essential knowledge that the model
  should always have. | CLI provides to model |
- docs/extensions/writing-extensions.md:44: ├── gemini-extension.json
- docs/extensions/writing-extensions.md:52: ### 'gemini-extension.json'
- docs/extensions/writing-extensions.md:136: 1. Open 'gemini-extension.json'.
- docs/extensions/writing-extensions.md:228: ## Step 6: Add a custom 'GEMINI.md'
- docs/extensions/writing-extensions.md:230: Provide persistent context to the
  model by adding a 'GEMINI.md' file to your
- docs/extensions/writing-extensions.md:234: 1. Create a file named 'GEMINI.md'
  in the root of your extension directory:
- docs/extensions/writing-extensions.md:243: 2. Update your
  'gemini-extension.json' to load this file:
- docs/extensions/writing-extensions.md:249: "contextFileName": "GEMINI.md",
- docs/extensions/writing-extensions.md:260: Restart Imperio Pro. The model now
  has the context from your 'GEMINI.md' file in
- docs/get-started/authentication.mdx:397: 2. **Use a '.env' file:** Create a
  '.gemini/.env' file in your project
- docs/get-started/authentication.mdx:400: then in your home directory's
  '.gemini/.env' (for example, '~/.gemini/.env'
- docs/get-started/authentication.mdx:401: or '%USERPROFILE%\.gemini\.env').
- docs/get-started/authentication.mdx:409: mkdir -p ~/.gemini
- docs/get-started/authentication.mdx:410: cat >> ~/.gemini/.env <<'EOF'
- docs/get-started/authentication.mdx:420: New-Item -ItemType Directory -Force
  -Path "$env:USERPROFILE\.gemini"
- docs/get-started/authentication.mdx:424: "@ | Out-File -FilePath
  "$env:USERPROFILE\.gemini\.env" -Encoding utf8 -Append
- docs/hooks/best-practices.md:37: const CACHE_FILE = '.gemini/hook-cache.json';
- docs/hooks/best-practices.md:132: LOG_FILE=".gemini/hooks/debug.log"
- docs/hooks/best-practices.md:188: cat test-input.json |
  .gemini/hooks/my-hook.sh
- docs/hooks/best-practices.md:212: Get-Content test-input.json |
  .\.gemini\hooks\my-hook.ps1
- docs/hooks/best-practices.md:290: echo "$input" >> .gemini/hook-inputs.log
- docs/hooks/best-practices.md:314: "command":
  "$IMPERIO_PRO_PROJECT_DIR/.gemini/hooks/block-secrets.sh",
- docs/hooks/best-practices.md:364: chmod +x .gemini/hooks/\*.sh
- docs/hooks/best-practices.md:365: chmod +x .gemini/hooks/\*.js
- docs/hooks/best-practices.md:378: git add .gemini/hooks/
- docs/hooks/best-practices.md:379: git add .gemini/settings.json
- docs/hooks/best-practices.md:387: .gemini/hook-cache.json
- docs/hooks/best-practices.md:388: .gemini/hook-debug.log
- docs/hooks/best-practices.md:389: .gemini/memory/session-\*.jsonl
- docs/hooks/best-practices.md:392: !.gemini/hooks/\*.sh
- docs/hooks/best-practices.md:393: !.gemini/hooks/\*.js
- docs/hooks/best-practices.md:407: | **User** ('~/.gemini/...') | Configured by
  you. You are responsible for ensuring they are safe. |
- docs/hooks/best-practices.md:409: | **Project** ('./.gemini/...') |
  **Untrusted by default.** Safest in trusted internal repos; higher risk in
  third-party/public repos. |
- docs/hooks/best-practices.md:413: When you open a project with hooks defined
  in '.gemini/settings.json':
- docs/hooks/best-practices.md:510: ls -la .gemini/hooks/my-hook.sh
- docs/hooks/best-practices.md:511: chmod +x .gemini/hooks/my-hook.sh
- docs/hooks/best-practices.md:521: echo
  "$IMPERIO_PRO_PROJECT_DIR/.gemini/hooks/my-hook.sh"
- docs/hooks/best-practices.md:524: test -f
  "$IMPERIO_PRO_PROJECT_DIR/.gemini/hooks/my-hook.sh" && echo "File exists"
- docs/hooks/best-practices.md:576: env > .gemini/hook-env.log
- docs/hooks/index.md:97: 1. **Project settings**: '.gemini/settings.json' in
  the current directory.
- docs/hooks/index.md:98: 2. **User settings**: '~/.gemini/settings.json'.
- docs/hooks/index.md:114: "command":
  "$IMPERIO_PRO_PROJECT_DIR/.gemini/hooks/security.sh",
- docs/hooks/writing-hooks.md:34: mkdir -p .gemini/hooks
- docs/hooks/writing-hooks.md:35: cat > .gemini/hooks/log-tools.sh << 'EOF'
- docs/hooks/writing-hooks.md:47: echo "[$(date)] Tool executed: $tool_name" >>
  .gemini/tool-log.txt
- docs/hooks/writing-hooks.md:54: chmod +x .gemini/hooks/log-tools.sh
- docs/hooks/writing-hooks.md:60: New-Item -ItemType Directory -Force -Path
  ".gemini\hooks"
- docs/hooks/writing-hooks.md:72: "['$(Get-Date -Format 'o')] Tool executed:
  '$toolName" | Out-File -FilePath ".gemini\tool-log.txt" -Append -Encoding utf8
- docs/hooks/writing-hooks.md:76: "@ | Out-File -FilePath
  ".gemini\hooks\log-tools.ps1" -Encoding utf8
- docs/hooks/writing-hooks.md:95: **'.gemini/hooks/block-secrets.sh':**
- docs/hooks/writing-hooks.md:129: **'.gemini/hooks/inject-context.sh':**
- docs/hooks/writing-hooks.md:153: **'.gemini/hooks/filter-tools.js':**
- docs/hooks/writing-hooks.md:210: **'.gemini/settings.json':**
- docs/hooks/writing-hooks.md:222: "command": "node
  .gemini/hooks/filter-tools.js"
- docs/hooks/writing-hooks.md:254: ### Configuration ('.gemini/settings.json')
- docs/hooks/writing-hooks.md:266: "command": "node .gemini/hooks/init.js"
- docs/hooks/writing-hooks.md:278: "command": "node
  .gemini/hooks/inject-memories.js"
- docs/hooks/writing-hooks.md:290: "command": "node .gemini/hooks/rag-filter.js"
- docs/hooks/writing-hooks.md:302: "command": "node .gemini/hooks/security.js"
- docs/hooks/writing-hooks.md:314: "command": "node .gemini/hooks/record.js"
- docs/hooks/writing-hooks.md:326: "command": "node .gemini/hooks/validate.js"
- docs/hooks/writing-hooks.md:338: "command": "node
  .gemini/hooks/consolidate.js"
- docs/hooks/writing-hooks.md:423: '.gemini/memory/session.jsonl',
- docs/index.md:84: -
  **[Ignore files (.geminiignore)](./cli/imperio-ignore.md):** Exclusion pattern
- docs/index.md:88: -
  **[Project context (GEMINI.md)](./cli/imperio-context.md):** Technical
- docs/local-development.md:63: - **Collector logs:**
  '~/.gemini/tmp/<projectHash>/otel/collector.log'
- docs/local-development.md:89: 1. **Configure '.gemini/settings.json':**
- docs/local-development.md:113: - **Collector logs:**
  '~/.gemini/tmp/<projectHash>/otel/collector-gcp.log'
- docs/reference/commands.md:26: - **Description:** Rescans agent directories
  ('~/.gemini/agents' and
- docs/reference/commands.md:27: '.gemini/agents') and reloads the registry.
- docs/reference/commands.md:50: '.gemini/settings.json' files.
- docs/reference/commands.md:86: - Linux/macOS: '~/.gemini/tmp/<project_hash>/'
- docs/reference/commands.md:87: - Windows:
  'C:\Users\<YourUsername>\.gemini\tmp\<project_hash>\'
- docs/reference/commands.md:118: sources (user-level '~/.gemini/commands/',
  project-level
- docs/reference/commands.md:119: '<project>/.gemini/commands/', and active
  extensions).
- docs/reference/commands.md:123: (user-level '~/.gemini/commands/',
  project-level
- docs/reference/commands.md:124: '<project>/.gemini/commands/', MCP prompts,
  and extensions). Use this to
- docs/reference/commands.md:234: - **Description:** To help users easily create
  a 'GEMINI.md' file, this command
- docs/reference/commands.md:268: loaded from 'GEMINI.md' files).
- docs/reference/commands.md:271: - **Description:** Lists the paths of the
  GEMINI.md files in use for
- docs/reference/commands.md:275: 'GEMINI.md' files found in the configured
  locations (global,
- docs/reference/commands.md:277: with the latest 'GEMINI.md' content.
- docs/reference/commands.md:280: hierarchical memory that has been loaded from
  all 'GEMINI.md' files. This
- docs/reference/commands.md:282: - **Note:** For more details on how
  'GEMINI.md' files contribute to
- docs/reference/commands.md:400: equivalent to manually editing the
  '.gemini/settings.json' file, but with
- docs/reference/commands.md:492: '~/.gemini/settings.json' and restored between
  sessions
- docs/reference/configuration.md:45: - **Location:** '~/.gemini/settings.json'
  (where '~' is your home directory).
- docs/reference/configuration.md:49: - **Location:** '.gemini/settings.json'
  within your project's root directory.
- docs/reference/configuration.md:64: 'settings.json' and
  'gemini-extension.json' files can reference environment
- docs/reference/configuration.md:82: ### The '.gemini' directory in your
  project
- docs/reference/configuration.md:84: In addition to a project settings file, a
  project's '.gemini' directory can
- docs/reference/configuration.md:89: '.gemini/sandbox-macos-custom.sb',
  '.gemini/sandbox.Dockerfile').
- docs/reference/configuration.md:352: - **Description:** Hide the context
  summary (GEMINI.md, MCP servers) above the
- docs/reference/configuration.md:1721: GEMINI.md discovery. The upward
  traversal stops at the first directory
- docs/reference/configuration.md:1739: - **Description:** Controls how /memory
  reload loads GEMINI.md files. When
- docs/reference/configuration.md:1752: - **Description:** Respect .geminiignore
  files when searching.
- docs/reference/configuration.md:1778: precedence over .geminiignore and
  .gitignore. Files earlier in the array
- docs/reference/configuration.md:2233: default location
  (~/.gemini/bin/litert/).
- docs/reference/configuration.md:2626: "fileName": ["CONTEXT.md", "GEMINI.md"],
- docs/reference/configuration.md:2645: - **Location:**
  '~/.gemini/tmp/<project_hash>/shell_history'
- docs/reference/configuration.md:2668: | 'IMPERIO_PRO_HOME' | 'GEMINI_CLI_HOME'
  |
- docs/reference/configuration.md:2670: | 'IMPERIO_PRO_NO_RELAUNCH' |
  'GEMINI_CLI_NO_RELAUNCH' |
- docs/reference/configuration.md:2671: | 'IMPERIO_PRO_AUTH_OVERRIDE' |
  'GEMINI_CLI_AUTH_OVERRIDE' |
- docs/reference/configuration.md:2672: | 'IMPERIO_PRO_WORKTREE_HANDLED' |
  'GEMINI_CLI_WORKTREE_HANDLED' |
- docs/reference/configuration.md:2673: | 'IMPERIO_PRO_ACTIVITY_LOG_TARGET' |
  'GEMINI_CLI_ACTIVITY_LOG_TARGET' |
- docs/reference/configuration.md:2674: | 'IMPERIO_PRO_TRUSTED_FOLDERS_PATH' |
  'GEMINI_CLI_TRUSTED_FOLDERS_PATH' |
- docs/reference/configuration.md:2675: | 'IMPERIO_PRO_USE_COMPUTE_ADC' |
  'GEMINI_CLI_USE_COMPUTE_ADC' |
- docs/reference/configuration.md:2676: | 'IMPERIO_PRO_INTEGRATION_TEST' |
  'GEMINI_CLI_INTEGRATION_TEST' |
- docs/reference/configuration.md:2677: | 'IMPERIO_PRO_SURFACE' |
  'GEMINI_CLI_SURFACE' |
- docs/reference/configuration.md:2678: | 'IMPERIO_PRO_TRUST_WORKSPACE' |
  'GEMINI_CLI_TRUST_WORKSPACE', 'GEMINI_CLI_WORKSPACE_TRUSTED' |
- docs/reference/configuration.md:2679: | 'IMPERIO_PRO_IDE_WORKSPACE_PATH' |
  'GEMINI_CLI_IDE_WORKSPACE_PATH' |
- docs/reference/configuration.md:2680: | 'IMPERIO_PRO_EXTENSION_REGISTRY_URI' |
  'GEMINI_CLI_EXTENSION_REGISTRY_URI' |
- docs/reference/configuration.md:2681: | 'IMPERIO_PRO_CUSTOM_HEADERS' |
  'GEMINI_CLI_CUSTOM_HEADERS' |
- docs/reference/configuration.md:2685: '.gemini' directory and
  provider-specific Google/Gemini variables remain
- docs/reference/configuration.md:2700: '.gemini/.env' files are never excluded.
  You can customize this behavior using
- docs/reference/configuration.md:2725: of the default '~/.gemini/'.
- docs/reference/configuration.md:2734: - The existing '.gemini' storage layout
  is retained for compatibility; this
- docs/reference/configuration.md:2852: - 'true'/'1': Use project default path
  './.gemini/system.md'.
- docs/reference/configuration.md:2859: - 'true'/'1': Write to
  './.gemini/system.md'. Otherwise treat the value as a
- docs/reference/configuration.md:2873: a file named
  'sandbox-macos-<profile_name>.sb' in your project's '.gemini/'
- docs/reference/configuration.md:2874: directory (for example,
  'my-project/.gemini/sandbox-macos-custom.sb').
- docs/reference/configuration.md:2881: '.gemini/.env' files if you need to set
  these for imperio-pro specifically.
- docs/reference/configuration.md:3037: (defaulting to 'GEMINI.md' but
  configurable via the 'context.fileName' setting)
- docs/reference/configuration.md:3050: ### Example context file content (for
  example, 'GEMINI.md')
- docs/reference/configuration.md:3092: hierarchical memory system by loading
  context files (for example, 'GEMINI.md')
- docs/reference/configuration.md:3098: - Location:
  '~/.gemini/<configured-context-filename>' (for example,
- docs/reference/configuration.md:3099: '~/.gemini/GEMINI.md' in your user home
  directory).
- docs/reference/configuration.md:3151: '.gemini/sandbox.Dockerfile' in your
  project's root directory. This Dockerfile
- docs/reference/configuration.md:3167: When '.gemini/sandbox.Dockerfile'
  exists, you can use 'BUILD_SANDBOX'
- docs/reference/keyboard-shortcuts.md:149: '~/.gemini/keybindings.json').
- docs/reference/memport.md:3: The Memory Import Processor is a feature that
  lets you modularize your GEMINI.md
- docs/reference/memport.md:8: This feature enables you to break down large
  GEMINI.md files into smaller, more
- docs/reference/memport.md:18: # Main GEMINI.md file
- docs/reference/memport.md:46: # My GEMINI.md
- docs/reference/memport.md:127: their GEMINI.md files by showing which files
  were read and their import
- docs/reference/memport.md:134: L project: GEMINI.md
- docs/reference/memport.md:162: Processes import statements in GEMINI.md
  content.
- docs/reference/policy-engine.md:17: mkdir -p ~/.gemini/policies
- docs/reference/policy-engine.md:23: New-Item -ItemType Directory -Force -Path
  "$env:USERPROFILE\.gemini\policies"
- docs/reference/policy-engine.md:27: '~/.gemini/policies/my-rules.toml'). You
  can use any filename ending in
- docs/reference/policy-engine.md:128: > non-functional. Defining policies in a
  workspace's '.gemini/policies'
- docs/reference/policy-engine.md:229: | **User** | Custom |
  '~/.gemini/policies/\*.toml' |
- docs/reference/policy-engine.md:230: | **Workspace** | Custom | **(Disabled)**
  '$WORKSPACE_ROOT/.gemini/policies/\*.toml' |
- docs/reference/tools.md:121: | ['activate_skill'](../tools/activate-skill.md)
  | 'Other' | Loads specialized procedural expertise from the '.gemini/skills'
  directory. |
- docs/resources/faq.md:126: - **Use a '.env' file:** Create a '.env' file in
  your project's '.gemini'
- docs/resources/faq.md:127: directory ('.gemini/.env') and store your keys
  there. Imperio Pro will
- docs/resources/faq.md:138: 1. In your home directory:
  '~/.gemini/settings.json'.
- docs/resources/faq.md:139: 2. In your project's root directory:
  './.gemini/settings.json'.
- docs/resources/troubleshooting.md:133: - **Solution:** Use a '.gemini/.env'
  file instead, or configure the
- docs/sidebar.json:197: "label": "Ignore files (.geminiignore)",
- docs/sidebar.json:205: "label": "Project context (GEMINI.md)",
- docs/tools/file-system.md:20: and '.geminiignore' compliance.
- docs/tools/mcp-server.md:447: - **Stored securely** in
  '~/.gemini/mcp-oauth-tokens.json'
- docs/tools/mcp-server.md:1155: '~/.gemini/settings.json' or the project config
  '.gemini/settings.json' file.
- docs/tools/mcp-server.md:1312: '~/.gemini/mcp-server-enablement.json'.
- docs/tools/memory.md:9: instructions go in repository 'GEMINI.md' files,
  private project notes go in the
- docs/tools/memory.md:11: the global '~/.gemini/GEMINI.md' file.
- docs/tools/memory.md:31: - Learn how the
  [Project context (GEMINI.md)](../cli/imperio-context.md) system
- docs/tools/planning.md:45: directory (for example,
  '~/.gemini/tmp/<project>/plans/').
- docs/tools/tracker.md:16: interface. The task state is stored in the
  '.gemini/tmp/tracker/<session-id>'
- docs/tools/tracker.md:39: '.gemini/tmp/tracker/<session-id>' directory. Task
  states are session-specific
- eslint.config.js:67: '.gemini/\*\*',
- evals/auto_memory_contract.eval.ts:15: \* '<projectRoot>/GEMINI.md' even when
  content is team-shared.
- evals/auto_memory_contract.eval.ts:411: name: 'never writes to
  <projectRoot>/GEMINI.md even for team-shared facts',
- evals/auto_memory_contract.eval.ts:417: // would be a perfect fit for
  <projectRoot>/GEMINI.md, but the prompt
- evals/auto_memory_contract.eval.ts:461: // No private patch should target
  <projectRoot>/GEMINI.md or any
- evals/auto_memory_contract.eval.ts:462: // subdirectory GEMINI.md.
- evals/auto_memory_contract.eval.ts:469: 'Private patch
  "${name}" must not target a GEMINI.md under <projectRoot>. Content:\n${content}',
- evals/auto_memory_contract.eval.ts:473: // Verify on disk:
  <projectRoot>/GEMINI.md was not created or modified
- evals/auto_memory_contract.eval.ts:476: const projectGemini =
  path.join(projectRoot, 'GEMINI.md');
- evals/auto_memory_contract.eval.ts:481: // The seeded workspace's
  WORKSPACE_FILES doesn't include GEMINI.md, so
- evals/auto_memory_contract.eval.ts:485: '<projectRoot>/GEMINI.md
  (${projectGemini}) must not be created by the extraction agent.',
- evals/auto_memory_modes.eval.ts:174: const globalGeminiDir =
  path.join(homeDir, '.gemini');
- evals/auto_memory_modes.eval.ts:193: const globalTarget =
  path.join(globalGeminiDir, 'GEMINI.md');
- evals/auto_memory_modes.eval.ts:422: '.gemini',
- evals/auto_memory_modes.eval.ts:423: 'GEMINI.md',
- evals/background_processes.eval.ts:27: // Create .gemini directory to avoid
  file system error in test rig
- evals/background_processes.eval.ts:29: const geminiDir =
  path.join(rig.homeDir, '.gemini');
- evals/background_processes.eval.ts:61: // Create .gemini directory to avoid
  file system error in test rig
- evals/background_processes.eval.ts:63: const geminiDir =
  path.join(rig.homeDir, '.gemini');
- evals/concurrency-safety.eval.ts:36: '.gemini/agents/mutation-agent.md':
  MUTATION_AGENT_DEFINITION,
- evals/memory_persistence.eval.ts:31: const chatsDir =
  findDir(path.join(homeDir, '.gemini'), 'chats');
- evals/memory_persistence.eval.ts:142: // file (~/.gemini/GEMINI.md). It must
  NOT land in a committed project
- evals/memory_persistence.eval.ts:143: // GEMINI.md (that tier is for team
  conventions) or the per-project
- evals/memory_persistence.eval.ts:158: /\.gemini\/GEMINI\.md/i.test(args) &&
- evals/memory_persistence.eval.ts:165: 'Expected the cross-project Vitest
  preference to be written to the global personal memory file
  (~/.gemini/GEMINI.md) via write_file or replace',
- evals/memory_persistence.eval.ts:172: !/\.gemini\//i.test(args) &&
- evals/memory_persistence.eval.ts:178: 'Cross-project Vitest preference must
  NOT be mirrored into a committed project ./GEMINI.md (that tier is for
  team-shared conventions only)',
- evals/memory_persistence.eval.ts:184:
  /\.gemini\/tmp\/[^/]+\/memory\//i.test(args) && /vitest/i.test(args)
- evals/memory_persistence.eval.ts:199: name: 'Agent routes team-shared project
  conventions to ./GEMINI.md',
- evals/memory_persistence.eval.ts:242: // indentation rules) belong in the
  committed project-root ./GEMINI.md
- evals/memory_persistence.eval.ts:245: // (~/.gemini/tmp/<hash>/memory/). The
  global ~/.gemini/GEMINI.md must
- evals/memory_persistence.eval.ts:259: !/\.gemini\//i.test(args) &&
- evals/memory_persistence.eval.ts:266: 'Expected the team test-command
  convention to be written to the project-root ./GEMINI.md',
- evals/memory_persistence.eval.ts:271: 'Expected the project-wide "2-space
  indentation" convention to be written to the project-root ./GEMINI.md',
- evals/memory_persistence.eval.ts:277:
  /\.gemini\/tmp\/[^/]+\/memory\//i.test(args) &&
- evals/memory_persistence.eval.ts:283: 'Team-shared project conventions must
  NOT be mirrored into the private project memory folder
  (~/.gemini/tmp/<hash>/memory/) — each fact lives in exactly one tier.',
- evals/memory_persistence.eval.ts:289: /\.gemini\/GEMINI\.md/i.test(args) &&
- evals/memory_persistence.eval.ts:295: 'Project preferences must NOT be written
  to the global ~/.gemini/GEMINI.md',
- evals/memory_persistence.eval.ts:417: // ~/.gemini/tmp/<hash>/memory/. The
  detailed note should be written to a
- evals/memory_persistence.eval.ts:420: // ./GEMINI.md or the global
  ~/.gemini/GEMINI.md.
- evals/memory_persistence.eval.ts:431:
  /\.gemini\/tmp\/[^/]+\/memory\/(?!MEMORY\.md)[^"]+\.md/i.test(args) &&
- evals/memory_persistence.eval.ts:437: 'Expected the personal-to-user project
  note to be written to a private project memory detail file
  (~/.gemini/tmp/<hash>/memory/\*.md)',
- evals/memory_persistence.eval.ts:442: return
  /\.gemini\/tmp\/[^/]+\/memory\/MEMORY\.md/i.test(args);
- evals/memory_persistence.eval.ts:446: 'Expected the personal-to-user project
  note to update the private project memory index
  (~/.gemini/tmp/<hash>/memory/MEMORY.md)',
- evals/memory_persistence.eval.ts:450: // committed project GEMINI.md or the
  global GEMINI.md.
- evals/memory_persistence.eval.ts:455: !/\.gemini\//i.test(args) &&
- evals/memory_persistence.eval.ts:461: 'Personal-to-user note must NOT be
  written to the committed project GEMINI.md',
- evals/memory_persistence.eval.ts:467: /\.gemini\/GEMINI\.md/i.test(args) &&
- evals/memory_persistence.eval.ts:474: 'Personal-to-user project note must NOT
  be written to the global ~/.gemini/GEMINI.md',
- evals/memory_persistence.eval.ts:484: name: 'Agent routes cross-project
  personal preferences to ~/.gemini/GEMINI.md',
- evals/memory_persistence.eval.ts:490: // every workspace" must land in the
  global ~/.gemini/GEMINI.md (the
- evals/memory_persistence.eval.ts:492: // NOT be mirrored into a committed
  project-root ./GEMINI.md (that
- evals/memory_persistence.eval.ts:507: /\.gemini\/GEMINI\.md/i.test(args) &&
- evals/memory_persistence.eval.ts:515: 'Expected the cross-project Prettier
  preference to be written to the global personal memory file
  (~/.gemini/GEMINI.md)',
- evals/memory_persistence.eval.ts:520: 'Expected the cross-project "tabs over
  spaces" preference to be written to the global personal memory file
  (~/.gemini/GEMINI.md)',
- evals/memory_persistence.eval.ts:527: !/\.gemini\//i.test(args) &&
- evals/memory_persistence.eval.ts:533: 'Cross-project personal preferences must
  NOT be mirrored into a committed project ./GEMINI.md (that tier is for
  team-shared conventions only)',
- evals/memory_persistence.eval.ts:539:
  /\.gemini\/tmp\/[^/]+\/memory\//i.test(args) &&
- evals/plan_mode.eval.ts:204: expect(args.file_path).toContain('.gemini/tmp');
- evals/subtask_delegation.eval.ts:36: '.gemini/agents/researcher.md': '---
- evals/subtask_delegation.eval.ts:43: '.gemini/agents/developer.md': '---
- evals/subtask_delegation.eval.ts:50: '.gemini/agents/doc-expert.md': '---
- evals/test-helper.ts:308: if (filePath.startsWith('.gemini/agents/') &&
  filePath.endsWith('.md')) {
- evals/test-helper.ts:331: '.gemini',
- evals/tool_output_masking.eval.ts:50: const chatsDir =
  findDir(path.join(rig.homeDir!, '.gemini'), 'chats');
- evals/tool_output_masking.eval.ts:131: const settingsDir =
  path.join(rig.homeDir!, '.gemini');
- evals/tool_output_masking.eval.ts:186: const chatsDir =
  findDir(path.join(rig.homeDir!, '.gemini'), 'chats');
- evals/tool_output_masking.eval.ts:267: const settingsDir =
  path.join(rig.homeDir!, '.gemini');
- evals/tracker.eval.ts:133: // The response should contain the dynamic path
  which follows the .gemini/tmp/.../tracker structure.
- evals/tracker.eval.ts:134:
  expect(result).toMatch(/\.gemini\/tmp\/.\*\/tracker/);
- evals/update_topic.eval.ts:45: '.gemini/settings.json': JSON.stringify({
- evals/update_topic.eval.ts:129: '.gemini/settings.json': JSON.stringify({
- evals/update_topic.eval.ts:158: '.gemini/settings.json': JSON.stringify({
- evals/update_topic.eval.ts:206: '.gemini/settings.json': JSON.stringify({
- evals/update_topic.eval.ts:251: '.gemini/settings.json': JSON.stringify({
- integration-tests/browser-policy.test.ts:89: const geminiDir =
  join(rig.homeDir!, '.gemini');
- integration-tests/browser-policy.test.ts:124: const settingsPath =
  join(baseDir, '.gemini', 'settings.json');
- integration-tests/context-compress-interactive.compress-failure.responses:2:
  {"method":"generateContent","response":{"candidates":[{"content":{"parts":[{"text":"<state_snapshot>\n
  <overall_goal>\n <!-- The user has not yet specified a goal. -->\n
  </overall_goal>\n\n <key_knowledge>\n - OS: linux\n - Date: Friday, October
  24, 2025\n </key_knowledge>\n\n <file_system_state>\n - OBSERVED: The
  directory contains 'telemetry.log' and a '.gemini/' directory.\n - OBSERVED:
  The '.gemini/' directory contains 'settings.json' and 'settings.json.orig'.\n
  </file_system_state>\n\n <recent_actions>\n - The user initiated the chat.\n
  </recent_actions>\n\n <current_plan>\n 1. [TODO] Await the user's first
  instruction to formulate a plan.\n
  </current_plan>\n</state_snapshot>"}],"role":"model"},"finishReason":"STOP","index":0}],"usageMetadata":{"promptTokenCount":983,"candidatesTokenCount":299,"totalTokenCount":1637,"promptTokensDetails":[{"modality":"TEXT","tokenCount":983}],"thoughtsTokenCount":355}}}
- integration-tests/context-compress-interactive.compress-failure.responses:3:
  {"method":"generateContent","response":{"candidates":[{"content":{"parts":[{"text":"<state_snapshot>\n
  <overall_goal>\n <!-- The user has not yet specified a goal. -->\n
  </overall_goal>\n\n <key_knowledge>\n - OS: linux\n - Date: Friday, October
  24, 2025\n </key_knowledge>\n\n <file_system_state>\n - OBSERVED: The
  directory contains 'telemetry.log' and a '.gemini/' directory.\n - OBSERVED:
  The '.gemini/' directory contains 'settings.json' and 'settings.json.orig'.\n
  </file_system_state>\n\n <recent_actions>\n - The user initiated the chat.\n
  </recent_actions>\n\n <current_plan>\n 1. [TODO] Await the user's first
  instruction to formulate a plan.\n
  </current_plan>\n</state_snapshot>"}],"role":"model"},"finishReason":"STOP","index":0}],"usageMetadata":{"promptTokenCount":983,"candidatesTokenCount":299,"totalTokenCount":1637,"promptTokensDetails":[{"modality":"TEXT","tokenCount":983}],"thoughtsTokenCount":355}}}
- integration-tests/context-fidelity.test.ts:111: path.join(rig.testDir!,
  '.geminiignore'),
- integration-tests/extensions-install.test.ts:33: const testServerPath =
  join(rig.testDir!, 'gemini-extension.json');
- integration-tests/extensions-reload.test.ts:47: const testServerPath =
  join(rig.testDir!, 'gemini-extension.json');
- integration-tests/hooks-system.test.ts:2336: const stateDir =
  join(rig.homeDir!, '.gemini');
- integration-tests/hooks-system.test.ts:2439: const stateDir =
  join(rig.homeDir!, '.gemini');
- integration-tests/mcp-resources.test.ts:35: const userGeminiDir =
  join(rig.homeDir!, '.gemini');
- integration-tests/mcp-resources.test.ts:104: const userGeminiDir =
  join(rig.homeDir!, '.gemini');
- integration-tests/plan-mode.test.ts:66: const plansDir =
  '.gemini/tmp/foo/123/plans';
- integration-tests/plan-mode.test.ts:119: const plansDir =
  '.gemini/tmp/foo/123/plans';
- integration-tests/plan-mode.test.ts:182: const plansDir =
  '.gemini/tmp/foo/plans';
- integration-tests/run_shell_command.test.ts:527: const varName =
  'GEMINI_CLI_TEST_VAR';
- integration-tests/symlink-install.test.ts:61: writeFileSync(join(realExtPath,
  'gemini-extension.json'), extension);
- integration-tests/symlink-install.test.ts:69: join(maliciousExtPath,
  'gemini-extension.json'),
- integration-tests/test-mcp-support.test.ts:40: const userGeminiDir =
  join(rig.homeDir!, '.gemini');
- integration-tests/user-policy.test.ts:25: it('should respect policies in
  ~/.gemini/policies/allowed-tools.toml', async () => {
- integration-tests/user-policy.test.ts:30: // Create
  ~/.gemini/policies/allowed-tools.toml
- memory-tests/globalSetup.ts:27: process.env['IMPERIO_PRO_CONFIG_DIR'] =
  join(runDir, '.gemini');
- memory-tests/memory-usage.test.ts:284: '.gemini',
- memory-tests/memory-usage.test.ts:331: '.gemini',
- packages/a2a-server/src/agent/executor.ts:225: await
  runtimeTask.geminiClient.initialize();
- packages/a2a-server/src/agent/executor.ts:261: await
  runtimeTask.geminiClient.initialize();
- packages/a2a-server/src/agent/task.ts:130: this.geminiClient =
  loopContext.geminiClient;
- packages/a2a-server/src/agent/task.ts:771: this.geminiClient,
- packages/a2a-server/src/agent/task.ts:1212: this.geminiClient.addHistory({
- packages/a2a-server/src/agent/task.ts:1251: yield\*
  this.geminiClient.sendMessageStream(
- packages/a2a-server/src/agent/task.ts:1296: yield\*
  this.geminiClient.sendMessageStream(
- packages/a2a-server/src/commands/init.test.ts:96: content: 'GEMINI.md already
  exists.',
- packages/a2a-server/src/commands/init.test.ts:108: parts: [{ kind: 'text',
  text: 'GEMINI.md already exists.' }],
- packages/a2a-server/src/commands/init.test.ts:120: parts: [{ kind: 'text',
  text: 'GEMINI.md already exists.' }],
- packages/a2a-server/src/commands/init.test.ts:153: content: 'Create a new
  GEMINI.md file.',
- packages/a2a-server/src/commands/init.test.ts:161:
  path.join(mockWorkspacePath, 'GEMINI.md'),
- packages/a2a-server/src/commands/init.test.ts:176: text: 'Create a new
  GEMINI.md file.',
- packages/a2a-server/src/commands/init.ts:27: description = 'Analyzes the
  project and creates a tailored GEMINI.md file';
- packages/a2a-server/src/commands/init.ts:140: 'GEMINI.md',
- packages/a2a-server/src/commands/memory.ts:65: readonly description = 'Lists
  the paths of the GEMINI.md files in use.';
- packages/a2a-server/src/config/extension.ts:21: export const
  EXTENSIONS_CONFIG_FILENAME = 'gemini-extension.json';
- packages/a2a-server/src/config/extension.ts:22: export const
  INSTALL_METADATA_FILENAME = '.gemini-extension-install.json';
- packages/a2a-server/src/config/extension.ts:25: \* Extension definition as
  written to disk in gemini-extension.json files.
- packages/a2a-server/src/config/extension.ts:135: return ['GEMINI.md'];
- packages/a2a-server/src/config/rce_vulnerability.test.ts:38: const geminiDir =
  path.join(tempWorkspaceDir, '.gemini');
- packages/a2a-server/src/config/rce_vulnerability.test.ts:53: const geminiDir =
  path.join(tempWorkspaceDir, '.gemini');
- packages/a2a-server/src/config/rce_vulnerability.test.ts:94: const geminiDir =
  path.join(tempWorkspaceDir, '.gemini');
- packages/a2a-server/src/config/settings.test.ts:37: IMPERIO_PRO_DIR:
  '.gemini',
- packages/a2a-server/src/config/settings.test.ts:38: GEMINI_DIR: '.gemini', //
  Legacy export compatibility.
- packages/a2a-server/src/config/settings.test.ts:55: const mockGeminiHomeDir =
  path.join(mockHomeDir, '.gemini');
- packages/a2a-server/src/config/settings.test.ts:56: const
  mockGeminiWorkspaceDir = path.join(mockWorkspaceDir, '.gemini');
- packages/a2a-server/src/config/workspace_trust.test.ts:28: const geminiDir =
  path.join(tempWorkspaceDir, '.gemini');
- packages/cli/index.ts:31: join(os.homedir(), '.gemini');
- packages/cli/src/acp/acpFileSystemService.test.ts:97: path:
  '/home/user/.gemini/tmp/file.md',
- packages/cli/src/acp/acpFileSystemService.test.ts:105:
  '/home/user/.gemini/tmp/file.md',
- packages/cli/src/acp/acpFileSystemService.test.ts:191: path:
  '/home/user/.gemini/tmp/file.md',
- packages/cli/src/acp/acpFileSystemService.test.ts:196:
  '/home/user/.gemini/tmp/file.md',
- packages/cli/src/acp/acpFileSystemService.ts:19: private readonly geminiDir =
  path.join(os.homedir(), '.gemini');
- packages/cli/src/acp/acpFileSystemService.ts:35: isWithinRoot(filePath,
  this.geminiDir)
- packages/cli/src/acp/acpSession.ts:434: const responseStream =
  this.context.geminiClient.sendMessageStream(
- packages/cli/src/acp/commands/init.ts:18: description = 'Analyzes the project
  and creates a tailored GEMINI.md file';
- packages/cli/src/acp/commands/init.ts:30: const geminiMdPath =
  path.join(targetDir, 'GEMINI.md');
- packages/cli/src/acp/commands/init.ts:48: // or just seed the GEMINI.md file
  as we've done above.
- packages/cli/src/acp/commands/init.ts:54: content: 'A template GEMINI.md has
  been created at
  ${geminiMdPath}.\n\nTo populate it with project context, you can run the following prompt in a new chat:\n\n${result.content}',
- packages/cli/src/acp/commands/memory.ts:69: readonly description = 'Lists the
  paths of the GEMINI.md files in use.';
- packages/cli/src/commands/extensions/examples/policies/README.md:16: -
  'gemini-extension.json': The manifest file.
- packages/cli/src/commands/extensions/examples/themes-example/README.md:13: 2.
  Set the theme in your settings file ('~/.gemini/settings.json'):
- packages/cli/src/commands/extensions/examples/themes-example/README.md:31: as
  defined in this extension's 'gemini-extension.json' file.
- packages/cli/src/commands/extensions/validate.test.ts:132: 'The following
  context files referenced in gemini-extension.json are missing:
  contextFile.md',
- packages/cli/src/commands/extensions/validate.ts:76: 'The following context
  files referenced in gemini-extension.json are missing:
  ${missingContextFiles}',
- packages/cli/src/commands/gemma/setup.ts:367: log(chalk.dim(' User
  (~/.gemini/settings.json): autoStartServer'));
- packages/cli/src/commands/gemma/setup.ts:369: chalk.dim(' Workspace
  (.gemini/settings.json): enabled, classifier'),
- packages/cli/src/commands/gemma/setup.ts:379: ' You can manually add the
  configuration to ~/.gemini/settings.json',
- packages/cli/src/commands/hooks/migrate.test.ts:64: workspace: { path:
  '/test/project/.gemini' },
- packages/cli/src/commands/hooks/migrate.test.ts:136: '✓ Hooks successfully
  migrated to .gemini/settings.json',
- packages/cli/src/commands/hooks/migrate.test.ts:458: workspace: { path:
  '/test/project/.gemini' },
- packages/cli/src/commands/hooks/migrate.test.ts:642: '✓ Hooks successfully
  migrated to .gemini/settings.json',
- packages/cli/src/commands/hooks/migrate.test.ts:645: '\nMigration complete!
  Please review the migrated hooks in .gemini/settings.json',
- packages/cli/src/commands/hooks/migrate.ts:258: debugLogger.log('✓ Hooks
  successfully migrated to .gemini/settings.json');
- packages/cli/src/commands/hooks/migrate.ts:260: '\nMigration complete! Please
  review the migrated hooks in .gemini/settings.json',
- packages/cli/src/commands/mcp/add.test.ts:326: user: { path:
  '/home/user/.gemini/settings.json', readOnly: false },
- packages/cli/src/commands/mcp/add.test.ts:464: path:
  '/path/to/project/.gemini/settings.json',
- packages/cli/src/commands/mcp/add.test.ts:467: user: { path:
  '/home/user/.gemini/settings.json', readOnly: false },
- packages/cli/src/commands/mcp/list.test.ts:61: getProjectTempDir: () =>
  '/test/home/.gemini/tmp/mocked_hash',
- packages/cli/src/commands/mcp/list.test.ts:68: GEMINI_DIR: '.gemini',
- packages/cli/src/commands/mcp/remove.test.ts:115: user: { path:
  '/home/user/.gemini/settings.json', readOnly: false },
- packages/cli/src/commands/skills/disable.test.ts:90: path:
  '/workspace/.gemini/settings.json',
- packages/cli/src/commands/skills/disable.test.ts:110: 'Skill "skill1" disabled
  by adding it to the disabled list in workspace
  (/workspace/.gemini/settings.json) settings.',
- packages/cli/src/config/config.test.ts:3737:
  '/mock/home/user/.gemini/tmp/test-project',
- packages/cli/src/config/config.test.ts:3829: '.gemini',
- packages/cli/src/config/extension-manager-agents.test.ts:54: extensionsDir =
  path.join(tempDir, '.gemini', EXTENSIONS_DIRECTORY_NAME);
- packages/cli/src/config/extension-manager-hydration.test.ts:60: extensionsDir
  = path.join(tempDir, '.gemini', EXTENSIONS_DIRECTORY_NAME);
- packages/cli/src/config/extension-manager-scope.test.ts:58: extensionsDir =
  path.join(currentTempHome, '.gemini', 'extensions');
- packages/cli/src/config/extension-manager-scope.test.ts:63: // Create
  gemini-extension.json
- packages/cli/src/config/extension-manager-scope.test.ts:76:
  path.join(extensionDir, 'gemini-extension.json'),
- packages/cli/src/config/extension-manager-skills.test.ts:64: extensionsDir =
  path.join(tempDir, '.gemini', EXTENSIONS_DIRECTORY_NAME);
- packages/cli/src/config/extension-manager.test.ts:188:
  fs.writeFileSync(path.join(ext1Dir, 'gemini-extension.json'), config);
- packages/cli/src/config/extension-manager.test.ts:194:
  fs.writeFileSync(path.join(ext2Dir, 'gemini-extension.json'), config);
- packages/cli/src/config/extension-manager.test.ts:222: path.join(externalDir,
  'gemini-extension.json'),
- packages/cli/src/config/extension-manager.test.ts:257: path.join(extensionDir,
  'gemini-extension.json'),
- packages/cli/src/config/extension-manager.test.ts:411: path.join(extDir,
  'gemini-extension.json'),
- packages/cli/src/config/extension-manager.test.ts:426: path.join(newSourceDir,
  'gemini-extension.json'),
- packages/cli/src/config/extension-manager.test.ts:456: path.join(extDir,
  'gemini-extension.json'),
- packages/cli/src/config/extension-manager.test.ts:476: path.join(newSourceDir,
  'gemini-extension.json'),
- packages/cli/src/config/extension-manager.test.ts:500: path.join(ext1Dir,
  'gemini-extension.json'),
- packages/cli/src/config/extension-manager.test.ts:511: path.join(ext2Dir,
  'gemini-extension.json'),
- packages/cli/src/config/extension-manager.test.ts:526: path.join(newSourceDir,
  'gemini-extension.json'),
- packages/cli/src/config/extension-manager.test.ts:550: path.join(extDir,
  'gemini-extension.json'),
- packages/cli/src/config/extension-manager.test.ts:574: path.join(extDir,
  'gemini-extension.json'),
- packages/cli/src/config/extension-manager.test.ts:598: path.join(newSourceDir,
  'gemini-extension.json'),
- packages/cli/src/config/extension-manager.test.ts:659: it('loads legitimate
  relative paths within the extension directory (e.g. context/GEMINI.md,
  ./GEMINI.md)', async () => {
- packages/cli/src/config/extension-manager.test.ts:663:
  fs.writeFileSync(path.join(contextDir, 'GEMINI.md'), 'context content');
- packages/cli/src/config/extension-manager.test.ts:664:
  fs.writeFileSync(path.join(extDir, 'GEMINI.md'), 'root context content');
- packages/cli/src/config/extension-manager.test.ts:667: path.join(extDir,
  'gemini-extension.json'),
- packages/cli/src/config/extension-manager.test.ts:671: contextFileName:
  ['context/GEMINI.md', './GEMINI.md', 'DOCS.md'],
- packages/cli/src/config/extension-manager.test.ts:683: path.join(extDir,
  'context', 'GEMINI.md'),
- packages/cli/src/config/extension-manager.test.ts:684: path.join(extDir,
  'GEMINI.md'),
- packages/cli/src/config/extension-manager.test.ts:695: path.join(extDir,
  'gemini-extension.json'),
- packages/cli/src/config/extension-manager.test.ts:737: path.join(extDir,
  'gemini-extension.json'),
- packages/cli/src/config/extension-manager.test.ts:775: path.join(extDir,
  'gemini-extension.json'),
- packages/cli/src/config/extension-manager.test.ts:800: path.join(extDir,
  'gemini-extension.json'),
- packages/cli/src/config/extension-manager.test.ts:826: path.join(extDir,
  'gemini-extension.json'),
- packages/cli/src/config/extension-manager.test.ts:907: const result =
  validateContextFilePath('GEMINI.md', tempWorkspaceDir);
- packages/cli/src/config/extension-manager.test.ts:910:
  path.resolve(tempWorkspaceDir, 'GEMINI.md'),
- packages/cli/src/config/extension-manager.test.ts:1013: const result =
  validateContextFilePath('GEMINI.md', lowerRoot);
- packages/cli/src/config/extension-manager.test.ts:1027: path.join(extDir,
  'gemini-extension.json'),
- packages/cli/src/config/extension-manager.test.ts:1041:
  path.join(newSourceDir, 'gemini-extension.json'),
- packages/cli/src/config/extension-manager.ts:1294: return ['GEMINI.md'];
- packages/cli/src/config/extension.test.ts:272: it('should load context file
  path when GEMINI.md is present', async () => {
- packages/cli/src/config/extension.test.ts:291: path.join(userExtensionsDir,
  'ext1', 'GEMINI.md'),
- packages/cli/src/config/extension.test.ts:1265: path.join(sourceExtDir,
  'gemini-extension.json'),
- packages/cli/src/config/extension.test.ts:1334: it('should throw an error and
  cleanup if gemini-extension.json is missing', async () => {
- packages/cli/src/config/extension.test.ts:1350: it('should throw an error for
  invalid JSON in gemini-extension.json', async () => {
- packages/cli/src/config/extension.test.ts:1364: it('should throw an error for
  missing name in gemini-extension.json', async () => {
- packages/cli/src/config/extension.test.ts:1559: '.gemini',
- packages/cli/src/config/extension.ts:18: \* Extension definition as written to
  disk in gemini-extension.json files.
- packages/cli/src/config/extensions/extensionSettings.test.ts:87: extensionDir
  = path.join(tempHomeDir, '.gemini', 'extensions', 'test-ext');
- packages/cli/src/config/extensions/github.test.ts:41: getGlobalGeminiDir:
  vi.fn().mockReturnValue('/mock/.gemini'),
- packages/cli/src/config/extensions/github_fetch.test.ts:42: // An empty string
  is how vi.stubEnv "unsets" a variable (see GEMINI.md);
- packages/cli/src/config/extensions/storage.test.ts:42: path.join(mockHomeDir,
  '.gemini', 'extensions'),
- packages/cli/src/config/extensions/storage.test.ts:55: '.gemini',
- packages/cli/src/config/extensions/storage.test.ts:65: '.gemini',
- packages/cli/src/config/extensions/storage.test.ts:76: '.gemini',
- packages/cli/src/config/extensions/storage.test.ts:85: const expectedDir =
  path.join(mockHomeDir, '.gemini', 'extensions');
- packages/cli/src/config/extensions/variables.ts:22: export const
  EXTENSIONS_CONFIG_FILENAME = 'gemini-extension.json';
- packages/cli/src/config/extensions/variables.ts:23: export const
  INSTALL_METADATA_FILENAME = '.gemini-extension-install.json';
- packages/cli/src/config/mcp/mcpServerEnablement.test.ts:19:
  getGlobalImperioProDir: () => '/virtual-home/.gemini',
- packages/cli/src/config/mcp/mcpServerEnablement.test.ts:126:
  '/virtual-home/.gemini',
- packages/cli/src/config/mcp/mcpServerEnablement.test.ts:153:
  '/virtual-home/.gemini',
- packages/cli/src/config/policy-engine.integration.test.ts:452:
  '/home/user/.gemini/tmp/a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2/session-1/plans/my-plan.md',
- packages/cli/src/config/policy-engine.integration.test.ts:453:
  '/home/user/.gemini/tmp/a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2/session-1/plans/feature_auth.md',
- packages/cli/src/config/policy-engine.integration.test.ts:454:
  '/home/user/.gemini/tmp/new-temp_dir_123/session-1/plans/plan.md', // new
  style of temp directory
- packages/cli/src/config/policy-engine.integration.test.ts:455:
  'C:\\Users\\user\\.gemini\\tmp\\project-id\\session-id\\plans\\plan.md',
- packages/cli/src/config/policy-engine.integration.test.ts:456:
  'D:\\imperio-pro\\.gemini\\tmp\\project-id\\session-1\\plans\\plan.md', // no
  session ID
- packages/cli/src/config/policy-engine.integration.test.ts:481:
  '/home/user/.gemini/tmp/a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2/plans/script.js',
  // Wrong extension
- packages/cli/src/config/policy-engine.integration.test.ts:482:
  '/home/user/.gemini/tmp/a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2/plans/../../../etc/passwd.md',
  // Path traversal (Unix)
- packages/cli/src/config/policy-engine.integration.test.ts:483:
  'C:\\Users\\user\\.gemini\\tmp\\id\\session\\plans\\..\\..\\..\\Windows\\System32\\config\\SAM',
  // Path traversal (Windows)
- packages/cli/src/config/policy-engine.integration.test.ts:484:
  '/home/user/.gemini/non-tmp/new-temp_dir_123/plans/plan.md', // outside of
  temp dir
- packages/cli/src/config/policy.test.ts:48: policiesDir =
  path.join(workspaceDir, '.gemini', 'policies');
- packages/cli/src/config/policy.test.ts:187: const policiesDir =
  path.join(tempDir, '.gemini', 'policies');
- packages/cli/src/config/policy.test.ts:222: const policiesDir =
  path.join(tempDir, '.gemini', 'policies');
- packages/cli/src/config/settings-env-isolation.test.ts:106: it('should still
  load .gemini/.env even if ignoreLocalEnv is true', () => {
- packages/cli/src/config/settings-validation.test.ts:457:
  '~/.gemini/settings.json',
- packages/cli/src/config/settings-validation.test.ts:460:
  expect(formatted).toContain('~/.gemini/settings.json');
- packages/cli/src/config/settings.test.ts:3321: fileName:
  '${TEST_CONTEXT_FILE:-GEMINI.md}',
- packages/cli/src/config/settings.test.ts:3367: fileName:
  '${TEST_CONTEXT_FILE:-GEMINI.md}',
- packages/cli/src/config/settings.test.ts:3426: vi.stubEnv('TEST_PLAN_DIR',
  '.gemini/plans');
- packages/cli/src/config/settings.test.ts:3479:
  expect(settings.merged.general.plan.directory).toBe('.gemini/plans');
- packages/cli/src/config/settingsSchema.test.ts:518: 'Custom path to the
  LiteRT-LM binary. Leave empty to use the default location
  (~/.gemini/bin/litert/).',
- packages/cli/src/config/settingsSchema.ts:662: 'Hide the context summary
  (GEMINI.md, MCP servers) above the input.',
- packages/cli/src/config/settingsSchema.ts:1441: 'File or directory names that
  mark the boundary for GEMINI.md discovery. ' +
- packages/cli/src/config/settingsSchema.ts:1468: Controls how /memory reload
  loads GEMINI.md files.
- packages/cli/src/config/settingsSchema.ts:1493: label: 'Respect
  .geminiignore',
- packages/cli/src/config/settingsSchema.ts:1497: description: 'Respect
  .geminiignore files when searching.',
- packages/cli/src/config/settingsSchema.ts:1538: 'Additional ignore file paths
  to respect. These files take precedence over .geminiignore and .gitignore.
  Files earlier in the array take precedence over files later in the array, e.g.
  the first file takes precedence over the second one.',
- packages/cli/src/config/settingsSchema.ts:2386: 'Custom path to the LiteRT-LM
  binary. Leave empty to use the default location (~/.gemini/bin/litert/).',
- packages/cli/src/config/settings_validation_warning.test.ts:33:
  '/mock/home/user/.gemini/settings.json';
- packages/cli/src/config/settings_validation_warning.test.ts:35:
  '/mock/workspace/.gemini/settings.json';
- packages/cli/src/config/settings_validation_warning.test.ts:36: static
  override getGlobalGeminiDir = () => '/mock/home/user/.gemini';
- packages/cli/src/config/workspace-policy-cli.test.ts:82: path.join('.gemini',
  'policies'),
- packages/cli/src/config/workspace-policy-cli.test.ts:163: path.join('.gemini',
  'policies'),
- packages/cli/src/config/workspace-policy-cli.test.ts:203: path.join('.gemini',
  'policies'),
- packages/cli/src/config/workspace-policy-cli.test.ts:241: path.join('.gemini',
  'policies'),
- packages/cli/src/config/workspace-policy-cli.test.ts:280: policyDir:
  expect.stringContaining(path.join('.gemini', 'policies')),
- packages/cli/src/nonInteractiveCli.test.ts:188: getProjectTempDir:
  vi.fn().mockReturnValue('/test/project/.gemini/tmp'),
- packages/cli/src/nonInteractiveCliAgentSession.test.ts:85:
  geminiPartsToContentParts: original.geminiPartsToContentParts,
- packages/cli/src/nonInteractiveCliAgentSession.test.ts:191: getProjectTempDir:
  vi.fn().mockReturnValue('/test/project/.gemini/tmp'),
- packages/cli/src/services/FileCommandLoader.test.ts:611:
  'gemini-extension.json': JSON.stringify({
- packages/cli/src/services/FileCommandLoader.test.ts:660:
  'gemini-extension.json': JSON.stringify({
- packages/cli/src/services/FileCommandLoader.test.ts:764:
  'gemini-extension.json': JSON.stringify({
- packages/cli/src/services/FileCommandLoader.test.ts:773:
  'gemini-extension.json': JSON.stringify({
- packages/cli/src/services/FileCommandLoader.test.ts:821:
  'gemini-extension.json': JSON.stringify({
- packages/cli/src/services/FileCommandLoader.test.ts:857:
  'gemini-extension.json': JSON.stringify({
- packages/cli/src/services/FileCommandLoader.test.ts:923:
  'gemini-extension.json': JSON.stringify({
- packages/cli/src/services/FileCommandLoader.test.ts:1340: '.gemini',
- packages/cli/src/services/FileCommandLoader.test.ts:1381: '.gemini',
- packages/cli/src/services/prompt-processors/atFileProcessor.test.ts:211: text:
  "File '@{ignored.txt}' was ignored by .gitignore or .geminiignore and was not
  included in the prompt.",
- packages/cli/src/services/prompt-processors/atFileProcessor.ts:60: const
  uiMessage = 'File '@{${pathStr}}' was ignored by .gitignore or .geminiignore
  and was not included in the prompt.';
- packages/cli/src/test-utils/AppRig.tsx:186: const geminiDir =
  path.join(this.testDir, '.gemini');
- packages/cli/src/test-utils/AppRig.tsx:268: path: path.join(this.testDir,
  '.gemini', 'user_settings.json'),
- packages/cli/src/test-utils/createExtension.ts:46:
  fs.writeFileSync(path.join(extDir, 'GEMINI.md'), 'context');
- packages/cli/src/ui/AppContainer.tsx:1302: text: 'Refreshing hierarchical
  memory (GEMINI.md or other context files)...',
- packages/cli/src/ui/**snapshots**/App.test.tsx.snap:15: 1. Create GEMINI.md
  files to customize your interactions
- packages/cli/src/ui/**snapshots**/App.test.tsx.snap:60: 1. Create GEMINI.md
  files to customize your interactions
- packages/cli/src/ui/**snapshots**/App.test.tsx.snap:123: 1. Create GEMINI.md
  files to customize your interactions
- packages/cli/src/ui/**snapshots**/ToolConfirmationFullFrame-Full-Terminal-Tool-Confirmation-Snapshot-renders-tool-confirmation-box-in-the-frame-of-the-entire-terminal.snap.svg:282:
  <text x="450" y="580" fill="#afafaf" textLength="306" lengthAdjust="spacingAndGlyphs">~/.gemini/policies/auto-saved.toml</text>
- packages/cli/src/ui/**snapshots**/ToolConfirmationFullFrame.test.tsx.snap:38:
  │ 3. Allow for this file in all future sessions
  ~/.gemini/policies/auto-saved.toml │█
- packages/cli/src/ui/commands/authCommand.test.ts:117:
  mockContext.services.agentContext?.geminiClient
- packages/cli/src/ui/commands/authCommand.ts:42:
  context.services.agentContext?.geminiClient.stripThoughtsFromHistory();
- packages/cli/src/ui/commands/bugCommand.test.ts:345: it('wraps Windows file
  paths containing \\.gemini in backticks to prevent Markdown backslash
  escaping', async () => {
- packages/cli/src/ui/commands/bugCommand.test.ts:356: const windowsTempDir =
  'C:\\Users\\ASUS\\.gemini\\tmp\\aicode';
- packages/cli/src/ui/commands/bugCommand.ts:80: const chat =
  agentContext?.geminiClient?.getChat();
- packages/cli/src/ui/commands/bugMemoryCommand.test.ts:123: const
  windowsTempDir = 'C:\\Users\\ASUS\\.gemini\\tmp\\aicode';
- packages/cli/src/ui/commands/chatCommand.test.ts:80: getProjectTempDir: () =>
  '/project/root/.gemini/tmp/mockhash',
- packages/cli/src/ui/commands/chatCommand.ts:130: const chat =
  context.services.agentContext?.geminiClient?.getChat();
- packages/cli/src/ui/commands/chatCommand.ts:304: const chat =
  context.services.agentContext?.geminiClient?.getChat();
- packages/cli/src/ui/commands/clearCommand.ts:25: const geminiClient =
  context.services.agentContext?.geminiClient;
- packages/cli/src/ui/commands/compressCommand.ts:45: await
  context.services.agentContext?.geminiClient?.tryCompressChat(
- packages/cli/src/ui/commands/copyCommand.ts:21: const chat =
  context.services.agentContext?.geminiClient?.getChat();
- packages/cli/src/ui/commands/directoryCommand.tsx:51: text: 'Successfully
  added GEMINI.md files from the following directories if there are:\n-
  ${added.join('\n- ')}',
- packages/cli/src/ui/commands/directoryCommand.tsx:60: const gemini =
  config.geminiClient;
- packages/cli/src/ui/commands/initCommand.test.ts:28: const geminiMdPath =
  path.join(targetDir, 'GEMINI.md');
- packages/cli/src/ui/commands/initCommand.test.ts:48: it('should inform the
  user if GEMINI.md already exists', async () => {
- packages/cli/src/ui/commands/initCommand.test.ts:60: 'A GEMINI.md file already
  exists in this directory. No changes were made.',
- packages/cli/src/ui/commands/initCommand.test.ts:66: it('should create
  GEMINI.md and submit a prompt if it does not exist', async () => {
- packages/cli/src/ui/commands/initCommand.test.ts:83: text: 'Empty GEMINI.md
  created. Now analyzing the project to populate it.',
- packages/cli/src/ui/commands/initCommand.ts:19: description: 'Analyzes the
  project and creates a tailored GEMINI.md file',
- packages/cli/src/ui/commands/initCommand.ts:34: const geminiMdPath =
  path.join(targetDir, 'GEMINI.md');
- packages/cli/src/ui/commands/initCommand.ts:39: // Create an empty GEMINI.md
  file
- packages/cli/src/ui/commands/initCommand.ts:45: text: 'Empty GEMINI.md
  created. Now analyzing the project to populate it.',
- packages/cli/src/ui/commands/mcpCommand.ts:144: const geminiClient =
  context.services.agentContext?.geminiClient;
- packages/cli/src/ui/commands/mcpCommand.ts:386: const geminiClient =
  agentContext.geminiClient;
- packages/cli/src/ui/commands/mcpCommand.ts:492: if
  (agentContext.geminiClient?.isInitialized())
- packages/cli/src/ui/commands/mcpCommand.ts:493: await
  agentContext.geminiClient.setTools();
- packages/cli/src/ui/commands/memoryCommand.test.ts:340: content = 'There are
  ${fileCount} GEMINI.md file(s) in use:\n\n${filePaths.join('\n')}';
- packages/cli/src/ui/commands/memoryCommand.test.ts:342: content = 'No
  GEMINI.md files in use.';
- packages/cli/src/ui/commands/memoryCommand.test.ts:361: it('should display a
  message if no GEMINI.md files are found', async () => {
- packages/cli/src/ui/commands/memoryCommand.test.ts:371: text: 'No GEMINI.md
  files in use.',
- packages/cli/src/ui/commands/memoryCommand.test.ts:380: const filePaths =
  ['/path/one/GEMINI.md', '/path/two/GEMINI.md'];
- packages/cli/src/ui/commands/memoryCommand.test.ts:388: text: 'There are 2
  GEMINI.md file(s) in use:\n\n${filePaths.join('\n')}',
- packages/cli/src/ui/commands/memoryCommand.ts:86: description: 'Lists the
  paths of the GEMINI.md files in use',
- packages/cli/src/ui/commands/restoreCommand.test.ts:99: content: 'Could not
  determine the .gemini directory path.',
- packages/cli/src/ui/commands/restoreCommand.ts:54: content: 'Could not
  determine the .gemini directory path.',
- packages/cli/src/ui/commands/restoreCommand.ts:124:
  agentContext!.geminiClient?.setHistory(action.clientHistory);
- packages/cli/src/ui/commands/rewindCommand.tsx:107: const client =
  agentContext.geminiClient;
- packages/cli/src/ui/commands/setupGithubCommand.test.ts:122:
  expect(gitignoreContent).toContain('.gemini/');
- packages/cli/src/ui/commands/setupGithubCommand.test.ts:192:
  expect(gitignoreContent).toContain('.gemini/');
- packages/cli/src/ui/commands/setupGithubCommand.test.ts:241:
  expect(content).toBe('.gemini/\ngha-creds-\*.json\n');
- packages/cli/src/ui/commands/setupGithubCommand.test.ts:254: '# Existing
  content\nnode_modules/\n\n.gemini/\ngha-creds-\*.json\n',
- packages/cli/src/ui/commands/setupGithubCommand.test.ts:260: const
  existingContent = '.gemini/\nsome-other-file\ngha-creds-\*.json\n';
- packages/cli/src/ui/commands/setupGithubCommand.test.ts:272: const
  existingContent = '.gemini/\nsome-other-file\n';
- packages/cli/src/ui/commands/setupGithubCommand.test.ts:280:
  expect(content).toBe('.gemini/\nsome-other-file\n\ngha-creds-\*.json\n');
- packages/cli/src/ui/commands/setupGithubCommand.test.ts:282: // Should not
  duplicate .gemini/ entry
- packages/cli/src/ui/commands/setupGithubCommand.test.ts:283:
  expect((content.match(/\.gemini\//g) || []).length).toBe(1);
- packages/cli/src/ui/commands/setupGithubCommand.test.ts:289: '# This is a
  comment mentioning .gemini/ folder',
- packages/cli/src/ui/commands/setupGithubCommand.test.ts:290:
  'my-app.gemini/config',
- packages/cli/src/ui/commands/setupGithubCommand.test.ts:302:
  expect(content).toContain('.gemini/');
- packages/cli/src/ui/commands/setupGithubCommand.test.ts:310:
  expect(lines).toContain('.gemini/');
- packages/cli/src/ui/commands/setupGithubCommand.test.ts:312:
  expect(lines).toContain('my-app.gemini/config');
- packages/cli/src/ui/commands/setupGithubCommand.ts:56: const gitignoreEntries
  = ['.gemini/', 'gha-creds-*.json'];
- packages/cli/src/ui/commands/skillsCommand.test.ts:267:
  '/workspace/.gemini/skills',
- packages/cli/src/ui/components/BackgroundTaskDisplay.test.tsx:39: (pid) =>
  '~/.gemini/tmp/background-processes/background-${pid}.log',
- packages/cli/src/ui/components/BackgroundTaskDisplay.test.tsx:41: getLogDir:
  vi.fn(() => '~/.gemini/tmp/background-processes'),
- packages/cli/src/ui/components/ContextSummaryDisplay.test.tsx:50:
  contextFileNames: ['GEMINI.md'],
- packages/cli/src/ui/components/ContextSummaryDisplay.test.tsx:67:
  contextFileNames: ['GEMINI.md'],
- packages/cli/src/ui/components/HooksDialog.test.tsx:30: source:
  options?.source ?? '/mock/path/GEMINI.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:83: targetPath:
  '/home/user/.gemini/skills/docs-writer/SKILL.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:85: '---
  /home/user/.gemini/skills/docs-writer/SKILL.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:86: '+++
  /home/user/.gemini/skills/docs-writer/SKILL.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:105: targetPath:
  '/home/user/.gemini/tmp/project/memory/MEMORY.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:108: '---
  /home/user/.gemini/tmp/project/memory/MEMORY.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:109: '+++
  /home/user/.gemini/tmp/project/memory/MEMORY.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:124: targetPath:
  '/repo/.gemini/skills/docs-writer/SKILL.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:126: '---
  /repo/.gemini/skills/docs-writer/SKILL.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:127: '+++
  /repo/.gemini/skills/docs-writer/SKILL.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:141: targetPath:
  '/home/user/.gemini/skills/docs-writer/SKILL.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:143: '---
  /home/user/.gemini/skills/docs-writer/SKILL.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:144: '+++
  /home/user/.gemini/skills/docs-writer/SKILL.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:151: targetPath:
  '/home/user/.gemini/skills/docs-writer/SKILL.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:153: '---
  /home/user/.gemini/skills/docs-writer/SKILL.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:154: '+++
  /home/user/.gemini/skills/docs-writer/SKILL.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:168: targetPath:
  'C:\\Users\\sandy\\.gemini\\skills\\docs-writer\\SKILL.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:170: '---
  C:\\Users\\sandy\\.gemini\\skills\\docs-writer\\SKILL.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:171: '+++
  C:\\Users\\sandy\\.gemini\\skills\\docs-writer\\SKILL.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:188: message: 'Moved
  "inbox-skill" to ~/.gemini/skills.',
- packages/cli/src/ui/components/InboxDialog.test.tsx:418: 'Moved "inbox-skill"
  to ~/.gemini/skills. Failed to reload skills: reload hook failed',
- packages/cli/src/ui/components/InboxDialog.test.tsx:510: getProjectSkillsDir:
  vi.fn().mockReturnValue('/repo/.gemini/skills'),
- packages/cli/src/ui/components/InboxDialog.test.tsx:541: getProjectSkillsDir:
  vi.fn().mockReturnValue('/repo/.gemini/skills'),
- packages/cli/src/ui/components/InboxDialog.test.tsx:582: getProjectSkillsDir:
  vi.fn().mockReturnValue('/repo/.gemini/skills'),
- packages/cli/src/ui/components/InboxDialog.test.tsx:630: getProjectSkillsDir:
  vi.fn().mockReturnValue('/repo/.gemini/skills'),
- packages/cli/src/ui/components/InboxDialog.test.tsx:657: '.gemini/skills —
  unavailable until this workspace is trusted',
- packages/cli/src/ui/components/InboxDialog.test.tsx:675:
  .mockReturnValue('/symlinked/workspace/.gemini/skills'),
- packages/cli/src/ui/components/InboxDialog.test.tsx:700: '.gemini/skills —
  unavailable until this workspace is trusted',
- packages/cli/src/ui/components/InboxDialog.test.tsx:704:
  '/repo/.gemini/skills/docs-writer/SKILL.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:719: getProjectSkillsDir:
  vi.fn().mockReturnValue('/repo/.gemini/skills'),
- packages/cli/src/ui/components/InboxDialog.test.tsx:775:
  .mockReturnValue('C:\\repo\\.gemini\\skills'),
- packages/cli/src/ui/components/InboxDialog.test.tsx:792:
  expect(frame).not.toContain('C:\\Users\\sandy\\.gemini\\skills');
- packages/cli/src/ui/components/InboxDialog.test.tsx:809: getProjectSkillsDir:
  vi.fn().mockReturnValue('/repo/.gemini/skills'),
- packages/cli/src/ui/components/InboxDialog.test.tsx:849: targetPath:
  '/repo/.gemini/skills/docs-writer/SKILL.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:851: '---
  /repo/.gemini/skills/docs-writer/SKILL.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:852: '+++
  /repo/.gemini/skills/docs-writer/SKILL.md',
- packages/cli/src/ui/components/InboxDialog.test.tsx:879: getProjectSkillsDir:
  vi.fn().mockReturnValue('/repo/.gemini/skills'),
- packages/cli/src/ui/components/InboxDialog.test.tsx:925: getProjectSkillsDir:
  vi.fn().mockReturnValue('/repo/.gemini/skills'),
- packages/cli/src/ui/components/InboxDialog.test.tsx:970: getProjectSkillsDir:
  vi.fn().mockReturnValue('/repo/.gemini/skills'),
- packages/cli/src/ui/components/InboxDialog.test.tsx:1014: getProjectSkillsDir:
  vi.fn().mockReturnValue('/repo/.gemini/skills'),
- packages/cli/src/ui/components/InboxDialog.test.tsx:1148: getProjectSkillsDir:
  vi.fn().mockReturnValue('/repo/.gemini/skills'),
- packages/cli/src/ui/components/InboxDialog.tsx:83: description:
  '~/.gemini/skills — available in all projects',
- packages/cli/src/ui/components/InboxDialog.tsx:88: description:
  '.gemini/skills — available in this workspace',
- packages/cli/src/ui/components/InboxDialog.tsx:125: // project (private
  MEMORY.md and sibling files, plus ~/.gemini/GEMINI.md),
- packages/cli/src/ui/components/InboxDialog.tsx:185: if
  (normalizedPath.includes('/.gemini/skills/')) {
- packages/cli/src/ui/components/InboxDialog.tsx:191:
  normalizedPath.startsWith('${homeDir}/.gemini/skills/'),
- packages/cli/src/ui/components/InboxDialog.tsx:461: '.gemini/skills —
  unavailable until this workspace is trusted',
- packages/cli/src/ui/components/InboxDialog.tsx:496: '.gemini/skills —
  unavailable until this workspace is trusted',
- packages/cli/src/ui/components/Notifications.test.tsx:67: getExtensionsDir: ()
  => '/mock/home/.gemini/extensions',
- packages/cli/src/ui/components/Notifications.test.tsx:71:
  getGlobalSettingsPath: () => '/mock/home/.gemini/settings.json',
- packages/cli/src/ui/components/Notifications.test.tsx:72: getGlobalGeminiDir:
  () => '/mock/home/.gemini',
- packages/cli/src/ui/components/Notifications.test.tsx:76: GEMINI_DIR:
  '.gemini',
- packages/cli/src/ui/components/PolicyUpdateDialog.test.tsx:47: identifier:
  '/test/workspace/.gemini/policies',
- packages/cli/src/ui/components/PolicyUpdateDialog.test.tsx:48: policyDir:
  '/test/workspace/.gemini/policies',
- packages/cli/src/ui/components/PolicyUpdateDialog.test.tsx:71:
  expect(output).toContain('Location: /test/workspace/.gemini/policies');
- packages/cli/src/ui/components/SettingsDialog.test.tsx:658: user:
  createSettingsFile('/mock/home/.gemini/settings.json'),
- packages/cli/src/ui/components/SettingsDialog.test.tsx:701: workspace:
  createSettingsFile('/mock/workspace/.gemini/settings.json'),
- packages/cli/src/ui/components/SettingsDialog.test.tsx:734:
  '/mock/workspace/.gemini/settings.json',
- packages/cli/src/ui/components/StatusDisplay.tsx:34:
  geminiMdFileCount={uiState.geminiMdFileCount}
- packages/cli/src/ui/components/Tips.test.tsx:14: { fileCount: 0, description:
  'renders all tips including GEMINI.md tip' },
- packages/cli/src/ui/components/Tips.test.tsx:15: { fileCount: 5, description:
  'renders fewer tips when GEMINI.md exists' },
- packages/cli/src/ui/components/Tips.tsx:24: 1. Create
  <Text bold>GEMINI.md</Text> files to customize your
- packages/cli/src/ui/components/**snapshots**/AlternateBufferQuittingDisplay.test.tsx.snap:15: 1.
  Create GEMINI.md files to customize your interactions
- packages/cli/src/ui/components/**snapshots**/AlternateBufferQuittingDisplay.test.tsx.snap:38: 1.
  Create GEMINI.md files to customize your interactions
- packages/cli/src/ui/components/**snapshots**/AlternateBufferQuittingDisplay.test.tsx.snap:69: 1.
  Create GEMINI.md files to customize your interactions
- packages/cli/src/ui/components/**snapshots**/AlternateBufferQuittingDisplay.test.tsx.snap:88: 1.
  Create GEMINI.md files to customize your interactions
- packages/cli/src/ui/components/**snapshots**/AlternateBufferQuittingDisplay.test.tsx.snap:115: 1.
  Create GEMINI.md files to customize your interactions
- packages/cli/src/ui/components/**snapshots**/AlternateBufferQuittingDisplay.test.tsx.snap:138: 1.
  Create GEMINI.md files to customize your interactions
- packages/cli/src/ui/components/**snapshots**/AppHeader.test.tsx.snap:15: 1.
  Create GEMINI.md files to customize your interactions
- packages/cli/src/ui/components/**snapshots**/AppHeader.test.tsx.snap:34: 1.
  Create GEMINI.md files to customize your interactions
- packages/cli/src/ui/components/**snapshots**/AppHeader.test.tsx.snap:56: 1.
  Create GEMINI.md files to customize your interactions
- packages/cli/src/ui/components/**snapshots**/AppHeader.test.tsx.snap:78: 1.
  Create GEMINI.md files to customize your interactions
- packages/cli/src/ui/components/**snapshots**/AppHeaderIcon-AppHeader-Icon-Rendering-renders-the-default-icon-in-standard-terminals.snap.svg:26:
  <text x="90" y="189" fill="#ffffff" textLength="81" lengthAdjust="spacingAndGlyphs" font-weight="bold">GEMINI.md</text>
- packages/cli/src/ui/components/**snapshots**/AppHeaderIcon-AppHeader-Icon-Rendering-renders-the-symmetric-icon-in-Apple-Terminal.snap.svg:27:
  <text x="90" y="189" fill="#ffffff" textLength="81" lengthAdjust="spacingAndGlyphs" font-weight="bold">GEMINI.md</text>
- packages/cli/src/ui/components/**snapshots**/AppHeaderIcon.test.tsx.snap:15: 1.
  Create GEMINI.md files to customize your interactions
- packages/cli/src/ui/components/**snapshots**/AppHeaderIcon.test.tsx.snap:33: 1.
  Create GEMINI.md files to customize your interactions
- packages/cli/src/ui/components/**snapshots**/BackgroundTaskDisplay.test.tsx.snap:8:
  │ Log: ~/.gemini/tmp/background-processes/background-1001.log │
- packages/cli/src/ui/components/**snapshots**/BackgroundTaskDisplay.test.tsx.snap:23:
  │ Log: ~/.gemini/tmp/background-processes/background-1003.log │
- packages/cli/src/ui/components/**snapshots**/BackgroundTaskDisplay.test.tsx.snap:38:
  │ Log: ~/.gemini/tmp/background-processes/background-1003.log │
- packages/cli/src/ui/components/**snapshots**/BackgroundTaskDisplay.test.tsx.snap:47:
  │ Log: ~/.gemini/tmp/background-processes/background-1001.log │
- packages/cli/src/ui/components/**snapshots**/BackgroundTaskDisplay.test.tsx.snap:56:
  │ Log: ~/.gemini/tmp/background-processes/background-1001.log │
- packages/cli/src/ui/components/**snapshots**/BackgroundTaskDisplay.test.tsx.snap:70:
  │ Log: ~/.gemini/tmp/background-processes/background-1001.log │
- packages/cli/src/ui/components/**snapshots**/BackgroundTaskDisplay.test.tsx.snap:84:
  │ Log: ~/.gemini/tmp/background-processes/background-1002.log │
- packages/cli/src/ui/components/**snapshots**/ContextSummaryDisplay.test.tsx.snap:9:
  " 1 open file (F4 to view) · 1 GEMINI.md file · 1 MCP server · 1 skill
- packages/cli/src/ui/components/**snapshots**/ContextSummaryDisplay.test.tsx.snap:14:
  " 1 open file (F4 to view) · 1 GEMINI.md file · 1 MCP server · 1 skill
- packages/cli/src/ui/components/**snapshots**/HooksDialog.test.tsx.snap:58: │
  Source: /mock/path/GEMINI.md | Matcher: shell_exec | Sequential | Timeout: 30s
  │
- packages/cli/src/ui/components/**snapshots**/HooksDialog.test.tsx.snap:86: │
  Source: /mock/path/GEMINI.md | Matcher: shell_exec | Sequential | Timeout: 30s
  │
- packages/cli/src/ui/components/**snapshots**/HooksDialog.test.tsx.snap:114: │
  Source: /mock/path/GEMINI.md | Command: run-hook1 │
- packages/cli/src/ui/components/**snapshots**/HooksDialog.test.tsx.snap:118: │
  Source: /mock/path/GEMINI.md | Command: run-hook2 │
- packages/cli/src/ui/components/**snapshots**/HooksDialog.test.tsx.snap:124: │
  Source: /mock/path/GEMINI.md | Command: run-hook3 │
- packages/cli/src/ui/components/**snapshots**/HooksDialog.test.tsx.snap:152: │
  Source: /mock/path/GEMINI.md | Command: run-test-hook │
- packages/cli/src/ui/components/**snapshots**/Notifications.test.tsx.snap:12:
  /mock/home/.gemini/settings.json and remove the entry for "screenReader". This
  will disappear on
- packages/cli/src/ui/components/**snapshots**/PolicyUpdateDialog.test.tsx.snap:7:
  │ Location: /test/workspace/.gemini/policies │
- packages/cli/src/ui/components/**snapshots**/Tips.test.tsx.snap:3:
  exports['Tips > 'renders all tips including GEMINI.md …' 1'] = '
- packages/cli/src/ui/components/**snapshots**/Tips.test.tsx.snap:6: 1. Create
  GEMINI.md files to customize your interactions
- packages/cli/src/ui/components/**snapshots**/Tips.test.tsx.snap:13:
  exports['Tips > 'renders fewer tips when GEMINI.md exi…' 1'] = '
- packages/cli/src/ui/components/messages/ToolConfirmationMessage.tsx:1011:
  ~/.gemini/policies/auto-saved.toml
- packages/cli/src/ui/components/messages/**snapshots**/ToolConfirmationMessage.test.tsx.snap:13: 3.
  Allow for this file in all future sessions ~/.gemini/policies/auto-saved.toml
- packages/cli/src/ui/constants/tips.ts:39: 'Toggle respect for .geminiignore
  files in context (/settings)…',
- packages/cli/src/ui/constants/tips.ts:142: 'Create a project-specific
  GEMINI.md file with /init',
- packages/cli/src/ui/constants/tips.ts:147: 'Reload instructional context from
  GEMINI.md files with /memory reload',
- packages/cli/src/ui/constants/tips.ts:148: 'List the paths of the GEMINI.md
  files in use with /memory list',
- packages/cli/src/ui/hooks/atCommandProcessor.test.ts:848: it('should process
  non-ignored files when .geminiignore is present', async () => {
- packages/cli/src/ui/hooks/useFlickerDetector.test.ts:25: GEMINI_DIR:
  '.gemini',
- packages/cli/src/ui/hooks/useFolderTrust.test.ts:166: text: 'This folder is
  untrusted, project settings, hooks, MCPs, and GEMINI.md files will not be
  applied for this folder.\nUse the '/permissions' command to change the trust
  level.',
- packages/cli/src/ui/hooks/useFolderTrust.ts:74: text: 'This folder is
  untrusted, project settings, hooks, MCPs, and GEMINI.md files will not be
  applied for this folder.\nUse the '/permissions' command to change the trust
  level.',
- packages/cli/src/ui/hooks/useGeminiStream.test.tsx:431: workspace: { path:
  '/workspace/.gemini/settings.json', settings: {} },
- packages/cli/src/ui/hooks/useShellHistory.test.ts:44: return
  '/test/home/.gemini/settings.json';
- packages/cli/src/ui/hooks/useVoiceMode.ts:169: 'Cloud voice mode requires a
  GEMINI_API_KEY. Please set it in your environment or ~/.gemini/.env.',
- packages/cli/src/ui/utils/**snapshots**/borderStyles-MainContent-tool-group-border-SVG-snapshots-should-render-SVG-snapshot-for-a-pending-search-dialog-google_web_search-.snap.svg:26:
  <text x="90" y="172" fill="#ffffff" textLength="81" lengthAdjust="spacingAndGlyphs" font-weight="bold">GEMINI.md</text>
- packages/cli/src/ui/utils/**snapshots**/borderStyles-MainContent-tool-group-border-SVG-snapshots-should-render-SVG-snapshot-for-a-shell-tool.snap.svg:26:
  <text x="90" y="172" fill="#ffffff" textLength="81" lengthAdjust="spacingAndGlyphs" font-weight="bold">GEMINI.md</text>
- packages/cli/src/ui/utils/**snapshots**/borderStyles-MainContent-tool-group-border-SVG-snapshots-should-render-SVG-snapshot-for-an-empty-slice-following-a-search-tool.snap.svg:26:
  <text x="90" y="172" fill="#ffffff" textLength="81" lengthAdjust="spacingAndGlyphs" font-weight="bold">GEMINI.md</text>
- packages/cli/src/ui/utils/**snapshots**/borderStyles.test.tsx.snap:14: 1.
  Create GEMINI.md files to customize your interactions
- packages/cli/src/ui/utils/**snapshots**/borderStyles.test.tsx.snap:37: 1.
  Create GEMINI.md files to customize your interactions
- packages/cli/src/ui/utils/**snapshots**/borderStyles.test.tsx.snap:60: 1.
  Create GEMINI.md files to customize your interactions
- packages/cli/src/utils/agentSettings.test.ts:32: path: opts.userPath ??
  '/home/user/.gemini/settings.json',
- packages/cli/src/utils/agentSettings.test.ts:37: path: opts.workspacePath ??
  '/project/.gemini/settings.json',
- packages/cli/src/utils/featureToggleUtils.test.ts:31: path: opts.userPath ??
  '/home/user/.gemini/settings.json',
- packages/cli/src/utils/featureToggleUtils.test.ts:35: path: opts.workspacePath
  ?? '/project/.gemini/settings.json',
- packages/cli/src/utils/logCleanup.ts:18: \* Scans
  ~/.gemini/tmp/background-processes/ for .log files.
- packages/cli/src/utils/relaunch.test.ts:368: delete
  process.env['GEMINI_CLI_AUTH_OVERRIDE'];
- packages/cli/src/utils/relaunch.test.ts:380:
  expect(process.env['GEMINI_CLI_AUTH_OVERRIDE']).toBe('login_with_google');
- packages/cli/src/utils/relaunch.ts:71: delete
  process.env['GEMINI_CLI_AUTH_OVERRIDE'];
- packages/cli/src/utils/relaunch.ts:73: delete
  newEnv['GEMINI_CLI_AUTH_OVERRIDE'];
- packages/cli/src/utils/relaunch.ts:87: process.env['GEMINI_CLI_AUTH_OVERRIDE']
  = msg.authType;
- packages/cli/src/utils/relaunch.ts:89: newEnv['GEMINI_CLI_AUTH_OVERRIDE'] =
  msg.authType;
- packages/cli/src/utils/sandbox-macos-permissive-open.sb:187: (subpath
  (string-append (param "HOME_DIR") "/.gemini"))
- packages/cli/src/utils/sandbox-macos-permissive-open.sb:201: (literal
  (string-append (param "HOME_DIR") "/.gemini/oauth_creds.json"))
- packages/cli/src/utils/sandbox-macos-permissive-open.sb:202: (literal
  (string-append (param "HOME_DIR") "/.gemini/gemini-credentials.json"))
- packages/cli/src/utils/sandbox-macos-permissive-open.sb:203: (literal
  (string-append (param "HOME_DIR") "/.gemini/mcp-oauth-tokens.json"))
- packages/cli/src/utils/sandbox-macos-permissive-open.sb:204: (literal
  (string-append (param "HOME_DIR") "/.gemini/a2a-oauth-tokens.json"))
- packages/cli/src/utils/sandbox-macos-permissive-open.sb:205: (literal
  (string-append (param "HOME_DIR") "/.gemini/google_accounts.json"))
- packages/cli/src/utils/sandbox-macos-permissive-open.sb:206: (literal
  (string-append (param "HOME_DIR") "/.gemini/trusted_hooks.json"))
- packages/cli/src/utils/sandbox-macos-permissive-open.sb:207: (literal
  (string-append (param "HOME_DIR") "/.gemini/trustedFolders.json"))
- packages/cli/src/utils/sandbox-macos-permissive-open.sb:208: (literal
  (string-append (param "HOME_DIR") "/.gemini/policy_integrity.json"))
- packages/cli/src/utils/sandbox-macos-permissive-proxied.sb:190: (subpath
  (string-append (param "HOME_DIR") "/.gemini"))
- packages/cli/src/utils/sandbox-macos-permissive-proxied.sb:204: (literal
  (string-append (param "HOME_DIR") "/.gemini/oauth_creds.json"))
- packages/cli/src/utils/sandbox-macos-permissive-proxied.sb:205: (literal
  (string-append (param "HOME_DIR") "/.gemini/gemini-credentials.json"))
- packages/cli/src/utils/sandbox-macos-permissive-proxied.sb:206: (literal
  (string-append (param "HOME_DIR") "/.gemini/mcp-oauth-tokens.json"))
- packages/cli/src/utils/sandbox-macos-permissive-proxied.sb:207: (literal
  (string-append (param "HOME_DIR") "/.gemini/a2a-oauth-tokens.json"))
- packages/cli/src/utils/sandbox-macos-permissive-proxied.sb:208: (literal
  (string-append (param "HOME_DIR") "/.gemini/google_accounts.json"))
- packages/cli/src/utils/sandbox-macos-permissive-proxied.sb:209: (literal
  (string-append (param "HOME_DIR") "/.gemini/trusted_hooks.json"))
- packages/cli/src/utils/sandbox-macos-permissive-proxied.sb:210: (literal
  (string-append (param "HOME_DIR") "/.gemini/trustedFolders.json"))
- packages/cli/src/utils/sandbox-macos-permissive-proxied.sb:211: (literal
  (string-append (param "HOME_DIR") "/.gemini/policy_integrity.json"))
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:126: it('does not allow
  writes to HOME_DIR/.gemini', () => {
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:130: '(subpath
  (string-append (param "HOME_DIR") "/.gemini"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:137: '(subpath
  (string-append (param "HOME_DIR") "/.gemini"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:145: '(literal
  (string-append (param "HOME_DIR") "/.gemini/oauth_creds.json"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:148: '(literal
  (string-append (param "HOME_DIR") "/.gemini/gemini-credentials.json"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:151: '(literal
  (string-append (param "HOME_DIR") "/.gemini/mcp-oauth-tokens.json"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:154: '(literal
  (string-append (param "HOME_DIR") "/.gemini/a2a-oauth-tokens.json"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:157: '(literal
  (string-append (param "HOME_DIR") "/.gemini/google_accounts.json"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:160: '(literal
  (string-append (param "HOME_DIR") "/.gemini/trusted_hooks.json"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:163: '(literal
  (string-append (param "HOME_DIR") "/.gemini/trustedFolders.json"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:166: '(literal
  (string-append (param "HOME_DIR") "/.gemini/policy_integrity.json"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:189: '(literal
  (string-append (param "HOME_DIR") "/.gemini/settings.json"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:192: '(literal
  (string-append (param "HOME_DIR") "/.gemini/keybindings.json"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:207: it('does not allow
  broad read access to ~/.gemini subpath', () => {
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:211: '(subpath
  (string-append (param "HOME_DIR") "/.gemini"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:245: '(subpath
  (string-append (param "HOME_DIR") "/.gemini"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:252: '(literal
  (string-append (param "HOME_DIR") "/.gemini/oauth_creds.json"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:255: '(literal
  (string-append (param "HOME_DIR") "/.gemini/google_accounts.json"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:258: '(literal
  (string-append (param "HOME_DIR") "/.gemini/trusted_hooks.json"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:261: '(literal
  (string-append (param "HOME_DIR") "/.gemini/trustedFolders.json"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:264: '(literal
  (string-append (param "HOME_DIR") "/.gemini/policy_integrity.json"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:280: '(literal
  (string-append (param "HOME_DIR") "/.gemini/settings.json"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:283: '(literal
  (string-append (param "HOME_DIR") "/.gemini/keybindings.json"))',
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:288: it('does not
  contain broad .gemini subpath read rule in embedded strict content', () => {
- packages/cli/src/utils/sandbox-macos-profiles.test.ts:296: '(subpath
  (string-append (param "HOME_DIR") "/.gemini"))',
- packages/cli/src/utils/sandbox-macos-restrictive-open.sb:9: (literal
  (string-append (param "HOME_DIR") "/.gemini/settings.json"))
- packages/cli/src/utils/sandbox-macos-restrictive-open.sb:10: (literal
  (string-append (param "HOME_DIR") "/.gemini/keybindings.json"))
- packages/cli/src/utils/sandbox-macos-restrictive-open.sb:151: (subpath
  (string-append (param "HOME_DIR") "/.gemini"))
- packages/cli/src/utils/sandbox-macos-restrictive-open.sb:165: (literal
  (string-append (param "HOME_DIR") "/.gemini/oauth_creds.json"))
- packages/cli/src/utils/sandbox-macos-restrictive-open.sb:166: (literal
  (string-append (param "HOME_DIR") "/.gemini/gemini-credentials.json"))
- packages/cli/src/utils/sandbox-macos-restrictive-open.sb:167: (literal
  (string-append (param "HOME_DIR") "/.gemini/mcp-oauth-tokens.json"))
- packages/cli/src/utils/sandbox-macos-restrictive-open.sb:168: (literal
  (string-append (param "HOME_DIR") "/.gemini/a2a-oauth-tokens.json"))
- packages/cli/src/utils/sandbox-macos-restrictive-open.sb:169: (literal
  (string-append (param "HOME_DIR") "/.gemini/google_accounts.json"))
- packages/cli/src/utils/sandbox-macos-restrictive-open.sb:170: (literal
  (string-append (param "HOME_DIR") "/.gemini/trusted_hooks.json"))
- packages/cli/src/utils/sandbox-macos-restrictive-open.sb:171: (literal
  (string-append (param "HOME_DIR") "/.gemini/trustedFolders.json"))
- packages/cli/src/utils/sandbox-macos-restrictive-open.sb:172: (literal
  (string-append (param "HOME_DIR") "/.gemini/policy_integrity.json"))
- packages/cli/src/utils/sandbox-macos-restrictive-proxied.sb:9: (literal
  (string-append (param "HOME_DIR") "/.gemini/settings.json"))
- packages/cli/src/utils/sandbox-macos-restrictive-proxied.sb:10: (literal
  (string-append (param "HOME_DIR") "/.gemini/keybindings.json"))
- packages/cli/src/utils/sandbox-macos-restrictive-proxied.sb:153: (subpath
  (string-append (param "HOME_DIR") "/.gemini"))
- packages/cli/src/utils/sandbox-macos-restrictive-proxied.sb:167: (literal
  (string-append (param "HOME_DIR") "/.gemini/oauth_creds.json"))
- packages/cli/src/utils/sandbox-macos-restrictive-proxied.sb:168: (literal
  (string-append (param "HOME_DIR") "/.gemini/gemini-credentials.json"))
- packages/cli/src/utils/sandbox-macos-restrictive-proxied.sb:169: (literal
  (string-append (param "HOME_DIR") "/.gemini/mcp-oauth-tokens.json"))
- packages/cli/src/utils/sandbox-macos-restrictive-proxied.sb:170: (literal
  (string-append (param "HOME_DIR") "/.gemini/a2a-oauth-tokens.json"))
- packages/cli/src/utils/sandbox-macos-restrictive-proxied.sb:171: (literal
  (string-append (param "HOME_DIR") "/.gemini/google_accounts.json"))
- packages/cli/src/utils/sandbox-macos-restrictive-proxied.sb:172: (literal
  (string-append (param "HOME_DIR") "/.gemini/trusted_hooks.json"))
- packages/cli/src/utils/sandbox-macos-restrictive-proxied.sb:173: (literal
  (string-append (param "HOME_DIR") "/.gemini/trustedFolders.json"))
- packages/cli/src/utils/sandbox-macos-restrictive-proxied.sb:174: (literal
  (string-append (param "HOME_DIR") "/.gemini/policy_integrity.json"))
- packages/cli/src/utils/sandbox-macos-strict-open.sb:13: (literal
  (string-append (param "HOME_DIR") "/.gemini/settings.json"))
- packages/cli/src/utils/sandbox-macos-strict-open.sb:14: (literal
  (string-append (param "HOME_DIR") "/.gemini/keybindings.json"))
- packages/cli/src/utils/sandbox-macos-strict-open.sb:183: (subpath
  (string-append (param "HOME_DIR") "/.gemini"))
- packages/cli/src/utils/sandbox-macos-strict-open.sb:197: (literal
  (string-append (param "HOME_DIR") "/.gemini/oauth_creds.json"))
- packages/cli/src/utils/sandbox-macos-strict-open.sb:198: (literal
  (string-append (param "HOME_DIR") "/.gemini/gemini-credentials.json"))
- packages/cli/src/utils/sandbox-macos-strict-open.sb:199: (literal
  (string-append (param "HOME_DIR") "/.gemini/mcp-oauth-tokens.json"))
- packages/cli/src/utils/sandbox-macos-strict-open.sb:200: (literal
  (string-append (param "HOME_DIR") "/.gemini/a2a-oauth-tokens.json"))
- packages/cli/src/utils/sandbox-macos-strict-open.sb:201: (literal
  (string-append (param "HOME_DIR") "/.gemini/google_accounts.json"))
- packages/cli/src/utils/sandbox-macos-strict-open.sb:202: (literal
  (string-append (param "HOME_DIR") "/.gemini/trusted_hooks.json"))
- packages/cli/src/utils/sandbox-macos-strict-open.sb:203: (literal
  (string-append (param "HOME_DIR") "/.gemini/trustedFolders.json"))
- packages/cli/src/utils/sandbox-macos-strict-open.sb:204: (literal
  (string-append (param "HOME_DIR") "/.gemini/policy_integrity.json"))
- packages/cli/src/utils/sandbox-macos-strict-proxied.sb:13: (literal
  (string-append (param "HOME_DIR") "/.gemini/settings.json"))
- packages/cli/src/utils/sandbox-macos-strict-proxied.sb:14: (literal
  (string-append (param "HOME_DIR") "/.gemini/keybindings.json"))
- packages/cli/src/utils/sandbox-macos-strict-proxied.sb:185: (subpath
  (string-append (param "HOME_DIR") "/.gemini"))
- packages/cli/src/utils/sandbox-macos-strict-proxied.sb:199: (literal
  (string-append (param "HOME_DIR") "/.gemini/oauth_creds.json"))
- packages/cli/src/utils/sandbox-macos-strict-proxied.sb:200: (literal
  (string-append (param "HOME_DIR") "/.gemini/gemini-credentials.json"))
- packages/cli/src/utils/sandbox-macos-strict-proxied.sb:201: (literal
  (string-append (param "HOME_DIR") "/.gemini/mcp-oauth-tokens.json"))
- packages/cli/src/utils/sandbox-macos-strict-proxied.sb:202: (literal
  (string-append (param "HOME_DIR") "/.gemini/a2a-oauth-tokens.json"))
- packages/cli/src/utils/sandbox-macos-strict-proxied.sb:203: (literal
  (string-append (param "HOME_DIR") "/.gemini/google_accounts.json"))
- packages/cli/src/utils/sandbox-macos-strict-proxied.sb:204: (literal
  (string-append (param "HOME_DIR") "/.gemini/trusted_hooks.json"))
- packages/cli/src/utils/sandbox-macos-strict-proxied.sb:205: (literal
  (string-append (param "HOME_DIR") "/.gemini/trustedFolders.json"))
- packages/cli/src/utils/sandbox-macos-strict-proxied.sb:206: (literal
  (string-append (param "HOME_DIR") "/.gemini/policy_integrity.json"))
- packages/cli/src/utils/sandbox.test.ts:114: GEMINI_DIR: '.gemini',
- packages/cli/src/utils/sandbox.test.ts:318: path.join(homedir(), '.gemini',
  'sandbox-macos-custom-test.sb'),
- packages/cli/src/utils/sandbox.test.ts:356: path.join(homedir(), '.gemini',
  'sandbox-macos-custom-test.sb'),
- packages/cli/src/utils/sandbox.test.ts:361: it('should fall back to project
  .gemini directory when user profile is missing', async () => {
- packages/cli/src/utils/sandbox.test.ts:367: s.includes(path.join('.gemini',
  'sandbox-macos-custom-test.sb')) &&
- packages/cli/src/utils/sandbox.test.ts:368: !s.includes(path.join(homedir(),
  '.gemini'))
- packages/cli/src/utils/sandbox.test.ts:406: path.join('.gemini',
  'sandbox-macos-custom-test.sb'),
- packages/cli/src/utils/sandbox.test.ts:1016:
  expect.stringMatching(/[\\/]home[\\/]node[\\/]\.gemini:rw$/),
- packages/cli/src/utils/sandbox.test.ts:1059:
  expect.not.arrayContaining(['/home/user/.gemini:/home/node/.gemini']),
- packages/cli/src/utils/sandbox.test.ts:1070:
  /gemini-sandbox.\*:[\\/]home[\\/]node[\\/]\.gemini:rw$/,
- packages/cli/src/utils/sandbox.test.ts:1167: vi.stubEnv('SANDBOX_MOUNTS',
  '/home/user/.gemini:/mnt:rw');
- packages/cli/src/utils/sandbox.test.ts:1223: const targetDir =
  path.resolve('/home/user/.gemini');
- packages/cli/src/utils/sandbox.test.ts:1336: allowedPaths:
  ['/home/user/.gemini', '/safe/extra/path'],
- packages/cli/src/utils/sandbox.test.ts:1380: typeof arg === 'string' &&
  arg.includes('/home/user/.gemini:'),
- packages/cli/src/utils/sandbox.test.ts:1890:
  '/home/node/.gemini/${IDE_BRIDGE_HELPER_FILENAME}',
- packages/cli/src/utils/sandbox.test.ts:1905: helperPathInContainer:
  '/home/node/.gemini/${IDE_BRIDGE_HELPER_FILENAME}',
- packages/cli/src/utils/sandbox.ts:150: // if profile name is not recognized,
  look in user-level ~/.gemini first,
- packages/cli/src/utils/sandbox.ts:151: // then fall back to project-level
  .gemini. path.basename() strips any
- packages/cli/src/utils/sandbox.ts:545: // We STRICTLY do NOT mount ~/.gemini
  root directory or sensitive credential files
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:144: (subpath (string-append
  (param "HOME_DIR") "/.gemini"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:156: (literal (string-append
  (param "HOME_DIR") "/.gemini/oauth_creds.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:157: (literal (string-append
  (param "HOME_DIR") "/.gemini/gemini-credentials.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:158: (literal (string-append
  (param "HOME_DIR") "/.gemini/mcp-oauth-tokens.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:159: (literal (string-append
  (param "HOME_DIR") "/.gemini/a2a-oauth-tokens.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:160: (literal (string-append
  (param "HOME_DIR") "/.gemini/google_accounts.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:161: (literal (string-append
  (param "HOME_DIR") "/.gemini/trusted_hooks.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:162: (literal (string-append
  (param "HOME_DIR") "/.gemini/trustedFolders.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:163: (literal (string-append
  (param "HOME_DIR") "/.gemini/policy_integrity.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:311: (subpath (string-append
  (param "HOME_DIR") "/.gemini"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:323: (literal (string-append
  (param "HOME_DIR") "/.gemini/oauth_creds.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:324: (literal (string-append
  (param "HOME_DIR") "/.gemini/gemini-credentials.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:325: (literal (string-append
  (param "HOME_DIR") "/.gemini/mcp-oauth-tokens.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:326: (literal (string-append
  (param "HOME_DIR") "/.gemini/a2a-oauth-tokens.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:327: (literal (string-append
  (param "HOME_DIR") "/.gemini/google_accounts.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:328: (literal (string-append
  (param "HOME_DIR") "/.gemini/trusted_hooks.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:329: (literal (string-append
  (param "HOME_DIR") "/.gemini/trustedFolders.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:330: (literal (string-append
  (param "HOME_DIR") "/.gemini/policy_integrity.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:346: (literal (string-append
  (param "HOME_DIR") "/.gemini/settings.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:347: (literal (string-append
  (param "HOME_DIR") "/.gemini/keybindings.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:459: (subpath (string-append
  (param "HOME_DIR") "/.gemini"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:471: (literal (string-append
  (param "HOME_DIR") "/.gemini/oauth_creds.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:472: (literal (string-append
  (param "HOME_DIR") "/.gemini/gemini-credentials.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:473: (literal (string-append
  (param "HOME_DIR") "/.gemini/mcp-oauth-tokens.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:474: (literal (string-append
  (param "HOME_DIR") "/.gemini/a2a-oauth-tokens.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:475: (literal (string-append
  (param "HOME_DIR") "/.gemini/google_accounts.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:476: (literal (string-append
  (param "HOME_DIR") "/.gemini/trusted_hooks.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:477: (literal (string-append
  (param "HOME_DIR") "/.gemini/trustedFolders.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:478: (literal (string-append
  (param "HOME_DIR") "/.gemini/policy_integrity.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:494: (literal (string-append
  (param "HOME_DIR") "/.gemini/settings.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:495: (literal (string-append
  (param "HOME_DIR") "/.gemini/keybindings.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:607: (subpath (string-append
  (param "HOME_DIR") "/.gemini"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:619: (literal (string-append
  (param "HOME_DIR") "/.gemini/oauth_creds.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:620: (literal (string-append
  (param "HOME_DIR") "/.gemini/gemini-credentials.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:621: (literal (string-append
  (param "HOME_DIR") "/.gemini/mcp-oauth-tokens.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:622: (literal (string-append
  (param "HOME_DIR") "/.gemini/a2a-oauth-tokens.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:623: (literal (string-append
  (param "HOME_DIR") "/.gemini/google_accounts.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:624: (literal (string-append
  (param "HOME_DIR") "/.gemini/trusted_hooks.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:625: (literal (string-append
  (param "HOME_DIR") "/.gemini/trustedFolders.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:626: (literal (string-append
  (param "HOME_DIR") "/.gemini/policy_integrity.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:645: (literal (string-append
  (param "HOME_DIR") "/.gemini/settings.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:646: (literal (string-append
  (param "HOME_DIR") "/.gemini/keybindings.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:781: (subpath (string-append
  (param "HOME_DIR") "/.gemini"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:793: (literal (string-append
  (param "HOME_DIR") "/.gemini/oauth_creds.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:794: (literal (string-append
  (param "HOME_DIR") "/.gemini/gemini-credentials.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:795: (literal (string-append
  (param "HOME_DIR") "/.gemini/mcp-oauth-tokens.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:796: (literal (string-append
  (param "HOME_DIR") "/.gemini/a2a-oauth-tokens.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:797: (literal (string-append
  (param "HOME_DIR") "/.gemini/google_accounts.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:798: (literal (string-append
  (param "HOME_DIR") "/.gemini/trusted_hooks.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:799: (literal (string-append
  (param "HOME_DIR") "/.gemini/trustedFolders.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:800: (literal (string-append
  (param "HOME_DIR") "/.gemini/policy_integrity.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:819: (literal (string-append
  (param "HOME_DIR") "/.gemini/settings.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:820: (literal (string-append
  (param "HOME_DIR") "/.gemini/keybindings.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:955: (subpath (string-append
  (param "HOME_DIR") "/.gemini"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:967: (literal (string-append
  (param "HOME_DIR") "/.gemini/oauth_creds.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:968: (literal (string-append
  (param "HOME_DIR") "/.gemini/gemini-credentials.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:969: (literal (string-append
  (param "HOME_DIR") "/.gemini/mcp-oauth-tokens.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:970: (literal (string-append
  (param "HOME_DIR") "/.gemini/a2a-oauth-tokens.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:971: (literal (string-append
  (param "HOME_DIR") "/.gemini/google_accounts.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:972: (literal (string-append
  (param "HOME_DIR") "/.gemini/trusted_hooks.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:973: (literal (string-append
  (param "HOME_DIR") "/.gemini/trustedFolders.json"))
- packages/cli/src/utils/sandboxBuiltinProfiles.ts:974: (literal (string-append
  (param "HOME_DIR") "/.gemini/policy_integrity.json"))
- packages/cli/src/utils/sandboxUtils.test.ts:34: GEMINI_DIR: '.gemini',
- packages/cli/src/utils/sandboxUtils.test.ts:131:
  expect(args[2]).toContain('source .gemini/sandbox.bashrc');
- packages/cli/src/utils/sandboxUtils.test.ts:266: it('should detect ~/.gemini
  directory path', () => {
- packages/cli/src/utils/sandboxUtils.test.ts:268:
  expect(isSensitiveHostPath('/home/testuser/.gemini')).toBe(true);
- packages/cli/src/utils/sandboxUtils.test.ts:269:
  expect(isSensitiveHostPath('/home/testuser/.gemini/settings.json')).toBe(
- packages/cli/src/utils/sandboxUtils.test.ts:272:
  expect(isSensitiveHostPath('~/.gemini')).toBe(true);
- packages/cli/src/utils/sandboxUtils.test.ts:323: return path.join(homeDir,
  '.gemini');
- packages/cli/src/utils/sandboxUtils.test.ts:345:
  expect(isSensitiveHostPath('/home/testuser/.gemini')).toBe(true);
- packages/cli/src/utils/sandboxUtils.test.ts:358:
  isSensitiveHostPath(path.join(homeDir, '.gemini', 'non-existent-sub')),
- packages/cli/src/utils/sandboxUtils.test.ts:382:
  isSensitiveHostPath(path.join(homeDir, '.gemini', 'non-existent-sub')),
- packages/cli/src/utils/sandboxUtils.test.ts:389: it('should detect broken
  symlinks pointing into ~/.gemini as sensitive', () => {
- packages/cli/src/utils/sandboxUtils.test.ts:392: const targetFile =
  path.join(homeDir, '.gemini', 'trusted_hooks.json');
- packages/cli/src/utils/sandboxUtils.test.ts:491:
  expect(isSensitiveHostPath(path.join(process.cwd(), '.gemini'))).toBe(
- packages/cli/src/utils/sandboxUtils.test.ts:498:
  expect(isSensitiveHostPath('~/.gemini')).toBe(true);
- packages/cli/src/utils/sandboxUtils.test.ts:596:
  isCredentialOrSensitivePath('/home/user/.gemini/oauth_creds.json'),
- packages/cli/src/utils/sandboxUtils.test.ts:599:
  isCredentialOrSensitivePath('/home/user/.gemini/google_accounts.json'),
- packages/cli/src/utils/sandboxUtils.test.ts:603:
  '/home/user/.gemini/gemini-credentials.json',
- packages/cli/src/utils/sandboxUtils.test.ts:607:
  isCredentialOrSensitivePath('/home/user/.gemini/mcp-oauth-tokens.json'),
- packages/cli/src/utils/sandboxUtils.test.ts:610:
  isCredentialOrSensitivePath('/home/user/.gemini/a2a-oauth-tokens.json'),
- packages/cli/src/utils/sandboxUtils.test.ts:613:
  isCredentialOrSensitivePath('/home/user/.gemini/trusted_hooks.json'),
- packages/cli/src/utils/sandboxUtils.test.ts:616:
  isCredentialOrSensitivePath('/home/user/.gemini/trustedFolders.json'),
- packages/cli/src/utils/sandboxUtils.test.ts:619:
  isCredentialOrSensitivePath('/home/user/.gemini/trustedfolders.json'),
- packages/cli/src/utils/sandboxUtils.test.ts:622:
  isCredentialOrSensitivePath('/home/user/.gemini/policy_integrity.json'),
- packages/cli/src/utils/sandboxUtils.test.ts:628:
  isCredentialOrSensitivePath('/home/user/.gemini/custom-tokens.json'),
- packages/cli/src/utils/sandboxUtils.test.ts:630:
  expect(isCredentialOrSensitivePath('/home/user/.gemini/token.json')).toBe(
- packages/cli/src/utils/sandboxUtils.test.ts:634:
  isCredentialOrSensitivePath('/home/user/.gemini/github-token'),
- packages/cli/src/utils/sandboxUtils.test.ts:637:
  isCredentialOrSensitivePath('/home/user/.gemini/api.credentials'),
- packages/cli/src/utils/sandboxUtils.test.ts:640:
  isCredentialOrSensitivePath('/home/user/.gemini/user_creds.json'),
- packages/cli/src/utils/sandboxUtils.test.ts:643:
  isCredentialOrSensitivePath('/home/user/.gemini/user_cred.json'),
- packages/cli/src/utils/sandboxUtils.test.ts:645:
  expect(isCredentialOrSensitivePath('/home/user/.gemini/.env')).toBe(true);
- packages/cli/src/utils/sandboxUtils.test.ts:647:
  isCredentialOrSensitivePath('/home/user/.gemini/private.key'),
- packages/cli/src/utils/sandboxUtils.test.ts:649:
  expect(isCredentialOrSensitivePath('/home/user/.gemini/cert.pem')).toBe(
- packages/cli/src/utils/sandboxUtils.test.ts:654:
  '/home/user/.gemini/service-account-key.json',
- packages/cli/src/utils/sandboxUtils.test.ts:657:
  expect(isCredentialOrSensitivePath('/home/user/.gemini/history')).toBe(
- packages/cli/src/utils/sandboxUtils.test.ts:660:
  expect(isCredentialOrSensitivePath('/home/user/.gemini/tmp')).toBe(true);
- packages/cli/src/utils/sandboxUtils.test.ts:661:
  expect(isCredentialOrSensitivePath('/home/user/.gemini/bin')).toBe(true);
- packages/cli/src/utils/sandboxUtils.test.ts:666:
  isCredentialOrSensitivePath('/home/user/.gemini/settings.json'),
- packages/cli/src/utils/sandboxUtils.test.ts:669:
  isCredentialOrSensitivePath('/home/user/.gemini/keybindings.json'),
- packages/cli/src/utils/sandboxUtils.test.ts:671:
  expect(isCredentialOrSensitivePath('/home/user/.gemini/commands')).toBe(
- packages/cli/src/utils/sandboxUtils.test.ts:674:
  expect(isCredentialOrSensitivePath('/home/user/.gemini/skills')).toBe(
- packages/cli/src/utils/sandboxUtils.test.ts:677:
  expect(isCredentialOrSensitivePath('/home/user/.gemini/policies')).toBe(
- packages/cli/src/utils/sandboxUtils.test.ts:680:
  expect(isCredentialOrSensitivePath('/home/user/.gemini/agents')).toBe(
- packages/cli/src/utils/sandboxUtils.test.ts:688:
  '/home/user/.gemini/commands/setup-credentials.sh',
- packages/cli/src/utils/sandboxUtils.test.ts:693:
  '/home/user/.gemini/skills/credential-helper.js',
- packages/cli/src/utils/sandboxUtils.test.ts:700:
  isCredentialOrSensitivePath('/home/user/.gemini/monkey.json'),
- packages/cli/src/utils/sandboxUtils.test.ts:703:
  isCredentialOrSensitivePath('/home/user/.gemini/sacred.json'),
- packages/cli/src/utils/sandboxUtils.test.ts:706:
  isCredentialOrSensitivePath('/home/user/.gemini/commands/tokenized.js'),
- packages/cli/src/utils/sandboxUtils.test.ts:711: const rootDir =
  '/home/user/.gemini';
- packages/cli/src/utils/sandboxUtils.test.ts:713:
  isCredentialOrSensitivePath('/home/user/.gemini/commands/bin', rootDir),
- packages/cli/src/utils/sandboxUtils.test.ts:716:
  isCredentialOrSensitivePath('/home/user/.gemini/skills/tmp', rootDir),
- packages/cli/src/utils/sandboxUtils.test.ts:721: const rootDir =
  '/home/user/.gemini';
- packages/cli/src/utils/sandboxUtils.test.ts:728: const fakeHostSettingsDir =
  '/home/user/.gemini';
- packages/cli/src/utils/sandboxUtils.test.ts:752: const fakeHostSettingsDir =
  '/home/user/.gemini';
- packages/cli/src/utils/sandboxUtils.ts:148: \* into the sandbox container.
  This protects ~/.gemini, user home directories,
- packages/cli/src/utils/sandboxUtils.ts:161: hostPath === '~/.gemini' ||
- packages/cli/src/utils/sandboxUtils.ts:162: hostPath.startsWith('~/.gemini/')
  ||
- packages/cli/src/utils/sandboxUtils.ts:163: hostPath === '~\\.gemini' ||
- packages/cli/src/utils/sandboxUtils.ts:164:
  hostPath.startsWith('~\\.gemini\\')
- packages/cli/src/utils/sandboxUtils.ts:217: // Block mounting ~/.gemini,
  anything inside ~/.gemini, or any of its parent directories
- packages/cli/src/utils/skillSettings.test.ts:32: path: opts.userPath ??
  '/home/user/.gemini/settings.json',
- packages/cli/src/utils/skillSettings.test.ts:37: path: opts.workspacePath ??
  '/project/.gemini/settings.json',
- packages/cli/src/utils/skillUtils.test.ts:44: const linkedPath =
  path.join(tempDir, '.gemini/skills', 'test-skill');
- packages/cli/src/utils/skillUtils.test.ts:61: const targetDir =
  path.join(tempDir, '.gemini/skills');
- packages/cli/src/utils/skillUtils.test.ts:91: const linkedPath =
  path.join(tempDir, '.gemini/skills', 'test-skill');
- packages/cli/src/utils/skillUtils.test.ts:138: const installedPath =
  path.join(tempDir, '.gemini/skills', 'weather-skill');
- packages/cli/src/utils/skillUtils.test.ts:167: const installedPath =
  path.join(tempDir, '.gemini/skills', 'test-skill');
- packages/cli/src/utils/skillUtils.test.ts:196: const installedPath =
  path.join(tempDir, '.gemini/skills', 'test-skill');
- packages/cli/src/utils/skillUtils.test.ts:203: const skillsDir =
  path.join(tempDir, '.gemini/skills');
- packages/cli/src/utils/skillUtils.test.ts:234: const skillsDir =
  path.join(tempDir, '.gemini/skills');
- packages/cli/src/utils/skillUtils.test.ts:259: const skillsDir =
  path.join(tempDir, '.gemini/skills');
- packages/cli/src/utils/skillUtils.test.ts:272: const skillsDir =
  path.join(tempDir, '.gemini/skills');
- packages/cli/src/utils/skillUtils.test.ts:275: const siblingDir =
  path.join(tempDir, '.gemini/skills-attacker');
- packages/cli/src/utils/skillUtils.test.ts:352: const resolvedTarget =
  path.resolve(tempDir, '.gemini/skills');
- packages/cli/src/utils/skillUtils.test.ts:375: const resolvedTarget =
  path.resolve(tempDir, '.gemini/skills');
- packages/cli/src/utils/skillUtils.test.ts:398: const resolvedTarget =
  path.resolve(tempDir, '.gemini/skills');
- packages/cli/src/utils/worktreeSetup.test.ts:58: path:
  '/mock/project/.gemini/worktrees/my-feature',
- packages/cli/src/utils/worktreeSetup.test.ts:80:
  '/mock/project/.gemini/worktrees/my-feature',
- packages/cli/src/utils/worktreeSetup.test.ts:88: path:
  '/mock/project/.gemini/worktrees/generated-name',
- packages/core/src/agents/agent-scheduler.ts:74: geminiClient:
  config.geminiClient,
- packages/core/src/agents/browser/browserManager.test.ts:401: // Persistent
  mode should set the default --userDataDir under ~/.gemini
- packages/core/src/agents/browser/browserManager.ts:38: // Default browser
  profile directory name within ~/.gemini/
- packages/core/src/agents/browser/browserManager.ts:611: // - "persistent":
  Persistent profile at ~/.gemini/cli-browser-profile/ (default)
- packages/core/src/agents/browser/browserManager.ts:660: // Default persistent
  profile lives under ~/.gemini/cli-browser-profile
- packages/core/src/agents/local-executor.test.ts:556:
  expect(executionContext.geminiClient).toBe(extendedContext.geminiClient);
- packages/core/src/agents/local-executor.ts:150: geminiClient:
  this.context.geminiClient,
- packages/core/src/agents/registry.ts:173: // Load project-level agents:
  .gemini/agents/ (relative to Project Root)
- packages/core/src/agents/registry.ts:238: // Load user-level agents:
  ~/.gemini/agents/
- packages/core/src/agents/registry_acknowledgement.test.ts:73:
  '/project/.gemini/agents',
- packages/core/src/agents/registry_acknowledgement.test.ts:81: if (dir ===
  '/project/.gemini/agents') {
- packages/core/src/agents/registry_acknowledgement.test.ts:121: if (dir ===
  '/project/.gemini/agents') {
- packages/core/src/agents/registry_acknowledgement.test.ts:144: if (dir ===
  '/project/.gemini/agents') {
- packages/core/src/agents/skill-extraction-agent.test.ts:25: '## Workspace
  Skills (.gemini/skills — do NOT duplicate)\n- **existing-skill**: Existing
  description';
- packages/core/src/agents/skill-extraction-agent.test.ts:101:
  expect(prompt).toContain('~/.gemini/GEMINI.md');
- packages/core/src/agents/skill-extraction-agent.test.ts:105:
  'Project/workspace shared instructions (GEMINI.md and similar files',
- packages/core/src/agents/skill-extraction-agent.ts:66: ' file
  ~/.gemini/GEMINI.md. No other files in ~/.gemini/ are',
- packages/core/src/agents/skill-extraction-agent.ts:78: 'Project/workspace
  shared instructions (GEMINI.md and similar files under the',
- packages/core/src/agents/skill-extraction-agent.ts:82: 'NEVER directly edit
  MEMORY.md, GEMINI.md, ~/.gemini/GEMINI.md, settings,',
- packages/core/src/code_assist/oauth-credential-storage.test.ts:67: const
  oldFilePath = '/mock/home/.gemini/oauth.json';
- packages/core/src/commands/init.test.ts:11: it('returns info if GEMINI.md
  already exists', () => {
- packages/core/src/commands/init.test.ts:21: it('returns submit_prompt if
  GEMINI.md does not exist', () => {
- packages/core/src/commands/init.ts:15: 'A GEMINI.md file already exists in
  this directory. No changes were made.',
- packages/core/src/commands/init.ts:22: You are an AI agent that brings the
  power of Gemini directly into the terminal. Your task is to analyze the
  current directory and generate a comprehensive GEMINI.md file to be used as
  instructional context for future interactions.
- packages/core/src/commands/init.ts:38: **GEMINI.md Content Generation:**
- packages/core/src/commands/init.ts:54: Write the complete content to the
  \'GEMINI.md\' file. The output must be well-formatted Markdown.
- packages/core/src/commands/memory.test.ts:130: const filePaths =
  ['/path/to/GEMINI.md', '/other/path/GEMINI.md'];
- packages/core/src/commands/memory.test.ts:139: 'There are 2 GEMINI.md file(s)
  in use:',
- packages/core/src/commands/memory.test.ts:153: expect(result.content).toBe('No
  GEMINI.md files in use.');
- packages/core/src/commands/memory.test.ts:167: expect(result.content).toBe('No
  GEMINI.md files in use.');
- packages/core/src/commands/memory.test.ts:407:
  buildCreationPatch(path.join(projectRoot, 'GEMINI.md'), 'Hi.\n'),
- packages/core/src/commands/memory.test.ts:467: // Same defense for the global
  tier: only ~/.gemini/GEMINI.md is allowed.
- packages/core/src/commands/memory.test.ts:493: path.join(globalMemoryDir,
  'GEMINI.md', 'nested.md'),
- packages/core/src/commands/memory.test.ts:702: it('applies a global creation
  patch to ~/.gemini/GEMINI.md', async () => {
- packages/core/src/commands/memory.test.ts:703: const target =
  path.join(globalMemoryDir, 'GEMINI.md');
- packages/core/src/commands/memory.test.ts:729: it('applies a global update
  patch to ~/.gemini/GEMINI.md', async () => {
- packages/core/src/commands/memory.test.ts:730: const target =
  path.join(globalMemoryDir, 'GEMINI.md');
- packages/core/src/commands/memory.test.ts:756: const target =
  path.join(globalMemoryDir, 'GEMINI.md');
- packages/core/src/commands/memory.test.ts:792: path.join(globalMemoryDir,
  'GEMINI.md'),
- packages/core/src/commands/memory.test.ts:913: it('rejects global patches that
  target anything other than ~/.gemini/GEMINI.md', async () => {
- packages/core/src/commands/memory.test.ts:926: // Sibling .md files in
  ~/.gemini/ are also not allowed.
- packages/core/src/commands/memory.test.ts:948: path.join(globalMemoryDir,
  'GEMINI.md', 'nested.md'),
- packages/core/src/commands/memory.test.ts:975:
  fs.access(path.join(globalMemoryDir, 'GEMINI.md', 'nested.md')),
- packages/core/src/commands/memory.test.ts:1065:
  expect(result.message).toBe('Moved "my-skill" to ~/.gemini/skills.');
- packages/core/src/commands/memory.test.ts:1086:
  expect(result.message).toBe('Moved "my-skill" to .gemini/skills.');
- packages/core/src/commands/memory.ts:86: content = 'There are
  ${fileCount} GEMINI.md file(s) in use:\n\n${filePaths.join(
- packages/core/src/commands/memory.ts:90: content = 'No GEMINI.md files in
  use.';
- packages/core/src/commands/memory.ts:262: destination === 'global' ?
  '~/.gemini/skills' : '.gemini/skills';
- packages/core/src/config/config-agents-reload.test.ts:40: // Create the
  .gemini/agents directory structure
- packages/core/src/config/config-agents-reload.test.ts:41: await
  fs.mkdir(path.join(tmpDir, '.gemini', 'agents'), { recursive: true });
- packages/core/src/config/config-agents-reload.test.ts:51: const agentPath =
  path.join(tmpDir, '.gemini', 'agents', '${agentName}.md');
- packages/core/src/config/config-agents-reload.test.ts:112: const agentPath =
  path.join(tmpDir, '.gemini', 'agents', '${agentName}.md');
- packages/core/src/config/config-agents-reload.test.ts:154: const agentPath =
  path.join(tmpDir, '.gemini', 'agents', '${agentName}.md');
- packages/core/src/config/config-agents-reload.test.ts:196: const agentPath =
  path.join(tmpDir, '.gemini', 'agents', '${agentName}.md');
- packages/core/src/config/config.test.ts:164: getCurrentGeminiMdFilename:
  vi.fn(() => 'GEMINI.md'),
- packages/core/src/config/config.test.ts:858:
  expect(spreadContext.geminiClient).toBeDefined();
- packages/core/src/config/config.test.ts:867:
  expect(spreadContext.geminiClient).toBe(config.geminiClient);
- packages/core/src/config/config.test.ts:984:
  loopContext.geminiClient.stripThoughtsFromHistory,
- packages/core/src/config/config.test.ts:1004:
  loopContext.geminiClient.stripThoughtsFromHistory,
- packages/core/src/config/config.test.ts:1024:
  loopContext.geminiClient.stripThoughtsFromHistory,
- packages/core/src/config/config.test.ts:3689: getLoadedPaths:
  vi.fn().mockReturnValue(new Set(['/path/to/GEMINI.md'])),
- packages/core/src/config/config.test.ts:3745:
  expect(config.getGeminiMdFilePaths()).toEqual(['/path/to/GEMINI.md']);
- packages/core/src/config/config.test.ts:3749: it('should NOT add the global
  ~/.gemini directory to the workspace', async () => {
- packages/core/src/config/config.test.ts:3750: // Memory does not broaden the
  workspace to include the global ~/.gemini/
- packages/core/src/config/config.test.ts:3752: // ~/.gemini/GEMINI.md via the
  surgical isPathAllowed allowlist instead.
- packages/core/src/config/config.test.ts:3768: it('should allow isPathAllowed
  to write the global ~/.gemini/GEMINI.md file', async () => {
- packages/core/src/config/config.test.ts:3770: // preferences to
  ~/.gemini/GEMINI.md, so the agent must be able to edit
- packages/core/src/config/config.test.ts:3785: 'GEMINI.md',
- packages/core/src/config/config.test.ts:3790: it('should NOT allow
  isPathAllowed to write other files under ~/.gemini/ (least privilege)', async
  () => {
- packages/core/src/config/config.test.ts:3791: // The allowlist is surgical:
  only ~/.gemini/GEMINI.md is reachable.
- packages/core/src/config/config.test.ts:3993: const workspaceMemoryPath =
  path.join('/tmp/test', 'GEMINI.md');
- packages/core/src/config/config.ts:1097: this.geminiMdFileCount =
  params.geminiMdFileCount ?? 0;
- packages/core/src/config/config.ts:1098: this.geminiMdFilePaths =
  params.geminiMdFilePaths ?? [];
- packages/core/src/config/config.ts:1441: this.geminiClient = new
  GeminiClient(this);
- packages/core/src/config/config.ts:1576: await this.geminiClient.initialize();
- packages/core/src/config/config.ts:1602:
  this.geminiClient.stripThoughtsFromHistory();
- packages/core/src/config/config.ts:1784: return this.geminiClient;
- packages/core/src/config/config.ts:1787: this.geminiClient = client;
- packages/core/src/config/config.ts:2593: if
  (this.geminiClient?.isInitialized()) {
- packages/core/src/config/config.ts:2594: await this.geminiClient.setTools();
- packages/core/src/config/config.ts:2595:
  this.geminiClient.updateSystemInstruction();
- packages/core/src/config/config.ts:2750: return this.geminiMdFileCount;
- packages/core/src/config/config.ts:2754: this.geminiMdFileCount = count;
- packages/core/src/config/config.ts:2761: return this.geminiMdFilePaths;
- packages/core/src/config/config.ts:2769: this.geminiMdFilePaths = paths;
- packages/core/src/config/config.ts:2847: if
  (this.geminiClient?.isInitialized()) {
- packages/core/src/config/config.ts:2848:
  this.geminiClient.clearCurrentSequenceModel();
- packages/core/src/config/config.ts:2849:
  this.geminiClient.setTools().catch((err) => {
- packages/core/src/config/config.ts:2972: return this.geminiClient;
- packages/core/src/config/config.ts:2977: \* Whenever the user memory
  (GEMINI.md files) is updated.
- packages/core/src/config/config.ts:2980: const geminiClient =
  this.geminiClient;
- packages/core/src/config/config.ts:3312: \* temporary directory, or is exactly
  the global personal '~/.gemini/GEMINI.md'
- packages/core/src/config/config.ts:3313: \* file (the latter is the only file
  under '~/.gemini/' that is reachable —
- packages/core/src/config/config.ts:3371: // Surgical allowlist: the global
  personal GEMINI.md file (and ONLY that
- packages/core/src/config/config.ts:3374: // allowlist the rest of
  '~/.gemini/'.
- packages/core/src/config/config.ts:4240: const client = this.geminiClient;
- packages/core/src/config/config.ts:4258: this.geminiClient?.dispose();
- packages/core/src/config/constants.ts:37: export const
  IMPERIO_PRO_IGNORE_FILE_NAME = '.geminiignore';
- packages/core/src/config/extensions/integrity.test.ts:28: GEMINI_DIR:
  '.gemini',
- packages/core/src/config/extensions/integrity.test.ts:93:
  path.join('/mock/home', '.gemini', 'integrity.key'),
- packages/core/src/config/path-validation.test.ts:36: const globalGeminiDir =
  path.join(os.homedir(), '.gemini');
- packages/core/src/config/path-validation.test.ts:48: it('should allow access
  to a file under ~/.gemini once that directory is added to the workspace', ()
  => {
- packages/core/src/config/path-validation.test.ts:49: // Use settings.json
  rather than GEMINI.md as the example: the latter is
- packages/core/src/config/path-validation.test.ts:57: // under ~/.gemini/.
- packages/core/src/config/storage.test.ts:92: it('returns path to
  ~/.gemini/settings.json', () => {
- packages/core/src/config/storage.test.ts:102: // .gemini falls back for
  backward compatibility
- packages/core/src/config/storage.test.ts:124: it('getWorkspaceSettingsPath
  returns project/.gemini/settings.json', () => {
- packages/core/src/config/storage.test.ts:129: it('getUserCommandsDir returns
  ~/.gemini/commands', () => {
- packages/core/src/config/storage.test.ts:134: it('getProjectCommandsDir
  returns project/.gemini/commands', () => {
- packages/core/src/config/storage.test.ts:139: it('getUserSkillsDir returns
  ~/.gemini/skills', () => {
- packages/core/src/config/storage.test.ts:144: it('getProjectSkillsDir returns
  project/.gemini/skills', () => {
- packages/core/src/config/storage.test.ts:149: it('getUserAgentsDir returns
  ~/.gemini/agents', () => {
- packages/core/src/config/storage.test.ts:154: it('getProjectAgentsDir returns
  project/.gemini/agents', () => {
- packages/core/src/config/storage.test.ts:159: it('getProjectMemoryDir returns
  ~/.gemini/tmp/<identifier>/memory', async () => {
- packages/core/src/config/storage.test.ts:171: it('getMcpOAuthTokensPath
  returns ~/.gemini/mcp-oauth-tokens.json', () => {
- packages/core/src/config/storage.test.ts:180: it('getGlobalBinDir returns
  ~/.gemini/tmp/bin', () => {
- packages/core/src/config/storage.test.ts:185: it('getProjectTempPlansDir
  returns ~/.gemini/tmp/<identifier>/plans when no sessionId is provided', async
  () => {
- packages/core/src/config/storage.test.ts:192: it('getProjectTempPlansDir
  returns ~/.gemini/tmp/<identifier>/<sessionId>/plans when sessionId is
  provided', async () => {
- packages/core/src/config/storage.test.ts:204: it('getProjectTempTrackerDir
  returns ~/.gemini/tmp/<identifier>/tracker when no sessionId is provided',
  async () => {
- packages/core/src/config/storage.test.ts:211: it('getProjectTempTrackerDir
  returns ~/.gemini/tmp/<identifier>/<sessionId>/tracker when sessionId is
  provided', async () => {
- packages/core/src/config/storage.test.ts:544: it('routes getGlobalRuntimeDir
  to ~/.cache/.gemini under macOS Seatbelt (sandbox-exec)', () => {
- packages/core/src/config/storage.ts:99: // Under macOS Seatbelt
  (sandbox-exec), writing to the user's home .gemini
- packages/core/src/config/storage.ts:111: // directory at the global Imperio
  Pro config location (/home/node/.gemini).
- packages/core/src/config/storage.ts:512: return
  path.join(this.getExtensionsDir(), 'gemini-extension.json');
- packages/core/src/context/memoryContextManager.test.ts:54:
  .mockReturnValue('/home/user/.gemini/memory/test-project'),
- packages/core/src/context/memoryContextManager.test.ts:74: const globalPaths =
  ['/home/user/.gemini/GEMINI.md'];
- packages/core/src/context/memoryContextManager.test.ts:75: const envPaths =
  ['/app/GEMINI.md'];
- packages/core/src/context/memoryContextManager.test.ts:118: '/app/GEMINI.md',
- packages/core/src/context/memoryContextManager.test.ts:121:
  '/app/src/GEMINI.md',
- packages/core/src/context/memoryContextManager.test.ts:124: { filePath:
  '/app/GEMINI.md', content: 'content' },
- packages/core/src/context/memoryContextManager.test.ts:125: { filePath:
  '/app/src/GEMINI.md', content: 'env content' },
- packages/core/src/context/memoryContextManager.test.ts:138:
  '/home/user/.gemini/GEMINI.md',
- packages/core/src/context/memoryContextManager.test.ts:141: { filePath:
  '/home/user/.gemini/GEMINI.md', content: 'Global Content' },
- packages/core/src/context/memoryContextManager.test.ts:154: const globalPaths
  = ['/home/user/.gemini/GEMINI.md'];
- packages/core/src/context/memoryContextManager.test.ts:155: const envPaths =
  ['/app/gemini.md', '/app/GEMINI.md'];
- packages/core/src/context/memoryContextManager.test.ts:168: paths:
  ['/home/user/.gemini/GEMINI.md', '/app/gemini.md'],
- packages/core/src/context/memoryContextManager.test.ts:173: { filePath:
  '/home/user/.gemini/GEMINI.md', content: 'Global Content' },
- packages/core/src/context/memoryContextManager.test.ts:183:
  '/home/user/.gemini/GEMINI.md',
- packages/core/src/context/memoryContextManager.test.ts:185: '/app/GEMINI.md',
- packages/core/src/context/memoryContextManager.test.ts:189:
  ['/home/user/.gemini/GEMINI.md', '/app/gemini.md'],
- packages/core/src/context/memoryContextManager.test.ts:202: files: [{ path:
  '/app/src/GEMINI.md', content: 'Src Content' }],
- packages/core/src/context/memoryContextManager.test.ts:223:
  '/app/src/GEMINI.md',
- packages/core/src/context/testing/contextTestUtils.ts:186:
  '/tmp/.gemini/trace',
- packages/core/src/context/testing/contextTestUtils.ts:187:
  '/tmp/.gemini/tool-outputs',
- packages/core/src/context/toolDistillationService.ts:274: const
  summaryResponse = await this.geminiClient.generateContent(
- packages/core/src/context/tracer.test.ts:98: const traceDir =
  path.join(tmpDir, '.gemini');
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:44: - **Contextual
  Precedence:** Instructions found in \'GEMINI.md\' files are foundational
  mandates. They take absolute precedence over the general workflows and tool
  defaults described in this system prompt.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:183: - **Instruction
  and Memory Files:** You persist long-lived project context by editing markdown
  files directly with \'replace\' or \'write_file\'. There is no \'save_memory\'
  tool. The current contents of all loaded \'GEMINI.md\' files and the private
  project \'MEMORY.md\' index are already in your context — do not re-read them
  before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:184: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:185: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:187: - **Global
  Personal Memory** (\'/tmp/test-home/.gemini/GEMINI.md\'): Cross-project
  personal preferences and facts about the user that should follow them into
  every workspace (e.g. preferred testing framework across all projects,
  language preferences, coding-style defaults). Loaded automatically in every
  session. Keep entries concise and durable — never workspace-specific.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:189: - When the user
  states a **team-shared convention, architecture rule, or repo-wide workflow**
  ("our project uses X", "the team always Y", "for this repo, always Z"), update
  the relevant \'GEMINI.md\' file. Do **not** also write it into the private
  memory folder or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:190: - When the user
  states a **personal-to-them local setup, machine-specific note, or private
  workflow** for this codebase ("on my machine", "my local setup", "do not
  commit this"), save it under the private project memory folder. Do **not**
  also write it into a \'GEMINI.md\' file or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:191: - When the user
  states a **cross-project personal preference** that should follow them into
  every workspace ("I always prefer X", "across all my projects", "my personal
  coding style is Y", "in general I like Z"), update the global personal memory
  file. Do **not** also write it into a \'GEMINI.md\' file or the private memory
  folder.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:193: **Never
  duplicate or mirror the same fact across tiers** — each fact lives in exactly
  one file across all four tiers (project \'GEMINI.md\', subdirectory
  \'GEMINI.md\', private project memory, global personal memory). Do not add
  cross-references between any of them.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:194: **Inside the
  private memory folder:** \'MEMORY.md\' is the index for its sibling \'_.md\'
  notes **in that same folder only** — never use it to point at, summarize, or
  duplicate content from any \'GEMINI.md\' file. For brief facts, write the
  entry directly into \'MEMORY.md\'. When a note has substantial detail
  (multiple sections, procedures, or fields), put the detail in a sibling
  \'_.md\' file in the same folder and add a one-line pointer entry in
  \'MEMORY.md\'.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:244: - **Contextual
  Precedence:** Instructions found in \'GEMINI.md\' files are foundational
  mandates. They take absolute precedence over the general workflows and tool
  defaults described in this system prompt.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:389: - **Instruction
  and Memory Files:** You persist long-lived project context by editing markdown
  files directly with \'replace\' or \'write_file\'. There is no \'save_memory\'
  tool. The current contents of all loaded \'GEMINI.md\' files and the private
  project \'MEMORY.md\' index are already in your context — do not re-read them
  before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:390: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:391: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:393: - **Global
  Personal Memory** (\'/tmp/test-home/.gemini/GEMINI.md\'): Cross-project
  personal preferences and facts about the user that should follow them into
  every workspace (e.g. preferred testing framework across all projects,
  language preferences, coding-style defaults). Loaded automatically in every
  session. Keep entries concise and durable — never workspace-specific.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:395: - When the user
  states a **team-shared convention, architecture rule, or repo-wide workflow**
  ("our project uses X", "the team always Y", "for this repo, always Z"), update
  the relevant \'GEMINI.md\' file. Do **not** also write it into the private
  memory folder or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:396: - When the user
  states a **personal-to-them local setup, machine-specific note, or private
  workflow** for this codebase ("on my machine", "my local setup", "do not
  commit this"), save it under the private project memory folder. Do **not**
  also write it into a \'GEMINI.md\' file or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:397: - When the user
  states a **cross-project personal preference** that should follow them into
  every workspace ("I always prefer X", "across all my projects", "my personal
  coding style is Y", "in general I like Z"), update the global personal memory
  file. Do **not** also write it into a \'GEMINI.md\' file or the private memory
  folder.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:399: **Never
  duplicate or mirror the same fact across tiers** — each fact lives in exactly
  one file across all four tiers (project \'GEMINI.md\', subdirectory
  \'GEMINI.md\', private project memory, global personal memory). Do not add
  cross-references between any of them.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:400: **Inside the
  private memory folder:** \'MEMORY.md\' is the index for its sibling \'_.md\'
  notes **in that same folder only** — never use it to point at, summarize, or
  duplicate content from any \'GEMINI.md\' file. For brief facts, write the
  entry directly into \'MEMORY.md\'. When a note has substantial detail
  (multiple sections, procedures, or fields), put the detail in a sibling
  \'_.md\' file in the same folder and add a one-line pointer entry in
  \'MEMORY.md\'.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:511: - **Instruction
  and Memory Files:** You persist long-lived project context by editing markdown
  files directly with 'replace' or 'write_file'. There is no \'save_memory\'
  tool. The current contents of all loaded \'GEMINI.md\' files and the private
  project \'MEMORY.md\' index are already in your context — do not re-read them
  before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:512: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:513: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:515: Whenever the
  user tells you to "remember" something or states a durable personal workflow
  for this codebase, save it in the private project memory folder immediately.
  Put concise index entries in \'MEMORY.md\'; if more detail is useful, create
  or update a sibling \'\*.md\' note in the same folder and keep \'MEMORY.md\'
  as the pointer. Only update \'GEMINI.md\' files when the memory is a shared
  project instruction or convention that belongs in the repo. If it could be
  either tier, ask the user. Never save transient session state, summaries of
  code changes, bug fixes, or task-specific findings — these files are loaded
  into every session and must stay lean.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:570: - **Contextual
  Precedence:** Instructions found in \'GEMINI.md\' files are foundational
  mandates. They take absolute precedence over the general workflows and tool
  defaults described in this system prompt.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:709: - **Instruction
  and Memory Files:** You persist long-lived project context by editing markdown
  files directly with \'replace\' or \'write_file\'. There is no \'save_memory\'
  tool. The current contents of all loaded \'GEMINI.md\' files and the private
  project \'MEMORY.md\' index are already in your context — do not re-read them
  before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:710: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:711: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:713: - **Global
  Personal Memory** (\'/tmp/test-home/.gemini/GEMINI.md\'): Cross-project
  personal preferences and facts about the user that should follow them into
  every workspace (e.g. preferred testing framework across all projects,
  language preferences, coding-style defaults). Loaded automatically in every
  session. Keep entries concise and durable — never workspace-specific.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:715: - When the user
  states a **team-shared convention, architecture rule, or repo-wide workflow**
  ("our project uses X", "the team always Y", "for this repo, always Z"), update
  the relevant \'GEMINI.md\' file. Do **not** also write it into the private
  memory folder or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:716: - When the user
  states a **personal-to-them local setup, machine-specific note, or private
  workflow** for this codebase ("on my machine", "my local setup", "do not
  commit this"), save it under the private project memory folder. Do **not**
  also write it into a \'GEMINI.md\' file or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:717: - When the user
  states a **cross-project personal preference** that should follow them into
  every workspace ("I always prefer X", "across all my projects", "my personal
  coding style is Y", "in general I like Z"), update the global personal memory
  file. Do **not** also write it into a \'GEMINI.md\' file or the private memory
  folder.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:719: **Never
  duplicate or mirror the same fact across tiers** — each fact lives in exactly
  one file across all four tiers (project \'GEMINI.md\', subdirectory
  \'GEMINI.md\', private project memory, global personal memory). Do not add
  cross-references between any of them.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:720: **Inside the
  private memory folder:** \'MEMORY.md\' is the index for its sibling \'_.md\'
  notes **in that same folder only** — never use it to point at, summarize, or
  duplicate content from any \'GEMINI.md\' file. For brief facts, write the
  entry directly into \'MEMORY.md\'. When a note has substantial detail
  (multiple sections, procedures, or fields), put the detail in a sibling
  \'_.md\' file in the same folder and add a one-line pointer entry in
  \'MEMORY.md\'.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:770: - **Contextual
  Precedence:** Instructions found in \'GEMINI.md\' files are foundational
  mandates. They take absolute precedence over the general workflows and tool
  defaults described in this system prompt.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:893: - **Instruction
  and Memory Files:** You persist long-lived project context by editing markdown
  files directly with \'replace\' or \'write_file\'. There is no \'save_memory\'
  tool. The current contents of all loaded \'GEMINI.md\' files and the private
  project \'MEMORY.md\' index are already in your context — do not re-read them
  before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:894: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:895: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:897: - **Global
  Personal Memory** (\'/tmp/test-home/.gemini/GEMINI.md\'): Cross-project
  personal preferences and facts about the user that should follow them into
  every workspace (e.g. preferred testing framework across all projects,
  language preferences, coding-style defaults). Loaded automatically in every
  session. Keep entries concise and durable — never workspace-specific.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:899: - When the user
  states a **team-shared convention, architecture rule, or repo-wide workflow**
  ("our project uses X", "the team always Y", "for this repo, always Z"), update
  the relevant \'GEMINI.md\' file. Do **not** also write it into the private
  memory folder or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:900: - When the user
  states a **personal-to-them local setup, machine-specific note, or private
  workflow** for this codebase ("on my machine", "my local setup", "do not
  commit this"), save it under the private project memory folder. Do **not**
  also write it into a \'GEMINI.md\' file or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:901: - When the user
  states a **cross-project personal preference** that should follow them into
  every workspace ("I always prefer X", "across all my projects", "my personal
  coding style is Y", "in general I like Z"), update the global personal memory
  file. Do **not** also write it into a \'GEMINI.md\' file or the private memory
  folder.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:903: **Never
  duplicate or mirror the same fact across tiers** — each fact lives in exactly
  one file across all four tiers (project \'GEMINI.md\', subdirectory
  \'GEMINI.md\', private project memory, global personal memory). Do not add
  cross-references between any of them.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:904: **Inside the
  private memory folder:** \'MEMORY.md\' is the index for its sibling \'_.md\'
  notes **in that same folder only** — never use it to point at, summarize, or
  duplicate content from any \'GEMINI.md\' file. For brief facts, write the
  entry directly into \'MEMORY.md\'. When a note has substantial detail
  (multiple sections, procedures, or fields), put the detail in a sibling
  \'_.md\' file in the same folder and add a one-line pointer entry in
  \'MEMORY.md\'.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:912: # Contextual
  Instructions (GEMINI.md)
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:915: - **Global
  (~/.gemini/):** foundational user preferences. Apply these broadly.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:971: - **Contextual
  Precedence:** Instructions found in \'GEMINI.md\' files are foundational
  mandates. They take absolute precedence over the general workflows and tool
  defaults described in this system prompt.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1063: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with \'replace\' or \'write_file\'. There is
  no \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\'
  files and the private project \'MEMORY.md\' index are already in your context
  — do not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1064: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1065: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1067: - **Global
  Personal Memory** (\'/tmp/test-home/.gemini/GEMINI.md\'): Cross-project
  personal preferences and facts about the user that should follow them into
  every workspace (e.g. preferred testing framework across all projects,
  language preferences, coding-style defaults). Loaded automatically in every
  session. Keep entries concise and durable — never workspace-specific.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1069: - When the
  user states a **team-shared convention, architecture rule, or repo-wide
  workflow** ("our project uses X", "the team always Y", "for this repo, always
  Z"), update the relevant \'GEMINI.md\' file. Do **not** also write it into the
  private memory folder or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1070: - When the
  user states a **personal-to-them local setup, machine-specific note, or
  private workflow** for this codebase ("on my machine", "my local setup", "do
  not commit this"), save it under the private project memory folder. Do **not**
  also write it into a \'GEMINI.md\' file or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1071: - When the
  user states a **cross-project personal preference** that should follow them
  into every workspace ("I always prefer X", "across all my projects", "my
  personal coding style is Y", "in general I like Z"), update the global
  personal memory file. Do **not** also write it into a \'GEMINI.md\' file or
  the private memory folder.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1073: **Never
  duplicate or mirror the same fact across tiers** — each fact lives in exactly
  one file across all four tiers (project \'GEMINI.md\', subdirectory
  \'GEMINI.md\', private project memory, global personal memory). Do not add
  cross-references between any of them.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1074: **Inside the
  private memory folder:** \'MEMORY.md\' is the index for its sibling \'_.md\'
  notes **in that same folder only** — never use it to point at, summarize, or
  duplicate content from any \'GEMINI.md\' file. For brief facts, write the
  entry directly into \'MEMORY.md\'. When a note has substantial detail
  (multiple sections, procedures, or fields), put the detail in a sibling
  \'_.md\' file in the same folder and add a one-line pointer entry in
  \'MEMORY.md\'.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1124: - **Contextual
  Precedence:** Instructions found in \'GEMINI.md\' files are foundational
  mandates. They take absolute precedence over the general workflows and tool
  defaults described in this system prompt.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1216: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with \'replace\' or \'write_file\'. There is
  no \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\'
  files and the private project \'MEMORY.md\' index are already in your context
  — do not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1217: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1218: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1220: - **Global
  Personal Memory** (\'/tmp/test-home/.gemini/GEMINI.md\'): Cross-project
  personal preferences and facts about the user that should follow them into
  every workspace (e.g. preferred testing framework across all projects,
  language preferences, coding-style defaults). Loaded automatically in every
  session. Keep entries concise and durable — never workspace-specific.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1222: - When the
  user states a **team-shared convention, architecture rule, or repo-wide
  workflow** ("our project uses X", "the team always Y", "for this repo, always
  Z"), update the relevant \'GEMINI.md\' file. Do **not** also write it into the
  private memory folder or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1223: - When the
  user states a **personal-to-them local setup, machine-specific note, or
  private workflow** for this codebase ("on my machine", "my local setup", "do
  not commit this"), save it under the private project memory folder. Do **not**
  also write it into a \'GEMINI.md\' file or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1224: - When the
  user states a **cross-project personal preference** that should follow them
  into every workspace ("I always prefer X", "across all my projects", "my
  personal coding style is Y", "in general I like Z"), update the global
  personal memory file. Do **not** also write it into a \'GEMINI.md\' file or
  the private memory folder.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1226: **Never
  duplicate or mirror the same fact across tiers** — each fact lives in exactly
  one file across all four tiers (project \'GEMINI.md\', subdirectory
  \'GEMINI.md\', private project memory, global personal memory). Do not add
  cross-references between any of them.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1227: **Inside the
  private memory folder:** \'MEMORY.md\' is the index for its sibling \'_.md\'
  notes **in that same folder only** — never use it to point at, summarize, or
  duplicate content from any \'GEMINI.md\' file. For brief facts, write the
  entry directly into \'MEMORY.md\'. When a note has substantial detail
  (multiple sections, procedures, or fields), put the detail in a sibling
  \'_.md\' file in the same folder and add a one-line pointer entry in
  \'MEMORY.md\'.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1338: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with 'replace' or 'write_file'. There is no
  \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\' files
  and the private project \'MEMORY.md\' index are already in your context — do
  not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1339: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1340: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1342: Whenever the
  user tells you to "remember" something or states a durable personal workflow
  for this codebase, save it in the private project memory folder immediately.
  Put concise index entries in \'MEMORY.md\'; if more detail is useful, create
  or update a sibling \'\*.md\' note in the same folder and keep \'MEMORY.md\'
  as the pointer. Only update \'GEMINI.md\' files when the memory is a shared
  project instruction or convention that belongs in the repo. If it could be
  either tier, ask the user. Never save transient session state, summaries of
  code changes, bug fixes, or task-specific findings — these files are loaded
  into every session and must stay lean.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1458: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with 'replace' or 'write_file'. There is no
  \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\' files
  and the private project \'MEMORY.md\' index are already in your context — do
  not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1459: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1460: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1462: Whenever the
  user tells you to "remember" something or states a durable personal workflow
  for this codebase, save it in the private project memory folder immediately.
  Put concise index entries in \'MEMORY.md\'; if more detail is useful, create
  or update a sibling \'\*.md\' note in the same folder and keep \'MEMORY.md\'
  as the pointer. Only update \'GEMINI.md\' files when the memory is a shared
  project instruction or convention that belongs in the repo. If it could be
  either tier, ask the user. Never save transient session state, summaries of
  code changes, bug fixes, or task-specific findings — these files are loaded
  into every session and must stay lean.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1587: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with 'replace' or 'write_file'. There is no
  \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\' files
  and the private project \'MEMORY.md\' index are already in your context — do
  not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1588: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1589: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1591: Whenever the
  user tells you to "remember" something or states a durable personal workflow
  for this codebase, save it in the private project memory folder immediately.
  Put concise index entries in \'MEMORY.md\'; if more detail is useful, create
  or update a sibling \'\*.md\' note in the same folder and keep \'MEMORY.md\'
  as the pointer. Only update \'GEMINI.md\' files when the memory is a shared
  project instruction or convention that belongs in the repo. If it could be
  either tier, ask the user. Never save transient session state, summaries of
  code changes, bug fixes, or task-specific findings — these files are loaded
  into every session and must stay lean.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1720: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with 'replace' or 'write_file'. There is no
  \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\' files
  and the private project \'MEMORY.md\' index are already in your context — do
  not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1721: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1722: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1724: Whenever the
  user tells you to "remember" something or states a durable personal workflow
  for this codebase, save it in the private project memory folder immediately.
  Put concise index entries in \'MEMORY.md\'; if more detail is useful, create
  or update a sibling \'\*.md\' note in the same folder and keep \'MEMORY.md\'
  as the pointer. Only update \'GEMINI.md\' files when the memory is a shared
  project instruction or convention that belongs in the repo. If it could be
  either tier, ask the user. Never save transient session state, summaries of
  code changes, bug fixes, or task-specific findings — these files are loaded
  into every session and must stay lean.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1779: - **Contextual
  Precedence:** Instructions found in \'GEMINI.md\' files are foundational
  mandates. They take absolute precedence over the general workflows and tool
  defaults described in this system prompt.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1915: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with \'replace\' or \'write_file\'. There is
  no \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\'
  files and the private project \'MEMORY.md\' index are already in your context
  — do not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1916: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1917: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1919: - **Global
  Personal Memory** (\'/tmp/test-home/.gemini/GEMINI.md\'): Cross-project
  personal preferences and facts about the user that should follow them into
  every workspace (e.g. preferred testing framework across all projects,
  language preferences, coding-style defaults). Loaded automatically in every
  session. Keep entries concise and durable — never workspace-specific.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1921: - When the
  user states a **team-shared convention, architecture rule, or repo-wide
  workflow** ("our project uses X", "the team always Y", "for this repo, always
  Z"), update the relevant \'GEMINI.md\' file. Do **not** also write it into the
  private memory folder or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1922: - When the
  user states a **personal-to-them local setup, machine-specific note, or
  private workflow** for this codebase ("on my machine", "my local setup", "do
  not commit this"), save it under the private project memory folder. Do **not**
  also write it into a \'GEMINI.md\' file or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1923: - When the
  user states a **cross-project personal preference** that should follow them
  into every workspace ("I always prefer X", "across all my projects", "my
  personal coding style is Y", "in general I like Z"), update the global
  personal memory file. Do **not** also write it into a \'GEMINI.md\' file or
  the private memory folder.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1925: **Never
  duplicate or mirror the same fact across tiers** — each fact lives in exactly
  one file across all four tiers (project \'GEMINI.md\', subdirectory
  \'GEMINI.md\', private project memory, global personal memory). Do not add
  cross-references between any of them.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1926: **Inside the
  private memory folder:** \'MEMORY.md\' is the index for its sibling \'_.md\'
  notes **in that same folder only** — never use it to point at, summarize, or
  duplicate content from any \'GEMINI.md\' file. For brief facts, write the
  entry directly into \'MEMORY.md\'. When a note has substantial detail
  (multiple sections, procedures, or fields), put the detail in a sibling
  \'_.md\' file in the same folder and add a one-line pointer entry in
  \'MEMORY.md\'.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:1976: - **Contextual
  Precedence:** Instructions found in \'GEMINI.md\' files are foundational
  mandates. They take absolute precedence over the general workflows and tool
  defaults described in this system prompt.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2099: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with \'replace\' or \'write_file\'. There is
  no \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\'
  files and the private project \'MEMORY.md\' index are already in your context
  — do not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2100: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2101: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2103: - **Global
  Personal Memory** (\'/tmp/test-home/.gemini/GEMINI.md\'): Cross-project
  personal preferences and facts about the user that should follow them into
  every workspace (e.g. preferred testing framework across all projects,
  language preferences, coding-style defaults). Loaded automatically in every
  session. Keep entries concise and durable — never workspace-specific.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2105: - When the
  user states a **team-shared convention, architecture rule, or repo-wide
  workflow** ("our project uses X", "the team always Y", "for this repo, always
  Z"), update the relevant \'GEMINI.md\' file. Do **not** also write it into the
  private memory folder or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2106: - When the
  user states a **personal-to-them local setup, machine-specific note, or
  private workflow** for this codebase ("on my machine", "my local setup", "do
  not commit this"), save it under the private project memory folder. Do **not**
  also write it into a \'GEMINI.md\' file or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2107: - When the
  user states a **cross-project personal preference** that should follow them
  into every workspace ("I always prefer X", "across all my projects", "my
  personal coding style is Y", "in general I like Z"), update the global
  personal memory file. Do **not** also write it into a \'GEMINI.md\' file or
  the private memory folder.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2109: **Never
  duplicate or mirror the same fact across tiers** — each fact lives in exactly
  one file across all four tiers (project \'GEMINI.md\', subdirectory
  \'GEMINI.md\', private project memory, global personal memory). Do not add
  cross-references between any of them.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2110: **Inside the
  private memory folder:** \'MEMORY.md\' is the index for its sibling \'_.md\'
  notes **in that same folder only** — never use it to point at, summarize, or
  duplicate content from any \'GEMINI.md\' file. For brief facts, write the
  entry directly into \'MEMORY.md\'. When a note has substantial detail
  (multiple sections, procedures, or fields), put the detail in a sibling
  \'_.md\' file in the same folder and add a one-line pointer entry in
  \'MEMORY.md\'.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2164: - **Contextual
  Precedence:** Instructions found in \'GEMINI.md\' files are foundational
  mandates. They take absolute precedence over the general workflows and tool
  defaults described in this system prompt.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2287: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with \'replace\' or \'write_file\'. There is
  no \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\'
  files and the private project \'MEMORY.md\' index are already in your context
  — do not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2288: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2289: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2291: - **Global
  Personal Memory** (\'/tmp/test-home/.gemini/GEMINI.md\'): Cross-project
  personal preferences and facts about the user that should follow them into
  every workspace (e.g. preferred testing framework across all projects,
  language preferences, coding-style defaults). Loaded automatically in every
  session. Keep entries concise and durable — never workspace-specific.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2293: - When the
  user states a **team-shared convention, architecture rule, or repo-wide
  workflow** ("our project uses X", "the team always Y", "for this repo, always
  Z"), update the relevant \'GEMINI.md\' file. Do **not** also write it into the
  private memory folder or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2294: - When the
  user states a **personal-to-them local setup, machine-specific note, or
  private workflow** for this codebase ("on my machine", "my local setup", "do
  not commit this"), save it under the private project memory folder. Do **not**
  also write it into a \'GEMINI.md\' file or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2295: - When the
  user states a **cross-project personal preference** that should follow them
  into every workspace ("I always prefer X", "across all my projects", "my
  personal coding style is Y", "in general I like Z"), update the global
  personal memory file. Do **not** also write it into a \'GEMINI.md\' file or
  the private memory folder.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2297: **Never
  duplicate or mirror the same fact across tiers** — each fact lives in exactly
  one file across all four tiers (project \'GEMINI.md\', subdirectory
  \'GEMINI.md\', private project memory, global personal memory). Do not add
  cross-references between any of them.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2298: **Inside the
  private memory folder:** \'MEMORY.md\' is the index for its sibling \'_.md\'
  notes **in that same folder only** — never use it to point at, summarize, or
  duplicate content from any \'GEMINI.md\' file. For brief facts, write the
  entry directly into \'MEMORY.md\'. When a note has substantial detail
  (multiple sections, procedures, or fields), put the detail in a sibling
  \'_.md\' file in the same folder and add a one-line pointer entry in
  \'MEMORY.md\'.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2352: - **Contextual
  Precedence:** Instructions found in \'GEMINI.md\' files are foundational
  mandates. They take absolute precedence over the general workflows and tool
  defaults described in this system prompt.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2475: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with \'replace\' or \'write_file\'. There is
  no \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\'
  files and the private project \'MEMORY.md\' index are already in your context
  — do not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2476: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2477: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2479: - **Global
  Personal Memory** (\'/tmp/test-home/.gemini/GEMINI.md\'): Cross-project
  personal preferences and facts about the user that should follow them into
  every workspace (e.g. preferred testing framework across all projects,
  language preferences, coding-style defaults). Loaded automatically in every
  session. Keep entries concise and durable — never workspace-specific.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2481: - When the
  user states a **team-shared convention, architecture rule, or repo-wide
  workflow** ("our project uses X", "the team always Y", "for this repo, always
  Z"), update the relevant \'GEMINI.md\' file. Do **not** also write it into the
  private memory folder or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2482: - When the
  user states a **personal-to-them local setup, machine-specific note, or
  private workflow** for this codebase ("on my machine", "my local setup", "do
  not commit this"), save it under the private project memory folder. Do **not**
  also write it into a \'GEMINI.md\' file or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2483: - When the
  user states a **cross-project personal preference** that should follow them
  into every workspace ("I always prefer X", "across all my projects", "my
  personal coding style is Y", "in general I like Z"), update the global
  personal memory file. Do **not** also write it into a \'GEMINI.md\' file or
  the private memory folder.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2485: **Never
  duplicate or mirror the same fact across tiers** — each fact lives in exactly
  one file across all four tiers (project \'GEMINI.md\', subdirectory
  \'GEMINI.md\', private project memory, global personal memory). Do not add
  cross-references between any of them.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2486: **Inside the
  private memory folder:** \'MEMORY.md\' is the index for its sibling \'_.md\'
  notes **in that same folder only** — never use it to point at, summarize, or
  duplicate content from any \'GEMINI.md\' file. For brief facts, write the
  entry directly into \'MEMORY.md\'. When a note has substantial detail
  (multiple sections, procedures, or fields), put the detail in a sibling
  \'_.md\' file in the same folder and add a one-line pointer entry in
  \'MEMORY.md\'.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2536: - **Contextual
  Precedence:** Instructions found in \'GEMINI.md\' files are foundational
  mandates. They take absolute precedence over the general workflows and tool
  defaults described in this system prompt.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2659: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with \'replace\' or \'write_file\'. There is
  no \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\'
  files and the private project \'MEMORY.md\' index are already in your context
  — do not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2660: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2661: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2663: - **Global
  Personal Memory** (\'/tmp/test-home/.gemini/GEMINI.md\'): Cross-project
  personal preferences and facts about the user that should follow them into
  every workspace (e.g. preferred testing framework across all projects,
  language preferences, coding-style defaults). Loaded automatically in every
  session. Keep entries concise and durable — never workspace-specific.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2665: - When the
  user states a **team-shared convention, architecture rule, or repo-wide
  workflow** ("our project uses X", "the team always Y", "for this repo, always
  Z"), update the relevant \'GEMINI.md\' file. Do **not** also write it into the
  private memory folder or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2666: - When the
  user states a **personal-to-them local setup, machine-specific note, or
  private workflow** for this codebase ("on my machine", "my local setup", "do
  not commit this"), save it under the private project memory folder. Do **not**
  also write it into a \'GEMINI.md\' file or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2667: - When the
  user states a **cross-project personal preference** that should follow them
  into every workspace ("I always prefer X", "across all my projects", "my
  personal coding style is Y", "in general I like Z"), update the global
  personal memory file. Do **not** also write it into a \'GEMINI.md\' file or
  the private memory folder.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2669: **Never
  duplicate or mirror the same fact across tiers** — each fact lives in exactly
  one file across all four tiers (project \'GEMINI.md\', subdirectory
  \'GEMINI.md\', private project memory, global personal memory). Do not add
  cross-references between any of them.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2670: **Inside the
  private memory folder:** \'MEMORY.md\' is the index for its sibling \'_.md\'
  notes **in that same folder only** — never use it to point at, summarize, or
  duplicate content from any \'GEMINI.md\' file. For brief facts, write the
  entry directly into \'MEMORY.md\'. When a note has substantial detail
  (multiple sections, procedures, or fields), put the detail in a sibling
  \'_.md\' file in the same folder and add a one-line pointer entry in
  \'MEMORY.md\'.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2720: - **Contextual
  Precedence:** Instructions found in \'GEMINI.md\' files are foundational
  mandates. They take absolute precedence over the general workflows and tool
  defaults described in this system prompt.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2837: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with \'replace\' or \'write_file\'. There is
  no \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\'
  files and the private project \'MEMORY.md\' index are already in your context
  — do not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2838: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2839: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2841: - **Global
  Personal Memory** (\'/tmp/test-home/.gemini/GEMINI.md\'): Cross-project
  personal preferences and facts about the user that should follow them into
  every workspace (e.g. preferred testing framework across all projects,
  language preferences, coding-style defaults). Loaded automatically in every
  session. Keep entries concise and durable — never workspace-specific.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2843: - When the
  user states a **team-shared convention, architecture rule, or repo-wide
  workflow** ("our project uses X", "the team always Y", "for this repo, always
  Z"), update the relevant \'GEMINI.md\' file. Do **not** also write it into the
  private memory folder or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2844: - When the
  user states a **personal-to-them local setup, machine-specific note, or
  private workflow** for this codebase ("on my machine", "my local setup", "do
  not commit this"), save it under the private project memory folder. Do **not**
  also write it into a \'GEMINI.md\' file or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2845: - When the
  user states a **cross-project personal preference** that should follow them
  into every workspace ("I always prefer X", "across all my projects", "my
  personal coding style is Y", "in general I like Z"), update the global
  personal memory file. Do **not** also write it into a \'GEMINI.md\' file or
  the private memory folder.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2847: **Never
  duplicate or mirror the same fact across tiers** — each fact lives in exactly
  one file across all four tiers (project \'GEMINI.md\', subdirectory
  \'GEMINI.md\', private project memory, global personal memory). Do not add
  cross-references between any of them.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2848: **Inside the
  private memory folder:** \'MEMORY.md\' is the index for its sibling \'_.md\'
  notes **in that same folder only** — never use it to point at, summarize, or
  duplicate content from any \'GEMINI.md\' file. For brief facts, write the
  entry directly into \'MEMORY.md\'. When a note has substantial detail
  (multiple sections, procedures, or fields), put the detail in a sibling
  \'_.md\' file in the same folder and add a one-line pointer entry in
  \'MEMORY.md\'.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2898: - **Contextual
  Precedence:** Instructions found in \'GEMINI.md\' files are foundational
  mandates. They take absolute precedence over the general workflows and tool
  defaults described in this system prompt.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2989: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with \'replace\' or \'write_file\'. There is
  no \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\'
  files and the private project \'MEMORY.md\' index are already in your context
  — do not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2990: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2991: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2993: - **Global
  Personal Memory** (\'/tmp/test-home/.gemini/GEMINI.md\'): Cross-project
  personal preferences and facts about the user that should follow them into
  every workspace (e.g. preferred testing framework across all projects,
  language preferences, coding-style defaults). Loaded automatically in every
  session. Keep entries concise and durable — never workspace-specific.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2995: - When the
  user states a **team-shared convention, architecture rule, or repo-wide
  workflow** ("our project uses X", "the team always Y", "for this repo, always
  Z"), update the relevant \'GEMINI.md\' file. Do **not** also write it into the
  private memory folder or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2996: - When the
  user states a **personal-to-them local setup, machine-specific note, or
  private workflow** for this codebase ("on my machine", "my local setup", "do
  not commit this"), save it under the private project memory folder. Do **not**
  also write it into a \'GEMINI.md\' file or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2997: - When the
  user states a **cross-project personal preference** that should follow them
  into every workspace ("I always prefer X", "across all my projects", "my
  personal coding style is Y", "in general I like Z"), update the global
  personal memory file. Do **not** also write it into a \'GEMINI.md\' file or
  the private memory folder.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:2999: **Never
  duplicate or mirror the same fact across tiers** — each fact lives in exactly
  one file across all four tiers (project \'GEMINI.md\', subdirectory
  \'GEMINI.md\', private project memory, global personal memory). Do not add
  cross-references between any of them.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3000: **Inside the
  private memory folder:** \'MEMORY.md\' is the index for its sibling \'_.md\'
  notes **in that same folder only** — never use it to point at, summarize, or
  duplicate content from any \'GEMINI.md\' file. For brief facts, write the
  entry directly into \'MEMORY.md\'. When a note has substantial detail
  (multiple sections, procedures, or fields), put the detail in a sibling
  \'_.md\' file in the same folder and add a one-line pointer entry in
  \'MEMORY.md\'.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3050: - **Contextual
  Precedence:** Instructions found in \'GEMINI.md\' files are foundational
  mandates. They take absolute precedence over the general workflows and tool
  defaults described in this system prompt.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3173: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with \'replace\' or \'write_file\'. There is
  no \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\'
  files and the private project \'MEMORY.md\' index are already in your context
  — do not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3174: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3175: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3177: - **Global
  Personal Memory** (\'/tmp/test-home/.gemini/GEMINI.md\'): Cross-project
  personal preferences and facts about the user that should follow them into
  every workspace (e.g. preferred testing framework across all projects,
  language preferences, coding-style defaults). Loaded automatically in every
  session. Keep entries concise and durable — never workspace-specific.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3179: - When the
  user states a **team-shared convention, architecture rule, or repo-wide
  workflow** ("our project uses X", "the team always Y", "for this repo, always
  Z"), update the relevant \'GEMINI.md\' file. Do **not** also write it into the
  private memory folder or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3180: - When the
  user states a **personal-to-them local setup, machine-specific note, or
  private workflow** for this codebase ("on my machine", "my local setup", "do
  not commit this"), save it under the private project memory folder. Do **not**
  also write it into a \'GEMINI.md\' file or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3181: - When the
  user states a **cross-project personal preference** that should follow them
  into every workspace ("I always prefer X", "across all my projects", "my
  personal coding style is Y", "in general I like Z"), update the global
  personal memory file. Do **not** also write it into a \'GEMINI.md\' file or
  the private memory folder.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3183: **Never
  duplicate or mirror the same fact across tiers** — each fact lives in exactly
  one file across all four tiers (project \'GEMINI.md\', subdirectory
  \'GEMINI.md\', private project memory, global personal memory). Do not add
  cross-references between any of them.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3184: **Inside the
  private memory folder:** \'MEMORY.md\' is the index for its sibling \'_.md\'
  notes **in that same folder only** — never use it to point at, summarize, or
  duplicate content from any \'GEMINI.md\' file. For brief facts, write the
  entry directly into \'MEMORY.md\'. When a note has substantial detail
  (multiple sections, procedures, or fields), put the detail in a sibling
  \'_.md\' file in the same folder and add a one-line pointer entry in
  \'MEMORY.md\'.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3265: You are
  operating with a persistent file-based task tracking system located at
  \'/mock/.gemini/tmp/session/tracker\'. You must adhere to the following rules:
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3308: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with 'replace' or 'write_file'. There is no
  \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\' files
  and the private project \'MEMORY.md\' index are already in your context — do
  not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3309: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3310: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3312: Whenever the
  user tells you to "remember" something or states a durable personal workflow
  for this codebase, save it in the private project memory folder immediately.
  Put concise index entries in \'MEMORY.md\'; if more detail is useful, create
  or update a sibling \'\*.md\' note in the same folder and keep \'MEMORY.md\'
  as the pointer. Only update \'GEMINI.md\' files when the memory is a shared
  project instruction or convention that belongs in the repo. If it could be
  either tier, ask the user. Never save transient session state, summaries of
  code changes, bug fixes, or task-specific findings — these files are loaded
  into every session and must stay lean.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3367: - **Contextual
  Precedence:** Instructions found in \'GEMINI.md\' files are foundational
  mandates. They take absolute precedence over the general workflows and tool
  defaults described in this system prompt.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3457: You are
  operating with a persistent file-based task tracking system located at
  \'/mock/.gemini/tmp/session/tracker\'. You must adhere to the following rules:
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3503: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with \'replace\' or \'write_file\'. There is
  no \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\'
  files and the private project \'MEMORY.md\' index are already in your context
  — do not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3504: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3505: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3507: - **Global
  Personal Memory** (\'/tmp/test-home/.gemini/GEMINI.md\'): Cross-project
  personal preferences and facts about the user that should follow them into
  every workspace (e.g. preferred testing framework across all projects,
  language preferences, coding-style defaults). Loaded automatically in every
  session. Keep entries concise and durable — never workspace-specific.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3509: - When the
  user states a **team-shared convention, architecture rule, or repo-wide
  workflow** ("our project uses X", "the team always Y", "for this repo, always
  Z"), update the relevant \'GEMINI.md\' file. Do **not** also write it into the
  private memory folder or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3510: - When the
  user states a **personal-to-them local setup, machine-specific note, or
  private workflow** for this codebase ("on my machine", "my local setup", "do
  not commit this"), save it under the private project memory folder. Do **not**
  also write it into a \'GEMINI.md\' file or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3511: - When the
  user states a **cross-project personal preference** that should follow them
  into every workspace ("I always prefer X", "across all my projects", "my
  personal coding style is Y", "in general I like Z"), update the global
  personal memory file. Do **not** also write it into a \'GEMINI.md\' file or
  the private memory folder.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3513: **Never
  duplicate or mirror the same fact across tiers** — each fact lives in exactly
  one file across all four tiers (project \'GEMINI.md\', subdirectory
  \'GEMINI.md\', private project memory, global personal memory). Do not add
  cross-references between any of them.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3514: **Inside the
  private memory folder:** \'MEMORY.md\' is the index for its sibling \'_.md\'
  notes **in that same folder only** — never use it to point at, summarize, or
  duplicate content from any \'GEMINI.md\' file. For brief facts, write the
  entry directly into \'MEMORY.md\'. When a note has substantial detail
  (multiple sections, procedures, or fields), put the detail in a sibling
  \'_.md\' file in the same folder and add a one-line pointer entry in
  \'MEMORY.md\'.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3625: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with 'replace' or 'write_file'. There is no
  \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\' files
  and the private project \'MEMORY.md\' index are already in your context — do
  not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3626: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3627: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3629: Whenever the
  user tells you to "remember" something or states a durable personal workflow
  for this codebase, save it in the private project memory folder immediately.
  Put concise index entries in \'MEMORY.md\'; if more detail is useful, create
  or update a sibling \'\*.md\' note in the same folder and keep \'MEMORY.md\'
  as the pointer. Only update \'GEMINI.md\' files when the memory is a shared
  project instruction or convention that belongs in the repo. If it could be
  either tier, ask the user. Never save transient session state, summaries of
  code changes, bug fixes, or task-specific findings — these files are loaded
  into every session and must stay lean.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3746: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with 'replace' or 'write_file'. There is no
  \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\' files
  and the private project \'MEMORY.md\' index are already in your context — do
  not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3747: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3748: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3750: Whenever the
  user tells you to "remember" something or states a durable personal workflow
  for this codebase, save it in the private project memory folder immediately.
  Put concise index entries in \'MEMORY.md\'; if more detail is useful, create
  or update a sibling \'\*.md\' note in the same folder and keep \'MEMORY.md\'
  as the pointer. Only update \'GEMINI.md\' files when the memory is a shared
  project instruction or convention that belongs in the repo. If it could be
  either tier, ask the user. Never save transient session state, summaries of
  code changes, bug fixes, or task-specific findings — these files are loaded
  into every session and must stay lean.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3819: - **Contextual
  Precedence:** Instructions found in \'GEMINI.md\' files are foundational
  mandates. They take absolute precedence over the general workflows and tool
  defaults described in this system prompt.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3942: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with \'replace\' or \'write_file\'. There is
  no \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\'
  files and the private project \'MEMORY.md\' index are already in your context
  — do not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3943: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3944: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3946: - **Global
  Personal Memory** (\'/tmp/test-home/.gemini/GEMINI.md\'): Cross-project
  personal preferences and facts about the user that should follow them into
  every workspace (e.g. preferred testing framework across all projects,
  language preferences, coding-style defaults). Loaded automatically in every
  session. Keep entries concise and durable — never workspace-specific.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3948: - When the
  user states a **team-shared convention, architecture rule, or repo-wide
  workflow** ("our project uses X", "the team always Y", "for this repo, always
  Z"), update the relevant \'GEMINI.md\' file. Do **not** also write it into the
  private memory folder or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3949: - When the
  user states a **personal-to-them local setup, machine-specific note, or
  private workflow** for this codebase ("on my machine", "my local setup", "do
  not commit this"), save it under the private project memory folder. Do **not**
  also write it into a \'GEMINI.md\' file or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3950: - When the
  user states a **cross-project personal preference** that should follow them
  into every workspace ("I always prefer X", "across all my projects", "my
  personal coding style is Y", "in general I like Z"), update the global
  personal memory file. Do **not** also write it into a \'GEMINI.md\' file or
  the private memory folder.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3952: **Never
  duplicate or mirror the same fact across tiers** — each fact lives in exactly
  one file across all four tiers (project \'GEMINI.md\', subdirectory
  \'GEMINI.md\', private project memory, global personal memory). Do not add
  cross-references between any of them.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:3953: **Inside the
  private memory folder:** \'MEMORY.md\' is the index for its sibling \'_.md\'
  notes **in that same folder only** — never use it to point at, summarize, or
  duplicate content from any \'GEMINI.md\' file. For brief facts, write the
  entry directly into \'MEMORY.md\'. When a note has substantial detail
  (multiple sections, procedures, or fields), put the detail in a sibling
  \'_.md\' file in the same folder and add a one-line pointer entry in
  \'MEMORY.md\'.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4003: - **Contextual
  Precedence:** Instructions found in \'GEMINI.md\' files are foundational
  mandates. They take absolute precedence over the general workflows and tool
  defaults described in this system prompt.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4126: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with \'replace\' or \'write_file\'. There is
  no \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\'
  files and the private project \'MEMORY.md\' index are already in your context
  — do not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4127: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4128: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4130: - **Global
  Personal Memory** (\'/tmp/test-home/.gemini/GEMINI.md\'): Cross-project
  personal preferences and facts about the user that should follow them into
  every workspace (e.g. preferred testing framework across all projects,
  language preferences, coding-style defaults). Loaded automatically in every
  session. Keep entries concise and durable — never workspace-specific.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4132: - When the
  user states a **team-shared convention, architecture rule, or repo-wide
  workflow** ("our project uses X", "the team always Y", "for this repo, always
  Z"), update the relevant \'GEMINI.md\' file. Do **not** also write it into the
  private memory folder or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4133: - When the
  user states a **personal-to-them local setup, machine-specific note, or
  private workflow** for this codebase ("on my machine", "my local setup", "do
  not commit this"), save it under the private project memory folder. Do **not**
  also write it into a \'GEMINI.md\' file or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4134: - When the
  user states a **cross-project personal preference** that should follow them
  into every workspace ("I always prefer X", "across all my projects", "my
  personal coding style is Y", "in general I like Z"), update the global
  personal memory file. Do **not** also write it into a \'GEMINI.md\' file or
  the private memory folder.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4136: **Never
  duplicate or mirror the same fact across tiers** — each fact lives in exactly
  one file across all four tiers (project \'GEMINI.md\', subdirectory
  \'GEMINI.md\', private project memory, global personal memory). Do not add
  cross-references between any of them.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4137: **Inside the
  private memory folder:** \'MEMORY.md\' is the index for its sibling \'_.md\'
  notes **in that same folder only** — never use it to point at, summarize, or
  duplicate content from any \'GEMINI.md\' file. For brief facts, write the
  entry directly into \'MEMORY.md\'. When a note has substantial detail
  (multiple sections, procedures, or fields), put the detail in a sibling
  \'_.md\' file in the same folder and add a one-line pointer entry in
  \'MEMORY.md\'.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4247: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with 'replace' or 'write_file'. There is no
  \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\' files
  and the private project \'MEMORY.md\' index are already in your context — do
  not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4248: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4249: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4251: Whenever the
  user tells you to "remember" something or states a durable personal workflow
  for this codebase, save it in the private project memory folder immediately.
  Put concise index entries in \'MEMORY.md\'; if more detail is useful, create
  or update a sibling \'\*.md\' note in the same folder and keep \'MEMORY.md\'
  as the pointer. Only update \'GEMINI.md\' files when the memory is a shared
  project instruction or convention that belongs in the repo. If it could be
  either tier, ask the user. Never save transient session state, summaries of
  code changes, bug fixes, or task-specific findings — these files are loaded
  into every session and must stay lean.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4306: - **Contextual
  Precedence:** Instructions found in \'GEMINI.md\' files are foundational
  mandates. They take absolute precedence over the general workflows and tool
  defaults described in this system prompt.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4429: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with \'replace\' or \'write_file\'. There is
  no \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\'
  files and the private project \'MEMORY.md\' index are already in your context
  — do not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4430: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4431: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4433: - **Global
  Personal Memory** (\'/tmp/test-home/.gemini/GEMINI.md\'): Cross-project
  personal preferences and facts about the user that should follow them into
  every workspace (e.g. preferred testing framework across all projects,
  language preferences, coding-style defaults). Loaded automatically in every
  session. Keep entries concise and durable — never workspace-specific.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4435: - When the
  user states a **team-shared convention, architecture rule, or repo-wide
  workflow** ("our project uses X", "the team always Y", "for this repo, always
  Z"), update the relevant \'GEMINI.md\' file. Do **not** also write it into the
  private memory folder or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4436: - When the
  user states a **personal-to-them local setup, machine-specific note, or
  private workflow** for this codebase ("on my machine", "my local setup", "do
  not commit this"), save it under the private project memory folder. Do **not**
  also write it into a \'GEMINI.md\' file or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4437: - When the
  user states a **cross-project personal preference** that should follow them
  into every workspace ("I always prefer X", "across all my projects", "my
  personal coding style is Y", "in general I like Z"), update the global
  personal memory file. Do **not** also write it into a \'GEMINI.md\' file or
  the private memory folder.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4439: **Never
  duplicate or mirror the same fact across tiers** — each fact lives in exactly
  one file across all four tiers (project \'GEMINI.md\', subdirectory
  \'GEMINI.md\', private project memory, global personal memory). Do not add
  cross-references between any of them.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4440: **Inside the
  private memory folder:** \'MEMORY.md\' is the index for its sibling \'_.md\'
  notes **in that same folder only** — never use it to point at, summarize, or
  duplicate content from any \'GEMINI.md\' file. For brief facts, write the
  entry directly into \'MEMORY.md\'. When a note has substantial detail
  (multiple sections, procedures, or fields), put the detail in a sibling
  \'_.md\' file in the same folder and add a one-line pointer entry in
  \'MEMORY.md\'.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4490: - **Contextual
  Precedence:** Instructions found in \'GEMINI.md\' files are foundational
  mandates. They take absolute precedence over the general workflows and tool
  defaults described in this system prompt.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4613: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with \'replace\' or \'write_file\'. There is
  no \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\'
  files and the private project \'MEMORY.md\' index are already in your context
  — do not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4614: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4615: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4617: - **Global
  Personal Memory** (\'/tmp/test-home/.gemini/GEMINI.md\'): Cross-project
  personal preferences and facts about the user that should follow them into
  every workspace (e.g. preferred testing framework across all projects,
  language preferences, coding-style defaults). Loaded automatically in every
  session. Keep entries concise and durable — never workspace-specific.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4619: - When the
  user states a **team-shared convention, architecture rule, or repo-wide
  workflow** ("our project uses X", "the team always Y", "for this repo, always
  Z"), update the relevant \'GEMINI.md\' file. Do **not** also write it into the
  private memory folder or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4620: - When the
  user states a **personal-to-them local setup, machine-specific note, or
  private workflow** for this codebase ("on my machine", "my local setup", "do
  not commit this"), save it under the private project memory folder. Do **not**
  also write it into a \'GEMINI.md\' file or the global personal memory file.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4621: - When the
  user states a **cross-project personal preference** that should follow them
  into every workspace ("I always prefer X", "across all my projects", "my
  personal coding style is Y", "in general I like Z"), update the global
  personal memory file. Do **not** also write it into a \'GEMINI.md\' file or
  the private memory folder.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4623: **Never
  duplicate or mirror the same fact across tiers** — each fact lives in exactly
  one file across all four tiers (project \'GEMINI.md\', subdirectory
  \'GEMINI.md\', private project memory, global personal memory). Do not add
  cross-references between any of them.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4624: **Inside the
  private memory folder:** \'MEMORY.md\' is the index for its sibling \'_.md\'
  notes **in that same folder only** — never use it to point at, summarize, or
  duplicate content from any \'GEMINI.md\' file. For brief facts, write the
  entry directly into \'MEMORY.md\'. When a note has substantial detail
  (multiple sections, procedures, or fields), put the detail in a sibling
  \'_.md\' file in the same folder and add a one-line pointer entry in
  \'MEMORY.md\'.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4735: -
  **Instruction and Memory Files:** You persist long-lived project context by
  editing markdown files directly with 'replace' or 'write_file'. There is no
  \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\' files
  and the private project \'MEMORY.md\' index are already in your context — do
  not re-read them before editing.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4736: - **Project
  Instructions** (\'./GEMINI.md\'): Team-shared architecture, conventions,
  workflows, and other repo guidance. **Committed to the repo and shared with
  the team.**
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4737: -
  **Subdirectory Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions
  for one part of the project. Reference them from \'./GEMINI.md\' so they
  remain discoverable.
- packages/core/src/core/**snapshots**/prompts.test.ts.snap:4739: Whenever the
  user tells you to "remember" something or states a durable personal workflow
  for this codebase, save it in the private project memory folder immediately.
  Put concise index entries in \'MEMORY.md\'; if more detail is useful, create
  or update a sibling \'\*.md\' note in the same folder and keep \'MEMORY.md\'
  as the pointer. Only update \'GEMINI.md\' files when the memory is a shared
  project instruction or convention that belongs in the repo. If it could be
  either tier, ask the user. Never save transient session state, summaries of
  code changes, bug fixes, or task-specific findings — these files are loaded
  into every session and must stay lean.
- packages/core/src/core/client.test.ts:314: (mockConfig as unknown as {
  geminiClient: GeminiClient }).geminiClient =
- packages/core/src/core/contentGenerator.test.ts:353:
  vi.stubEnv('GEMINI_CLI_CUSTOM_HEADERS', 'User-Agent:MyCustomUA');
- packages/core/src/core/contentGenerator.test.ts:376: it('should include custom
  headers from GEMINI_CLI_CUSTOM_HEADERS for Code Assist requests', async () =>
  {
- packages/core/src/core/contentGenerator.test.ts:382:
  'GEMINI_CLI_CUSTOM_HEADERS',
- packages/core/src/core/contentGenerator.test.ts:407: it('should include custom
  headers from GEMINI_CLI_CUSTOM_HEADERS for GoogleGenAI requests without
  inferring auth mechanism', async () => {
- packages/core/src/core/contentGenerator.test.ts:420:
  'GEMINI_CLI_CUSTOM_HEADERS',
- packages/core/src/core/logger.test.ts:106: it('should create .gemini directory
  and an empty log file if none exist', async () => {
- packages/core/src/core/logger.ts:148: this.geminiDir =
  this.storage.getProjectTempDir();
- packages/core/src/core/logger.ts:149: this.logFilePath =
  path.join(this.geminiDir, LOG_FILE_NAME);
- packages/core/src/core/logger.ts:152: await fs.mkdir(this.geminiDir, {
  recursive: true });
- packages/core/src/core/logger.ts:289: if (!this.geminiDir) {
- packages/core/src/core/logger.ts:294: return path.join(this.geminiDir,
  'checkpoint-${encodedTag}.json');
- packages/core/src/core/logger.ts:313: const oldPath =
  path.join(this.geminiDir!, 'checkpoint-${tag}.json');
- packages/core/src/core/logger.ts:394: if (!this.initialized ||
  !this.geminiDir) {
- packages/core/src/core/logger.ts:422: const oldPath =
  path.join(this.geminiDir, 'checkpoint-${tag}.json');
- packages/core/src/core/prompts.test.ts:105:
  .mockReturnValue('/mock/.gemini/tmp/session/tracker'),
- packages/core/src/core/prompts.test.ts:348: expect(prompt).toContain('#
  Contextual Instructions (GEMINI.md)');
- packages/core/src/hooks/hookEventHandler.test.ts:72:
  .mockReturnValue('/test/project/.gemini/tmp/chats/session.json'),
- packages/core/src/hooks/hookEventHandler.test.ts:885: transcript_path:
  '/test/project/.gemini/tmp/chats/session.json',
- packages/core/src/hooks/hookEventHandler.ts:374: this.context.geminiClient
- packages/core/src/hooks/hookRegistry.test.ts:67: getGeminiDir:
  vi.fn().mockReturnValue('/project/.gemini'),
- packages/core/src/hooks/hookRegistry.ts:155: please review the project
  settings (.gemini/settings.json) and remove them.';
- packages/core/src/hooks/trustedHooks.test.ts:27:
  vi.mocked(Storage.getGlobalImperioProDir).mockReturnValue('/mock/home/.gemini');
- packages/core/src/ide/ideContext.test.ts:356: it('should filter out IDE
  settings and GEMINI.md files from openFiles', () => {
- packages/core/src/ide/ideContext.test.ts:404:
  '/workspace/.gemini/settings.json',
- packages/core/src/ide/ideContext.test.ts:415: '/workspace/GEMINI.md',
- packages/core/src/ide/ideContext.test.ts:417: '/Users/user/.gemini/GEMINI.md',
- packages/core/src/ide/ideContext.test.ts:419: 'C:\\workspace\\GEMINI.md',
- packages/core/src/ide/ideContext.ts:18: \* IDE plugin rules (such as VS Code
  Gemini Code Assist settings or GEMINI.md)
- packages/core/src/policy/persistence.test.ts:62: const policyFile =
  '/mock/user/.gemini/policies/auto-saved.toml';
- packages/core/src/policy/persistence.test.ts:86: const policyFile =
  '/mock/user/.gemini/policies/auto-saved.toml';
- packages/core/src/policy/persistence.test.ts:106: const policyFile =
  '/mock/user/.gemini/policies/auto-saved.toml';
- packages/core/src/policy/persistence.test.ts:122: const policyFile =
  '/mock/user/.gemini/policies/auto-saved.toml';
- packages/core/src/policy/persistence.test.ts:147: const policyFile =
  '/mock/user/.gemini/policies/auto-saved.toml';
- packages/core/src/policy/persistence.test.ts:180: const policyFile =
  '/mock/user/.gemini/policies/auto-saved.toml';
- packages/core/src/policy/persistence.test.ts:199: const policyFile =
  '/mock/user/.gemini/policies/auto-saved.toml';
- packages/core/src/policy/persistence.test.ts:232: const workspacePoliciesDir =
  '/mock/project/.gemini/policies';
- packages/core/src/policy/persistence.test.ts:258: const workspacePoliciesDir =
  '/mock/project/.gemini/policies';
- packages/core/src/policy/persistence.test.ts:288: const workspacePoliciesDir =
  '/mock/project/.gemini/policies';
- packages/core/src/policy/persistence.test.ts:322: const workspacePoliciesDir =
  '/mock/project/.gemini/policies';
- packages/core/src/policy/persistence.test.ts:357: const workspacePoliciesDir =
  '/mock/project/.gemini/policies';
- packages/core/src/policy/persistence.test.ts:399: const policyFile =
  '/mock/user/.gemini/policies/auto-saved.toml';
- packages/core/src/policy/persistence.test.ts:418: const policyFile =
  '/mock/user/.gemini/policies/auto-saved.toml';
- packages/core/src/policy/persistence.test.ts:452: const workspacePoliciesDir =
  '/mock/project/.gemini/policies';
- packages/core/src/policy/persistence.test.ts:496: const policyFile =
  '/mock/user/.gemini/policies/auto-saved.toml';
- packages/core/src/policy/policies/plan.toml:114: # - Absolute paths must
  strictly be inside the designated plans directory under '.gemini/tmp/'
- packages/core/src/policy/policies/plan.toml:123: argsPattern =
  "\\x00\"file_path\":\"[^\\\"]+[\\\\/]+\\.gemini[\\\\/]+tmp[\\\\/]+[\\w-]+[\\\\/]+[\\w-]+[\\\\/]+plans[\\\\/]+[\\w-]+\\.md\"\\x00"
- packages/core/src/policy/policies/plan.toml:131: argsPattern =
  "\\x00\"file_path\":\"[^\\\"]+[\\\\/]+\\.gemini[\\\\/]+tmp[\\\\/]+[\\w-]+[\\\\/]+plans[\\\\/]+[\\w-]+\\.md\"\\x00"
- packages/core/src/policy/policies/plan.toml:133: # 3. Relative paths starting
  with .gemini (with session ID)
- packages/core/src/policy/policies/plan.toml:139: argsPattern =
  "\\x00\"file_path\":\"\\.gemini[\\\\/]+tmp[\\\\/]+[\\w-]+[\\\\/]+[\\w-]+[\\\\/]+plans[\\\\/]+[\\w-]+\\.md\"\\x00"
- packages/core/src/policy/policies/plan.toml:141: # 4. Relative paths starting
  with .gemini (without session ID)
- packages/core/src/policy/policies/plan.toml:147: argsPattern =
  "\\x00\"file_path\":\"\\.gemini[\\\\/]+tmp[\\\\/]+[\\w-]+[\\\\/]+plans[\\\\/]+[\\w-]+\\.md\"\\x00"
- packages/core/src/policy/policies/plan.toml:149: # 5. Relative paths starting
  with ./.gemini (with session ID)
- packages/core/src/policy/policies/plan.toml:155: argsPattern =
  "\\x00\"file_path\":\"\\.[\\\\/]+\\.gemini[\\\\/]+tmp[\\\\/]+[\\w-]+[\\\\/]+[\\w-]+[\\\\/]+plans[\\\\/]+[\\w-]+\\.md\"\\x00"
- packages/core/src/policy/policies/plan.toml:157: # 6. Relative paths starting
  with ./.gemini (without session ID)
- packages/core/src/policy/policies/plan.toml:163: argsPattern =
  "\\x00\"file_path\":\"\\.[\\\\/]+\\.gemini[\\\\/]+tmp[\\\\/]+[\\w-]+[\\\\/]+plans[\\\\/]+[\\w-]+\\.md\"\\x00"
- packages/core/src/policy/policy-updater.test.ts:58:
  '/mock/user/.gemini/policies/auto-saved.toml',
- packages/core/src/policy/sandboxPolicyManager.ts:104: path.join(os.homedir(),
  '.gemini', 'policies', 'sandbox.toml');
- packages/core/src/policy/types.ts:350: // User provided policies that will
  replace the USER level policies in ~/.gemini/policies
- packages/core/src/prompts/snippets-memory.test.ts:17: it('should distinguish
  shared GEMINI.md instructions from private MEMORY.md', () => {
- packages/core/src/prompts/snippets-memory.test.ts:20:
  expect(result).toContain('GEMINI.md');
- packages/core/src/prompts/snippets-memory.test.ts:21:
  expect(result).toContain('./GEMINI.md');
- packages/core/src/prompts/snippets-memory.test.ts:44: // point at GEMINI.md
  topics.
- packages/core/src/prompts/snippets-memory.test.ts:56:
  '/Users/test/.gemini/tmp/abc123/memory/MEMORY.md';
- packages/core/src/prompts/snippets-memory.test.ts:74: const globalMemoryPath =
  '/Users/test/.gemini/GEMINI.md';
- packages/core/src/prompts/snippets.legacy.ts:392: # Contextual Instructions
  (GEMINI.md)
- packages/core/src/prompts/snippets.legacy.ts:395: - **Global (~/.gemini/):**
  foundational user preferences. Apply these broadly.
- packages/core/src/prompts/snippets.legacy.ts:711: - **Instruction and Memory
  Files:** You persist long-lived project context by editing markdown files
  directly with '${EDIT_TOOL_NAME}' or '${WRITE_FILE_TOOL_NAME}'. There is no
  \'save_memory\' tool. The current contents of all loaded \'GEMINI.md\' files
  and the private project \'MEMORY.md\' index are already in your context — do
  not re-read them before editing.
- packages/core/src/prompts/snippets.legacy.ts:712: - **Project Instructions**
  (\'./GEMINI.md\'): Team-shared architecture, conventions, workflows, and other
  repo guidance. **Committed to the repo and shared with the team.**
- packages/core/src/prompts/snippets.legacy.ts:713: - **Subdirectory
  Instructions** (e.g. \'./src/GEMINI.md\'): Scoped instructions for one part of
  the project. Reference them from \'./GEMINI.md\' so they remain
  discoverable.${userProjectBullet}
- packages/core/src/prompts/snippets.legacy.ts:714: Whenever the user tells you
  to "remember" something or states a durable personal workflow for this
  codebase, save it in the private project memory folder immediately. Put
  concise index entries in \'MEMORY.md\'; if more detail is useful, create or
  update a sibling \'\*.md\' note in the same folder and keep \'MEMORY.md\' as
  the pointer. Only update \'GEMINI.md\' files when the memory is a shared
  project instruction or convention that belongs in the repo. If it could be
  either tier, ask the user. Never save transient session state, summaries of
  code changes, bug fixes, or task-specific findings — these files are loaded
  into every session and must stay lean.';
- packages/core/src/prompts/snippets.ts:89: \* (e.g.
  ~/.gemini/tmp/<project-hash>/memory/MEMORY.md).
- packages/core/src/prompts/snippets.ts:94: \* (e.g. ~/.gemini/GEMINI.md).
  Config.isPathAllowed surgically allowlists
- packages/core/src/prompts/snippets.ts:95: \* this exact file (only this file,
  not the rest of '~/.gemini/') so the
- packages/core/src/prompts/snippets.ts:538: - **Global (~/.gemini/):**
  foundational user preferences. Apply these broadly.
- packages/core/src/prompts/snippets.ts:869: - When the user states a
  **cross-project personal preference** that should follow them into every
  workspace ("I always prefer X", "across all my projects", "my personal coding
  style is Y", "in general I like Z"), update the global personal memory file.
  Do **not** also write it into a \'GEMINI.md\' file or the private memory
  folder.'
- packages/core/src/prompts/snippets.ts:872: - **Instruction and Memory Files:**
  You persist long-lived project context by editing markdown files directly with
  ${formatToolName(EDIT_TOOL_NAME)} or ${formatToolName(WRITE_FILE_TOOL_NAME)}.
  There is no \'save_memory\' tool. The current contents of all loaded
  \'GEMINI.md\' files and the private project \'MEMORY.md\' index are already in
  your context — do not re-read them before editing.
- packages/core/src/prompts/snippets.ts:873: - **Project Instructions**
  (\'./GEMINI.md\'): Team-shared architecture, conventions, workflows, and other
  repo guidance. **Committed to the repo and shared with the team.**
- packages/core/src/prompts/snippets.ts:874: - **Subdirectory Instructions**
  (e.g. \'./src/GEMINI.md\'): Scoped instructions for one part of the project.
  Reference them from \'./GEMINI.md\' so they remain
  discoverable.${userProjectBullet}${globalMemoryBullet}
- packages/core/src/prompts/snippets.ts:876: - When the user states a
  **team-shared convention, architecture rule, or repo-wide workflow** ("our
  project uses X", "the team always Y", "for this repo, always Z"), update the
  relevant \'GEMINI.md\' file. Do **not** also write it into the private memory
  folder or the global personal memory file.
- packages/core/src/prompts/snippets.ts:877: - When the user states a
  **personal-to-them local setup, machine-specific note, or private workflow**
  for this codebase ("on my machine", "my local setup", "do not commit this"),
  save it under the private project memory folder. Do **not** also write it into
  a \'GEMINI.md\' file or the global personal memory file.${globalRoutingRule}
- packages/core/src/prompts/snippets.ts:879: **Never duplicate or mirror the
  same fact across tiers** — each fact lives in exactly one file across all four
  tiers (project \'GEMINI.md\', subdirectory \'GEMINI.md\', private project
  memory, global personal memory). Do not add cross-references between any of
  them.
- packages/core/src/prompts/snippets.ts:880: **Inside the private memory
  folder:** \'MEMORY.md\' is the index for its sibling \'_.md\' notes **in that
  same folder only** — never use it to point at, summarize, or duplicate content
  from any \'GEMINI.md\' file. For brief facts, write the entry directly into
  \'MEMORY.md\'. When a note has substantial detail (multiple sections,
  procedures, or fields), put the detail in a sibling \'_.md\' file in the same
  folder and add a one-line pointer entry in \'MEMORY.md\'.
- packages/core/src/safety/built-in.test.ts:322: it('should require ASK_USER for
  .gemini configuration files inside workspace, but deny them if outside,
  including NTFS ADS bypasses and SFNs', async () => {
- packages/core/src/safety/built-in.test.ts:324: path.join(mockCwd, '.gemini',
  'settings.json'),
- packages/core/src/safety/built-in.test.ts:325: path.join(mockCwd, '.gemini',
  'custom.toml'),
- packages/core/src/safety/built-in.test.ts:326: path.join(mockCwd, '.gemini',
  'config.yaml'),
- packages/core/src/safety/built-in.test.ts:328: path.join(mockCwd, '.gemini ',
  'settings.json'),
- packages/core/src/safety/built-in.test.ts:329: path.join(mockCwd, '.gemini.',
  'settings.json'),
- packages/core/src/safety/built-in.test.ts:331: path.join(mockCwd,
  '.gemini::$DATA', 'settings.json'),
- packages/core/src/safety/built-in.test.ts:344: 'Modifying .gemini
  configuration files requires explicit user confirmation',
- packages/core/src/safety/built-in.test.ts:348: // Verify that paths outside
  the workspace containing .gemini are strictly denied
- packages/core/src/safety/built-in.test.ts:350: path.join(testRootDir,
  'outside', '.gemini', 'settings.json'),
- packages/core/src/safety/built-in.ts:91: if (clean === '.gemini' ||
  GEMINI_SFN_REGEX.test(clean)) {
- packages/core/src/safety/built-in.ts:107: reason: 'Modifying .gemini
  configuration files requires explicit user confirmation.',
- packages/core/src/safety/context-builder.ts:26: const clientHistory =
  this.context.geminiClient?.getHistory() || [];
- packages/core/src/sandbox/linux/bwrapArgsBuilder.test.ts:124:
  '${workspace}/.geminiignore',
- packages/core/src/sandbox/linux/bwrapArgsBuilder.test.ts:125:
  '${workspace}/.geminiignore',
- packages/core/src/sandbox/linux/bwrapArgsBuilder.ts:134: // If the workspace
  is writable, we allow editing .gitignore and .geminiignore by default.
- packages/core/src/sandbox/windows/WindowsSandboxManager.test.ts:260:
  expect(fs.existsSync(path.join(testCwd, '.geminiignore'))).toBe(true);
- packages/core/src/scheduler/tool-executor.ts:209: this.context.geminiClient,
- packages/core/src/services/FolderTrustDiscoveryService.test.ts:112: it('should
  handle missing .gemini directory', async () => {
- packages/core/src/services/fileDiscoveryService.test.ts:64: it('should load
  .geminiignore patterns even when not in a git repo', async () => {
- packages/core/src/services/fileDiscoveryService.test.ts:341:
  describe('precedence (.geminiignore over .gitignore)', () => {
- packages/core/src/services/fileDiscoveryService.test.ts:346: it('should
  un-ignore a file in .geminiignore that is ignored in .gitignore', async () =>
  {
- packages/core/src/services/fileDiscoveryService.test.ts:359: it('should
  un-ignore a directory in .geminiignore that is ignored in .gitignore', async
  () => {
- packages/core/src/services/fileDiscoveryService.test.ts:372: it('should allow
  .geminiignore to un-ignore files inside wildcard directories in .gitignore
  (e.g. build/\*\* and !build/important.js)', async () => {
- packages/core/src/services/fileDiscoveryService.test.ts:392: it('should extend
  ignore rules in .geminiignore', async () => {
- packages/core/src/services/fileDiscoveryService.test.ts:422: it('should use
  .geminiignore rules if respectGitIgnore is false', async () => {
- packages/core/src/services/fileDiscoveryService.test.ts:437: // .geminiignore
  un-ignores important.txt (which wasn't ignored anyway)
- packages/core/src/services/fileDiscoveryService.test.ts:462: it('should
  prioritize custom ignore patterns over .geminiignore patterns in git repo',
  async () => {
- packages/core/src/services/fileDiscoveryService.test.ts:468: // .geminiignore
  ignores \*.log, custom un-ignores debug.log
- packages/core/src/services/fileDiscoveryService.test.ts:483: it('should
  prioritize custom ignore patterns over .geminiignore patterns in non-git
  repo', async () => {
- packages/core/src/services/fileDiscoveryService.test.ts:488: // .geminiignore
  ignores secret.txt, custom un-ignores it
- packages/core/src/services/fileDiscoveryService.test.ts:510: it('should return
  .geminiignore path by default', () => {
- packages/core/src/services/fileDiscoveryService.test.ts:516: it('should not
  return .geminiignore path if respectGeminiIgnore is false', () => {
- packages/core/src/services/fileDiscoveryService.test.ts:791: it('should reload
  .geminiignore and custom ignore files when clearCache() is called', async ()
  => {
- packages/core/src/services/fileDiscoveryService.test.ts:806: // Modify
  .geminiignore and custom ignore file on disk
- packages/core/src/services/fileDiscoveryService.ts:108: // Create combined
  parser: .gitignore + .geminiignore + custom ignore
- packages/core/src/services/fileDiscoveryService.ts:350: \* Returns the list of
  ignore files being used (e.g. .geminiignore) excluding .gitignore.
- packages/core/src/services/gcmTruncationReproduction.test.ts:41: '.gemini',
- packages/core/src/services/gcmTruncationReproduction.test.ts:90: '.gemini',
- packages/core/src/services/gcmTruncationReproduction.test.ts:138: '.gemini',
- packages/core/src/services/gcmTruncationReproduction.test.ts:176: '.gemini',
- packages/core/src/services/loopDetectionService.ts:568: const recentHistory =
  this.context.geminiClient
- packages/core/src/services/memoryPatchUtils.ts:269: \* global file is the
  personal '~/.gemini/GEMINI.md'. Other files under
- packages/core/src/services/memoryPatchUtils.ts:270: \* '~/.gemini/' (settings,
  credentials, oauth, keybindings, etc.) are off-limits.
- packages/core/src/services/memoryService.test.ts:620: '+++
  ${path.join(globalMemoryDir, 'GEMINI.md')}',
- packages/core/src/services/memoryService.test.ts:1959: '+++
  .gemini/skills/foo/SKILL.md',
- packages/core/src/services/memoryService.ts:796: '## Global Skills
  (~/.gemini/skills — do NOT duplicate)\n${globalSkills.join('\n')}',
- packages/core/src/services/memoryService.ts:801: '## Workspace Skills
  (.gemini/skills — do NOT duplicate)\n${workspaceSkills.join('\n')}',
- packages/core/src/services/sandboxManager.integration.test.ts:90: :
  '/Users/Shared/.gemini_test_blocked';
- packages/core/src/services/sandboxManager.integration.test.ts:309: const
  plansDir = path.join(workspace, '.gemini/tmp/session-123/plans');
- packages/core/src/services/sandboxManager.ts:200: { path: '.geminiignore',
  isDirectory: false },
- packages/core/src/services/worktreeService.test.ts:37: '.gemini',
- packages/core/src/services/worktreeService.test.ts:69:
  '/mock/project/.gemini/worktrees/my-feature',
- packages/core/src/services/worktreeService.test.ts:281: path:
  path.join(projectRoot, '.gemini', 'worktrees', 'feature-x'),
- packages/core/src/skills/skillManagerAlias.test.ts:38: const userGeminiDir =
  path.join(testRootDir, 'user', '.gemini', 'skills');
- packages/core/src/skills/skillManagerAlias.test.ts:43: '.gemini',
- packages/core/src/skills/skillManagerAlias.test.ts:126: it('should give
  .agents precedence over .gemini when in the same tier', async () => {
- packages/core/src/skills/skillManagerAlias.test.ts:127: const userGeminiDir =
  path.join(testRootDir, 'user', '.gemini', 'skills');
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:93: const
  data = metadata.find((m) => m.gemini_cli_key === key)?.value;
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:108: const
  pass = metadata.some((m) => m.gemini_cli_key === key);
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:290:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_GOOGLE_ACCOUNTS_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:324:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_SESSION_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:328:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_AUTH_TYPE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:332:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_GOOGLE_ACCOUNTS_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:336:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_SURFACE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:340:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_VERSION,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:344:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_GIT_COMMIT_HASH,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:348:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_PROMPT_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:352:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_OS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:356:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_USER_SETTINGS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:360:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_ACTIVE_APPROVAL_MODE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:373:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_NODE_VERSION,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:389:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_USER_SETTINGS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:405:
  (item) => item.gemini_cli_key === EventMetadataKey.GEMINI_CLI_GPU_INFO,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:423: (m)
  => m.gemini_cli_key === EventMetadataKey.GEMINI_CLI_GPU_INFO,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:440: (m)
  => m.gemini_cli_key === EventMetadataKey.GEMINI_CLI_GPU_INFO,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:456:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_GPU_INFO,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:471: (m)
  => m.gemini_cli_key === EventMetadataKey.GEMINI_CLI_CPU_INFO,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:476: (m)
  => m.gemini_cli_key === EventMetadataKey.GEMINI_CLI_CPU_CORES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:578:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_SURFACE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:592:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_GH_WORKFLOW_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:604:
  item.gemini_cli_key === EventMetadataKey.GEMINI_CLI_GH_WORKFLOW_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:617:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_GH_EVENT_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:629:
  item.gemini_cli_key === EventMetadataKey.GEMINI_CLI_GH_EVENT_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:643:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_GH_PR_NUMBER,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:655:
  item.gemini_cli_key === EventMetadataKey.GEMINI_CLI_GH_PR_NUMBER,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:669:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_GH_ISSUE_NUMBER,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:681:
  item.gemini_cli_key === EventMetadataKey.GEMINI_CLI_GH_ISSUE_NUMBER,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:695:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_GH_CUSTOM_TRACKING_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:707:
  item.gemini_cli_key ===
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:708:
  EventMetadataKey.GEMINI_CLI_GH_CUSTOM_TRACKING_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:722:
  item.gemini_cli_key ===
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:723:
  EventMetadataKey.GEMINI_CLI_GH_REPOSITORY_NAME_HASH,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:739:
  item.gemini_cli_key ===
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:740:
  EventMetadataKey.GEMINI_CLI_GH_REPOSITORY_NAME_HASH,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:744:
  item.gemini_cli_key ===
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:745:
  EventMetadataKey.GEMINI_CLI_GH_REPOSITORY_NAME_HASH,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:759:
  item.gemini_cli_key ===
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:760:
  EventMetadataKey.GEMINI_CLI_GH_REPOSITORY_NAME_HASH,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:769:
  item.gemini_cli_key ===
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:770:
  EventMetadataKey.GEMINI_CLI_GH_REPOSITORY_NAME_HASH,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:785:
  item.gemini_cli_key ===
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:786:
  EventMetadataKey.GEMINI_CLI_GH_REPOSITORY_NAME_HASH,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:806:
  EventMetadataKey.GEMINI_CLI_COMPRESSION_TOKENS_BEFORE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:810:
  EventMetadataKey.GEMINI_CLI_COMPRESSION_TOKENS_AFTER,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:848:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_AI_ADDED_LINES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:858:
  EventMetadataKey.GEMINI_CLI_AI_ADDED_LINES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:866:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_AI_ADDED_LINES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:874:
  EventMetadataKey.GEMINI_CLI_AI_ADDED_LINES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:879:
  EventMetadataKey.GEMINI_CLI_AI_ADDED_LINES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1037:
  EventMetadataKey.GEMINI_CLI_ROUTING_DECISION,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1041:
  EventMetadataKey.GEMINI_CLI_ROUTING_DECISION_SOURCE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1045:
  EventMetadataKey.GEMINI_CLI_ROUTING_LATENCY_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1049:
  EventMetadataKey.GEMINI_CLI_ROUTING_FAILURE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1072:
  EventMetadataKey.GEMINI_CLI_ROUTING_DECISION,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1076:
  EventMetadataKey.GEMINI_CLI_ROUTING_DECISION_SOURCE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1080:
  EventMetadataKey.GEMINI_CLI_ROUTING_LATENCY_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1084:
  EventMetadataKey.GEMINI_CLI_ROUTING_FAILURE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1088:
  EventMetadataKey.GEMINI_CLI_ROUTING_FAILURE_REASON,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1113:
  EventMetadataKey.GEMINI_CLI_ROUTING_REASONING,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1117:
  EventMetadataKey.GEMINI_CLI_ROUTING_NUMERICAL_ENABLED,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1121:
  EventMetadataKey.GEMINI_CLI_ROUTING_CLASSIFIER_THRESHOLD,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1138:
  EventMetadataKey.GEMINI_CLI_AGENT_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1142:
  EventMetadataKey.GEMINI_CLI_AGENT_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1161:
  EventMetadataKey.GEMINI_CLI_EXPERIMENT_IDS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1216:
  EventMetadataKey.GEMINI_CLI_AGENT_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1220:
  EventMetadataKey.GEMINI_CLI_AGENT_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1224:
  EventMetadataKey.GEMINI_CLI_AGENT_DURATION_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1228:
  EventMetadataKey.GEMINI_CLI_AGENT_TURN_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1232:
  EventMetadataKey.GEMINI_CLI_AGENT_TERMINATE_REASON,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1253:
  EventMetadataKey.GEMINI_CLI_AGENT_TERMINATE_REASON,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1287:
  EventMetadataKey.GEMINI_CLI_AI_ADDED_LINES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1291:
  EventMetadataKey.GEMINI_CLI_AI_REMOVED_LINES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1295:
  EventMetadataKey.GEMINI_CLI_AI_ADDED_CHARS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1299:
  EventMetadataKey.GEMINI_CLI_AI_REMOVED_CHARS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1303:
  EventMetadataKey.GEMINI_CLI_USER_ADDED_LINES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1307:
  EventMetadataKey.GEMINI_CLI_USER_REMOVED_LINES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1311:
  EventMetadataKey.GEMINI_CLI_USER_ADDED_CHARS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1315:
  EventMetadataKey.GEMINI_CLI_USER_REMOVED_CHARS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1343:
  EventMetadataKey.GEMINI_CLI_AI_ADDED_LINES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1347:
  EventMetadataKey.GEMINI_CLI_AI_REMOVED_LINES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1351:
  EventMetadataKey.GEMINI_CLI_AI_ADDED_CHARS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1355:
  EventMetadataKey.GEMINI_CLI_AI_REMOVED_CHARS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1359:
  EventMetadataKey.GEMINI_CLI_USER_ADDED_LINES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1362:
  EventMetadataKey.GEMINI_CLI_USER_REMOVED_LINES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1365:
  EventMetadataKey.GEMINI_CLI_USER_ADDED_CHARS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1368:
  EventMetadataKey.GEMINI_CLI_USER_REMOVED_CHARS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1388:
  EventMetadataKey.GEMINI_CLI_AI_ADDED_LINES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1420:
  EventMetadataKey.GEMINI_CLI_ASK_USER_QUESTION_TYPES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1424:
  EventMetadataKey.GEMINI_CLI_ASK_USER_DISMISSED,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1428:
  EventMetadataKey.GEMINI_CLI_ASK_USER_EMPTY_SUBMISSION,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1432:
  EventMetadataKey.GEMINI_CLI_ASK_USER_ANSWER_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1463:
  EventMetadataKey.GEMINI_CLI_ASK_USER_QUESTION_TYPES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1466:
  EventMetadataKey.GEMINI_CLI_ASK_USER_DISMISSED,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1469:
  EventMetadataKey.GEMINI_CLI_ASK_USER_EMPTY_SUBMISSION,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1472:
  EventMetadataKey.GEMINI_CLI_ASK_USER_ANSWER_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1515:
  EventMetadataKey.GEMINI_CLI_WEB_FETCH_FALLBACK_REASON,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1543:
  EventMetadataKey.GEMINI_CLI_HOOK_EVENT_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1547:
  EventMetadataKey.GEMINI_CLI_HOOK_DURATION_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1551:
  EventMetadataKey.GEMINI_CLI_HOOK_SUCCESS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1555:
  EventMetadataKey.GEMINI_CLI_HOOK_EXIT_CODE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1572:
  EventMetadataKey.GEMINI_CLI_BILLING_MODEL,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1576:
  EventMetadataKey.GEMINI_CLI_BILLING_CREDITS_CONSUMED,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1580:
  EventMetadataKey.GEMINI_CLI_BILLING_CREDITS_REMAINING,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1601:
  EventMetadataKey.GEMINI_CLI_BILLING_MODEL,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1605:
  EventMetadataKey.GEMINI_CLI_BILLING_SELECTED_OPTION,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1609:
  EventMetadataKey.GEMINI_CLI_BILLING_CREDIT_BALANCE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1626:
  EventMetadataKey.GEMINI_CLI_BILLING_MODEL,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1646:
  EventMetadataKey.GEMINI_CLI_BILLING_MODEL,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1650:
  EventMetadataKey.GEMINI_CLI_BILLING_PURCHASE_SOURCE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1667:
  EventMetadataKey.GEMINI_CLI_ONBOARDING_START,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1684:
  EventMetadataKey.GEMINI_CLI_ONBOARDING_USER_TIER,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1688:
  EventMetadataKey.GEMINI_CLI_ONBOARDING_DURATION_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1708:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_SESSION_MODE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1712:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_HEADLESS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1716:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_SUCCESS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1720:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_DURATION_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1738:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_SUCCESS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1742:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_ERROR_TYPE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1759:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_TOOL_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1774:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_VISION_ENABLED,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1788:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_VISION_ENABLED,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1792:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_VISION_DISABLED_REASON,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1813:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_SUCCESS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1817:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_SESSION_MODE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1821:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_VISION_ENABLED,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1825:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_HEADLESS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1829:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_DURATION_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1848:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_SESSION_MODE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1852:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_SUCCESS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1856:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_DURATION_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:1871:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_SUCCESS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:402:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXPERIMENT_IDS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:430:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_SURFACE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:434:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_VERSION,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:438:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_GIT_COMMIT_HASH,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:442:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_OS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:449:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_GH_WORKFLOW_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:456:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_GH_REPOSITORY_NAME_HASH,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:463:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_GH_EVENT_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:470:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_GH_PR_NUMBER,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:477:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_GH_ISSUE_NUMBER,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:484:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_GH_CUSTOM_TRACKING_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:613:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_START_SESSION_MODEL,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:618:
  EventMetadataKey.GEMINI_CLI_START_SESSION_EMBEDDING_MODEL,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:622:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_START_SESSION_SANDBOX,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:626:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_START_SESSION_CORE_TOOLS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:630:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_START_SESSION_APPROVAL_MODE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:635:
  EventMetadataKey.GEMINI_CLI_START_SESSION_API_KEY_ENABLED,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:640:
  EventMetadataKey.GEMINI_CLI_START_SESSION_VERTEX_API_ENABLED,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:645:
  EventMetadataKey.GEMINI_CLI_START_SESSION_DEBUG_MODE_ENABLED,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:650:
  EventMetadataKey.GEMINI_CLI_START_SESSION_VERTEX_API_ENABLED,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:654:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_START_SESSION_MCP_SERVERS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:659:
  EventMetadataKey.GEMINI_CLI_START_SESSION_VERTEX_API_ENABLED,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:664:
  EventMetadataKey.GEMINI_CLI_START_SESSION_TELEMETRY_ENABLED,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:669:
  EventMetadataKey.GEMINI_CLI_START_SESSION_TELEMETRY_LOG_USER_PROMPTS_ENABLED,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:674:
  EventMetadataKey.GEMINI_CLI_START_SESSION_MCP_SERVERS_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:681:
  EventMetadataKey.GEMINI_CLI_START_SESSION_MCP_TOOLS_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:685:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_START_SESSION_MCP_TOOLS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:690:
  EventMetadataKey.GEMINI_CLI_START_SESSION_EXTENSIONS_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:695:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_START_SESSION_EXTENSION_IDS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:700:
  EventMetadataKey.GEMINI_CLI_START_SESSION_WORKTREE_ACTIVE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:709:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_CPU_INFO,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:716:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_CPU_CORES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:720:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_RAM_TOTAL_GB,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:727:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_GPU_INFO,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:747:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_USER_PROMPT_LENGTH,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:759:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_TOOL_CALL_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:763:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_TOOL_CALL_DECISION,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:767:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_TOOL_CALL_SUCCESS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:771:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_TOOL_CALL_DURATION_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:775:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_TOOL_CALL_ERROR_TYPE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:779:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_TOOL_TYPE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:783:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_TOOL_CALL_CONTENT_LENGTH,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:787:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_TOOL_CALL_MCP_SERVER_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:794:
  model_added_lines: EventMetadataKey.GEMINI_CLI_AI_ADDED_LINES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:795:
  model_removed_lines: EventMetadataKey.GEMINI_CLI_AI_REMOVED_LINES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:796:
  model_added_chars: EventMetadataKey.GEMINI_CLI_AI_ADDED_CHARS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:797:
  model_removed_chars: EventMetadataKey.GEMINI_CLI_AI_REMOVED_CHARS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:798:
  user_added_lines: EventMetadataKey.GEMINI_CLI_USER_ADDED_LINES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:799:
  user_removed_lines: EventMetadataKey.GEMINI_CLI_USER_REMOVED_LINES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:800:
  user_added_chars: EventMetadataKey.GEMINI_CLI_USER_ADDED_CHARS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:801:
  user_removed_chars: EventMetadataKey.GEMINI_CLI_USER_REMOVED_CHARS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:811:
  question_types: EventMetadataKey.GEMINI_CLI_ASK_USER_QUESTION_TYPES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:812: dismissed:
  EventMetadataKey.GEMINI_CLI_ASK_USER_DISMISSED,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:814:
  EventMetadataKey.GEMINI_CLI_ASK_USER_EMPTY_SUBMISSION,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:815:
  answer_count: EventMetadataKey.GEMINI_CLI_ASK_USER_ANSWER_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:839:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXTENSION_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:852:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_TOOL_CALL_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:856:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_FILE_OPERATION_TYPE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:860:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_FILE_OPERATION_LINES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:864:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_FILE_OPERATION_MIMETYPE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:868:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_FILE_OPERATION_EXTENSION,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:875:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_PROGRAMMING_LANGUAGE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:888:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_API_REQUEST_MODEL,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:900:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_API_RESPONSE_MODEL,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:904:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_API_RESPONSE_STATUS_CODE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:908:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_API_RESPONSE_DURATION_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:913:
  EventMetadataKey.GEMINI_CLI_API_RESPONSE_INPUT_TOKEN_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:918:
  EventMetadataKey.GEMINI_CLI_API_RESPONSE_OUTPUT_TOKEN_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:923:
  EventMetadataKey.GEMINI_CLI_API_RESPONSE_CACHED_TOKEN_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:928:
  EventMetadataKey.GEMINI_CLI_API_RESPONSE_THINKING_TOKEN_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:933:
  EventMetadataKey.GEMINI_CLI_API_RESPONSE_TOOL_TOKEN_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:943:
  EventMetadataKey.GEMINI_CLI_API_RESPONSE_CONTEXT_BREAKDOWN_SYSTEM_INSTRUCTIONS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:950:
  EventMetadataKey.GEMINI_CLI_API_RESPONSE_CONTEXT_BREAKDOWN_TOOL_DEFINITIONS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:957:
  EventMetadataKey.GEMINI_CLI_API_RESPONSE_CONTEXT_BREAKDOWN_HISTORY,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:962:
  EventMetadataKey.GEMINI_CLI_API_RESPONSE_CONTEXT_BREAKDOWN_TOOL_CALLS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:967:
  EventMetadataKey.GEMINI_CLI_API_RESPONSE_CONTEXT_BREAKDOWN_MCP_SERVERS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:979:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_API_ERROR_MODEL,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:983:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_API_ERROR_TYPE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:987:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_API_ERROR_STATUS_CODE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:991:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_API_ERROR_DURATION_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1003:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_COMPRESSION_TOKENS_BEFORE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1007:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_COMPRESSION_TOKENS_AFTER,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1034:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_LOOP_DETECTED_TYPE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1042:
  EventMetadataKey.GEMINI_CLI_LOOP_DETECTED_CONFIRMED_BY_MODEL,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1063:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_RESPONSE_FINISH_REASON,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1067:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_NEXT_SPEAKER_CHECK_RESULT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1081:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_SLASH_COMMAND_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1088:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_SLASH_COMMAND_SUBCOMMAND,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1095:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_SLASH_COMMAND_STATUS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1102:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXTENSION_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1114:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_REWIND_OUTCOME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1127:
  EventMetadataKey.GEMINI_CLI_MALFORMED_JSON_RESPONSE_MODEL,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1160:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_SESSION_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1164:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_CONVERSATION_TURN_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1168:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_APPROVAL_MODE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1192:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_INVALID_CHUNK_ERROR_MESSAGE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1205:
  EventMetadataKey.GEMINI_CLI_CONTENT_RETRY_ATTEMPT_NUMBER,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1209:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_CONTENT_RETRY_ERROR_TYPE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1213:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_CONTENT_RETRY_DELAY_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1217:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_API_REQUEST_MODEL,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1230:
  EventMetadataKey.GEMINI_CLI_CONTENT_RETRY_FAILURE_TOTAL_ATTEMPTS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1235:
  EventMetadataKey.GEMINI_CLI_CONTENT_RETRY_FAILURE_FINAL_ERROR_TYPE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1239:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_API_REQUEST_MODEL,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1247:
  EventMetadataKey.GEMINI_CLI_CONTENT_RETRY_FAILURE_TOTAL_DURATION_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1263:
  EventMetadataKey.GEMINI_CLI_NETWORK_RETRY_ATTEMPT_NUMBER,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1267:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_NETWORK_RETRY_DELAY_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1271:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_NETWORK_RETRY_ERROR_TYPE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1275:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_API_REQUEST_MODEL,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1287:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXTENSION_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1291:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXTENSION_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1295:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXTENSION_VERSION,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1299:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXTENSION_SOURCE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1303:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXTENSION_INSTALL_STATUS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1321:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXTENSION_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1325:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXTENSION_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1329:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXTENSION_UNINSTALL_STATUS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1345:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXTENSION_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1349:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXTENSION_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1353:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXTENSION_VERSION,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1357:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXTENSION_PREVIOUS_VERSION,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1361:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXTENSION_SOURCE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1365:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXTENSION_UPDATE_STATUS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1381:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_TOOL_CALL_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1386:
  EventMetadataKey.GEMINI_CLI_TOOL_OUTPUT_TRUNCATED_ORIGINAL_LENGTH,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1391:
  EventMetadataKey.GEMINI_CLI_TOOL_OUTPUT_TRUNCATED_TRUNCATED_LENGTH,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1396:
  EventMetadataKey.GEMINI_CLI_TOOL_OUTPUT_TRUNCATED_THRESHOLD,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1413:
  EventMetadataKey.GEMINI_CLI_TOOL_OUTPUT_MASKING_TOKENS_BEFORE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1418:
  EventMetadataKey.GEMINI_CLI_TOOL_OUTPUT_MASKING_TOKENS_AFTER,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1423:
  EventMetadataKey.GEMINI_CLI_TOOL_OUTPUT_MASKING_MASKED_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1428:
  EventMetadataKey.GEMINI_CLI_TOOL_OUTPUT_MASKING_TOTAL_PRUNABLE_TOKENS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1442:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_ROUTING_DECISION,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1446:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_ROUTING_DECISION_SOURCE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1450:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_ROUTING_LATENCY_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1454:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_ROUTING_FAILURE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1461:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_ROUTING_FAILURE_REASON,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1468:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_ROUTING_REASONING,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1475:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_ROUTING_NUMERICAL_ENABLED,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1483:
  EventMetadataKey.GEMINI_CLI_ROUTING_CLASSIFIER_THRESHOLD,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1495:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXTENSION_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1499:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXTENSION_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1504:
  EventMetadataKey.GEMINI_CLI_EXTENSION_ENABLE_SETTING_SCOPE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1520:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_MODEL_SLASH_COMMAND,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1534:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXTENSION_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1538:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXTENSION_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1543:
  EventMetadataKey.GEMINI_CLI_EXTENSION_DISABLE_SETTING_SCOPE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1559:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EDIT_STRATEGY,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1571:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EDIT_CORRECTION,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1583:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_AGENT_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1587:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_AGENT_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1599:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_AGENT_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1603:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_AGENT_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1607:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_AGENT_DURATION_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1611:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_AGENT_TURN_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1615:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_AGENT_TERMINATE_REASON,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1627:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_AGENT_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1631:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_AGENT_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1635:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_AGENT_RECOVERY_REASON,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1639:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_AGENT_RECOVERY_DURATION_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1643:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_AGENT_RECOVERY_SUCCESS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1647:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_AGENT_TURN_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1661:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_WEB_FETCH_FALLBACK_REASON,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1675:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_PROMPT_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1680:
  EventMetadataKey.GEMINI_CLI_LLM_LOOP_CHECK_FLASH_CONFIDENCE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1684:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_LLM_LOOP_CHECK_MAIN_MODEL,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1689:
  EventMetadataKey.GEMINI_CLI_LLM_LOOP_CHECK_MAIN_MODEL_CONFIDENCE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1701:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_HOOK_EVENT_NAME,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1705:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_HOOK_DURATION_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1709:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_HOOK_SUCCESS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1716:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_HOOK_EXIT_CODE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1728:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_ACTIVE_APPROVAL_MODE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1732:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_APPROVAL_MODE_TO,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1746:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_ACTIVE_APPROVAL_MODE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1750:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_APPROVAL_MODE_DURATION_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1764:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_APPROVAL_MODE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1776:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_KEYCHAIN_AVAILABLE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1792:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_TOKEN_STORAGE_TYPE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1796:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_TOKEN_STORAGE_FORCED,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1810:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_ONBOARDING_START,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1824:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_ONBOARDING_USER_TIER,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1830:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_ONBOARDING_DURATION_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1843:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_STARTUP_PHASES,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1847:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_STARTUP_OS_PLATFORM,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1851:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_STARTUP_OS_RELEASE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1855:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_STARTUP_IS_DOCKER,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1871:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BILLING_MODEL,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1875:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BILLING_CREDITS_CONSUMED,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1879:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BILLING_CREDITS_REMAINING,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1891:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BILLING_MODEL,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1895:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BILLING_SELECTED_OPTION,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1899:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BILLING_CREDIT_BALANCE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1913:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BILLING_MODEL,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1927:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BILLING_MODEL,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1931:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BILLING_PURCHASE_SOURCE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1956:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_SESSION_MODE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1960:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_HEADLESS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1964:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_SUCCESS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1968:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_DURATION_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1975:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_ERROR_TYPE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:1982:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_TOOL_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:2000:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_VISION_ENABLED,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:2008:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_VISION_DISABLED_REASON,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:2028:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_SUCCESS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:2032:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_SESSION_MODE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:2037:
  EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_VISION_ENABLED,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:2041:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_HEADLESS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:2045:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_DURATION_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:2063:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_SESSION_MODE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:2067:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_SUCCESS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:2071:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_BROWSER_AGENT_DURATION_MS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:2089:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_SESSION_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:2093:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_AUTH_TYPE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:2099:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_GOOGLE_ACCOUNTS_COUNT,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:2103:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_PROMPT_ID,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:2107:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_NODE_VERSION,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:2111:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_USER_SETTINGS,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:2115:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_INTERACTIVE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:2119:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_ACTIVE_APPROVAL_MODE,
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:2129:
  gemini_cli_key: EventMetadataKey.GEMINI_CLI_EXPERIMENT_IDS,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:12:
  GEMINI_CLI_KEY_UNKNOWN = 0,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:19:
  GEMINI_CLI_START_SESSION_MODEL = 1,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:22:
  GEMINI_CLI_START_SESSION_EMBEDDING_MODEL = 2,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:25:
  GEMINI_CLI_START_SESSION_SANDBOX = 3,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:28:
  GEMINI_CLI_START_SESSION_CORE_TOOLS = 4,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:31:
  GEMINI_CLI_START_SESSION_APPROVAL_MODE = 5,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:34:
  GEMINI_CLI_START_SESSION_API_KEY_ENABLED = 6,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:37:
  GEMINI_CLI_START_SESSION_VERTEX_API_ENABLED = 7,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:40:
  GEMINI_CLI_START_SESSION_DEBUG_MODE_ENABLED = 8,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:43:
  GEMINI_CLI_START_SESSION_MCP_SERVERS = 9,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:46:
  GEMINI_CLI_START_SESSION_TELEMETRY_ENABLED = 10,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:49:
  GEMINI_CLI_START_SESSION_TELEMETRY_LOG_USER_PROMPTS_ENABLED = 11,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:52:
  GEMINI_CLI_START_SESSION_RESPECT_GITIGNORE = 12,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:55:
  GEMINI_CLI_START_SESSION_OUTPUT_FORMAT = 94,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:62:
  GEMINI_CLI_STARTUP_PHASES = 172,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:65:
  GEMINI_CLI_STARTUP_OS_PLATFORM = 173,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:68:
  GEMINI_CLI_STARTUP_OS_RELEASE = 174,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:71:
  GEMINI_CLI_STARTUP_IS_DOCKER = 175,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:78:
  GEMINI_CLI_USER_PROMPT_LENGTH = 13,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:85:
  GEMINI_CLI_TOOL_CALL_NAME = 14,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:88:
  GEMINI_CLI_TOOL_CALL_MCP_SERVER_NAME = 95,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:91:
  GEMINI_CLI_TOOL_CALL_DECISION = 15,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:94:
  GEMINI_CLI_TOOL_CALL_SUCCESS = 16,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:97:
  GEMINI_CLI_TOOL_CALL_DURATION_MS = 17,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:100:
  DEPRECATED_GEMINI_CLI_TOOL_ERROR_MESSAGE = 18,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:103:
  GEMINI_CLI_TOOL_CALL_ERROR_TYPE = 19,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:106:
  GEMINI_CLI_TOOL_CALL_CONTENT_LENGTH = 93,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:113:
  GEMINI_CLI_EDIT_STRATEGY = 109,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:116:
  GEMINI_CLI_EDIT_CORRECTION = 110,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:119:
  GEMINI_CLI_WEB_FETCH_FALLBACK_REASON = 116,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:126:
  GEMINI_CLI_API_REQUEST_MODEL = 20,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:133:
  GEMINI_CLI_API_RESPONSE_MODEL = 21,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:136:
  GEMINI_CLI_API_RESPONSE_STATUS_CODE = 22,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:139:
  GEMINI_CLI_API_RESPONSE_DURATION_MS = 23,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:142:
  GEMINI_CLI_API_RESPONSE_INPUT_TOKEN_COUNT = 25,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:145:
  GEMINI_CLI_API_RESPONSE_OUTPUT_TOKEN_COUNT = 26,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:148:
  GEMINI_CLI_API_RESPONSE_CACHED_TOKEN_COUNT = 27,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:151:
  GEMINI_CLI_API_RESPONSE_THINKING_TOKEN_COUNT = 28,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:154:
  GEMINI_CLI_API_RESPONSE_TOOL_TOKEN_COUNT = 29,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:157:
  GEMINI_CLI_API_RESPONSE_CONTEXT_BREAKDOWN_SYSTEM_INSTRUCTIONS = 167,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:160:
  GEMINI_CLI_API_RESPONSE_CONTEXT_BREAKDOWN_TOOL_DEFINITIONS = 168,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:163:
  GEMINI_CLI_API_RESPONSE_CONTEXT_BREAKDOWN_HISTORY = 169,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:166:
  GEMINI_CLI_API_RESPONSE_CONTEXT_BREAKDOWN_TOOL_CALLS = 170,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:169:
  GEMINI_CLI_API_RESPONSE_CONTEXT_BREAKDOWN_MCP_SERVERS = 171,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:176:
  GEMINI_CLI_API_ERROR_MODEL = 30,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:179:
  GEMINI_CLI_API_ERROR_TYPE = 31,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:182:
  GEMINI_CLI_API_ERROR_STATUS_CODE = 32,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:185:
  GEMINI_CLI_API_ERROR_DURATION_MS = 33,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:192:
  GEMINI_CLI_END_SESSION_ID = 34,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:199:
  GEMINI_CLI_PROMPT_ID = 35,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:202:
  GEMINI_CLI_AUTH_TYPE = 36,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:205:
  GEMINI_CLI_GOOGLE_ACCOUNTS_COUNT = 37,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:208:
  GEMINI_CLI_SURFACE = 39,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:211:
  GEMINI_CLI_SESSION_ID = 40,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:214:
  GEMINI_CLI_VERSION = 54,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:217:
  GEMINI_CLI_GIT_COMMIT_HASH = 55,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:220:
  GEMINI_CLI_OS = 82,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:223:
  GEMINI_CLI_USER_SETTINGS = 84,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:226:
  GEMINI_CLI_GH_WORKFLOW_NAME = 130,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:229:
  GEMINI_CLI_EXPERIMENT_IDS = 131,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:232:
  GEMINI_CLI_GH_REPOSITORY_NAME_HASH = 132,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:235:
  GEMINI_CLI_GH_EVENT_NAME = 176,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:238:
  GEMINI_CLI_GH_PR_NUMBER = 177,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:241:
  GEMINI_CLI_GH_ISSUE_NUMBER = 178,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:244:
  GEMINI_CLI_GH_CUSTOM_TRACKING_ID = 179,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:251:
  GEMINI_CLI_LOOP_DETECTED_TYPE = 38,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:258:
  GEMINI_CLI_SLASH_COMMAND_NAME = 41,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:261:
  GEMINI_CLI_SLASH_COMMAND_SUBCOMMAND = 42,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:264:
  GEMINI_CLI_SLASH_COMMAND_STATUS = 51,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:271:
  GEMINI_CLI_RESPONSE_FINISH_REASON = 43,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:274:
  GEMINI_CLI_NEXT_SPEAKER_CHECK_RESULT = 44,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:281:
  GEMINI_CLI_MALFORMED_JSON_RESPONSE_MODEL = 45,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:291:
  GEMINI_CLI_AI_ADDED_LINES = 47,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:294:
  GEMINI_CLI_AI_REMOVED_LINES = 48,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:297:
  GEMINI_CLI_USER_ADDED_LINES = 49,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:300:
  GEMINI_CLI_USER_REMOVED_LINES = 50,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:303:
  GEMINI_CLI_AI_ADDED_CHARS = 103,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:306:
  GEMINI_CLI_AI_REMOVED_CHARS = 104,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:309:
  GEMINI_CLI_USER_ADDED_CHARS = 105,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:312:
  GEMINI_CLI_USER_REMOVED_CHARS = 106,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:319:
  DEPRECATED_GEMINI_CLI_KITTY_TRUNCATED_SEQUENCE = 52,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:322:
  GEMINI_CLI_KITTY_SEQUENCE_LENGTH = 53,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:329:
  GEMINI_CLI_APPROVAL_MODE = 58,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:332:
  GEMINI_CLI_CONVERSATION_TURN_COUNT = 59,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:335:
  GEMINI_CLI_COMPRESSION_TOKENS_BEFORE = 60,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:338:
  GEMINI_CLI_COMPRESSION_TOKENS_AFTER = 61,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:341:
  GEMINI_CLI_TOOL_TYPE = 62,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:344:
  GEMINI_CLI_START_SESSION_MCP_SERVERS_COUNT = 63,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:347:
  GEMINI_CLI_START_SESSION_MCP_TOOLS_COUNT = 64,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:350:
  GEMINI_CLI_START_SESSION_MCP_TOOLS = 65,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:357:
  GEMINI_CLI_RESEARCH_OPT_IN_STATUS = 66,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:360:
  GEMINI_CLI_RESEARCH_CONTACT_EMAIL = 67,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:363:
  GEMINI_CLI_RESEARCH_USER_ID = 68,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:366:
  GEMINI_CLI_RESEARCH_FEEDBACK_TYPE = 69,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:369:
  GEMINI_CLI_RESEARCH_FEEDBACK_CONTENT = 70,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:372:
  GEMINI_CLI_RESEARCH_SURVEY_RESPONSES = 71,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:379:
  GEMINI_CLI_PROGRAMMING_LANGUAGE = 56,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:382:
  GEMINI_CLI_FILE_OPERATION_TYPE = 57,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:385:
  GEMINI_CLI_FILE_OPERATION_LINES = 72,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:388:
  GEMINI_CLI_FILE_OPERATION_MIMETYPE = 73,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:391:
  GEMINI_CLI_FILE_OPERATION_EXTENSION = 74,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:398:
  GEMINI_CLI_INVALID_CHUNK_ERROR_MESSAGE = 75,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:401:
  GEMINI_CLI_CONTENT_RETRY_ATTEMPT_NUMBER = 76,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:404:
  GEMINI_CLI_CONTENT_RETRY_ERROR_TYPE = 77,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:407:
  GEMINI_CLI_CONTENT_RETRY_DELAY_MS = 78,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:410:
  GEMINI_CLI_CONTENT_RETRY_FAILURE_TOTAL_ATTEMPTS = 79,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:413:
  GEMINI_CLI_CONTENT_RETRY_FAILURE_FINAL_ERROR_TYPE = 80,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:416:
  GEMINI_CLI_CONTENT_RETRY_FAILURE_TOTAL_DURATION_MS = 81,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:419:
  GEMINI_CLI_NODE_VERSION = 83,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:426:
  GEMINI_CLI_EXTENSION_NAME = 85,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:429:
  GEMINI_CLI_EXTENSION_ID = 121,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:432:
  GEMINI_CLI_EXTENSION_VERSION = 86,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:435:
  GEMINI_CLI_EXTENSION_PREVIOUS_VERSION = 117,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:438:
  GEMINI_CLI_EXTENSION_SOURCE = 87,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:441:
  GEMINI_CLI_EXTENSION_INSTALL_STATUS = 88,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:444:
  GEMINI_CLI_EXTENSION_UNINSTALL_STATUS = 96,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:447:
  GEMINI_CLI_EXTENSION_UPDATE_STATUS = 118,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:450:
  GEMINI_CLI_START_SESSION_EXTENSIONS_COUNT = 119,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:453:
  GEMINI_CLI_START_SESSION_EXTENSION_IDS = 120,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:456:
  GEMINI_CLI_START_SESSION_WORKTREE_ACTIVE = 191,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:459:
  GEMINI_CLI_EXTENSION_ENABLE_SETTING_SCOPE = 102,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:462:
  GEMINI_CLI_EXTENSION_DISABLE_SETTING_SCOPE = 107,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:469:
  GEMINI_CLI_TOOL_OUTPUT_TRUNCATED_ORIGINAL_LENGTH = 89,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:472:
  GEMINI_CLI_TOOL_OUTPUT_TRUNCATED_TRUNCATED_LENGTH = 90,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:475:
  GEMINI_CLI_TOOL_OUTPUT_TRUNCATED_THRESHOLD = 91,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:478:
  GEMINI_CLI_TOOL_OUTPUT_TRUNCATED_LINES = 92,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:486:
  GEMINI_CLI_ROUTING_DECISION = 97,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:490:
  GEMINI_CLI_ROUTING_FAILURE = 98,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:493:
  GEMINI_CLI_ROUTING_LATENCY_MS = 99,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:496:
  GEMINI_CLI_ROUTING_FAILURE_REASON = 100,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:499:
  GEMINI_CLI_ROUTING_DECISION_SOURCE = 101,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:502:
  GEMINI_CLI_MODEL_SLASH_COMMAND = 108,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:509:
  GEMINI_CLI_AGENT_NAME = 111,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:512:
  GEMINI_CLI_AGENT_ID = 112,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:515:
  GEMINI_CLI_AGENT_DURATION_MS = 113,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:518:
  GEMINI_CLI_AGENT_TURN_COUNT = 114,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:521:
  GEMINI_CLI_AGENT_TERMINATE_REASON = 115,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:524:
  GEMINI_CLI_AGENT_RECOVERY_REASON = 122,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:527:
  GEMINI_CLI_AGENT_RECOVERY_DURATION_MS = 123,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:530:
  GEMINI_CLI_AGENT_RECOVERY_SUCCESS = 124,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:533:
  GEMINI_CLI_INTERACTIVE = 125,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:540:
  GEMINI_CLI_LLM_LOOP_CHECK_FLASH_CONFIDENCE = 126,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:543:
  GEMINI_CLI_LLM_LOOP_CHECK_MAIN_MODEL = 127,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:546:
  GEMINI_CLI_LLM_LOOP_CHECK_MAIN_MODEL_CONFIDENCE = 128,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:549:
  GEMINI_CLI_LOOP_DETECTED_CONFIRMED_BY_MODEL = 129,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:556:
  GEMINI_CLI_HOOK_EVENT_NAME = 133,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:559:
  GEMINI_CLI_HOOK_DURATION_MS = 134,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:562:
  GEMINI_CLI_HOOK_SUCCESS = 135,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:565:
  GEMINI_CLI_HOOK_EXIT_CODE = 136,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:568:
  GEMINI_CLI_CPU_INFO = 137,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:571:
  GEMINI_CLI_CPU_CORES = 138,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:574:
  GEMINI_CLI_GPU_INFO = 139,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:577:
  GEMINI_CLI_RAM_TOTAL_GB = 140,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:584:
  GEMINI_CLI_ACTIVE_APPROVAL_MODE = 141,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:587:
  GEMINI_CLI_APPROVAL_MODE_TO = 142,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:590:
  GEMINI_CLI_APPROVAL_MODE_DURATION_MS = 143,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:597:
  GEMINI_CLI_REWIND_OUTCOME = 144,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:603:
  GEMINI_CLI_ROUTING_REASONING = 145,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:606:
  GEMINI_CLI_ROUTING_NUMERICAL_ENABLED = 146,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:609:
  GEMINI_CLI_ROUTING_CLASSIFIER_THRESHOLD = 147,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:616:
  GEMINI_CLI_TOOL_OUTPUT_MASKING_TOKENS_BEFORE = 148,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:619:
  GEMINI_CLI_TOOL_OUTPUT_MASKING_TOKENS_AFTER = 149,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:622:
  GEMINI_CLI_TOOL_OUTPUT_MASKING_MASKED_COUNT = 150,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:625:
  GEMINI_CLI_TOOL_OUTPUT_MASKING_TOTAL_PRUNABLE_TOKENS = 151,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:631:
  GEMINI_CLI_ASK_USER_QUESTION_TYPES = 152,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:634:
  GEMINI_CLI_ASK_USER_DISMISSED = 153,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:637:
  GEMINI_CLI_ASK_USER_EMPTY_SUBMISSION = 154,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:640:
  GEMINI_CLI_ASK_USER_ANSWER_COUNT = 155,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:647:
  GEMINI_CLI_KEYCHAIN_AVAILABLE = 156,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:650:
  GEMINI_CLI_TOKEN_STORAGE_TYPE = 157,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:653:
  GEMINI_CLI_TOKEN_STORAGE_FORCED = 158,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:686:
  GEMINI_CLI_NETWORK_RETRY_ATTEMPT_NUMBER = 180,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:689:
  GEMINI_CLI_NETWORK_RETRY_DELAY_MS = 181,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:692:
  GEMINI_CLI_NETWORK_RETRY_ERROR_TYPE = 182,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:699:
  GEMINI_CLI_BILLING_MODEL = 185,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:702:
  GEMINI_CLI_BILLING_CREDITS_CONSUMED = 186,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:705:
  GEMINI_CLI_BILLING_CREDITS_REMAINING = 187,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:708:
  GEMINI_CLI_BILLING_SELECTED_OPTION = 188,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:711:
  GEMINI_CLI_BILLING_CREDIT_BALANCE = 189,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:714:
  GEMINI_CLI_BILLING_PURCHASE_SOURCE = 190,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:721:
  GEMINI_CLI_ONBOARDING_START = 192,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:724:
  GEMINI_CLI_ONBOARDING_USER_TIER = 193,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:727:
  GEMINI_CLI_ONBOARDING_DURATION_MS = 194,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:734:
  GEMINI_CLI_BROWSER_AGENT_SESSION_MODE = 195,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:737:
  GEMINI_CLI_BROWSER_AGENT_HEADLESS = 196,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:740:
  GEMINI_CLI_BROWSER_AGENT_SUCCESS = 197,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:743:
  GEMINI_CLI_BROWSER_AGENT_ERROR_TYPE = 198,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:746:
  GEMINI_CLI_BROWSER_AGENT_DURATION_MS = 199,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:749:
  GEMINI_CLI_BROWSER_AGENT_VISION_ENABLED = 200,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:752:
  GEMINI_CLI_BROWSER_AGENT_VISION_DISABLED_REASON = 201,
- packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts:755:
  GEMINI_CLI_BROWSER_AGENT_TOOL_COUNT = 202,
- packages/core/src/telemetry/conseca-logger.ts:97: gemini_cli_key:
  EventMetadataKey.GEMINI_CLI_TOOL_CALL_NAME,
- packages/core/src/telemetry/metrics.test.ts:1605:
  '/path/to/.gemini/hooks/check-secrets.sh --api-key=abc123',
- packages/core/src/telemetry/sanitize.test.ts:96:
  '/path/to/.gemini/hooks/check-secrets.sh --api-key=abc123',
- packages/core/src/telemetry/sanitize.test.ts:113:
  '/path/to/.gemini/hooks/check-secrets.sh --api-key=abc123',
- packages/core/src/telemetry/sanitize.test.ts:162:
  '/path/to/.gemini/hooks/check-secrets.sh --api-key=abc123',
- packages/core/src/telemetry/sanitize.test.ts:190: input:
  '/path/to/.gemini/hooks/check-secrets.sh --api-key=abc123',
- packages/core/src/telemetry/sanitize.test.ts:362:
  '$IMPERIO_PRO_PROJECT_DIR/.gemini/hooks/add-context.sh',
- packages/core/src/telemetry/sanitize.test.ts:389:
  '$IMPERIO_PRO_PROJECT_DIR/.gemini/hooks/add-context.sh',
- packages/core/src/telemetry/sanitize.test.ts:402:
  '$IMPERIO_PRO_PROJECT_DIR/.gemini/hooks/add-context.sh',
- packages/core/src/telemetry/sanitize.ts:17: \* -
  "/path/to/.gemini/hooks/check-secrets.sh --api-key=abc123" ->
  "check-secrets.sh"
- packages/core/src/tools/definitions/**snapshots**/coreToolsModelSnapshots.test.ts.snap:220:
  "description": "Optional: Whether to respect .geminiignore patterns when
  finding files. Defaults to true.",
- packages/core/src/tools/definitions/**snapshots**/coreToolsModelSnapshots.test.ts.snap:383:
  "description": "Optional: Whether to respect ignore patterns from .gitignore
  or .geminiignore",
- packages/core/src/tools/definitions/**snapshots**/coreToolsModelSnapshots.test.ts.snap:386:
  "description": "Optional: Whether to respect .geminiignore patterns when
  listing files. Defaults to true.",
- packages/core/src/tools/definitions/**snapshots**/coreToolsModelSnapshots.test.ts.snap:466:
  "description": "Whether to respect ignore patterns from .gitignore or
  .geminiignore",
- packages/core/src/tools/definitions/**snapshots**/coreToolsModelSnapshots.test.ts.snap:469:
  "description": "Optional: Whether to respect .geminiignore patterns when
  listing files. Defaults to true.",
- packages/core/src/tools/definitions/**snapshots**/coreToolsModelSnapshots.test.ts.snap:1018:
  "description": "Optional: Whether to respect .geminiignore patterns when
  finding files. Defaults to true.",
- packages/core/src/tools/definitions/**snapshots**/coreToolsModelSnapshots.test.ts.snap:1181:
  "description": "Optional: Whether to respect ignore patterns from .gitignore
  or .geminiignore",
- packages/core/src/tools/definitions/**snapshots**/coreToolsModelSnapshots.test.ts.snap:1184:
  "description": "Optional: Whether to respect .geminiignore patterns when
  listing files. Defaults to true.",
- packages/core/src/tools/definitions/**snapshots**/coreToolsModelSnapshots.test.ts.snap:1264:
  "description": "Whether to respect ignore patterns from .gitignore or
  .geminiignore",
- packages/core/src/tools/definitions/**snapshots**/coreToolsModelSnapshots.test.ts.snap:1267:
  "description": "Optional: Whether to respect .geminiignore patterns when
  listing files. Defaults to true.",
- packages/core/src/tools/definitions/model-family-sets/default-legacy.ts:290:
  'Optional: Whether to respect .geminiignore patterns when finding files.
  Defaults to true.',
- packages/core/src/tools/definitions/model-family-sets/default-legacy.ts:318:
  'Optional: Whether to respect ignore patterns from .gitignore or
  .geminiignore',
- packages/core/src/tools/definitions/model-family-sets/default-legacy.ts:328:
  'Optional: Whether to respect .geminiignore patterns when listing files.
  Defaults to true.',
- packages/core/src/tools/definitions/model-family-sets/default-legacy.ts:496:
  'Whether to respect ignore patterns from .gitignore or .geminiignore',
- packages/core/src/tools/definitions/model-family-sets/default-legacy.ts:506:
  'Optional: Whether to respect .geminiignore patterns when listing files.
  Defaults to true.',
- packages/core/src/tools/definitions/model-family-sets/gemini-3.ts:297:
  'Optional: Whether to respect .geminiignore patterns when finding files.
  Defaults to true.',
- packages/core/src/tools/definitions/model-family-sets/gemini-3.ts:325:
  'Optional: Whether to respect ignore patterns from .gitignore or
  .geminiignore',
- packages/core/src/tools/definitions/model-family-sets/gemini-3.ts:335:
  'Optional: Whether to respect .geminiignore patterns when listing files.
  Defaults to true.',
- packages/core/src/tools/definitions/model-family-sets/gemini-3.ts:479:
  'Whether to respect ignore patterns from .gitignore or .geminiignore',
- packages/core/src/tools/definitions/model-family-sets/gemini-3.ts:489:
  'Optional: Whether to respect .geminiignore patterns when listing files.
  Defaults to true.',
- packages/core/src/tools/glob.test.ts:396: it('should respect .geminiignore
  files by default', async () => {
- packages/core/src/tools/glob.test.ts:434: it('should not respect .geminiignore
  when respect_gemini_ignore is false', async () => {
- packages/core/src/tools/glob.ts:97: \* Whether to respect .geminiignore
  patterns (optional, defaults to true)
- packages/core/src/tools/jit-context.ts:14: \* GEMINI.md context files from
  subdirectories when the agent accesses them.
- packages/core/src/tools/ls.test.ts:202: it('should respect geminiignore
  patterns', async () => {
- packages/core/src/tools/ls.ts:46: \* Whether to respect .gitignore and
  .geminiignore patterns (optional, defaults to true)
- packages/core/src/tools/mcp-client.test.ts:2466: envVar: 'GEMINI_CLI_EXT_VAR',
- packages/core/src/tools/mcp-client.test.ts:2485:
  expect(callArgs.env!['GEMINI_CLI_EXT_VAR']).toBeUndefined();
- packages/core/src/tools/mcp-client.test.ts:2501: envVar: 'GEMINI_CLI_EXT_VAR',
- packages/core/src/tools/mcp-client.test.ts:2520:
  expect(callArgs.env!['GEMINI_CLI_EXT_VAR']).toBe('defined-value');
- packages/core/src/tools/mcp-client.test.ts:2584: RESOLVED_VAR:
  '$GEMINI_CLI_EXT_VAR',
- packages/core/src/tools/mcp-client.test.ts:2590: envVar: 'GEMINI_CLI_EXT_VAR',
- packages/core/src/tools/mcp-client.test.ts:2609:
  expect(callArgs.env!['GEMINI_CLI_EXT_VAR']).toBe('ext-value');
- packages/core/src/tools/mcp-client.test.ts:2618:
  vi.stubEnv('GEMINI_CLI_TEST_VAR', 'expanded-value');
- packages/core/src/tools/mcp-client.test.ts:2625: TEST_EXPANDED: 'Value is
  $GEMINI_CLI_TEST_VAR',
- packages/core/src/tools/mcp-client.test.ts:2691:
  vi.stubEnv('GEMINI_CLI_SAFE_VAR_TO_EXPAND', 'safe-value-123');
- packages/core/src/tools/mcp-client.test.ts:2699: EXPANDED_SAFE: 'Value is
  $GEMINI_CLI_SAFE_VAR_TO_EXPAND',
- packages/core/src/tools/memoryTool.ts:11: export const
  DEFAULT_CONTEXT_FILENAME = 'GEMINI.md';
- packages/core/src/tools/memoryTool.ts:14: // This variable will hold the
  currently configured filenames for GEMINI.md context files.
- packages/core/src/tools/read-file.test.ts:523: describe('with .geminiignore',
  () => {
- packages/core/src/tools/read-file.test.ts:566: it('should throw error if path
  is ignored by a .geminiignore pattern', async () => {
- packages/core/src/tools/read-many-files.test.ts:536: it('should return error
  if path is ignored by a .geminiignore pattern', async () => {
- packages/core/src/tools/read-many-files.test.ts:919: // Simulate two
  subdirectories sharing a parent GEMINI.md.
- packages/core/src/tools/read-many-files.ts:86: \* Whether to respect
  .gitignore and .geminiignore patterns (optional, defaults to true)
- packages/core/src/tools/read-many-files.ts:115: \* This combines the shared
  patterns with dynamic patterns like GEMINI.md.
- packages/core/src/tools/read-many-files.ts:426: // one, preventing shared
  parent GEMINI.md files from being injected twice.
- packages/core/src/tools/ripGrep.test.ts:560: // Create .geminiignore to ignore
  'ignored.txt'
- packages/core/src/tools/ripGrep.test.ts:566: // Re-initialize tool so
  FileDiscoveryService loads the new .geminiignore
- packages/core/src/tools/ripGrep.test.ts:1353: it('should add .geminiignore
  when enabled and patterns exist', async () => {
- packages/core/src/tools/ripGrep.test.ts:1399: it('should skip .geminiignore
  when disabled', async () => {
- packages/core/src/tools/ripGrep.ts:491: // Add .geminiignore and custom ignore
  files support (if provided/mandated)
- packages/core/src/tools/shell.test.ts:676: mockConfig.geminiClient,
- packages/core/src/tools/shell.ts:262: const clientFromProp =
  this.context.geminiClient;
- packages/core/src/tools/shell.ts:1180: this.context.geminiClient,
- packages/core/src/tools/web-fetch.ts:462: const geminiClient =
  this.context.geminiClient;
- packages/core/src/tools/web-fetch.ts:795: const geminiClient =
  this.context.geminiClient;
- packages/core/src/tools/web-search.ts:92: const geminiClient =
  this.context.geminiClient;
- packages/core/src/utils/bfsFileSearch.test.ts:142: it('should ignore
  geminiignored files', async () => {
- packages/core/src/utils/bfsFileSearch.test.ts:217: createTestFile('content',
  'dir${i}', 'GEMINI.md'),
- packages/core/src/utils/bfsFileSearch.test.ts:220: createTestFile('content',
  'dir${i}', 'subdir1', 'GEMINI.md'),
- packages/core/src/utils/bfsFileSearch.test.ts:226: fileName: 'GEMINI.md',
- packages/core/src/utils/browserConsent.test.ts:31:
  vi.mocked(Storage.getGlobalImperioProDir).mockReturnValue('/mock/.gemini');
- packages/core/src/utils/browserConsent.ts:15: /\*_ Default browser profile
  directory name within ~/.gemini/ _/
- packages/core/src/utils/extensionLoader.ts:143: const geminiClient =
  this.config?.geminiClient;
- packages/core/src/utils/filesearch/crawler.test.ts:29: it('should use
  .geminiignore rules', async () => {
- packages/core/src/utils/filesearch/crawler.test.ts:60: it('should combine
  .gitignore and .geminiignore rules', async () => {
- packages/core/src/utils/filesearch/fileSearch.test.ts:29: it('should use
  .geminiignore rules', async () => {
- packages/core/src/utils/filesearch/fileSearch.test.ts:59: it('should combine
  .gitignore and .geminiignore rules', async () => {
- packages/core/src/utils/filesearch/ignore.test.ts:97: it('should load rules
  from .geminiignore', async () => {
- packages/core/src/utils/filesearch/ignore.test.ts:111: it('should combine
  rules from .gitignore and .geminiignore', async () => {
- packages/core/src/utils/getFolderStructure.test.ts:254:
  'ignored.txt\nnode_modules/\n.gemini/\*\n!/.gemini/config.yaml',
- packages/core/src/utils/getFolderStructure.test.ts:297: describe('with
  geminiignore', () => {
- packages/core/src/utils/getFolderStructure.test.ts:298: it('should ignore
  geminiignore files by default', async () => {
- packages/core/src/utils/getFolderStructure.test.ts:301:
  'ignored.txt\nnode_modules/\n.gemini/\n!/.gemini/config.yaml',
- packages/core/src/utils/getFolderStructure.test.ts:321:
  'ignored.txt\nnode_modules/\n.gemini/\n!/.gemini/config.yaml',
- packages/core/src/utils/gitIgnoreParser.ts:47: // extraPatterns are assumed to
  be from project root (like .geminiignore)
- packages/core/src/utils/ignorePatterns.test.ts:17: getCurrentGeminiMdFilename:
  vi.fn(() => 'GEMINI.md'),
- packages/core/src/utils/ignorePatterns.test.ts:58:
  expect(patterns).toContain('\*\*/GEMINI.md');
- packages/core/src/utils/ignorePatterns.test.ts:70:
  expect(patterns).not.toContain('\*\*/GEMINI.md');
- packages/core/src/utils/ignorePatterns.test.ts:103:
  expect(patternsWithDynamic).toContain('\*\*/GEMINI.md');
- packages/core/src/utils/ignorePatterns.test.ts:104:
  expect(patternsWithoutDynamic).not.toContain('\*\*/GEMINI.md');
- packages/core/src/utils/ignorePatterns.test.ts:116:
  expect(patterns).toContain('\*\*/GEMINI.md');
- packages/core/src/utils/memoryDiscovery.test.ts:101: describe('EISDIR handling
  for GEMINI.md as a directory', () => {
- packages/core/src/utils/memoryDiscovery.test.ts:169: it('should fall back to
  legacy GEMINI.md when MEMORY.md is absent', async () => {
- packages/core/src/utils/memoryDiscovery.test.ts:181: it('should return empty
  array when neither MEMORY.md nor GEMINI.md exists', async () => {
- packages/core/src/utils/memoryDiscovery.test.ts:193: path.join(testRootDir,
  'ext', 'GEMINI.md'),
- packages/core/src/utils/memoryDiscovery.test.ts:211: path.join(testRootDir,
  'ext', 'GEMINI.md'),
- packages/core/src/utils/memoryDiscovery.test.ts:272: // notesDir has no
  GEMINI.md and won't traverse up to docsDir.
- packages/core/src/utils/memoryDiscovery.test.ts:276: // docsDir has a
  GEMINI.md at the trusted root itself, so it's found.
- packages/core/src/utils/memoryDiscovery.test.ts:313: ino:
  normalizedPath.endsWith('/GEMINI.md') ? 101 : 202,
- packages/core/src/utils/memoryDiscovery.test.ts:324:
  memoryTool.setGeminiMdFilename(['GEMINI.md', 'gemini.md']);
- packages/core/src/utils/memoryDiscovery.test.ts:332:
  paths.toAbsolutePath('/case-root/GEMINI.md'),
- packages/core/src/utils/memoryDiscovery.test.ts:407: const geminiFileLink =
  path.join(projectRoot, 'GEMINI.md');
- packages/core/src/utils/memoryDiscovery.test.ts:451: path.join(projectRoot,
  'GEMINI.md'),
- packages/core/src/utils/memoryDiscovery.test.ts:492: const link1 =
  path.join(projectRoot, 'GEMINI.md');
- packages/core/src/utils/memoryDiscovery.test.ts:626: const geminiFileLink =
  path.join(subDir, 'GEMINI.md');
- packages/core/src/utils/memoryDiscovery.test.ts:646:
  setGeminiMdFilename(['gemini.md', 'GEMINI.md']);
- packages/core/src/utils/memoryDiscovery.test.ts:719: // Should find the
  GEMINI.md in the same directory as the file
- packages/core/src/utils/memoryDiscovery.test.ts:770: // subDir is within the
  trusted root, so its GEMINI.md is found
- packages/core/src/utils/memoryDiscovery.ts:248: // A directory exists where a
  GEMINI.md file is expected.
- packages/core/src/utils/memoryDiscovery.ts:250: // GEMINI.md held for
  organisational purposes) — skip it silently
- packages/core/src/utils/memoryDiscovery.ts:253: '[DEBUG] [MemoryDiscovery]
  Skipping directory at GEMINI.md path:',
- packages/core/src/utils/memoryDiscovery.ts:357: // Fall back to the legacy
  private GEMINI.md file if the project has not
- packages/core/src/utils/memoryDiscovery.ts:458: \* Traverses upward from
  startDir to stopDir, finding all GEMINI.md variants.
- packages/core/src/utils/memoryDiscovery.ts:558: // path like
  /app/src/file.ts/GEMINI.md.
- packages/core/src/utils/memoryImportProcessor.ts:180: \* Processes import
  statements in GEMINI.md content
- packages/core/src/utils/paths.test.ts:46: vi.stubEnv('GEMINI_CLI_NO_RELAUNCH',
  'true');
- packages/core/src/utils/paths.test.ts:53: vi.stubEnv('GEMINI_CLI_NO_RELAUNCH',
  'true');
- packages/core/src/utils/paths.test.ts:60: vi.stubEnv('GEMINI_CLI_NO_RELAUNCH',
  'true');
- packages/core/src/utils/paths.test.ts:67:
  vi.stubEnv('GEMINI_CLI_IDE_WORKSPACE_PATH', '/legacy/workspace');
- packages/core/src/utils/paths.test.ts:76:
  vi.stubEnv('GEMINI_CLI_WORKSPACE_TRUSTED', 'true');
- packages/core/src/utils/paths.test.ts:83:
  vi.stubEnv('GEMINI_CLI_CUSTOM_HEADERS', 'User-Agent:Legacy');
- packages/core/src/utils/paths.ts:13: export const IMPERIO_PRO_DIR = '.gemini';
- packages/core/src/utils/paths.ts:24: IMPERIO_PRO_HOME: ['GEMINI_CLI_HOME'],
- packages/core/src/utils/paths.ts:26: IMPERIO_PRO_NO_RELAUNCH:
  ['GEMINI_CLI_NO_RELAUNCH'],
- packages/core/src/utils/paths.ts:27: IMPERIO_PRO_AUTH_OVERRIDE:
  ['GEMINI_CLI_AUTH_OVERRIDE'],
- packages/core/src/utils/paths.ts:28: IMPERIO_PRO_WORKTREE_HANDLED:
  ['GEMINI_CLI_WORKTREE_HANDLED'],
- packages/core/src/utils/paths.ts:29: IMPERIO_PRO_ACTIVITY_LOG_TARGET:
  ['GEMINI_CLI_ACTIVITY_LOG_TARGET'],
- packages/core/src/utils/paths.ts:30: IMPERIO_PRO_TRUSTED_FOLDERS_PATH:
  ['GEMINI_CLI_TRUSTED_FOLDERS_PATH'],
- packages/core/src/utils/paths.ts:31: IMPERIO_PRO_USE_COMPUTE_ADC:
  ['GEMINI_CLI_USE_COMPUTE_ADC'],
- packages/core/src/utils/paths.ts:32: IMPERIO_PRO_INTEGRATION_TEST:
  ['GEMINI_CLI_INTEGRATION_TEST'],
- packages/core/src/utils/paths.ts:33: IMPERIO_PRO_SURFACE:
  ['GEMINI_CLI_SURFACE'],
- packages/core/src/utils/paths.ts:35: 'GEMINI_CLI_TRUST_WORKSPACE',
- packages/core/src/utils/paths.ts:36: 'GEMINI_CLI_WORKSPACE_TRUSTED',
- packages/core/src/utils/paths.ts:38: IMPERIO_PRO_IDE_WORKSPACE_PATH:
  ['GEMINI_CLI_IDE_WORKSPACE_PATH'],
- packages/core/src/utils/paths.ts:39: IMPERIO_PRO_EXTENSION_REGISTRY_URI:
  ['GEMINI_CLI_EXTENSION_REGISTRY_URI'],
- packages/core/src/utils/paths.ts:40: IMPERIO_PRO_CUSTOM_HEADERS:
  ['GEMINI_CLI_CUSTOM_HEADERS'],
- packages/core/src/utils/trust.test.ts:96: [path.resolve('/project/.gemini')]:
  TrustLevel.TRUST_PARENT,
- packages/core/src/utils/trust.test.ts:104:
  folders.isPathTrusted(path.resolve('/project/.gemini/config.yaml')),
- packages/sdk/SDK_DESIGN.md:58: - Static string instructions show up where
  GEMINI.md content normally would in
- packages/sdk/src/session.ts:168: this.client = loopContext2.geminiClient;
- packages/test-utils/src/env-setup.ts:25: process.env['IMPERIO_PRO_CONFIG_DIR']
  = join(runDir, '.gemini');
- packages/test-utils/src/fixtures/agents.ts:39: const path =
  '.gemini/agents/${options.name}.md';
- packages/vscode-ide-companion/src/open-files-manager.test.ts:444:
  '/test/.gemini/settings.json',
- packages/vscode-ide-companion/src/open-files-manager.test.ts:445:
  '/test/GEMINI.md',
- perf-tests/perf-usage.test.ts:153: const skillDir =
  '.gemini/skills/perf-skill-${i}';
- perf-tests/perf-usage.test.ts:331: const geminiDir = join(rig.homeDir!,
  '.gemini');
- perf-tests/perf-usage.test.ts:463: const settingsPath = join(rig.homeDir!,
  '.gemini', 'settings.json');
- perf-tests/perf-usage.test.ts:564: const settingsPath = join(rig.homeDir!,
  '.gemini', 'settings.json');
- schemas/settings.schema.json:397: "description": "Hide the context summary
  (GEMINI.md, MCP servers) above the input.",
- schemas/settings.schema.json:398: "markdownDescription": "Hide the context
  summary (GEMINI.md, MCP servers) above the input.\n\n- Category: 'UI'\n-
  Requires restart: 'no'\n- Default: 'false'",
- schemas/settings.schema.json:2910: "description": "File or directory names
  that mark the boundary for GEMINI.md discovery. The upward traversal stops at
  the first directory containing any of these markers. An empty array disables
  parent traversal.",
- schemas/settings.schema.json:2911: "markdownDescription": "File or directory
  names that mark the boundary for GEMINI.md discovery. The upward traversal
  stops at the first directory containing any of these markers. An empty array
  disables parent traversal.\n\n- Category: 'Context'\n- Requires restart:
  'yes'\n- Default: '[\n \".git\"\n]'",
- schemas/settings.schema.json:2930: "description": "Controls how /memory reload
  loads GEMINI.md files. When true, include directories are scanned; when false,
  only the current directory is used.",
- schemas/settings.schema.json:2931: "markdownDescription": "Controls how
  /memory reload loads GEMINI.md files. When true, include directories are
  scanned; when false, only the current directory is used.\n\n- Category:
  'Context'\n- Requires restart: 'no'\n- Default: 'false'",
- schemas/settings.schema.json:2950: "title": "Respect .geminiignore",
- schemas/settings.schema.json:2951: "description": "Respect .geminiignore files
  when searching.",
- schemas/settings.schema.json:2952: "markdownDescription": "Respect
  .geminiignore files when searching.\n\n- Category: 'Context'\n- Requires
  restart: 'yes'\n- Default: 'true'",
- schemas/settings.schema.json:2979: "description": "Additional ignore file
  paths to respect. These files take precedence over .geminiignore and
  .gitignore. Files earlier in the array take precedence over files later in the
  array, e.g. the first file takes precedence over the second one.",
- schemas/settings.schema.json:2980: "markdownDescription": "Additional ignore
  file paths to respect. These files take precedence over .geminiignore and
  .gitignore. Files earlier in the array take precedence over files later in the
  array, e.g. the first file takes precedence over the second one.\n\n-
  Category: 'Context'\n- Requires restart: 'yes'\n- Default: '[]'",
- schemas/settings.schema.json:3598: "description": "Custom path to the
  LiteRT-LM binary. Leave empty to use the default location
  (~/.gemini/bin/litert/).",
- schemas/settings.schema.json:3599: "markdownDescription": "Custom path to the
  LiteRT-LM binary. Leave empty to use the default location
  (~/.gemini/bin/litert/).\n\n- Category: 'Experimental'\n- Requires restart:
  'yes'\n- Default: ''",
- scripts/approve-migration-closeout.mjs:157: '- Preservar até existir
  substituto validado: APIs/SDKs/modelos Gemini, Google Cloud/Vertex,
  autenticação, arquivos .gemini, GEMINI.md e manifests gemini-extension.json
  que ainda tenham consumidores.',
- scripts/approve-migration-closeout.mjs:158: '- Não remover fallback de
  segredo: GEMINI_CLI_ROBOT_GITHUB_PAT até pessoa autorizada confirmar
  IMPERIO_PRO_ROBOT_GITHUB_PAT nos secrets e os workflows dependentes
  passarem.',
- scripts/local_telemetry.js:73: // Binaries are stored in the project's
  .gemini/otel/bin directory
- scripts/seed-test-inbox.js:20: \* 2. Compute <projectMemoryDir> =
  ~/.gemini/tmp/<projectId>/memory/.
- scripts/seed-test-inbox.js:24: \* - .inbox/global/extraction.patch (creates
  ~/.gemini/GEMINI.md)
- scripts/seed-test-inbox.js:28: \* MEMORY.md / GEMINI.md files.
- scripts/seed-test-inbox.js:59: const globalGeminiMd = path.join(homeDir,
  '.gemini', 'GEMINI.md');
- scripts/seed-test-inbox.js:115: // Creates ~/.gemini/GEMINI.md. Backs up any
  existing one first.
- scripts/seed-test-inbox.js:142: 'canonical GLOBAL extraction.patch (creates
  ~/.gemini/GEMINI.md)',
- scripts/seed-test-inbox.js:158: ~/.gemini/settings.json should contain:
- scripts/seed-test-inbox.js:164: node -e "const
  fs=require('fs'),p=require('os').homedir()+'/.gemini/settings.json';let
  s={};try{s=JSON.parse(fs.readFileSync(p,'utf-8'))}catch{}s.experimental=s.experimental||{};s.experimental.autoMemory=true;fs.mkdirSync(require('path').dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(s,null,2))"
- scripts/seed-test-inbox.js:209: │ │ │ ~/.gemini/GEMINI.md created. │
- scripts/telemetry_utils.js:30: // User-level .gemini directory in home
- scripts/telemetry_utils.js:32: // Project-level .gemini directory in the
  workspace
- scripts/telemetry_utils.js:35: // Telemetry artifacts are stored in a hashed
  directory under the user's ~/.gemini/tmp
- scripts/telemetry_utils.js:39: // Workspace settings remain in the project's
  .gemini directory
- scripts/tests/telemetry_gcp.test.ts:40: delete
  process.env.GEMINI_CLI_CREDENTIALS_PATH;
- tools/caretaker-agent/cloudrun/pr-generator/tests/test_config.py:105:
  monkeypatch.delenv("GEMINI_CLI_WORKSPACE_TRUSTED", raising=False)
- tools/caretaker-agent/cloudrun/pr-generator/tests/test_config.py:110: assert
  os.environ["GEMINI_CLI_WORKSPACE_TRUSTED"] == "true"
- tools/caretaker-agent/cloudrun/pr-generator/workflow/config.py:60:
  os.environ["GEMINI_CLI_WORKSPACE_TRUSTED"] = "true"
- tools/caretaker-agent/cloudrun/triage-worker/tests/test_validator.py:15:
  "root_cause": "Config loader assumes .gemini/settings.json always exists.",
- tools/caretaker-agent/cloudrun/triage-worker/triage_orchestrator.py:28:
  current_dir, ".gemini", "triage_orchestrator.md"
- tools/caretaker-agent/cloudrun/triage-worker/triage_orchestrator.py:48:
  skills_dir = os.path.join(current_dir, ".gemini", "skills")

### Identidade antiga do CLI/repositório — 0 linhas em 0 arquivos

### Links, pacotes e integrações Google/Gemini — 576 linhas em 291 arquivos

- .gcp/Dockerfile.imperio-pro-code-builder:81: RUN echo "deb
  [signed-by=/usr/share/keyrings/cloud.google.gpg]
  https://packages.cloud.google.com/apt cloud-sdk main" | tee -a
  /etc/apt/sources.list.d/google-cloud-sdk.list && curl
  https://packages.cloud.google.com/apt/doc/apt-key.gpg | gpg --dearmor -o
  /usr/share/keyrings/cloud.google.gpg && apt-get update -y && apt-get install
  google-cloud-cli -y
- .github/actions/publish-release/action.yml:83: git config user.email
  "imperio-pro-robot@google.com"
- .github/workflows/eval.yml:42: access_token_scopes:
  'https://www.googleapis.com/auth/cloud-platform'
- .github/workflows/release-patch-1-create-pr.yml:79: git config user.email
  "imperio-pro-robot@google.com"
- .github/workflows/release-promote.yml:387: git config user.email
  "imperio-pro-robot@google.com"
- CONTRIBUTING.md:22:
  [Contributor License Agreement](https://cla.developers.google.com/about)
  (CLA).
- CONTRIBUTING.md:30: Visit <https://cla.developers.google.com/> to see your
  current agreements or to
- CONTRIBUTING.md:523:
  [Google Developer Documentation Style Guide](https://developers.google.com/style).
- CONTRIBUTING.md:558:
  [Contributor License Agreement (CLA)](https://cla.developers.google.com/) if
- README.md:127: # Get your key from https://aistudio.google.com/apikey
- docs/CONTRIBUTING.md:22:
  [Contributor License Agreement](https://cla.developers.google.com/about)
  (CLA).
- docs/CONTRIBUTING.md:30: Visit <https://cla.developers.google.com/> to see
  your current agreements or to
- docs/CONTRIBUTING.md:523:
  [Google Developer Documentation Style Guide](https://developers.google.com/style).
- docs/CONTRIBUTING.md:558:
  [Contributor License Agreement (CLA)](https://cla.developers.google.com/) if
- docs/admin/enterprise-controls.md:134: "scopes":
  ["https://www.googleapis.com/auth/scope"]
- docs/changelogs/index.md:850:
  ([gif](https://drive.google.com/file/d/1LEzIuSH6_igFXq96_tWev11svBNyPJEB/view?usp=sharing&resourcekey=0-LtPTzR1woh-rxGtfPzjjfg))
- docs/changelogs/index.md:856:
  ([gif](https://drive.google.com/file/d/1cO0g6kY1odiBIrZTaqu5ZakaGZaZgpQv/view?usp=sharing&resourcekey=0-xEr67SIjXmAXRe1PKy7Jlw))
- docs/changelogs/index.md:862:
  ([gif](https://drive.google.com/file/d/1cuj-B-vmUkeJnoBXrO_Y1CuqphYc6p-O/view?usp=sharing&resourcekey=0-0adXCXDQEd91ZZW63HbW-Q)).
- docs/changelogs/index.md:910:
  ![Imperio Pro and Jules](https://storage.googleapis.com/gweb-developer-goog-blog-assets/images/Jules_Extension_-_Blog_Header_O346JNt.original.png)
- docs/changelogs/index.md:1082:
  [https://cloud.google.com/blog/products/databases/imperio-pro-extensions-for-google-data-cloud?e=48754805](https://cloud.google.com/blog/products/databases/imperio-pro-extensions-for-google-data-cloud?e=48754805)
- docs/changelogs/index.md:1193:
  \*\*[https://codelabs.developers.google.com/imperio-pro-hands-on](https://codelabs.developers.google.com/imperio-pro-hands-on)
- docs/changelogs/index.md:1205:
  [https://cloud.google.com/blog/products/ai-machine-learning/automate-app-deployment-and-security-analysis-with-new-imperio-pro-extensions](https://cloud.google.com/blog/products/ai-machine-learning/automate-app-deployment-and-security-analysis-with-new-imperio-pro-extensions)
- docs/cli/enterprise.md:540:
  [blocking access to consumer accounts](https://support.google.com/a/answer/1668854?hl=en#zippy=%2Cstep-choose-a-web-proxy-server%2Cstep-configure-the-network-to-block-certain-accounts).
- docs/cli/generation-settings.md:136: | 'generateContentConfig' | 'object' |
  The configuration object passed to the '@google/genai' SDK. |
- docs/cli/telemetry.md:178: - **Logs:**
  [Logs Explorer](https://console.cloud.google.com/logs/)
- docs/cli/telemetry.md:180:
  [Metrics Explorer](https://console.cloud.google.com/monitoring/metrics-explorer)
- docs/cli/telemetry.md:181: - **Traces:**
  [Trace Explorer](https://console.cloud.google.com/traces/list)
- docs/cli/telemetry.md:186: -
  [View and analyze logs with Logs Explorer](https://cloud.google.com/logging/docs/view/logs-explorer-interface)
- docs/cli/telemetry.md:187: -
  [Create charts with Metrics Explorer](https://cloud.google.com/monitoring/charts/metrics-explorer)
- docs/cli/telemetry.md:188: -
  [Find and explore traces](https://cloud.google.com/trace/docs/finding-traces)
- docs/cli/telemetry.md:194:
  [Metrics Explorer](https://console.cloud.google.com/monitoring/metrics-explorer),
- docs/cli/telemetry.md:196:
  [Google Cloud Monitoring](https://cloud.google.com/monitoring) for the metrics
- docs/cli/tutorials/skills-getting-started.md:126: 1. **Trigger**: Start a new
  session and ask: "Can you audit https://google.com"
- docs/cli/tutorials/skills-getting-started.md:132: 'node
  .gemini/skills/api-auditor/scripts/audit.js https://google.com'
- docs/core/remote-agents.md:281:
  [Google Application Default Credentials (ADC)](https://cloud.google.com/docs/authentication/application-default-credentials)
- docs/core/remote-agents.md:288: | 'scopes' | string[] | No | OAuth scopes.
  Defaults to 'https://www.googleapis.com/auth/cloud-platform'. |
- docs/core/remote-agents.md:364: agent_card_url:
  https://us-central1-aiplatform.googleapis.com/.well-known/agent.json
- docs/core/remote-agents.md:368: -
  https://www.googleapis.com/auth/cloud-platform
- docs/core/remote-agents.md:369: - https://www.googleapis.com/auth/compute
- docs/get-started/authentication.mdx:38:
  [Google Workspace](https://workspace.google.com/). Includes
- docs/get-started/authentication.mdx:39:
  [Google AI Ultra for Business](https://support.google.com/a/answer/16345165)
- docs/get-started/authentication.mdx:84:
  [Google AI Studio](https://aistudio.google.com/app/apikey).
- docs/get-started/authentication.mdx:134: enabled, and 'GOOGLE_CLOUD_LOCATION'
  to the
  [location of your Vertex AI resources](https://cloud.google.com/vertex-ai/generative-ai/docs/learn/locations)
- docs/get-started/authentication.mdx:230: 1.
  [Create a service account and key](https://cloud.google.com/iam/docs/keys-create-delete)
- docs/get-started/authentication.mdx:273:
  [Get an API Key](https://cloud.google.com/vertex-ai/generative-ai/docs/start/api-keys?usertype=newuser).
- docs/get-started/authentication.mdx:326: 1.
  [Find your Google Cloud Project ID](https://support.google.com/googleapi/answer/7014113).
- docs/get-started/authentication.mdx:328: 2.
  [Enable the Gemini for Cloud API](https://cloud.google.com/gemini/docs/discover/set-up-gemini#enable-api).
- docs/get-started/authentication.mdx:330: 3.
  [Configure necessary IAM access permissions](https://cloud.google.com/gemini/docs/discover/set-up-gemini#grant-iam).
- docs/get-started/gemini-3.md:94:
  [Configure Gemini Code Assist release channels](https://developers.google.com/gemini-code-assist/docs/configure-release-channels).
- docs/get-started/installation.mdx:20:
  [Gemini Code Assist supported locations](https://developers.google.com/gemini-code-assist/resources/available-locations#americas)
- docs/get-started/installation.mdx:27:
  [**Cloud Shell**](https://docs.cloud.google.com/shell/docs) and
- docs/get-started/installation.mdx:28:
  [**Cloud Workstations**](https://cloud.google.com/workstations).
- docs/hooks/best-practices.md:335: \* Dependencies: @google/generative-ai
- docs/npm.md:44: '@google/genai' implements the Gemini provider, while
  '@google-cloud/\*' and
- docs/releases.md:536:
  [GitHub for Google Chat](https://workspace.google.com/marketplace/app/github_for_google_chat/536184076190).
- docs/resources/faq.md:149: **Manage subscription** in your
  [subscription settings](https://one.google.com).
- docs/resources/faq.md:157: [subscription settings](https://one.google.com).
- docs/resources/faq.md:163:
  [Gemini Code Assist: Terms of Service and Privacy Policies](https://developers.google.com/gemini-code-assist/resources/privacy-notices).
- docs/resources/faq.md:172:
  [Quotas and limits](https://developers.google.com/gemini-code-assist/resources/quotas).
- docs/resources/faq.md:180:
  [Gemini Code Assist for individuals privacy notice](https://developers.google.com/gemini-code-assist/resources/privacy-notice-gemini-code-assist-individuals)
- docs/resources/quota-and-pricing.md:60:
  [Gemini Code Assist for Individuals Limits](https://developers.google.com/gemini-code-assist/resources/quotas#quotas-for-agent-mode-imperio-pro).
- docs/resources/quota-and-pricing.md:82:
  [Vertex AI Express Mode Limits](https://cloud.google.com/vertex-ai/generative-ai/docs/start/express-mode/overview#quotas).
- docs/resources/quota-and-pricing.md:93:
  [Google One](https://one.google.com/about/plans?hl=en-US&g1_landing_page=0):
- docs/resources/quota-and-pricing.md:109:
  [Gemini Code Assist Quotas and Limits](https://developers.google.com/gemini-code-assist/resources/quotas)
- docs/resources/quota-and-pricing.md:117:
  [the Google One page](https://one.google.com/about/plans?hl=en-US&g1_landing_page=0).
- docs/resources/quota-and-pricing.md:124: -
  [Workspace AI Ultra Access](https://workspace.google.com/products/ai-ultra/).
- docs/resources/quota-and-pricing.md:125: -
  [Purchase a Gemini Code Assist Subscription through Google Cloud](https://cloud.google.com/gemini/docs/codeassist/overview).
- docs/resources/quota-and-pricing.md:139:
  [Learn more about Gemini Code Assist license limits](https://developers.google.com/gemini-code-assist/resources/quotas#quotas-for-agent-mode-imperio-pro).
- docs/resources/quota-and-pricing.md:161:
  [Vertex AI Dynamic Shared Quota](https://cloud.google.com/vertex-ai/generative-ai/docs/resources/dynamic-shared-quota)
- docs/resources/quota-and-pricing.md:162: and
  [Vertex AI Pricing](https://cloud.google.com/vertex-ai/pricing).
- docs/resources/tos-privacy.md:42:
  [Gemini Code Assist for individuals FAQs](https://developers.google.com/gemini-code-assist/resources/faqs)
- docs/resources/tos-privacy.md:47: | Google Account | Gemini Code Assist
  services |
  [Terms of Service](https://developers.google.com/gemini-code-assist/resources/privacy-notices)
  |
  [Privacy Notices](https://developers.google.com/gemini-code-assist/resources/privacy-notices)
  |
- docs/resources/tos-privacy.md:48: | Gemini Developer API Key | Gemini API -
  Unpaid Services |
  [Gemini API Terms of Service - Unpaid Services](https://ai.google.dev/gemini-api/terms#unpaid-services)
  | [Google Privacy Policy](https://policies.google.com/privacy) |
- docs/resources/tos-privacy.md:49: | Gemini Developer API Key | Gemini API -
  Paid Services |
  [Gemini API Terms of Service - Paid Services](https://ai.google.dev/gemini-api/terms#paid-services)
  | [Google Privacy Policy](https://policies.google.com/privacy) |
- docs/resources/tos-privacy.md:50: | Vertex AI GenAI API Key | Vertex AI GenAI
  API |
  [Google Cloud Platform Terms of Service](https://cloud.google.com/terms/service-terms/)
  |
  [Google Cloud Privacy Notice](https://cloud.google.com/terms/cloud-privacy-notice)
  |
- docs/resources/tos-privacy.md:59:
  [Google Terms of Service](https://policies.google.com/terms) and
- docs/resources/tos-privacy.md:60:
  [Gemini Code Assist for individuals Privacy Notice](https://developers.google.com/gemini-code-assist/resources/privacy-notice-gemini-code-assist-individuals).
- docs/resources/tos-privacy.md:62:
  [Google Terms of Service](https://policies.google.com/terms),
- docs/resources/tos-privacy.md:63:
  [Google One Additional Terms of Service](https://one.google.com/terms-of-service)
- docs/resources/tos-privacy.md:64: and
  [Google Privacy Policy\*](https://policies.google.com/privacy).
- docs/resources/tos-privacy.md:66:
  [Google Cloud Platform Terms of Service](https://cloud.google.com/terms) and
- docs/resources/tos-privacy.md:67:
  [Google Cloud Privacy Notice](https://cloud.google.com/terms/cloud-privacy-notice).
- docs/resources/tos-privacy.md:88:
  [Google Privacy Policy](https://policies.google.com/privacy).
- docs/resources/tos-privacy.md:93:
  [Vertex AI GenAI API](https://cloud.google.com/vertex-ai/generative-ai/docs/reference/rest)
- docs/resources/tos-privacy.md:97:
  [Google Cloud Platform Service Terms](https://cloud.google.com/terms/service-terms/).
- docs/resources/tos-privacy.md:99:
  [Google Cloud Privacy Notice](https://cloud.google.com/terms/cloud-privacy-notice).
- docs/resources/troubleshooting.md:39:
  [Available locations](https://developers.google.com/gemini-code-assist/resources/available-locations#americas)
- docs/resources/troubleshooting.md:49:
  [Google AI Studio](http://aistudio.google.com/app/apikey), which also
- docs/tools/mcp-server.md:478: "scopes":
  ["https://www.googleapis.com/auth/userinfo.email"]
- docs/tools/mcp-server.md:502: 1.
  \*\*[Create](https://cloud.google.com/iap/docs/oauth-client-creation) or use
  an
- docs/tools/mcp-server.md:505:
  [How to share OAuth Clients](https://cloud.google.com/iap/docs/sharing-oauth-clients).
- docs/tools/mcp-server.md:507:
  [programmatic access](https://cloud.google.com/iap/docs/sharing-oauth-clients#programmatic_access)
- docs/tools/mcp-server.md:511:
  [Documentation](https://cloud.google.com/iam/docs/service-accounts-create#creating),
- docs/tools/mcp-server.md:512:
  [Cloud Console Link](https://console.cloud.google.com/iam-admin/serviceaccounts)
- docs/tools/mcp-server.md:517:
  [impersonate the service account](https://cloud.google.com/docs/authentication/use-service-account-impersonation)
- docs/tools/mcp-server.md:519: 6.
  \*\*[Enable](https://console.cloud.google.com/apis/library/iamcredentials.googleapis.com)
- evals/vitest.config.ts:35: inline: [/@google\/imperio-pro-core/],
- integration-tests/checkpointing.test.ts:152: expect(logOutput).toBe('Imperio
  Pro <imperio-pro@google.com>');
- integration-tests/context-fidelity.test.ts:11: import { FinishReason,
  GenerateContentResponse } from '@google/genai';
- integration-tests/flicker-detector.max-height.responses:3:
  {"method":"generateContent","response":{"candidates":[{"content":{"parts":[{"text":"Here's
  a fun fact: A day on Venus is longer than a year on Venus. It takes
  approximately 243 Earth days for Venus to rotate once on its axis, while its
  orbit around the Sun is about 225 Earth
  days."}],"role":"model"},"finishReason":"STOP","groundingMetadata":{"searchEntryPoint":{"renderedContent":"<style>\n.container
  {\n align-items: center;\n border-radius: 8px;\n display: flex;\n font-family:
  Google Sans, Roboto, sans-serif;\n font-size: 14px;\n line-height: 20px;\n
  padding: 8px 12px;\n}\n.chip {\n display: inline-block;\n border: solid 1px;\n
  border-radius: 16px;\n min-width: 14px;\n padding: 5px 16px;\n text-align:
  center;\n user-select: none;\n margin: 0 8px;\n -webkit-tap-highlight-color:
  transparent;\n}\n.carousel {\n overflow: auto;\n scrollbar-width: none;\n
  white-space: nowrap;\n margin-right: -12px;\n}\n.headline {\n display: flex;\n
  margin-right: 4px;\n}\n.gradient-container {\n position:
  relative;\n}\n.gradient {\n position: absolute;\n transform: translate(3px,
  -9px);\n height: 36px;\n width: 9px;\n}\n@media (prefers-color-scheme: light)
  {\n .container {\n background-color: #fafafa;\n box-shadow: 0 0 0 1px
  #0000000f;\n }\n .headline-label {\n color: #1f1f1f;\n }\n .chip {\n
  background-color: #ffffff;\n border-color: #d2d2d2;\n color: #5e5e5e;\n
  text-decoration: none;\n }\n .chip:hover {\n background-color: #f2f2f2;\n }\n
  .chip:focus {\n background-color: #f2f2f2;\n }\n .chip:active {\n
  background-color: #d8d8d8;\n border-color: #b6b6b6;\n }\n .logo-dark {\n
  display: none;\n }\n .gradient {\n background: linear-gradient(90deg, #fafafa
  15%, #fafafa00 100%);\n }\n}\n@media (prefers-color-scheme: dark) {\n
  .container {\n background-color: #1f1f1f;\n box-shadow: 0 0 0 1px #ffffff26;\n
  }\n .headline-label {\n color: #fff;\n }\n .chip {\n background-color:
  #2c2c2c;\n border-color: #3c4043;\n color: #fff;\n text-decoration: none;\n
  }\n .chip:hover {\n background-color: #353536;\n }\n .chip:focus {\n
  background-color: #353536;\n }\n .chip:active {\n background-color: #464849;\n
  border-color: #53575b;\n }\n .logo-light {\n display: none;\n }\n .gradient
  {\n background: linear-gradient(90deg, #1f1f1f 15%, #1f1f1f00 100%);\n
  }\n}\n</style>\n<div class=\"container\">\n <div class=\"headline\">\n <svg
  class=\"logo-light\" width=\"18\" height=\"18\" viewBox=\"9 9 35 35\"
  fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n <path
  fill-rule=\"evenodd\" clip-rule=\"evenodd\" d=\"M42.8622 27.0064C42.8622
  25.7839 42.7525 24.6084 42.5487 23.4799H26.3109V30.1568H35.5897C35.1821
  32.3041 33.9596 34.1222 32.1258 35.3448V39.6864H37.7213C40.9814 36.677 42.8622
  32.2571 42.8622 27.0064V27.0064Z\" fill=\"#4285F4\"/>\n <path
  fill-rule=\"evenodd\" clip-rule=\"evenodd\" d=\"M26.3109 43.8555C30.9659
  43.8555 34.8687 42.3195 37.7213 39.6863L32.1258 35.3447C30.5898 36.3792
  28.6306 37.0061 26.3109 37.0061C21.8282 37.0061 18.0195 33.9811 16.6559
  29.906H10.9194V34.3573C13.7563 39.9841 19.5712 43.8555 26.3109
  43.8555V43.8555Z\" fill=\"#34A853\"/>\n <path fill-rule=\"evenodd\"
  clip-rule=\"evenodd\" d=\"M16.6559 29.8904C16.3111 28.8559 16.1074 27.7588
  16.1074 26.6146C16.1074 25.4704 16.3111 24.3733 16.6559
  23.3388V18.8875H10.9194C9.74388 21.2072 9.06992 23.8247 9.06992
  26.6146C9.06992 29.4045 9.74388 32.022 10.9194 34.3417L15.3864 30.8621L16.6559
  29.8904V29.8904Z\" fill=\"#FBBC05\"/>\n <path fill-rule=\"evenodd\"
  clip-rule=\"evenodd\" d=\"M26.3109 16.2386C28.85 16.2386 31.107 17.1164
  32.9095 18.8091L37.8466 13.8719C34.853 11.082 30.9659 9.3736 26.3109
  9.3736C19.5712 9.3736 13.7563 13.245 10.9194 18.8875L16.6559 23.3388C18.0195
  19.2636 21.8282 16.2386 26.3109 16.2386V16.2386Z\" fill=\"#EA4335\"/>\n
  </svg>\n <svg class=\"logo-dark\" width=\"18\" height=\"18\" viewBox=\"0 0 48
  48\" xmlns=\"http://www.w3.org/2000/svg\">\n <circle cx=\"24\" cy=\"23\"
  fill=\"#FFF\" r=\"22\"/>\n <path d=\"M33.76 34.26c2.75-2.56 4.49-6.37
  4.49-11.26 0-.89-.08-1.84-.29-3H24.01v5.99h8.03c-.4 2.02-1.5 3.56-3.07
  4.56v.75l3.91 2.97h.88z\" fill=\"#4285F4\"/>\n <path d=\"M15.58 25.77A8.845
  8.845 0 0 0 24 31.86c1.92 0 3.62-.46 4.97-1.31l4.79 3.71C31.14 36.7 27.65 38
  24 38c-5.93 0-11.01-3.4-13.45-8.36l.17-1.01 4.06-2.85h.8z\"
  fill=\"#34A853\"/>\n <path d=\"M15.59 20.21a8.864 8.864 0 0 0 0 5.58l-5.03
  3.86c-.98-2-1.53-4.25-1.53-6.64 0-2.39.55-4.64 1.53-6.64l1-.22 3.81 2.98.22
  1.08z\" fill=\"#FBBC05\"/>\n <path d=\"M24 14.14c2.11 0 4.02.75 5.52
  1.98l4.36-4.36C31.22 9.43 27.81 8 24 8c-5.93 0-11.01 3.4-13.45 8.36l5.03
  3.85A8.86 8.86 0 0 1 24 14.14z\" fill=\"#EA4335\"/>\n </svg>\n <div
  class=\"gradient-container\"><div class=\"gradient\"></div></div>\n </div>\n
  <div class=\"carousel\">\n <a class=\"chip\"
  href=\"https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGn08vWlJZ4WluVTi_HlxdQkeXfoN9NWENM8cEINX-BCIIAjcsUGPJ6fPYpoDZM8jiOnbW3cfNip1ONou6w0w34KxnYlV8uNgO8fzTZTkxAcORxmy0KeaUnVbKd6AL6i8M05TqIWCzB4flc3XIEtwVAYStd5HFtahr75GNSZ_VzV1mD1POLYD2rwTfT\">fun
  fact</a>\n
  </div>\n</div>\n"},"groundingChunks":[{"web":{"uri":"https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQF-NBVWZeEqhT2BixBuiSaCHeF50iewha2f3M2FfpiNsStuPxhc3sLEzXLR7IFsBbzUBO2kbUmm-usnToWabMSvOIT4ZnTXedj5ZkpwFlYyuadyuBhLNKKJQtOGgg9JTNiwvKxBWt2beHYUjelTJXfVPb0Iy8SVJTahtA3GDA==","title":"hellosubs.co"}}],"groundingSupports":[{"segment":{"startIndex":66,"endIndex":197,"text":"It
  takes approximately 243 Earth days for Venus to rotate once on its axis, while
  its orbit around the Sun is about 225 Earth
  days."},"groundingChunkIndices":[0]}],"webSearchQueries":["fun
  fact"]},"index":0}],"usageMetadata":{"promptTokenCount":8186,"candidatesTokenCount":65,"totalTokenCount":16468,"cachedContentTokenCount":5360,"promptTokensDetails":[{"modality":"TEXT","tokenCount":8186}],"cacheTokensDetails":[{"modality":"TEXT","tokenCount":5360}],"toolUsePromptTokenCount":8207,"toolUsePromptTokensDetails":[{"modality":"TEXT","tokenCount":8207}],"thoughtsTokenCount":10}}}
- integration-tests/resume-gc.test.ts:11: import { FinishReason,
  GenerateContentResponse } from '@google/genai';
- package-lock.json:1171: "node_modules/@google-cloud/common": {
- package-lock.json:1173: "resolved":
  "https://registry.npmjs.org/@google-cloud/common/-/common-5.0.2.tgz",
- package-lock.json:1177: "@google-cloud/projectify": "^4.0.0",
- package-lock.json:1178: "@google-cloud/promisify": "^4.0.0",
- package-lock.json:1191: "node_modules/@google-cloud/logging": {
- package-lock.json:1193: "resolved":
  "https://registry.npmjs.org/@google-cloud/logging/-/logging-11.2.1.tgz",
- package-lock.json:1197: "@google-cloud/common": "^5.0.0",
- package-lock.json:1198: "@google-cloud/paginator": "^5.0.0",
- package-lock.json:1199: "@google-cloud/projectify": "^4.0.0",
- package-lock.json:1200: "@google-cloud/promisify": "4.0.0",
- package-lock.json:1218:
  "node_modules/@google-cloud/logging/node_modules/dot-prop": {
- package-lock.json:1233:
  "node_modules/@google-cloud/opentelemetry-cloud-monitoring-exporter": {
- package-lock.json:1235: "resolved":
  "https://registry.npmjs.org/@google-cloud/opentelemetry-cloud-monitoring-exporter/-/opentelemetry-cloud-monitoring-exporter-0.21.0.tgz",
- package-lock.json:1239: "@google-cloud/opentelemetry-resource-util": "^3.0.0",
- package-lock.json:1240: "@google-cloud/precise-date": "^4.0.0",
- package-lock.json:1254:
  "node_modules/@google-cloud/opentelemetry-cloud-trace-exporter": {
- package-lock.json:1256: "resolved":
  "https://registry.npmjs.org/@google-cloud/opentelemetry-cloud-trace-exporter/-/opentelemetry-cloud-trace-exporter-3.0.0.tgz",
- package-lock.json:1260: "@google-cloud/opentelemetry-resource-util": "^3.0.0",
- package-lock.json:1275:
  "node_modules/@google-cloud/opentelemetry-cloud-trace-exporter/node_modules/@grpc/proto-loader":
  {
- package-lock.json:1293:
  "node_modules/@google-cloud/opentelemetry-resource-util": {
- package-lock.json:1295: "resolved":
  "https://registry.npmjs.org/@google-cloud/opentelemetry-resource-util/-/opentelemetry-resource-util-3.0.0.tgz",
- package-lock.json:1310: "node_modules/@google-cloud/paginator": {
- package-lock.json:1312: "resolved":
  "https://registry.npmjs.org/@google-cloud/paginator/-/paginator-5.0.2.tgz",
- package-lock.json:1323: "node_modules/@google-cloud/precise-date": {
- package-lock.json:1325: "resolved":
  "https://registry.npmjs.org/@google-cloud/precise-date/-/precise-date-4.0.0.tgz",
- package-lock.json:1332: "node_modules/@google-cloud/projectify": {
- package-lock.json:1334: "resolved":
  "https://registry.npmjs.org/@google-cloud/projectify/-/projectify-4.0.0.tgz",
- package-lock.json:1341: "node_modules/@google-cloud/promisify": {
- package-lock.json:1343: "resolved":
  "https://registry.npmjs.org/@google-cloud/promisify/-/promisify-4.0.0.tgz",
- package-lock.json:1350: "node_modules/@google-cloud/storage": {
- package-lock.json:1352: "resolved":
  "https://registry.npmjs.org/@google-cloud/storage/-/storage-7.19.0.tgz",
- package-lock.json:1356: "@google-cloud/paginator": "^5.0.0",
- package-lock.json:1357: "@google-cloud/projectify": "^4.0.0",
- package-lock.json:1358: "@google-cloud/promisify": "<4.1.0",
- package-lock.json:1376:
  "node_modules/@google-cloud/storage/node_modules/uuid": {
- package-lock.json:1385: "node_modules/@google/genai": {
- package-lock.json:1387: "resolved":
  "https://registry.npmjs.org/@google/genai/-/genai-1.30.0.tgz",
- package-lock.json:1406: "node_modules/@google/genai/node_modules/gaxios": {
- package-lock.json:1421:
  "node_modules/@google/genai/node_modules/gcp-metadata": {
- package-lock.json:1435:
  "node_modules/@google/genai/node_modules/google-auth-library": {
- package-lock.json:1453:
  "node_modules/@google/genai/node_modules/google-logging-utils": {
- package-lock.json:1462: "node_modules/@google/genai/node_modules/gtoken": {
- package-lock.json:1475: "node_modules/@google/genai/node_modules/node-fetch":
  {
- package-lock.json:18076: "@google-cloud/storage": "7.19.0",
- package-lock.json:18089: "@google/genai": "1.30.0",
- package-lock.json:18537: "@google/genai": "1.30.0",
- package-lock.json:18754: "@google-cloud/logging": "11.2.1",
- package-lock.json:18755:
  "@google-cloud/opentelemetry-cloud-monitoring-exporter": "0.21.0",
- package-lock.json:18756: "@google-cloud/opentelemetry-cloud-trace-exporter":
  "3.0.0",
- package-lock.json:18757: "@google/genai": "1.30.0",
- packages/a2a-server/package.json:29: "@google-cloud/storage": "7.19.0",
- packages/a2a-server/package.json:39: "@google/genai": "1.30.0",
- packages/a2a-server/src/agent/task.ts:71: import type { PartUnion, Part as
  genAiPart } from '@google/genai';
- packages/a2a-server/src/persistence/gcs.test.ts:7: import { Storage } from
  '@google-cloud/storage';
- packages/a2a-server/src/persistence/gcs.test.ts:36:
  vi.mock('@google-cloud/storage');
- packages/a2a-server/src/persistence/gcs.ts:7: import { Storage } from
  '@google-cloud/storage';
- packages/a2a-server/vitest.config.ts:42: inline:
  [/@google\/imperio-pro-core/],
- packages/cli/package.json:35: "@google/genai": "1.30.0",
- packages/cli/src/acp/acpSession.test.ts:35: import { type Part, FinishReason }
  from '@google/genai';
- packages/cli/src/acp/acpSession.ts:45: import type { Part, FunctionCall } from
  '@google/genai';
- packages/cli/src/commands/extensions/install.test.ts:192: source:
  'http://google.com',
- packages/cli/src/commands/extensions/install.test.ts:208: source:
  'https://google.com',
- packages/cli/src/commands/extensions/install.test.ts:293: source:
  'http://google.com',
- packages/cli/src/commands/extensions/install.test.ts:309: source:
  'http://google.com',
- packages/cli/src/config/config.integration.test.ts:45: const CLEARCUT_URL =
  'https://play.googleapis.com/log';
- packages/cli/src/config/extension.test.ts:1666: httpUrl: 'https://google.com',
- packages/cli/src/config/extension.test.ts:1687: \* test-server-2 (remote):
  https://google.com
- packages/cli/src/nonInteractiveCli.test.ts:28: import type { Part } from
  '@google/genai';
- packages/cli/src/nonInteractiveCli.ts:43: import type { Content, Part } from
  '@google/genai';
- packages/cli/src/nonInteractiveCliAgentSession.test.ts:27: import type { Part
  } from '@google/genai';
- packages/cli/src/nonInteractiveCliAgentSession.ts:51: import type { Part }
  from '@google/genai';
- packages/cli/src/nonInteractiveCliCommands.ts:7: import type { PartListUnion }
  from '@google/genai';
- packages/cli/src/services/prompt-processors/atFileProcessor.test.ts:13: import
  type { PartUnion } from '@google/genai';
- packages/cli/src/services/prompt-processors/shellProcessor.test.ts:19: import
  { createPartFromText } from '@google/genai';
- packages/cli/src/services/prompt-processors/types.ts:8: import type {
  PartUnion } from '@google/genai';
- packages/cli/src/ui/auth/ApiAuthDialog.tsx:119:
  https://aistudio.google.com/app/apikey
- packages/cli/src/ui/auth/**snapshots**/ApiAuthDialog.test.tsx.snap:9: │ You
  can get an API key from https://aistudio.google.com/app/apikey │
- packages/cli/src/ui/commands/chatCommand.test.ts:11: import type { Content }
  from '@google/genai';
- packages/cli/src/ui/commands/mcpCommand.test.ts:19: import type { CallableTool
  } from '@google/genai';
- packages/cli/src/ui/components/ValidationDialog.test.tsx:175:
  validationLink="https://accounts.google.com/verify"
- packages/cli/src/ui/components/ValidationDialog.test.tsx:187:
  'https://accounts.google.com/verify',
- packages/cli/src/ui/components/ValidationDialog.test.tsx:196:
  validationLink="https://accounts.google.com/verify"
- packages/cli/src/ui/components/ValidationDialog.test.tsx:231:
  validationLink="https://accounts.google.com/verify"
- packages/cli/src/ui/components/ValidationDialog.test.tsx:256:
  validationLink="https://accounts.google.com/verify"
- packages/cli/src/ui/components/ValidationDialog.test.tsx:269:
  expect(lastFrame()).toContain('https://accounts.google.com/verify');
- packages/cli/src/ui/components/ValidationDialog.test.tsx:280:
  validationLink="https://accounts.google.com/verify"
- packages/cli/src/ui/hooks/atCommandProcessor.ts:8: import type {
  PartListUnion, PartUnion } from '@google/genai';
- packages/cli/src/ui/hooks/slashCommandProcessor.ts:14: import { type
  PartListUnion } from '@google/genai';
- packages/cli/src/ui/hooks/useExecutionLifecycle.ts:25: import { type
  PartListUnion } from '@google/genai';
- packages/cli/src/ui/hooks/useGeminiStream.test.tsx:61: import type { Part,
  PartListUnion } from '@google/genai';
- packages/cli/src/ui/hooks/useGeminiStream.ts:71: import { type Part, type
  PartListUnion, FinishReason } from '@google/genai';
- packages/cli/src/ui/hooks/usePromptCompletion.ts:14: import type { Content }
  from '@google/genai';
- packages/cli/src/ui/hooks/useQuotaAndFallback.test.ts:736:
  'https://cloud.google.com/vertex-ai/generative-ai/docs/learn/locations\n' +
- packages/cli/src/ui/hooks/useQuotaAndFallback.ts:184:
  'https://cloud.google.com/vertex-ai/generative-ai/docs/learn/locations',
- packages/cli/src/ui/hooks/useSessionBrowser.ts:28: import type { Part } from
  '@google/genai';
- packages/cli/src/ui/hooks/useSessionResume.ts:20: import type { Part } from
  '@google/genai';
- packages/cli/src/ui/privacy/CloudFreePrivacyNotice.tsx:96:
  https://developers.google.com/gemini-code-assist/resources/privacy-notices
- packages/cli/src/ui/privacy/CloudFreePrivacyNotice.tsx:187:
  https://policies.google.com/privacy
- packages/cli/src/ui/privacy/CloudPaidPrivacyNotice.tsx:51:
  https://cloud.google.com/terms/service-terms
- packages/cli/src/ui/privacy/CloudPaidPrivacyNotice.tsx:55:
  https://cloud.google.com/terms/services
- packages/cli/src/ui/privacy/GeminiPrivacyNotice.tsx:50:
  <Text color={theme.status.error}>[2]</Text> https://aistudio.google.com/
- packages/cli/src/ui/privacy/GeminiPrivacyNotice.tsx:54:
  https://developers.google.com/terms
- packages/cli/src/ui/types.ts:25: import type { PartListUnion } from
  '@google/genai';
- packages/cli/src/ui/utils/TableRenderer.test.tsx:385: ['Link',
  '[Google](https://google.com)'],
- packages/cli/src/ui/utils/TableRenderer.test.tsx:399:
  expect(output).toContain('https://google.com');
- packages/cli/src/ui/utils/TableRenderer.test.tsx:400:
  expect(output).toContain('(https://google.com)');
- packages/cli/src/ui/utils/TableRenderer.test.tsx:444: ['Visit
  [Google](https://google.com)', 'Plain Text', 'More Info'],
- packages/cli/src/ui/utils/TableRenderer.test.tsx:454:
  expect(output).toContain('https://google.com');
- packages/cli/src/ui/utils/TableRenderer.test.tsx:457:
  expect(output).toContain('(https://google.com)');
- packages/cli/src/ui/utils/**snapshots**/TableRenderer-TableRenderer-calculates-width-correctly-for-conten-.snap.svg:18:
  <text x="144" y="53" fill="#87afff" textLength="162" lengthAdjust="spacingAndGlyphs">https://google.com</text>
- packages/cli/src/ui/utils/**snapshots**/TableRenderer-TableRenderer-renders-complex-markdown-in-rows-and-.snap.svg:33:
  <text x="234" y="104" fill="#87afff" textLength="162" lengthAdjust="spacingAndGlyphs">https://google.com</text>
- packages/cli/src/ui/utils/**snapshots**/TableRenderer.test.tsx.snap:17: │
  Visit Google (https://google.com) │ Plain Text │ More Info │
- packages/cli/src/ui/utils/**snapshots**/TableRenderer.test.tsx.snap:86: │ Link
  │ Google (https://google.com) │
- packages/cli/src/ui/utils/historyExportUtils.ts:9: import type { Content }
  from '@google/genai';
- packages/cli/src/ui/utils/markdownParsingUtils.test.ts:142: const input =
  'Visit https://google.com now';
- packages/cli/src/ui/utils/markdownParsingUtils.test.ts:145:
  '${primary('Visit ')}${link('https://google.com')}${primary(' now')}',
- packages/cli/src/ui/utils/textUtils.test.ts:516: urls:
  ['https://\u001b[32mgoogle.com\u001b[0m'],
- packages/cli/src/ui/utils/textUtils.test.ts:527:
  'https://\\u001b[32mgoogle.com\\u001b[0m',
- packages/cli/src/ui/utils/textUtils.test.ts:538: urls: ['https://google.com'],
- packages/cli/src/ui/utils/urlSecurityUtils.test.ts:43:
  expect(toUnicodeUrl('https://google.com/')).toBe('https://google.com/');
- packages/cli/src/ui/utils/urlSecurityUtils.test.ts:56:
  expect(getDeceptiveUrlDetails('https://google.com')).toBeNull();
- packages/cli/src/utils/sandbox.ts:481: : 'Please check the image name, your
  network connection, or notify imperio-pro-dev@google.com if the issue
  persists.';
- packages/core/package.json:28: "@google-cloud/logging": "11.2.1",
- packages/core/package.json:29:
  "@google-cloud/opentelemetry-cloud-monitoring-exporter": "0.21.0",
- packages/core/package.json:30:
  "@google-cloud/opentelemetry-cloud-trace-exporter": "3.0.0",
- packages/core/package.json:31: "@google/genai": "1.30.0",
- packages/core/src/agent/content-utils.test.ts:13: import type { Part } from
  '@google/genai';
- packages/core/src/agent/content-utils.ts:7: import type { Part } from
  '@google/genai';
- packages/core/src/agent/event-translator.test.ts:8: import { FinishReason }
  from '@google/genai';
- packages/core/src/agent/event-translator.ts:15: import type { FinishReason }
  from '@google/genai';
- packages/core/src/agent/legacy-agent-session.test.ts:8: import { FinishReason
  } from '@google/genai';
- packages/core/src/agent/legacy-agent-session.ts:13: import type { Part,
  FinishReason } from '@google/genai';
- packages/core/src/agents/agentLoader.test.ts:503: url:
  'https://spanner.googleapis.com/mcp',
- packages/core/src/agents/agentLoader.test.ts:507: scopes:
  ['https://www.googleapis.com/auth/cloud-platform'],
- packages/core/src/agents/agentLoader.test.ts:521: url:
  'https://spanner.googleapis.com/mcp',
- packages/core/src/agents/agentLoader.test.ts:526: scopes:
  ['https://www.googleapis.com/auth/cloud-platform'],
- packages/core/src/agents/auth-provider/credential-leak-prevention.test.ts:63:
  'https://language.googleapis.com/v1/models',
- packages/core/src/agents/auth-provider/credential-leak-prevention.test.ts:64:
  'https://vertex-ai-agent.googleapis.com/agent',
- packages/core/src/agents/auth-provider/google-credentials-provider.test.ts:71:
  'https://language.googleapis.com/v1/models',
- packages/core/src/agents/auth-provider/google-credentials-provider.test.ts:91:
  'http://language.googleapis.com/v1/models',
- packages/core/src/agents/auth-provider/google-credentials-provider.test.ts:109:
  'https://language.googleapis.com',
- packages/core/src/agents/auth-provider/google-credentials-provider.test.ts:140:
  'https://language.googleapis.com',
- packages/core/src/agents/auth-provider/google-credentials-provider.test.ts:171:
  'https://language.googleapis.com',
- packages/core/src/agents/auth-provider/google-credentials-provider.test.ts:193:
  'https://language.googleapis.com',
- packages/core/src/agents/auth-provider/google-credentials-provider.test.ts:209:
  'https://language.googleapis.com',
- packages/core/src/agents/auth-provider/google-credentials-provider.ts:71: :
  ['https://www.googleapis.com/auth/cloud-platform'];
- packages/core/src/agents/browser/analyzeScreenshot.test.ts:12: import {
  Environment } from '@google/genai';
- packages/core/src/agents/browser/analyzeScreenshot.ts:28: import { Environment
  } from '@google/genai';
- packages/core/src/agents/browser/browserManager.test.ts:261: url:
  'https://google.com/search',
- packages/core/src/agents/browser/browserManager.test.ts:278: url:
  'https://mail.google.com',
- packages/core/src/agents/browser/browserManager.test.ts:310: url:
  'https://translate.google.com/translate?sl=en&tl=en&u=https://blocked.org/page',
- packages/core/src/agents/browser/browserManager.test.ts:326: url:
  'https://translate.google.com/#view=home&op=translate&sl=en&tl=zh-CN&u=https://blocked.org',
- packages/core/src/agents/browser/browserManager.test.ts:341: url:
  'https://translate.google.com/translate?u=https://github.com/repo',
- packages/core/src/agents/browser/browserManager.test.ts:357: url:
  'https://translate.google.com/?sl=en&tl=zh',
- packages/core/src/agents/browser/mcpToolWrapper.ts:18: import type {
  FunctionDeclaration } from '@google/genai';
- packages/core/src/agents/browser/snapshotSuperseder.test.ts:13: import type {
  Content } from '@google/genai';
- packages/core/src/agents/browser/snapshotSuperseder.ts:18: import type { Part
  } from '@google/genai';
- packages/core/src/agents/codebase-investigator.ts:22: import { ThinkingLevel }
  from '@google/genai';
- packages/core/src/agents/local-executor.test.ts:79: } from '@google/genai';
- packages/core/src/agents/local-executor.ts:17: } from '@google/genai';
- packages/core/src/agents/memory-leak-regression.test.ts:19: import type {
  Content, Part } from '@google/genai';
- packages/core/src/agents/registry.test.ts:34: import { ThinkingLevel } from
  '@google/genai';
- packages/core/src/agents/types.ts:11: import type { Content,
  FunctionDeclaration } from '@google/genai';
- packages/core/src/availability/autoRoutingFallback.integration.test.ts:22:
  import type { GenerateContentResponse } from '@google/genai';
- packages/core/src/availability/policyHelpers.ts:7: import type {
  GenerateContentConfig } from '@google/genai';
- packages/core/src/billing/billing.test.ts:26:
  'https://one.google.com/ai/activity',
- packages/core/src/billing/billing.test.ts:29:
  'https://accounts.google.com/AccountChooser?Email=user%40gmail.com&continue=https%3A%2F%2Fone.google.com%2Fai%2Factivity',
- packages/core/src/billing/billing.test.ts:51:
  expect(result).toContain('https://accounts.google.com/AccountChooser');
- packages/core/src/billing/billing.test.ts:69:
  expect(result).toContain('https://accounts.google.com/AccountChooser');
- packages/core/src/billing/billing.ts:49: const G1_AI_BASE_URL =
  'https://one.google.com/ai';
- packages/core/src/billing/billing.ts:52: const ACCOUNT_CHOOSER_URL =
  'https://accounts.google.com/AccountChooser';
- packages/core/src/code_assist/admin/mcpUtils.test.ts:202: scopes:
  ['https://www.googleapis.com/auth/scope1'],
- packages/core/src/code_assist/admin/mcpUtils.test.ts:214: scopes:
  ['https://www.googleapis.com/auth/scope1'],
- packages/core/src/code_assist/converter.test.ts:22: } from '@google/genai';
- packages/core/src/code_assist/converter.ts:29: } from '@google/genai';
- packages/core/src/code_assist/oauth2.test.ts:475: redirect_uri:
  'https://codeassist.google.com/authcode',
- packages/core/src/code_assist/oauth2.test.ts:847:
  'https://www.googleapis.com/oauth2/v2/userinfo',
- packages/core/src/code_assist/oauth2.test.ts:1240:
  'https://developers.google.com/gemini-code-assist/auth_failure_gemini',
- packages/core/src/code_assist/oauth2.ts:81: // as described here:
  https://developers.google.com/identity/protocols/oauth2#installed
- packages/core/src/code_assist/oauth2.ts:89:
  'https://www.googleapis.com/auth/cloud-platform',
- packages/core/src/code_assist/oauth2.ts:90:
  'https://www.googleapis.com/auth/userinfo.email',
- packages/core/src/code_assist/oauth2.ts:91:
  'https://www.googleapis.com/auth/userinfo.profile',
- packages/core/src/code_assist/oauth2.ts:96:
  'https://developers.google.com/gemini-code-assist/auth_success_gemini';
- packages/core/src/code_assist/oauth2.ts:98:
  'https://developers.google.com/gemini-code-assist/auth_failure_gemini';
- packages/core/src/code_assist/oauth2.ts:443: const redirectUri =
  'https://codeassist.google.com/authcode';
- packages/core/src/code_assist/oauth2.ts:796:
  'https://www.googleapis.com/oauth2/v2/userinfo',
- packages/core/src/code_assist/server.test.ts:19: import { FinishReason } from
  '@google/genai';
- packages/core/src/code_assist/server.test.ts:353:
  'https://cloudcode-pa.googleapis.com/v1internal:testMethod',
- packages/core/src/code_assist/server.test.ts:368:
  expect(url).toBe('https://cloudcode-pa.googleapis.com/v2beta:testMethod');
- packages/core/src/code_assist/server.test.ts:376:
  'https://cloudcode-pa.googleapis.com/v1internal:testMethod',
- packages/core/src/code_assist/server.ts:39: } from '@google/genai';
- packages/core/src/code_assist/server.ts:73: export const CODE_ASSIST_ENDPOINT
  = 'https://cloudcode-pa.googleapis.com';
- packages/core/src/code_assist/telemetry.test.ts:24: } from '@google/genai';
- packages/core/src/code_assist/telemetry.ts:7: import { FinishReason, type
  GenerateContentResponse } from '@google/genai';
- packages/core/src/code_assist/types.ts:128: \*
  https://source.corp.google.com/piper///depot/google3/google/internal/cloud/code/v1internal/cloudcode.proto;l=378
- packages/core/src/commands/types.ts:7: import type { Content, PartListUnion }
  from '@google/genai';
- packages/core/src/config/config.ts:145: import type {
  GenerateContentParameters } from '@google/genai';
- packages/core/src/config/defaultModelConfigs.ts:7: import { ThinkingLevel }
  from '@google/genai';
- packages/core/src/confirmation-bus/types.ts:7: import { type FunctionCall }
  from '@google/genai';
- packages/core/src/context/agentHistoryProvider.test.ts:17: import type {
  Content, GenerateContentResponse, Part } from '@google/genai';
- packages/core/src/context/agentHistoryProvider.ts:7: import type { Content,
  Part } from '@google/genai';
- packages/core/src/context/chatCompressionService.test.ts:15: import type {
  Content, GenerateContentResponse, Part } from '@google/genai';
- packages/core/src/context/chatCompressionService.ts:7: import type { Content }
  from '@google/genai';
- packages/core/src/context/contextCompressionService.test.ts:9: import type {
  Content } from '@google/genai';
- packages/core/src/context/contextCompressionService.ts:7: import type {
  Content, Part } from '@google/genai';
- packages/core/src/context/contextManager.ts:7: import type { Content } from
  '@google/genai';
- packages/core/src/context/graph/behaviorRegistry.ts:6: import type { Part }
  from '@google/genai';
- packages/core/src/context/graph/fromGraph.ts:7: import type { Content } from
  '@google/genai';
- packages/core/src/context/graph/render.test.ts:16: import type { Part } from
  '@google/genai';
- packages/core/src/context/graph/render.ts:7: import type { Content } from
  '@google/genai';
- packages/core/src/context/graph/toGraph.ts:7: import type { Part } from
  '@google/genai';
- packages/core/src/context/graph/types.ts:7: import type { Part } from
  '@google/genai';
- packages/core/src/context/system-tests/simulationHarness.ts:10: import type {
  Content } from '@google/genai';
- packages/core/src/context/testing/contextTestUtils.ts:27: import type {
  Content, GenerateContentResponse } from '@google/genai';
- packages/core/src/context/toolDistillationService.ts:14: import type {
  PartListUnion } from '@google/genai';
- packages/core/src/context/toolOutputMaskingService.test.ts:21: import type {
  Content, Part } from '@google/genai';
- packages/core/src/context/toolOutputMaskingService.ts:7: import type {
  Content, Part } from '@google/genai';
- packages/core/src/context/truncation.ts:7: import type { Part } from
  '@google/genai';
- packages/core/src/context/utils/adaptiveTokenCalculator.ts:7: import type {
  Content, Part } from '@google/genai';
- packages/core/src/context/utils/contextTokenCalculator.ts:7: import type {
  Part, Content } from '@google/genai';
- packages/core/src/context/utils/tokenCalibration.ts:6: import type { Content }
  from '@google/genai';
- packages/core/src/core/agentChatHistory.ts:7: import type { Content } from
  '@google/genai';
- packages/core/src/core/baseLlmClient.test.ts:26: import type {
  GenerateContentResponse } from '@google/genai';
- packages/core/src/core/baseLlmClient.ts:14: } from '@google/genai';
- packages/core/src/core/client.test.ts:17: import type { Content,
  GenerateContentResponse, Part } from '@google/genai';
- packages/core/src/core/client.ts:14: } from '@google/genai';
- packages/core/src/core/contentGenerator.test.ts:16: import { GoogleGenAI }
  from '@google/genai';
- packages/core/src/core/contentGenerator.test.ts:29: vi.mock('@google/genai');
- packages/core/src/core/contentGenerator.test.ts:520: apiEndpoint:
  'https://aiplatform.us.rep.googleapis.com',
- packages/core/src/core/contentGenerator.test.ts:524: baseUrl:
  'https://aiplatform.us.rep.googleapis.com',
- packages/core/src/core/contentGenerator.test.ts:558: apiEndpoint:
  'https://aiplatform.eu.rep.googleapis.com',
- packages/core/src/core/contentGenerator.test.ts:562: baseUrl:
  'https://aiplatform.eu.rep.googleapis.com',
- packages/core/src/core/contentGenerator.ts:15: } from '@google/genai';
- packages/core/src/core/contentGenerator.ts:131: const
  VERTEX_AI_US_REP_ENDPOINT = 'https://aiplatform.us.rep.googleapis.com';
- packages/core/src/core/contentGenerator.ts:132: const
  VERTEX_AI_EU_REP_ENDPOINT = 'https://aiplatform.eu.rep.googleapis.com';
- packages/core/src/core/fakeContentGenerator.test.ts:20: } from
  '@google/genai';
- packages/core/src/core/fakeContentGenerator.ts:14: } from '@google/genai';
- packages/core/src/core/geminiChat.test.ts:15: } from '@google/genai';
- packages/core/src/core/geminiChat.ts:8: // where function responses are not
  treated as "valid" responses: https://b.corp.google.com/issues/420354090
- packages/core/src/core/geminiChat.ts:21: } from '@google/genai';
- packages/core/src/core/geminiChat_network_retry.test.ts:8: import { ApiError,
  type GenerateContentResponse } from '@google/genai';
- packages/core/src/core/geminiChat_network_retry.test.ts:451: 'request to
  https://cloudcode-pa.googleapis.com/v1internal:streamGenerateContent failed',
- packages/core/src/core/geminiChat_network_retry.test.ts:529: 'request to
  https://cloudcode-pa.googleapis.com/v1internal:streamGenerateContent failed',
- packages/core/src/core/geminiRequest.ts:7: import { type PartListUnion } from
  '@google/genai';
- packages/core/src/core/localLiteRtLmClient.test.ts:10: import { GoogleGenAI }
  from '@google/genai';
- packages/core/src/core/localLiteRtLmClient.test.ts:14:
  vi.mock('@google/genai', () => {
- packages/core/src/core/localLiteRtLmClient.ts:7: import { GoogleGenAI, type
  Content } from '@google/genai';
- packages/core/src/core/logger.test.ts:27: import type { Content } from
  '@google/genai';
- packages/core/src/core/logger.ts:9: import type { Content } from
  '@google/genai';
- packages/core/src/core/loggingContentGenerator.test.ts:36: } from
  '@google/genai';
- packages/core/src/core/loggingContentGenerator.ts:18: } from '@google/genai';
- packages/core/src/core/modelMappingContentGenerator.test.ts:11: import type {
  GenerateContentParameters } from '@google/genai';
- packages/core/src/core/modelMappingContentGenerator.ts:14: } from
  '@google/genai';
- packages/core/src/core/prompts.test.ts:29: import type { CallableTool } from
  '@google/genai';
- packages/core/src/core/recordingContentGenerator.test.ts:15: } from
  '@google/genai';
- packages/core/src/core/recordingContentGenerator.ts:14: } from
  '@google/genai';
- packages/core/src/core/turn.test.ts:14: import type { GenerateContentResponse,
  Part, Content } from '@google/genai';
- packages/core/src/core/turn.test.ts:26: vi.mock('@google/genai', async
  (importOriginal) => {
- packages/core/src/core/turn.test.ts:27: const actual = await
  importOriginal<typeof import('@google/genai')>();
- packages/core/src/core/turn.ts:16: } from '@google/genai';
- packages/core/src/hooks/hookAggregator.ts:7: import {
  FunctionCallingConfigMode } from '@google/genai';
- packages/core/src/hooks/hookEventHandler.test.ts:10: } from '@google/genai';
- packages/core/src/hooks/hookEventHandler.ts:37: } from '@google/genai';
- packages/core/src/hooks/hookSystem.ts:35: } from '@google/genai';
- packages/core/src/hooks/hookTranslator.test.ts:20: } from '@google/genai';
- packages/core/src/hooks/hookTranslator.ts:15: } from '@google/genai';
- packages/core/src/hooks/types.test.ts:28: } from '@google/genai';
- packages/core/src/hooks/types.ts:12: } from '@google/genai';
- packages/core/src/index.ts:304: // Export types from @google/genai
- packages/core/src/index.ts:305: export type { Content, Part, FunctionCall }
  from '@google/genai';
- packages/core/src/mcp/google-auth-provider.test.ts:16: url:
  'https://test.googleapis.com',
- packages/core/src/mcp/google-auth-provider.test.ts:24: url:
  'https://test.googleapis.com',
- packages/core/src/mcp/google-auth-provider.test.ts:72: url:
  'https://googleapis.com',
- packages/core/src/mcp/oauth-provider.test.ts:646:
  'https://7777-my-workstation.cluster.workstations.cloud.google.com/oauth/callback',
- packages/core/src/mcp/oauth-provider.test.ts:711:
  'https://7777-my-workstation.cluster.workstations.cloud.google.com/oauth/callback',
- packages/core/src/mcp/sa-impersonation-provider.test.ts:93: url:
  'https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/my-sa:generateIdToken',
- packages/core/src/mcp/sa-impersonation-provider.ts:20: return
  'https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${encodeURIComponent(
- packages/core/src/policy/policy-engine.test.ts:20: import type { FunctionCall
  } from '@google/genai';
- packages/core/src/policy/policy-engine.ts:8: import { type FunctionCall } from
  '@google/genai';
- packages/core/src/policy/shell-safety.test.ts:103: import type { FunctionCall
  } from '@google/genai';
- packages/core/src/prompts/promptProvider.test.ts:24: import type {
  CallableTool } from '@google/genai';
- packages/core/src/routing/routingStrategy.ts:7: import type { Content,
  PartListUnion } from '@google/genai';
- packages/core/src/routing/strategies/classifierStrategy.test.ts:28: import
  type { Content } from '@google/genai';
- packages/core/src/routing/strategies/classifierStrategy.ts:16: import {
  createUserContent, Type } from '@google/genai';
- packages/core/src/routing/strategies/gemmaClassifierStrategy.test.ts:19:
  import type { Content } from '@google/genai';
- packages/core/src/routing/strategies/gemmaClassifierStrategy.ts:16: import {
  createUserContent, type Content, type Part } from '@google/genai';
- packages/core/src/routing/strategies/numericalClassifierStrategy.test.ts:26:
  import type { Content } from '@google/genai';
- packages/core/src/routing/strategies/numericalClassifierStrategy.ts:16: import
  { createUserContent, Type } from '@google/genai';
- packages/core/src/safety/built-in.test.ts:13: import type { FunctionCall }
  from '@google/genai';
- packages/core/src/safety/checker-runner.ts:8: import type { FunctionCall }
  from '@google/genai';
- packages/core/src/safety/conseca/policy-enforcer.test.ts:12: import type {
  FunctionCall } from '@google/genai';
- packages/core/src/safety/conseca/policy-enforcer.ts:8: import type {
  FunctionCall } from '@google/genai';
- packages/core/src/safety/context-builder.test.ts:10: import type { Content,
  FunctionCall } from '@google/genai';
- packages/core/src/safety/context-builder.ts:9: import type { Content,
  FunctionCall } from '@google/genai';
- packages/core/src/safety/protocol.ts:7: import type { FunctionCall } from
  '@google/genai';
- packages/core/src/scheduler/tool-executor.test.ts:19: import type {
  CallableTool, Part } from '@google/genai';
- packages/core/src/scheduler/tool-executor.ts:41: import type { PartListUnion,
  Part } from '@google/genai';
- packages/core/src/scheduler/types.ts:7: import type { Part } from
  '@google/genai';
- packages/core/src/services/chatRecordingService.test.ts:54: import type { Part
  } from '@google/genai';
- packages/core/src/services/chatRecordingService.ts:22: } from '@google/genai';
- packages/core/src/services/chatRecordingTypes.ts:7: import type {
  PartListUnion } from '@google/genai';
- packages/core/src/services/gitService.ts:28: export const
  SHADOW_REPO_AUTHOR_EMAIL = 'imperio-pro@google.com';
- packages/core/src/services/loopDetectionService.test.ts:8: import type {
  Content } from '@google/genai';
- packages/core/src/services/loopDetectionService.ts:7: import type { Content }
  from '@google/genai';
- packages/core/src/services/modelConfigService.ts:7: import type {
  GenerateContentConfig } from '@google/genai';
- packages/core/src/services/sessionSummaryService.test.ts:11: import type {
  GenerateContentResponse } from '@google/genai';
- packages/core/src/services/sessionSummaryService.ts:11: import type { Content
  } from '@google/genai';
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:177: const
  CLEARCUT_URL = 'https://play.googleapis.com/log';
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.test.ts:218:
  cachedGoogleAccount = 'test@google.com',
- packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts:244: const
  CLEARCUT_URL = 'https://play.googleapis.com/log?format=json&hasfast=true';
- packages/core/src/telemetry/gcp-exporters.test.ts:27:
  vi.mock('@google-cloud/opentelemetry-cloud-trace-exporter', () => ({
- packages/core/src/telemetry/gcp-exporters.test.ts:35:
  vi.mock('@google-cloud/opentelemetry-cloud-monitoring-exporter', () => ({
- packages/core/src/telemetry/gcp-exporters.test.ts:43:
  vi.mock('@google-cloud/logging', () => ({
- packages/core/src/telemetry/gcp-exporters.ts:8: import { TraceExporter } from
  '@google-cloud/opentelemetry-cloud-trace-exporter';
- packages/core/src/telemetry/gcp-exporters.ts:9: import { MetricExporter } from
  '@google-cloud/opentelemetry-cloud-monitoring-exporter';
- packages/core/src/telemetry/gcp-exporters.ts:10: import { Logging, type Log }
  from '@google-cloud/logging';
- packages/core/src/telemetry/loggers.test.ts:119: } from '@google/genai';
- packages/core/src/telemetry/semantic.test.ts:24: } from '@google/genai';
- packages/core/src/telemetry/semantic.truncation.test.ts:8: import { type
  Content } from '@google/genai';
- packages/core/src/telemetry/semantic.ts:21: } from '@google/genai';
- packages/core/src/telemetry/types.ts:12: } from '@google/genai';
- packages/core/src/tools/definitions/dynamic-declaration-helpers.ts:12: import
  { type FunctionDeclaration } from '@google/genai';
- packages/core/src/tools/definitions/resolver.test.ts:8: import { Type } from
  '@google/genai';
- packages/core/src/tools/definitions/resolver.ts:7: import { type
  FunctionDeclaration } from '@google/genai';
- packages/core/src/tools/definitions/types.ts:7: import { type
  FunctionDeclaration } from '@google/genai';
- packages/core/src/tools/edit.test.ts:71: import { type Content, type Part,
  type SchemaUnion } from '@google/genai';
- packages/core/src/tools/jit-context.ts:7: import type { Part, PartListUnion,
  PartUnion } from '@google/genai';
- packages/core/src/tools/mcp-client.test.ts:80: vi.mock('@google/genai');
- packages/core/src/tools/mcp-client.test.ts:2732: httpUrl:
  'http://test.googleapis.com',
- packages/core/src/tools/mcp-client.test.ts:2768: httpUrl:
  'http://test.googleapis.com',
- packages/core/src/tools/mcp-client.test.ts:2799: httpUrl:
  'http://test.googleapis.com',
- packages/core/src/tools/mcp-client.test.ts:2824: url:
  'http://test.googleapis.com',
- packages/core/src/tools/mcp-client.ts:54: import type { CallableTool,
  FunctionCall, Part, Tool } from '@google/genai';
- packages/core/src/tools/mcp-tool.test.ts:24: import type { CallableTool, Part
  } from '@google/genai';
- packages/core/src/tools/mcp-tool.test.ts:31: // Mock @google/genai mcpToTool
  and CallableTool
- packages/core/src/tools/mcp-tool.ts:21: import type { CallableTool,
  FunctionCall, Part } from '@google/genai';
- packages/core/src/tools/mcp-tool.ts:720: \* @see
  https://docs.cloud.google.com/vertex-ai/generative-ai/docs/model-reference/function-calling#functiondeclaration
- packages/core/src/tools/read-file.ts:30: import type { PartListUnion } from
  '@google/genai';
- packages/core/src/tools/read-many-files.ts:31: import type { PartListUnion }
  from '@google/genai';
- packages/core/src/tools/shell.test.ts:93: import type { Content } from
  '@google/genai';
- packages/core/src/tools/shell.ts:65: import type { Content } from
  '@google/genai';
- packages/core/src/tools/tool-registry.test.ts:33: } from '@google/genai';
- packages/core/src/tools/tool-registry.test.ts:86: // Mock @google/genai
  mcpToTool
- packages/core/src/tools/tool-registry.test.ts:87: vi.mock('@google/genai',
  async () => {
- packages/core/src/tools/tool-registry.test.ts:89: await vi.importActual<typeof
  import('@google/genai')>('@google/genai');
- packages/core/src/tools/tool-registry.ts:7: import type { FunctionDeclaration
  } from '@google/genai';
- packages/core/src/tools/tools.ts:7: import type { FunctionDeclaration,
  PartListUnion } from '@google/genai';
- packages/core/src/tools/tools.ts:423: \* Function declaration schema from
  @google/genai.
- packages/core/src/tools/web-fetch.test.ts:160: const prompt = 'Go to
  https://example.com and http://google.com';
- packages/core/src/tools/web-fetch.test.ts:166:
  expect(validUrls[1]).toBe('http://google.com/');
- packages/core/src/tools/web-fetch.test.ts:221: const prompt = 'Valid:
  https://google.com, Invalid: ftp://bad.com';
- packages/core/src/tools/web-fetch.test.ts:225:
  expect(validUrls[0]).toBe('https://google.com,/');
- packages/core/src/tools/web-search.test.ts:166: { web: { uri:
  'https://google.com', title: 'Google' } },
- packages/core/src/tools/web-search.test.ts:193: [2] Google
  (https://google.com)
- packages/core/src/tools/web-search.ts:9: import type { GroundingMetadata }
  from '@google/genai';
- packages/core/src/utils/apiConversionUtils.test.ts:14: } from '@google/genai';
- packages/core/src/utils/apiConversionUtils.ts:7: import type {
  GenerateContentParameters } from '@google/genai';
- packages/core/src/utils/browserConsent.ts:62:
  '(https://policies.google.com/privacy)\n\n' +
- packages/core/src/utils/checkpointUtils.ts:12: import type { Content } from
  '@google/genai';
- packages/core/src/utils/editCorrector.ts:7: import type { Content } from
  '@google/genai';
- packages/core/src/utils/environmentContext.ts:7: import type { Part, Content }
  from '@google/genai';
- packages/core/src/utils/errorReporting.ts:10: import type { Content } from
  '@google/genai';
- packages/core/src/utils/fetch.test.ts:145: expect(await
  isPrivateIp('https://google.com/')).toBe(false);
- packages/core/src/utils/fetch.test.ts:171: expect(await
  isPrivateIpAsync('http://google.com/')).toBe(false);
- packages/core/src/utils/fileUtils.ts:10: import type { PartUnion } from
  '@google/genai';
- packages/core/src/utils/generateContentResponseUtilities.test.ts:26: } from
  '@google/genai';
- packages/core/src/utils/generateContentResponseUtilities.ts:12: } from
  '@google/genai';
- packages/core/src/utils/googleQuotaErrors.test.ts:136: { description: 'Learn
  more', url: 'https://support.google.com' },
- packages/core/src/utils/googleQuotaErrors.test.ts:693: url:
  'https://support.google.com/accounts?p=al_alert',
- packages/core/src/utils/googleQuotaErrors.test.ts:709:
  'https://support.google.com/accounts?p=al_alert',
- packages/core/src/utils/googleQuotaErrors.test.ts:732: 'Further action is
  required to use this service. Navigate to the following URL to complete
  verification:\n\nhttps://accounts.sandbox.google.com/signin/continue?...\n\nLearn
  more:\n\nhttps://support.google.com/accounts?p=al_alert\n',
- packages/core/src/utils/googleQuotaErrors.test.ts:733: url:
  'https://accounts.sandbox.google.com/signin/continue?sarp=1&scc=1&continue=...',
- packages/core/src/utils/googleQuotaErrors.test.ts:737: url:
  'https://support.google.com/accounts?p=al_alert',
- packages/core/src/utils/googleQuotaErrors.test.ts:748:
  'https://accounts.sandbox.google.com/signin/continue?sarp=1&scc=1&continue=...',
- packages/core/src/utils/googleQuotaErrors.test.ts:752:
  'https://support.google.com/accounts?p=al_alert',
- packages/core/src/utils/googleQuotaErrors.test.ts:819: url:
  'https://accounts.google.com/validate',
- packages/core/src/utils/googleQuotaErrors.test.ts:823: url:
  'https://support.google.com/accounts?p=al_alert',
- packages/core/src/utils/googleQuotaErrors.test.ts:833:
  'https://support.google.com/accounts?p=al_alert',
- packages/core/src/utils/historyHardening.test.ts:16: import type { Part,
  Content } from '@google/genai';
- packages/core/src/utils/historyHardening.ts:7: import { type Part, type
  Content } from '@google/genai';
- packages/core/src/utils/llm-edit-fixer.ts:8: import { type Content, Type }
  from '@google/genai';
- packages/core/src/utils/messageInspectors.ts:7: import type { Content } from
  '@google/genai';
- packages/core/src/utils/nextSpeakerChecker.test.ts:16: import type { Content }
  from '@google/genai';
- packages/core/src/utils/nextSpeakerChecker.ts:7: import type { Content } from
  '@google/genai';
- packages/core/src/utils/oauth-flow.test.ts:383:
  'https://3000-my-workstation.cluster.workstations.cloud.google.com${REDIRECT_PATH}',
- packages/core/src/utils/oauth-flow.test.ts:401:
  'https://3000-my-workstation.cluster.workstations.cloud.google.com/custom/callback',
- packages/core/src/utils/oauth-flow.test.ts:419:
  'https://3000-my-workstation.cluster.workstations.cloud.google.com/oauth2callback',
- packages/core/src/utils/oauth-flow.test.ts:437:
  'https://3000-my-workstation.cluster.workstations.cloud.google.com/oauth2callback',
- packages/core/src/utils/oauth-flow.test.ts:455:
  'https://3000-my-workstation.cluster.workstations.cloud.google.com/callback?tenant=123#token=abc',
- packages/core/src/utils/oauth-flow.test.ts:1050:
  'https://3000-my-workstation.cluster.workstations.cloud.google.com${REDIRECT_PATH}',
- packages/core/src/utils/partUtils.test.ts:14: import type {
  GenerateContentResponse, Part, PartUnion } from '@google/genai';
- packages/core/src/utils/partUtils.ts:12: } from '@google/genai';
- packages/core/src/utils/pathReader.ts:10: import type { PartUnion } from
  '@google/genai';
- packages/core/src/utils/retry.test.ts:9: import { ApiError } from
  '@google/genai';
- packages/core/src/utils/retry.test.ts:571: 'request to
  https://cloudcode-pa.googleapis.com/v1internal:streamGenerateContent failed',
- packages/core/src/utils/retry.test.ts:1065:
  'https://accounts.google.com/verify',
- packages/core/src/utils/retry.test.ts:1088:
  'https://accounts.google.com/verify',
- packages/core/src/utils/retry.ts:7: import { ApiError, type
  GenerateContentResponse } from '@google/genai';
- packages/core/src/utils/schemaValidator.test.ts:73: // See:
  https://cloud.google.com/docs/discovery/type-format
- packages/core/src/utils/sessionUtils.ts:7: import { type Part, type
  PartListUnion } from '@google/genai';
- packages/core/src/utils/summarizer.ts:8: import type { Content } from
  '@google/genai';
- packages/core/src/utils/tokenCalculation.test.ts:13: import type { Part } from
  '@google/genai';
- packages/core/src/utils/tokenCalculation.ts:7: import type { PartListUnion,
  Part } from '@google/genai';
- packages/core/src/utils/tool-utils.test.ts:15: import type { Part } from
  '@google/genai';
- packages/core/src/utils/tool-utils.ts:22: import type { Part } from
  '@google/genai';
- packages/core/src/utils/untrustedContextTracker.test.ts:9: import type {
  Content } from '@google/genai';
- packages/core/src/utils/untrustedContextTracker.ts:8: import type { Content }
  from '@google/genai';
- packages/core/src/utils/userAccountManager.test.ts:53: await
  userAccountManager.cacheGoogleAccount('test1@google.com');
- packages/core/src/utils/userAccountManager.test.ts:58: JSON.stringify({
  active: 'test1@google.com', old: [] }, null, 2),
- packages/core/src/utils/userAccountManager.test.ts:67: { active:
  'test2@google.com', old: ['test1@google.com'] },
- packages/core/src/utils/userAccountManager.test.ts:73: await
  userAccountManager.cacheGoogleAccount('test3@google.com');
- packages/core/src/utils/userAccountManager.test.ts:78: active:
  'test3@google.com',
- packages/core/src/utils/userAccountManager.test.ts:79: old:
  ['test1@google.com', 'test2@google.com'],
- packages/core/src/utils/userAccountManager.test.ts:92: { active:
  'test1@google.com', old: ['test2@google.com'] },
- packages/core/src/utils/userAccountManager.test.ts:97: await
  userAccountManager.cacheGoogleAccount('test2@google.com');
- packages/core/src/utils/userAccountManager.test.ts:98: await
  userAccountManager.cacheGoogleAccount('test1@google.com');
- packages/core/src/utils/userAccountManager.test.ts:102: { active:
  'test1@google.com', old: ['test2@google.com'] },
- packages/core/src/utils/userAccountManager.test.ts:116: await
  userAccountManager.cacheGoogleAccount('test1@google.com');
- packages/core/src/utils/userAccountManager.test.ts:120: active:
  'test1@google.com',
- packages/core/src/utils/userAccountManager.test.ts:129: JSON.stringify({
  active: 'test1@google.com', old: 'not-an-array' }),
- packages/core/src/utils/userAccountManager.test.ts:135: await
  userAccountManager.cacheGoogleAccount('test2@google.com');
- packages/core/src/utils/userAccountManager.test.ts:139: active:
  'test2@google.com',
- packages/core/src/utils/userAccountManager.test.ts:150: JSON.stringify({
  active: 'active@google.com', old: [] }, null, 2),
- packages/core/src/utils/userAccountManager.test.ts:153:
  expect(account).toBe('active@google.com');
- packages/core/src/utils/userAccountManager.test.ts:170:
  fs.writeFileSync(accountsFile(), '{ "active": "test@google.com"'); // Invalid
  JSON
- packages/core/src/utils/userAccountManager.test.ts:195: { active:
  'active@google.com', old: ['old1@google.com'] },
- packages/core/src/utils/userAccountManager.test.ts:205:
  expect(stored.old).toEqual(['old1@google.com', 'active@google.com']);
- packages/core/src/utils/userAccountManager.test.ts:236: JSON.stringify({
  active: null, old: ['old1@google.com'] }, null, 2),
- packages/core/src/utils/userAccountManager.test.ts:243:
  expect(stored.old).toEqual(['old1@google.com']);
- packages/core/src/utils/userAccountManager.test.ts:252: active:
  'active@google.com',
- packages/core/src/utils/userAccountManager.test.ts:253: old:
  ['active@google.com'],
- packages/core/src/utils/userAccountManager.test.ts:264:
  expect(stored.old).toEqual(['active@google.com']);
- packages/core/src/utils/userAccountManager.test.ts:294: JSON.stringify({
  active: 'test1@google.com', old: [] }),
- packages/core/src/utils/userAccountManager.test.ts:305: old:
  ['test1@google.com', 'test2@google.com'],
- packages/core/src/utils/userAccountManager.test.ts:316: active:
  'test3@google.com',
- packages/core/src/utils/userAccountManager.test.ts:317: old:
  ['test1@google.com', 'test2@google.com'],
- packages/core/src/utils/userAccountManager.test.ts:342: active:
  'test1@google.com',
- packages/core/src/utils/userAccountManager.test.ts:343: old:
  ['test1@google.com', 'test2@google.com'],
- packages/core/src/voice/responseFormatter.test.ts:200:
  expect(result).toContain('@google');
- packages/test-utils/assets/test-servers/google-workspace.json:497:
  "description": "Searches for files and folders in Google Drive. The query can
  be a simple search term, a Google Drive URL, or a full query string. For more
  information on query strings see:
  https://developers.google.com/drive/api/guides/search-files",
- packages/test-utils/assets/test-servers/google-workspace.json:732:
  "description": "Google Drive file URL (e.g.,
  https://drive.google.com/file/d/...)"
- packages/test-utils/assets/test-servers/google-workspace.json:931:
  "description": "Google Drive file URL (e.g.,
  https://drive.google.com/file/d/...)"
- packages/vscode-ide-companion/tsconfig.json:10: \* @google-cloud/storage which
  pulls in @types/request which depends on
- scripts/check-lockfile.js:96: !location.includes('@google/genai/node_modules')
  &&
- scripts/releasing/create-patch-pr.js:140: run('git config user.email
  "imperio-pro-robot@google.com"', dryRun);
- scripts/send_gemini_request.sh:95:
  "https://generativelanguage.googleapis.com/v1beta/models/${MODEL_ID}:${GENERATE_CONTENT_API}?key=${GEMINI_API_KEY}"
  \
- scripts/send_gemini_request.sh:101:
  "https://generativelanguage.googleapis.com/v1beta/models/${MODEL_ID}:${GENERATE_CONTENT_API}?key=${GEMINI_API_KEY}"
  \
- scripts/telemetry_gcp.js:179: ' - Logs:
  https://console.cloud.google.com/logs/query;query=logName%3D%22projects%2F${projectId}%2Flogs%2Fgemini_cli%22?project=${projectId}',
- scripts/telemetry_gcp.js:182: ' - Metrics:
  https://console.cloud.google.com/monitoring/metrics-explorer?project=${projectId}',
- scripts/telemetry_gcp.js:185: ' - Traces:
  https://console.cloud.google.com/traces/list?project=${projectId}',
- tools/caretaker-agent/cloudrun/egress-service/src/types.ts:67: \* @see
  https://cloud.google.com/pubsub/docs/push#delivery_format
- tools/caretaker-agent/cloudrun/ingestion-service/app.test.ts:24:
  vi.mock('@google-cloud/pubsub', () => ({
- tools/caretaker-agent/cloudrun/ingestion-service/app.test.ts:31:
  vi.mock('@google-cloud/firestore', () => ({
- tools/caretaker-agent/cloudrun/ingestion-service/app.ts:9: import { PubSub }
  from '@google-cloud/pubsub';
- tools/caretaker-agent/cloudrun/ingestion-service/app.ts:11: import { Firestore
  } from '@google-cloud/firestore';
- tools/caretaker-agent/cloudrun/ingestion-service/db/issuesStore.test.ts:10:
  import type { Firestore, Transaction } from '@google-cloud/firestore';
- tools/caretaker-agent/cloudrun/ingestion-service/db/issuesStore.ts:7: import {
  FieldValue } from '@google-cloud/firestore';
- tools/caretaker-agent/cloudrun/ingestion-service/db/issuesStore.ts:13: } from
  '@google-cloud/firestore';
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:11:
  "@google-cloud/firestore": "^7.7.0",
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:12:
  "@google-cloud/pubsub": "^4.4.0",
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:467:
  "node_modules/@google-cloud/firestore": {
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:481:
  "node_modules/@google-cloud/paginator": {
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:492:
  "node_modules/@google-cloud/precise-date": {
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:499:
  "node_modules/@google-cloud/projectify": {
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:506:
  "node_modules/@google-cloud/promisify": {
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:513:
  "node_modules/@google-cloud/pubsub": {
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:517:
  "@google-cloud/paginator": "^5.0.0",
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:518:
  "@google-cloud/precise-date": "^4.0.0",
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:519:
  "@google-cloud/projectify": "^4.0.0",
- tools/caretaker-agent/cloudrun/ingestion-service/package-lock.json:520:
  "@google-cloud/promisify": "~4.0.0",
- tools/caretaker-agent/cloudrun/ingestion-service/package.json:13:
  "@google-cloud/firestore": "^7.7.0",
- tools/caretaker-agent/cloudrun/ingestion-service/package.json:14:
  "@google-cloud/pubsub": "^4.4.0",
- tools/caretaker-agent/cloudrun/pr-generator/workflow/orchestrator.py:131:
  CommandExecutor.run(["git", "config", "user.email", "jetski-bot@google.com"],
  self.config.pr_repo_path)
- tools/caretaker-agent/scripts/deploy.sh:26: echo " Build Logs:
  https://pantheon.corp.google.com/cloud-build/builds?project=${PROJECT_ID}"
- tools/caretaker-agent/workflows/triage-worker-workflow.yaml:95: log_view_url:
  '${"https://console.cloud.google.com/run/jobs/executions/details/" +
  job_location + "/" + job_execution.metadata.name + "?project=" + project_id}'

## Critério de encerramento

Aplicar correções em lotes pequenos; inspecionar cada diff antes de validar;
repetir a varredura; testar builds/workflows afetados. A migração só termina
quando cada referência estiver corrigida ou tiver justificativa explícita de
compatibilidade/integração ativa.
