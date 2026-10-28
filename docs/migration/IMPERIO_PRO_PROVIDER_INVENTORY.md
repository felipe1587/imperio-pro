# Inventário técnico — desacoplamento do provedor

**Branch:** `review/imperio-pro-gemini-migration-20261028`  
**Status:** inspeção estática dos arquivos da branch; nenhuma execução de testes/build/lint.

## Achado principal

A interface chamada `ContentGenerator` ainda não é independente do provedor: seus métodos recebem e retornam tipos diretamente importados de `@google/genai`. Por isso, criar apenas um adaptador OpenAI ao lado da implementação atual não basta. O contrato interno precisa ser migrado primeiro, com conversores explícitos nas bordas.

## Arquivos e acoplamentos observados

| Área | Arquivo | Acoplamento identificado | Trabalho necessário |
|---|---|---|---|
| Contrato e fábrica de geração | `packages/core/src/core/contentGenerator.ts` | `GoogleGenAI`, `GenerateContentParameters`, `GenerateContentResponse`, tipos de token/embedding e enum `AuthType` com login Google, Gemini API e Vertex | Separar contrato interno da fábrica de SDK; introduzir configuração por provedor e autenticação OpenAI |
| Conversa, histórico e streaming | `packages/core/src/core/geminiChat.ts` | Tipos `Content`, `Part`, `Tool`, `FunctionCall`, `FinishReason` e regras de alternância específicas do protocolo Gemini | Criar representação canônica de mensagens/eventos/ferramentas e adaptar validação de histórico |
| Orquestração do agente | `packages/core/src/core/client.ts` | Classe `GeminiClient`, histórico de `Content`, ferramentas em formato Gemini e eventos `GeminiEventType` | Migrar gradualmente para nomes e tipos neutros sem alterar os fluxos de sessão |
| Configuração do pacote | `packages/core/package.json` | Dependências `@google/genai`, `google-auth-library` e exportadores Google Cloud | Remover somente após migração dos imports ativos; manter/exportar telemetria apenas se continuar necessária e configurada |
| Cliente local LiteRT-LM | `packages/core/src/core/localLiteRtLmClient.ts` | Usa `GoogleGenAI` como cliente de protocolo para endpoint local LiteRT-LM | Verificar compatibilidade do endpoint e substituir o transporte; não confundir uso do SDK com identidade de produto |
| Conversão Code Assist | `packages/core/src/code_assist/converter.ts` e `codeAssist.ts` | Conversão e autenticação específicas do serviço Google Code Assist | Remover junto do caminho OAuth/Code Assist, incluindo consumidores e testes |
| Seleção de modelos | `packages/core/src/config/models.ts` | Nomes, capacidades, limites e regras de acesso a modelos Gemini | Definir catálogo de modelos OpenAI e capacidades explicitamente; evitar reaproveitar limites incorretos |
| Persistência e utilitários de sessão | `packages/core/src/core/agentChatHistory.ts`, `packages/core/src/utils/sessionUtils.ts` e utilitários de conteúdo | Estruturas de histórico e partes do protocolo Gemini usadas fora do cliente HTTP | Migrar para representação interna versionável e conversores de leitura para sessões existentes |
| Telemetria | `packages/core/src/telemetry/` e dependências Google Cloud | Exportadores e identificadores Google/Gemini podem ser telemetria de infraestrutura, não só chamadas de modelo | Separar telemetria genérica de exportação específica; preservar opt-in, privacidade e destinos configuráveis |

## Riscos que impedem uma substituição mecânica

1. **Ferramentas:** o formato Gemini `functionCall/functionResponse` não é igual ao formato de tool calls/responses da OpenAI. IDs, chamadas paralelas, erros e ordem no histórico precisam ser preservados.
2. **Streaming:** eventos parciais, conclusão, recusa, chamadas de ferramentas e interrupção devem ser normalizados; não se deve mapear apenas o texto delta.
3. **Multimodalidade:** imagens, arquivos, dados inline e conteúdo binário exigem conversão e limites específicos.
4. **Contagem de tokens e embeddings:** a API OpenAI não deve ser presumida como equivalente aos métodos atuais. Definir capacidades opcionais ou estratégia local de estimativa.
5. **Histórico gravado:** sessões antigas podem conter partes Gemini. O leitor de sessões precisa continuar entendendo o formato persistido ou realizar migração versionada.
6. **Autenticação:** OAuth Google, ADC, Vertex, Code Assist e variáveis GEMINI/GOOGLE precisam sair dos caminhos ativos, não apenas da enumeração.
7. **Dependências indiretas:** o SDK Google é usado por outros caminhos além da fábrica principal, incluindo o cliente local LiteRT-LM e utilitários de conversão.
8. **Licenças:** os avisos de copyright e licenças de código derivado devem continuar corretos; remover nomes não autoriza reatribuir autoria.

## Sequência de mudanças recomendada

1. [x] Adicionar tipos canônicos próprios em módulo isolado e definir capacidades explícitas (`providerTypes.ts`).
2. [x] Implementar adaptador OpenAI para Chat Completions, streaming SSE, imagens, tool calls e embeddings; contagem de tokens de chat usa estimativa.
3. [x] Criar uma ponte `OpenAIContentGenerator` para integrar o adaptador ao contrato de compatibilidade usado pelo runtime atual.
4. [x] Ligar `AuthType.OPENAI`, `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_BASE_URL` e a fábrica `createContentGenerator` ao adaptador.
5. [x] Trocar a opção de autenticação embutida da CLI e ACP para OpenAI; migrar a seleção salva antiga para OpenAI no início da CLI.
6. [x] Documentar configuração e capacidades/limitações atuais do adaptador.
7. [ ] Migrar `GeminiChat`, `GeminiClient`, histórico persistido, roteamento, recuperação de erro e telemetria para contratos neutros.
8. [ ] Remover SDK, autenticação, modelos e integrações Google/Gemini sem consumidores, atualizar manifestos e lockfile.
9. [ ] Revisar diff e varredura estática; só depois da autorização para validação, executar testes/build/lint.

## Limite desta etapa

O caminho de autenticação e geração OpenAI já está ligado à fábrica `ContentGenerator`, com ponte de compatibilidade para as estruturas de resposta que o runtime atual espera. A CLI e ACP expõem OpenAI como única opção embutida e a CLI migra seleções antigas para OpenAI. Embeddings usam `text-embedding-3-small` por padrão; contagem de tokens de chat é estimada; upload de arquivos ainda não foi implementado.

A migração **continua incompleta**: `GeminiChat`, `GeminiClient`, tipos de protocolo, catálogo de modelos, histórico de sessões e integrações auxiliares ainda têm dependências Gemini/Google. Não foram executados testes, build ou lint, conforme a restrição desta etapa; portanto, não há validação de execução.
