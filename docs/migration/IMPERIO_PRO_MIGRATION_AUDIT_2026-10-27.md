# Imperio Pro — relatório de auditoria e migração

**Data:** 2026-10-27  
**Repositório:** `felipe1587/imperio-pro`  
**Branch de trabalho atual:** `fix/identity-docs-alignment-20261027`  
**Backup remoto:** `backup/pre-migration-20261027`  
**Base desta rodada:** `fix/migration-cleanup-20261027`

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
- Uma edição prematura do `README.md` foi revertida para o conteúdo da base; nenhuma mudança de migração do produto deve ser mantida antes da aprovação do relatório.
- Criado o branch de backup antes das alterações: `backup/pre-migration-20261027`.
- A rodada anterior permaneceu isolada em `fix/migration-cleanup-20261027`; esta continuação está isolada em `fix/identity-docs-alignment-20261027`. Não houve merge para `main`.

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

1. Atualizar o checkout local para `fix/identity-docs-alignment-20261027` sem descartar alterações locais.
2. Conferir `git diff` e confirmar que as mudanças anteriores foram preservadas.
3. Executar `npm run scan:migration:deep -- --self-test`, `npm run audit:migration` e `npm run scan:providers`.
4. Se os falsos positivos desaparecerem e não surgirem regressões, revisar as referências restantes por categoria e corrigir apenas as que forem comprovadamente obsoletas.
5. Só remover o fallback de segredo após confirmar a configuração do segredo novo no GitHub.
6. Não fazer merge/publicação até a revisão final e as verificações relevantes estarem concluídas.

## 7. Estado da implementação do relatório completo (27/10/2026)

- Foi adicionado `npm run audit:migration:full`, que executa os scanners no checkout atual e grava neste arquivo as contagens e os achados detalhados em JSON: deep scan, auditoria de migração, inventário de referências e self-test.
- O inventário de provedores agora aceita `--json` e inclui cada correspondência com caminho, linha e trecho. O relatório gerado foi excluído das entradas dos scanners para evitar que o próprio documento inflacione os resultados.
- Foi adicionado o workflow `.github/workflows/migration-audit-report.yml` para verificar a sintaxe e gerar/atualizar o relatório na branch de trabalho.
- As execuções do workflow no PR #109 continuam terminando em falha; a execução mais recente identificada nesta revisão é a run 40446704919 (conclusão `failure`, job `Generate and verify migration evidence`). O GitHub retornou o job, mas não os passos; a consulta de logs retornou `404` e não havia artefatos acessíveis. A causa exata permanece indeterminada. **Portanto, não há evidência para afirmar que o novo gerador ou os scanners passaram nesta versão.**
- O relatório abaixo das seções históricas ainda contém os resultados de execuções anteriores, não resultados recém-gerados pela nova rotina. Para substituir esses dados históricos, é necessário obter uma execução bem-sucedida de `npm run audit:migration:full`.
- Nenhuma API Gemini/Google, credencial, configuração de publicação ou integração funcional foi removida. O PR #109 permanece em rascunho e não foi mesclado.

## 8. Continuação da revisão remota (27/10/2026)

