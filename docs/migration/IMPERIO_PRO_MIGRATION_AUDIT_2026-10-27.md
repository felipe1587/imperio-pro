# Imperio Pro — relatório de auditoria e migração

**Data:** 2026-10-27  
**Repositório:** `felipe1587/imperio-pro`  
**Branch de trabalho:** `fix/migration-cleanup-20261027`  
**Backup remoto:** `backup/pre-migration-20261027`  
**Base:** `fix/release-notes-safe-inputs-20261026`

## 1. Objetivo e limite da mudança

Separar referências antigas de identidade/automação de integrações reais do ecossistema Google/Gemini. Não fazer substituição global de `Gemini`/`Google`: APIs, nomes de modelos, credenciais, extensões e diretórios de compatibilidade podem continuar necessários até que seus consumidores e substitutos sejam comprovados.

## 2. Oito scripts revisados

1. `scripts/deep-migration-scan.mjs` — regras de detecção, exclusão do próprio scanner, modo JSON e self-test.
2. `scripts/audit-imperio-migration.mjs` — pacote/workspaces, referências antigas, branding, workflows, publicação e infraestrutura.
3. `scripts/scan-provider-references.mjs` — inventário de APIs/modelos, chamadas de geração, Vertex/Google Cloud, compatibilidade e segredos.
4. `scripts/approve-migration-closeout.mjs` — portão de aprovação somente de leitura; não aplica migração.
5. `scripts/imperio-pro-ci.mjs` — perfis de CI, verificações disponíveis e opções mutáveis.
6. `scripts/send_gemini_request.sh` — replay explícito de chamadas Gemini; é integração funcional, não uma referência de branding descartável.
7. `scripts/telemetry.js` — roteamento de telemetria e seleção de destino.
8. `scripts/telemetry_gcp.js` — exportação OpenTelemetry para Google Cloud e identificadores de telemetria legados.

## 3. Alterações aplicadas nesta etapa

- `scripts/audit-imperio-migration.mjs`: o scanner profundo agora é excluído das verificações de referências obsoletas e do branding antigo. As strings usadas como regras/fixtures de teste dentro do próprio scanner não devem ser reportadas como problemas do produto.
- `scripts/scan-provider-references.mjs`: exclui `scripts/deep-migration-scan.mjs` do inventário de referências, evitando contar regexes e fixtures do próprio detector como referências de runtime.
- `README.md`: remove o selo externo Google Code Wiki e coloca a identidade do Imperio Pro em primeiro plano; deixa explícito que Gemini continua sendo a integração de modelo atual, sem fingir que o provedor já foi substituído.
- Criado o branch de backup antes das alterações: `backup/pre-migration-20261027`.
- As correções estão isoladas em `fix/migration-cleanup-20261027`; não houve merge para `main`.

## 4. Achados que continuam exigindo decisão/validação

### Segredos dos workflows

O resultado anterior identificou o fallback `IMPERIO_PRO_ROBOT_GITHUB_PAT || GEMINI_CLI_ROBOT_GITHUB_PAT` em 10 workflows, com 16 usos. **Não removido:** a configuração do segredo `IMPERIO_PRO_ROBOT_GITHUB_PAT` precisa ser confirmada nas configurações de Actions do GitHub, que não podem ser comprovadas apenas lendo o código.

### Integrações Google/Gemini

O inventário anterior encontrou chamadas e dependências de Gemini API/SDK, Google Cloud/Vertex e nomes de compatibilidade. Esses achados não provam que a migração esteja quebrada. Cada referência precisa ser classificada como:
- integração ativa a manter ou substituir com equivalência comprovada;
- compatibilidade de formato/extensão a manter enquanto houver consumidores;
- identidade antiga de repositório, pacote, ação ou produto a corrigir;
- configuração externa que exige confirmação de acesso/segredos.

### Infraestrutura/publicação

Confirmar no ambiente GitHub/Google Cloud os tokens npm, o segredo de robô, o Artifact Registry `us-west1` e as permissões da conta de serviço de Cloud Build antes de qualquer publicação ou remoção de fallback.

## 5. Verificação

- O self-test anterior passou em 8/8 casos sintéticos; ele não valida por si só a migração do repositório.
- A auditoria anterior registrou 0 FAIL, 3 WARN, 12 INFO e 33 PASS. Dois WARN eram falsos positivos causados por padrões de teste no scanner; os filtros foram ajustados nesta branch.
- A varredura profunda anterior registrou 0 FAIL e 16 WARN, principalmente pelos fallbacks de segredo.
- **Pendente:** executar novamente os self-tests, auditoria e scanner no checkout local desta branch; revisar o diff; depois executar os testes de scripts. Não afirmar validação completa até essas verificações serem executadas.
- Não foram removidas APIs, credenciais, histórico, arquivos de compatibilidade nem configurações de Google Cloud.

## 6. Próxima sequência segura

1. Atualizar o checkout local para `fix/migration-cleanup-20261027` sem descartar alterações locais.
2. Conferir `git diff` e confirmar que as mudanças anteriores foram preservadas.
3. Executar `npm run scan:migration:deep -- --self-test`, `npm run audit:migration` e `npm run scan:providers`.
4. Se os falsos positivos desaparecerem e não surgirem regressões, revisar as referências restantes por categoria e corrigir apenas as que forem comprovadamente obsoletas.
5. Só remover o fallback de segredo após confirmar a configuração do segredo novo no GitHub.
6. Não fazer merge/publicação até a revisão final e as verificações relevantes estarem concluídas.
