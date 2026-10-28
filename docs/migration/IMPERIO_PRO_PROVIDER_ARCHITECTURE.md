# Imperio Pro — arquitetura de provedores de IA

**Status:** decisão arquitetural para orientar a migração  
**Data:** 2026-10-28  
**Branch de trabalho:** `review/imperio-pro-gemini-migration-20261028`

## Decisão

O Império Pro terá identidade de produto independente de qualquer fornecedor. O núcleo não deverá importar SDKs de provedores nem expor tipos de API de terceiros como seus contratos internos.

**Prioridade de runtime:** o endpoint de inferência controlado pelo Império, configurado por `IMPERIO_PRO_ENGINE_URL`. O adaptador atual usa o protocolo HTTP compatível com OpenAI Chat Completions como formato de transporte; isso não significa chamar a infraestrutura da OpenAI. A URL aponta para o serviço de inferência escolhido pelo operador. A configuração do modelo é explícita via `IMPERIO_PRO_ENGINE_MODEL`; não se deve enviar silenciosamente um nome `gemini-*` ao motor próprio.

A compatibilidade OpenAI permanece como caminho de migração explícito, não como seleção prioritária. Google/Gemini não deve ser selecionado implicitamente por variáveis antigas.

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
3. Implementar o adaptador de protocolo HTTP compatível com Chat Completions para o endpoint do motor do Império, com conversões explícitas para mensagens, ferramentas, conteúdo multimodal e streaming.
4. Migrar o núcleo e os consumidores para os contratos internos, por grupos pequenos de arquivos.
5. Migrar autenticação, seleção de modelo, configuração, documentação, exemplos e instalação para variáveis `IMPERIO_PRO_*` e configuração do motor próprio.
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

O caminho de seleção para `IMPERIO_PRO_ENGINE_URL` foi adicionado ao gerador de conteúdo e tem prioridade sobre provedores de compatibilidade. Ele exige `IMPERIO_PRO_ENGINE_MODEL` (ou um modelo não-Gemini já configurado) e aceita `IMPERIO_PRO_ENGINE_API_KEY` opcional. O transporte pressupõe que o endpoint do motor implemente `/chat/completions` e, para embeddings, `/embeddings`; essa compatibilidade precisa existir no serviço de destino. O restante do runtime ainda contém consumidores e dependências Google/Gemini, portanto a migração global não está concluída.

## Critério de conclusão

A migração só poderá ser considerada concluída após revisão estática que confirme: nenhum SDK ou caminho de autenticação Google/Gemini ativo; nenhum contrato interno dependente de tipos do fornecedor antigo; configuração e documentação coerentes; fluxos de ferramentas, streaming e conteúdo multimodal preservados; e pendências de validação claramente registradas.


## Configuração do motor próprio

```bash
IMPERIO_PRO_ENGINE_URL=http://127.0.0.1:8090/v1
IMPERIO_PRO_ENGINE_MODEL=<id-do-modelo-disponibilizado-pelo-motor>
# Opcional, somente se o serviço exigir autenticação:
IMPERIO_PRO_ENGINE_API_KEY=<credencial-do-servico>
# Opcional; habilite somente se o motor realmente expuser /embeddings:
IMPERIO_PRO_ENGINE_EMBEDDINGS=true
IMPERIO_PRO_ENGINE_EMBEDDING_MODEL=<id-do-modelo-de-embeddings-do-motor>
```

A URL e o identificador do modelo dependem do serviço de inferência realmente implantado. Não há endpoint padrão inventado pelo cliente; o operador deve apontar para o motor existente. O cliente envia requisições compatíveis com Chat Completions, suporta streaming e chamadas de ferramentas conforme as capacidades do endpoint, e não envia cabeçalho `Authorization` quando a chave opcional está ausente. Embeddings ficam desabilitados por padrão no adaptador do motor; defina `IMPERIO_PRO_ENGINE_EMBEDDINGS=true` somente se o endpoint implementar `/embeddings`.