- Correções documentais nesta branch: identidade em `evals/README.md`, caminho de exemplo em `docs/cli/enterprise.md`, instrução de `tools/imperio-pro-bot/.gemini/skills/metrics/SKILL.md` e nome de contêiner de exemplo em `docs/cli/sandbox.md`.
- `scripts/deep-migration-scan.mjs`: as definições de regras dos scanners foram excluídas do inventário informativo de compatibilidade para evitar que o detector contabilize suas próprias regras como integrações.
- `scripts/audit-imperio-migration.mjs`: o arquivo `scripts/scan-provider-references.mjs` foi incluído nas exclusões da verificação de referências obsoletas; o próprio scanner contém literais de padrões antigos e não deve ser interpretado como uso do produto.
- `.github/workflows/migration-audit-report.yml`: o gatilho de `push` agora acompanha a branch ativa `fix/identity-docs-alignment-20261027`, enquanto `pull_request` continua direcionado à base `fix/migration-cleanup-20261027`. A releitura confirmou os dois destinos; nenhum workflow foi disparado manualmente.
- `scripts/generate-migration-audit-report.mjs`: corrigido o critério de saída para não tratar como sucesso um relatório que contenha achados `FAIL`, arquivos ilegíveis no deep scan ou falhas no self-test. Antes, a rotina só falhava quando um subprocesso retornava código diferente de zero ou não produzia JSON; os scanners chamados sem `--strict` podiam devolver achados bloqueantes com código zero. A correção foi conferida por releitura, mas ainda não foi executada.
- Verificação feita nesta rodada: leitura posterior dos arquivos modificados e comparação da branch com `fix/migration-cleanup-20261027`. Nenhum teste, build, scanner completo ou workflow foi executado.
- A run 40446704919 pertence ao PR #109, cuja base atual é `fix/release-notes-safe-inputs-20261026` e cujo head é `fix/migration-cleanup-20261027`. Esta continuação está em `fix/identity-docs-alignment-20261027`, com base `fix/migration-cleanup-20261027`; portanto, a correção do workflow nesta branch não altera retroativamente a execução nem o arquivo do PR #109. Não foi criado PR nem alterada a branch do PR #109.
- **Importante:** as contagens registradas nas seções históricas não foram regeneradas nesta rodada. Não são evidência de aprovação do estado atual. A execução de `npm run audit:migration:full` em checkout atualizado continua necessária para gerar resultados novos; a validação funcional e dos segredos/infraestrutura externos continua pendente.

## 9. Inventário ampliado de referências para migração (27/10/2026)

Esta etapa foi uma inspeção estática por leitura de arquivos e busca no GitHub. Nenhum scanner, teste, build, workflow ou suíte global foi executado.

### Referências que precisam de decisão de migração

