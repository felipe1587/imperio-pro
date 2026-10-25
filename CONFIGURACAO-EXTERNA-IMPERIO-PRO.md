# Configuração externa do Imperio Pro

Este guia registra o que já foi preparado no repositório e o que ainda depende
de acesso às contas GitHub e Google Cloud. Os valores dos tokens devem ser
cadastrados diretamente nos serviços; não os coloque neste arquivo nem em
commits.

## GitHub Actions: publicação npm

Os workflows de release usam `https://registry.npmjs.org/` como destino padrão.
As variáveis `NPM_REGISTRY_URL` e `NPM_REGISTRY_PUBLISH_URL` podem sobrescrever
esse destino. Se forem definidas, ambas devem apontar para o registry
pretendido. O escopo e os nomes padrão dos três pacotes são definidos nos
próprios workflows.

Cadastre estes **Actions secrets** no repositório `imperio-pro/imperio-pro`:

| Secret                 | Pacote publicado                      |
| ---------------------- | ------------------------------------- |
| `NPM_TOKEN_CORE`       | `@imperio-pro/imperio-pro-core`       |
| `NPM_TOKEN_CLI`        | `@imperio-pro/imperio-pro`            |
| `NPM_TOKEN_A2A_SERVER` | `@imperio-pro/imperio-pro-a2a-server` |

Cada token npm precisa ter permissão de publicação no pacote correspondente. Os
workflows interrompem a publicação se o token exigido estiver vazio. Para
publicações no GitHub Packages, o fluxo usa `GITHUB_TOKEN`.

## Google Cloud: Cloud Build

Os arquivos `.gcp/development-worker.yml` e `.gcp/release-docker.yml` apontam
para um builder próprio no projeto selecionado pelo Cloud Build:

`us-west1-docker.pkg.dev/$PROJECT_ID/imperio-pro/imperio-pro-code-builder:node20-docker26.1.3`

Antes de executar esses builds:

1. Selecione o projeto Google Cloud dono dos builds.
2. Crie nesse projeto um repositório Docker do Artifact Registry chamado
   `imperio-pro`, na região `us-west1`.
3. Conceda à conta de serviço usada pelo Cloud Build acesso de leitura e escrita
   a esse repositório.
4. Quando houver autorização para executar o bootstrap, rode na raiz do
   repositório:

   ```sh
   gcloud builds submit --config=.gcp/bootstrap-builder.yml .
   ```

O bootstrap constrói e publica a imagem do builder definida em
`.gcp/Dockerfile.imperio-pro-code-builder`. Ele ainda não foi executado. Sem o
Artifact Registry e essa imagem inicial, os builds de desenvolvimento e release
não conseguem iniciar.

## Estado verificado neste workspace

- O código dos workflows foi configurado para npmjs por padrão, com autenticação
  separada para npmjs e GitHub Packages.
- Os Cloud Build passaram a apontar para o builder Imperio Pro no projeto ativo,
  e o arquivo de bootstrap foi criado.
- A varredura local não encontrou referências aos endpoints e à imagem
  compartilhados antigos. O auditor local marcou 30 verificações como aprovadas
  e não registrou falhas ou avisos.
- O auditor não consegue consultar secrets, variáveis, Artifact Registry ou
  permissões guardadas nas contas externas.
- Nesta sessão, o GitHub autenticado não conseguiu resolver
  `imperio-pro/imperio-pro`, e o `gcloud` não tinha autenticação ativa. Por
  isso, a configuração das contas e a execução do bootstrap permanecem
  pendentes.

## Verificações após a configuração

Com acesso ao repositório e ao projeto certos, confira no GitHub os três secrets
da tabela e as variáveis de registry, se usadas. No Google Cloud, confirme o
projeto selecionado, o repositório `us-west1/imperio-pro`, a conta de serviço e
a existência da imagem do builder. Depois disso, rode os scripts locais de
auditoria:

```sh
node scripts/audit-imperio-migration.mjs
node scripts/scan-provider-references.mjs
```
