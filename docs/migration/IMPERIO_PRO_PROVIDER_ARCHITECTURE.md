# Imperio Pro — arquitetura de provedores de IA

**Status:** decisão arquitetural para orientar a migração  
**Data:** 2026-10-28  
**Branch de trabalho:** `review/imperio-pro-gemini-migration-20261028`

## Decisão

O Império Pro terá identidade de produto independente de qualquer fornecedor. O núcleo não deverá importar SDKs de provedores nem expor tipos de API de terceiros como seus contratos internos.

A primeira integração de referência será a **OpenAI API**, isolada atrás de um adaptador. A arquitetura não deve assumir que OpenAI é o único provedor possível: adaptadores futuros poderão implementar o mesmo contrato interno. Não será mantido Google/Gemini como provedor alternativo durante a migração solicitada.

## Por que esta abordagem

- Evita uma segunda troca de arquitetura quando outro provedor for necessário.
- Separa identidade, configuração, autenticação e telemetria do protocolo de geração.
- Permite testar e revisar conversão de mensagens, ferramentas e eventos de streaming por camada.
- Evita uma substituição textual perigosa: o protocolo Gemini tem conceitos e tipos próprios que não equivalem diretamente aos da OpenAI.
- Permite remover dependências Google somente depois de todos os consumidores terem sido migrados, sem deixar o produto parcialmente funcional.

## Contrato interno a estabelecer

O núcleo deverá depender de tipos próprios e estáveis para:

- mensagens e conteúdo multimodal;
- chamadas de ferramentas, resultados e identificadores de chamada;
- requisições de geração e parâmetros de modelo;
- eventos de streaming, conclusão, recusa e erro;
- contagem de tokens, quando o provedor suportar essa operação;
- cancelamento, timeout, retry e classificação de erros;
- capacidades do modelo e metadados do provedor.

O adaptador converte esses contratos para o protocolo externo e normaliza respostas externas de volta para o contrato interno. Tipos como `GenerateContentResponse`, `PartListUnion` e `GenerateContentParameters` não devem vazar para o núcleo após a migração.

## Ordem obrigatória de execução

1. Inventariar todos os usos de SDK, tipos, autenticação, modelos, chamadas de ferramenta, streaming, contagem de tokens, embeddings, telemetria e integrações de IDE.
2. Introduzir contratos internos sem alterar ainda o comportamento observado do agente.
3. Implementar o adaptador OpenAI e conversões explícitas para mensagens, ferramentas, conteúdo multimodal e streaming.
4. Migrar o núcleo e os consumidores para os contratos internos, por grupos pequenos de arquivos.
5. Migrar autenticação, seleção de modelo, configuração, documentação, exemplos e instalação para variáveis `IMPERIO_PRO_*` e credenciais do provedor escolhido.
6. Remover SDKs, autenticação, modelos, telemetria e código de integração Google/Gemini que não tenham mais consumidores.
7. Fazer varredura estática de referências restantes e revisão de diff antes de qualquer validação de execução.

## Regras de segurança da migração

- Não fazer substituição global de nomes de tipos ou campos de protocolo.
- Não declarar a migração completa enquanto existirem caminhos ativos para o SDK antigo.
- Não remover suporte a streaming, chamadas de ferramentas, anexos multimodais, cancelamento, retries, sessões ou recuperação de erros por simplificação.
- Não executar testes, build ou lint nesta etapa de trabalho, conforme a restrição atual; a ausência dessas execuções deve ser registrada como pendência, não como validação.
- Preservar os avisos de copyright e licença exigidos para código derivado. Remover uma marca de produto não autoriza apagar avisos legais de autoria.
- Não publicar pacote nem alterar configurações/segredos externos sem autorização explícita.

## Estado atual conhecido

A migração de identidade de produto já foi iniciada, mas o motor continua fortemente acoplado a `@google/genai`: `contentGenerator.ts`, `geminiChat.ts`, `client.ts` e `models.ts` ainda expõem tipos, nomes e comportamentos específicos do provedor. Portanto, esta decisão é um marco de arquitetura, não uma declaração de migração concluída.

## Critério de conclusão

A migração só poderá ser considerada concluída após revisão estática que confirme: nenhum SDK ou caminho de autenticação Google/Gemini ativo; nenhum contrato interno dependente de tipos do fornecedor antigo; configuração e documentação coerentes; fluxos de ferramentas, streaming e conteúdo multimodal preservados; e pendências de validação claramente registradas.