- **Autenticação/quotas de contas consumidoras — revisão prioritária:** a inspeção encontrou alegações antigas em `README.md`, `docs/get-started/authentication.mdx`, `docs/resources/faq.md`, `docs/resources/quota-and-pricing.md`, `docs/resources/tos-privacy.md` e `docs/resources/troubleshooting.md`. A documentação oficial do Google informa que, desde **18/06/2026**, Gemini CLI e as extensões Gemini Code Assist deixaram de atender as camadas de consumidor (contas individuais, Google AI Pro e Ultra); Standard/Enterprise seguem cronograma separado. As seis páginas foram atualizadas para não prometer quota consumidora nem recomendar esse login como caminho padrão, e para orientar usuários individuais a considerar Gemini API key ou Vertex AI. Como o código mantém integração OAuth/Code Assist em `packages/core/src/code_assist/oauth2.ts` e `packages/core/src/code_assist/setup.ts`, ainda é necessário confirmar a elegibilidade real do fluxo do Imperio Pro. Nenhum código de autenticação foi alterado nem método removido. Referências oficiais: https://developers.googleblog.com/an-important-update-transitioning-gemini-cli-to-antigravity-cli/ e https://developers.google.com/gemini-code-assist/docs/deprecations/code-assist-individuals
- **Autorização do fluxo OAuth — bloqueio de decisão:** `docs/resources/faq.md` diz que usar software de terceiros para acessar os serviços de backend por meio do OAuth do Gemini CLI pode violar os termos; ao mesmo tempo, `packages/core/src/code_assist/oauth2.ts` contém um client ID OAuth do Google e `packages/core/src/code_assist/setup.ts` usa o serviço Code Assist. A elegibilidade de uma conta Standard/Enterprise não comprova, por si só, que esse client ID/integração esteja autorizado para o Imperio Pro. Confirmar autorização do provedor antes de recomendar esse caminho; enquanto isso, documentar Gemini API key e Vertex AI como alternativas. Nenhum código OAuth foi removido ou alterado.
- **Aliases de SDK antigos:** `packages/sdk/src/agent.ts`, `packages/sdk/src/session.ts` e `packages/sdk/src/types.ts` ainda exportam `GeminiCliAgent`, `GeminiCliSession` e `GeminiCliAgentOptions` como aliases depreciados. São candidatos a remoção em uma versão incompatível futura, não substituições automáticas nesta migração; confirmar consumidores antes.
- **Histórico superado pelas seções 15–16:** o diretório canônico passou a ser `.imperio-pro`, com cópia não destrutiva do estado `.gemini`, e os aliases de ambiente próprios do CLI foram removidos. O suporte ao diretório legado `GeminiCli` no macOS ainda exige revisão específica antes de remover qualquer compatibilidade.
- **Telemetria e protocolo do provedor:** `packages/core/src/telemetry/clearcut-logger/event-metadata-key.ts` mantém IDs `GEMINI_CLI_*`; `packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts` emite `console_type: 'GEMINI_CLI'`; `packages/core/src/telemetry/conseca-logger.ts` usa o campo `gemini_cli_key`; e `packages/core/src/core/contentGenerator.ts` envia `proxy_client=geminicli` ao serviço Code Assist. O inventário de provedores agora separa esses marcadores em uma categoria própria. Não renomear sem confirmar o contrato de ingestão/roteamento com Google, pois isso pode quebrar telemetria ou autenticação.
- **Arquivos de contexto/extensões compatíveis:** `GEMINI.md`, `.geminiignore`, `.gemini/skills` e `gemini-extension.json` aparecem em documentação e caminhos de runtime. Parte dessas referências é formato/ecossistema de compatibilidade, não branding descartável; preservar até existir substituição compatível e migração explícita.
- **Identificadores de dados internos:** `tools/caretaker-agent/evals/triage/tools/sync_firestore.py` e `tools/caretaker-agent/evals/triage/helpers/summary.py` usam nomes locais `gemini_cli_*.json`. Verificar fixtures, diretórios de resultados e consumidores/coleções Firestore antes de renomear, para não quebrar sincronização de dados existentes.
- **Script de replay da API:** `scripts/send_gemini_request.sh` continua com nome descritivo do provedor, pois chama diretamente a Gemini API com `GEMINI_API_KEY`. O prefixo de dump produzido por `/chat debug` foi migrado de `gcli-request-<timestamp>.json` para `imperio-pro-request-<timestamp>.json` em `packages/cli/src/ui/commands/chatCommand.ts`; o teste correspondente e o exemplo do script foram alinhados. A alteração foi conferida por releitura, sem executar o teste. O script ainda aceita qualquer caminho informado em `--payload`, portanto dumps antigos continuam podendo ser enviados manualmente.
- **Bot de revisão externo:** `.gemini/config.yaml` aponta para Gemini Code Assist no GitHub Marketplace. É uma integração externa distinta do CLI; manter até confirmar que o bot foi substituído ou desativado.
- **Credenciais e infraestrutura:** o fallback `IMPERIO_PRO_ROBOT_GITHUB_PAT || GEMINI_CLI_ROBOT_GITHUB_PAT`, o builder compartilhado e o registry Wombat permanecem decisões pendentes já registradas acima. Não remover sem confirmar secrets, acesso ao registry e substitutos.

### Correções documentais feitas após o inventário

- `README.md`: o login Google deixou de ser apresentado como opção genérica; o aviso de 18/06/2026 agora exige confirmação explícita de que a integração OAuth deste aplicativo foi autorizada pelo Google, além da elegibilidade da conta.
- `docs/get-started/authentication.mdx`: contas individuais são direcionadas para chave Gemini API ou Vertex AI; login Google exige elegibilidade da conta e autorização explícita da integração pelo Google.
- `docs/resources/faq.md` e `docs/resources/quota-and-pricing.md`: removidas as afirmações de quotas consumidoras fixas como se estivessem disponíveis atualmente; a página agora aponta para a política oficial e distingue contas consumidoras de Standard/Enterprise.
- `docs/resources/tos-privacy.md` e `docs/resources/faq.md`: esclarecido que uma licença não comprova autorização do OAuth deste aplicativo. `docs/resources/troubleshooting.md` orienta usuários consumidores para API key/Vertex AI em vez de tentar outra conta Google.
- `packages/cli/src/ui/commands/chatCommand.ts`, `packages/cli/src/ui/commands/chatCommand.test.ts` e `scripts/send_gemini_request.sh`: o nome gerado para dumps de `/chat debug` agora usa `imperio-pro-request-...` em vez de `gcli-request-...`; o teste e o exemplo foram alinhados. Não executamos o teste.
- `scripts/deep-migration-scan.mjs`: adicionada uma regra `WARN` para detectar o prefixo antigo `gcli-request` e dois casos sintéticos que distinguem o prefixo antigo do novo. Os casos foram escritos, mas o self-test não foi executado.
- **Contrato de identificação de subprocessos MCP:** o código já define `IMPERIO_PRO=1`, mas o teste e `docs/tools/shell.md` ainda afirmavam `GEMINI_CLI=1`. Alinhei teste e documentação ao contrato ativo. A releitura confirma os textos; o teste não foi executado.
- **Manifesto de extensões:** o nome canônico agora é `imperio-extension.json`, usado pelo caminho de configuração e documentado nos guias de criação/referência/lançamento. CLI e servidor A2A leem primeiro o nome novo e usam `gemini-extension.json` apenas como fallback para extensões antigas. O arquivo de metadados de instalação também usa `.imperio-pro-extension-install.json`, com leitura do nome antigo como fallback. Os leitores foram inspecionados estaticamente; nenhum teste foi executado.
- **Namespace de telemetria do produto:** eventos e métricas próprios `gemini_cli.*` foram alinhados para `imperio_pro.*`; o exportador e o exemplo de Google Cloud agora usam `custom.googleapis.com/imperio_pro` e o log `imperio_pro`. O teste de rig e a documentação foram alinhados, e o scanner passou a sinalizar o namespace antigo. Isso altera nomes de métricas/eventos publicados: dashboards e alertas externos que dependem de `gemini_cli.*` precisam ser migrados para `imperio_pro.*`. Não houve execução de testes nem envio de telemetria.
- **Arquivo de instruções do projeto:** `IMPERIO.md` agora é o nome canônico usado pelo `/init` interativo, ACP e A2A; o carregador continua descobrindo `GEMINI.md` legado. O prompt interno e os guias de contexto/memória foram alinhados ao nome novo, e a configuração padrão inclui o arquivo legado para não perder instruções existentes. Nenhum teste foi executado. **A pasta de configuração ainda usa `.gemini` no runtime**; trocar esse diretório exige uma migração de estado separada (settings, extensões, credenciais e histórico) e ainda não foi feita.
- `scripts/deep-migration-scan.mjs`: acrescentei regras `WARN` e casos sintéticos para `GEMINI.md`, `gemini-extension.json` e `gemini_cli.*`, além do prefixo antigo de dump. Isso torna os resíduos visíveis no relatório sem tratar compatibilidade documentada como falha automática. Os casos foram adicionados, mas o self-test continua sem execução.
- `sea/sea-launch.cjs` e `sea/sea-launch.test.js`: o diretório temporário do runtime Windows foi migrado de `%LOCALAPPDATA%\\Google\\GeminiCLI` para `%LOCALAPPDATA%\\ImperioPro`, com as expectativas correspondentes atualizadas. O diretório temporário não é o diretório persistente de configurações; a compatibilidade com o diretório legado de configurações `GeminiCli` foi mantida.
- As alterações foram gravadas e conferidas por releitura dos arquivos no GitHub. Isso confirma o conteúdo documental, não o comportamento real do endpoint OAuth/Code Assist. A elegibilidade desse fluxo para contas específicas ainda precisa de confirmação; nenhum código de autenticação foi alterado.

### Próxima sequência (sem suíte global)

1. Confirmar com o provedor a elegibilidade real do fluxo OAuth/Code Assist do Imperio Pro; as instruções documentais já foram alinhadas à mudança anunciada para contas consumidoras.
2. Pesquisar consumidores dos aliases SDK e dos prefixos persistidos `gemini_cli_*.json` antes de renomeá-los; o prefixo do dump de depuração já foi alinhado, e o nome do script de replay foi mantido por indicar a API usada.
3. Separar correções de identidade próprias do produto de referências necessárias para compatibilidade, autenticação e provedores.
4. Só depois da revisão estática e do diff, decidir quando executar verificações direcionadas; a suíte global continua fora do escopo desta etapa.

## 10. Revisão estrutural do diretório de estado e contratos de telemetria (27/10/2026)

A leitura direta dos consumidores confirmou que trocar apenas a constante do diretório seria inseguro: o caminho é compartilhado por estado global e armazenamento por projeto. A migração precisa abranger os dois contextos e manter leitura compatível dos dados existentes.

- `packages/core/src/utils/paths.ts` define `.gemini` como valor de `IMPERIO_PRO_DIR` e exporta `GEMINI_DIR` como alias depreciado. Esse valor é usado também para diretórios ocultos dentro do workspace, não só para a pasta global do usuário.
- `packages/core/src/config/storage.ts` constrói configurações globais, runtime, histórico e estado de instalação a partir dessa constante. Parte dos consumidores acessa `Storage.getGlobalImperioProDir()`; outros juntam `homedir()` e `IMPERIO_PRO_DIR` diretamente. Portanto, mudar a constante isoladamente deixaria consumidores com caminhos diferentes.
- Há consumidores diretos adicionais, incluindo `packages/core/src/services/fileKeychain.ts` (arquivo `gemini-credentials.json`), `packages/core/src/voice/whisperModelManager.ts` e scripts de telemetria/sandbox. O estado de autenticação e os arquivos de credenciais não devem ser movidos nem renomeados sem uma migração de leitura/gravação e permissões.
- `packages/core/src/config/storageMigration.ts` atualmente migra diretórios de projeto por hash para slug; não é uma migração da pasta global `.gemini` para um novo diretório. Reutilizá-la sem extensão seria incorreto.
- Os campos `gemini_cli_key` e os IDs `GEMINI_CLI_*` no Clearcut são nomes de protocolo/telemetria enviados externamente, não meras strings de interface. Não foram renomeados: é preciso confirmar o contrato do consumidor de telemetria e a compatibilidade do backend antes de mudar chaves numéricas/serializadas.
- O comentário de sandbox em `storage.ts` também descreve o caminho montado pelo container como `/home/node/.gemini`; a imagem/launcher e as permissões precisam acompanhar qualquer alteração de diretório.

### Sequência de implementação segura (ainda pendente)

1. Centralizar a resolução dos caminhos globais e de workspace, separando explicitamente diretório canônico Imperio Pro e caminho legado `.gemini`.
2. Implementar migração não destrutiva: copiar apenas arquivos ausentes, nunca sobrescrever configurações canônicas existentes, preservar permissões de credenciais e manter o legado intacto até a migração ser confirmada.
3. Aplicar a mesma resolução a todos os consumidores diretos de `IMPERIO_PRO_DIR`, incluindo keychain, modelos de voz, extensões, histórico, instalação, telemetria e sandbox/container.
4. Garantir que configurações de projeto e arquivos existentes em `.gemini` continuem legíveis durante a transição; revisar scripts, exemplos e políticas que embutem o caminho em regexes.
5. Só depois da inspeção de diff, planejar testes focados da migração de caminho/credenciais. Nenhuma suíte, teste, build, scanner ou workflow foi executado nesta etapa.

**Estado:** o diretório `.gemini` ainda não foi renomeado nem migrado. Esta seção documenta os consumidores confirmados e evita uma troca parcial que poderia ocultar configurações, histórico ou credenciais.

## 11. Correções adicionais de contexto de extensões e documentação de comandos

- `docs/reference/commands.md`: `/init` e `/memory` agora descrevem `IMPERIO.md` como nome canônico; a documentação registra que arquivos `GEMINI.md` existentes continuam legíveis. Também foi corrigido o nome da variável de ambiente de subprocesso para `IMPERIO_PRO=1`.
- `docs/extensions/reference.md`: o exemplo usa `contextFileName: IMPERIO.md`, descreve o fallback para `GEMINI.md` e deixa explícito que a pasta de runtime `<home>/.gemini/extensions` ainda permanece durante a migração estrutural. O arquivo de manifesto novo continua sendo `imperio-extension.json`, com leitura de compatibilidade de `gemini-extension.json`.
- `packages/cli/src/config/extension-manager.ts` e `packages/a2a-server/src/config/extension.ts`: quando a extensão não define `contextFileName`, a seleção de contexto agora tenta primeiro `IMPERIO.md` e depois `GEMINI.md`. Isso corrige um caminho de runtime que ainda escolhia apenas o nome antigo mesmo depois da migração do nome padrão.
- Essas mudanças foram verificadas por releitura dos arquivos no branch e comparação remota. Nenhum teste, build, scanner, workflow ou suíte global foi executado; portanto, a correção está aplicada e lida de volta, mas não foi validada funcionalmente.

## 12. Migração do arquivo de credenciais do keychain (27/10/2026)

- `packages/core/src/services/fileKeychain.ts` agora grava o arquivo criptografado em `imperio-pro-credentials.json`. Se o arquivo canônico não existir, lê `gemini-credentials.json` como fallback; a próxima gravação salva o arquivo canônico com permissão `0600` e remove a cópia antiga após a gravação bem-sucedida.
- A derivação da chave de criptografia e o formato AES-GCM não foram alterados, evitando invalidar credenciais já armazenadas. A migração de nome ocorre no primeiro caminho de gravação após a leitura do legado; a simples leitura não altera os arquivos.
- `packages/cli/src/utils/sandboxUtils.ts`, os seis perfis Seatbelt versionados e os perfis embutidos agora tratam o nome novo e o antigo como sensíveis, mantendo ambos bloqueados para leitura no sandbox.
- `packages/core/src/services/gcmTruncationReproduction.test.ts`, `packages/cli/src/utils/sandboxUtils.test.ts` e `packages/cli/src/utils/sandbox-macos-profiles.test.ts` foram alinhados ao nome canônico e cobrem compatibilidade/proteção de ambos os nomes. Os testes foram editados, mas não executados conforme a restrição de não consumir créditos de validação nesta fase.
- Esta etapa migra o nome do arquivo de credenciais, não o diretório global: `IMPERIO_PRO_DIR` ainda resolve para `.gemini`. A migração do diretório e dos consumidores diretos continua pendente e exige trabalho coordenado separado.

## 13. Alinhamento dos pontos de entrada de memória e avaliações

- `packages/cli/src/ui/components/Tips.tsx` ainda sugeria criar `GEMINI.md` na interface inicial; agora sugere `IMPERIO.md`, alinhado ao nome gerado pelos comandos `/init`.
- `docs/index.md` agora usa `IMPERIO.md` no título/link da documentação de contexto.
- `evals/memory_persistence.eval.ts` e `evals/auto_memory_contract.eval.ts` continham referências ativas a `GEMINI.md` nos cenários, descrições e verificações de arquivo. As referências de nome de arquivo foram alinhadas para `IMPERIO.md` para que futuras avaliações verifiquem o contrato canônico, em vez de continuar ensinando o nome antigo.
- A compatibilidade de leitura de `GEMINI.md` continua explicitamente documentada no guia de contexto e na lógica de carregamento; as mudanças acima não removem esse fallback. Nenhuma avaliação foi executada.

## 14. API de caminho de workspace com nome canônico

- `packages/core/src/config/storage.ts` agora expõe `Storage.getImperioProDir()` como método canônico para o diretório oculto do workspace. `getGeminiDir()` permanece como alias depreciado para não quebrar consumidores externos durante a transição.
- O próprio `getWorkspacePoliciesDir()` já usa o método canônico, reduzindo o uso interno do nome antigo sem alterar ainda o caminho físico. Isso prepara uma migração controlada; não equivale à troca de `.gemini` para `.imperio-pro`.
- O nome físico do diretório continua pendente até que a migração de configuração global, diretórios de workspace, settings, credenciais, extensões, sandbox e scripts seja coordenada.

## 15. Migração do diretório de estado global e de workspace (27/10/2026)

- O diretório canônico agora é `.imperio-pro`; `.gemini` foi separado como diretório legado explícito. O alias de código `GEMINI_DIR` aponta para o nome canônico e permanece depreciado.
- A primeira resolução do diretório home copia recursivamente arquivos regulares e subdiretórios de `~/.gemini` para `~/.imperio-pro`, sem sobrescrever arquivos que já existam no destino e sem seguir links simbólicos. Os arquivos copiados preservam as permissões de origem. A pasta antiga não é apagada, para permitir recuperação e compatibilidade. O mesmo mecanismo migra `~/.cache/.gemini` para `~/.cache/.imperio-pro`, usado pelo runtime com macOS Seatbelt.
- A inicialização de `Storage` também aplica a mesma migração não destrutiva ao diretório de workspace, antes de usar o diretório canônico local. O bootstrap leve do CLI lê `settings.json` pelo caminho canônico, sem depender do caminho antigo.
- Os perfis de sandbox, a verificação de caminhos sensíveis e o verificador de segurança de caminhos protegem tanto `.imperio-pro` quanto `.gemini`. O Dockerfile cria ambos os diretórios no contêiner. A política de sandbox e a fronteira de filesystem ACP reconhecem os dois diretórios. Scripts de telemetria/sandbox e fixtures de avaliação também passaram a usar o resolvedor de home e o caminho canônico.
- Foi acrescentado um teste focal para a cópia não destrutiva e atualizado o teste de proteção do sandbox para o caminho canônico. **Esses testes não foram executados**, conforme a restrição de créditos. Nenhum build, scanner, workflow ou CI foi iniciado.
- **Limites ainda a revisar antes de declarar a migração encerrada:** consumidores que constroem caminhos com literais `.gemini` fora de `Storage`, diretórios de projeto acessados antes de instanciar `Storage`, diretórios de cache do sandbox/macOS, fixtures e documentação histórica. Também falta conferir estaticamente os diff completos depois desta alteração. A migração de diretório é best-effort e preserva a origem; não remove a pasta antiga nem prova a integridade funcional de cada integração.

## 16. Remoção dos aliases de ambiente próprios do CLI (27/10/2026)

- `getImperioProEnv()` agora lê somente o nome canônico informado; removi o mapa de fallback `GEMINI_CLI_*`/`GEMINI_*` para opções internas do produto.
- Os testes unitários foram atualizados para garantir que `GEMINI_CLI_NO_RELAUNCH` não ativa a opção canônica. O teste foi escrito e relido, mas **não executado**.
- Isso não renomeia nem remove variáveis reais do provedor, como `GEMINI_API_KEY`, nem os contratos de API Google/Gemini usados pelas integrações. Essas referências continuam classificadas como integração externa, não identidade do produto.

## 17. Migração do diretório de agente versionado no repositório (27/10/2026)

- A inspeção inicial identificou 47 arquivos sob `.gemini/`. Nesta etapa, os **12 comandos de projeto** e as **33 skills/arquivos auxiliares** foram copiados para `.imperio-pro/commands/` e `.imperio-pro/skills/`; cada origem foi removida somente depois de confirmar que o destino existia com o mesmo conteúdo. O `.gemini/settings.json` duplicado foi removido após confirmar que era idêntico a `.imperio-pro/settings.json`.
- A configuração `.gemini/config.yaml` foi mantida no caminho original porque aponta para o bot externo Gemini Code Assist no GitHub Marketplace. Uma cópia indevida em `.imperio-pro/config.yaml` foi removida para não apresentar configuração de terceiro como configuração nativa do produto.
- Os comandos migrados que importavam `.gemini/commands/strict-development-rules.md` agora apontam para `.imperio-pro/commands/strict-development-rules.md`; referências dos comandos de revisão ao arquivo de contexto também foram alinhadas a `IMPERIO.md`. O exemplo de ambiente de teste foi renomeado para `test-imperio-pro-home`.
- A realocação física dos 45 arquivos foi feita por commits sequenciais na branch ativa. A revisão estática dos arquivos migrados encontrou e corrigiu referências internas restantes para `.gemini/commands`, `.gemini/skills`, `.gemini/tmp` e `GEMINI.md`; os guias de skills/comandos agora apresentam `.imperio-pro` como caminho canônico. Essa inspeção foi feita sobre os 45 arquivos migrados e os documentos tocados, não é prova de que todos os consumidores externos ou todas as referências no repositório estejam atualizados.
- **Estado real desta etapa:** comandos e skills do projeto realocados; `.gemini/config.yaml` permanece intencionalmente como integração externa; cópia de estado global/workspace continua não destrutiva. Nenhum teste/build/scanner/CI foi executado. A migração ainda não pode ser declarada funcionalmente validada.

