# Auditoria documental: princípios de engenharia aplicados ao Video Engine existente

Este documento complementa `python-reference-map.md`. É uma análise do código
existente, não uma autorização para introduzir Python, ferramentas, provedores,
SDKs ou dependências.

## Inventário confirmado no código atual

| Área                           | Implementação existente                                                                                                   | Local principal                                  |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Contrato de projeto e cenas    | `FilmProject`, `Scene`, `Character`, `CinemaSettings`, formatos e perfis de qualidade.                                    | `src/types.ts`                                   |
| Validação narrativa/estrutural | Identificadores duplicados, duração, referências de personagem, diálogo, texto proibido, cenas repetidas e duração total. | `src/validate.ts`                                |
| Fila e ciclo de vida           | Estados queued/running/done/failed/cancelled/interrupted, concorrência limitada, AbortController e persistência.          | `src/jobs.ts`                                    |
| Recuperação                    | Jobs que estavam queued/running são marcados interrupted na recuperação.                                                  | `src/jobs.ts`                                    |
| Checkpoint de render           | Reutilização por chave da cena/projeto e gravação serializada do checkpoint.                                              | `src/ffmpeg.ts`                                  |
| Integridade de referências     | SHA-256 de arquivos e referências de personagens/modelos.                                                                 | `src/models.ts`, biblioteca e geração            |
| Continuidade                   | Biblioteca de personagens, referências, figurinos, vozes e estado de continuidade.                                        | biblioteca do Video Engine                       |
| Recursos                       | Amostragem de CPU, memória do processo e GPU.                                                                             | `src/jobs.ts`                                    |
| Render e áudio                 | Câmera virtual, cor, transições, mixagem, trilha, diálogo e exportação.                                                   | `src/cinema.ts`, `src/ffmpeg.ts`, `src/score.ts` |
| Prévia e conferência           | Render de prévia, extração de quadros, detecção de duplicidade e análise de sincronismo.                                  | `src/ffmpeg.ts`                                  |

## Oportunidades identificadas — sem implementar nesta etapa

As observações abaixo são pontos de revisão sugeridos pela leitura do código.
Não significam que o sistema esteja quebrado; precisam de decisão de produto e
testes antes de qualquer alteração.

### 1. Fila, cancelamento e retomada

**Já existe:** estados persistidos, cancelamento por AbortController e marcação
de jobs interrompidos.

**Pontos para especificar melhor:**

- Definir se um job cancelado enquanto aguarda vaga de concorrência deve sair
  imediatamente da fila.
- Definir política explícita de retomada: automático, manual ou por aprovação.
- Tornar a transição de estados verificável e impedir combinações inválidas.
- Definir o comportamento se a persistência do estado falhar durante início ou
  finalização de um job.
- Preservar o histórico de tentativas em vez de substituir silenciosamente um
  registro com o mesmo ID.

**Princípio de referência:** concorrência limitada, cancelamento de trabalho
pendente, timeout de espera e tratamento explícito de exceções. A documentação
de `concurrent.futures` distingue tarefas pendentes das que já estão em
execução; essa distinção deve orientar a especificação da fila própria.

### 2. Checkpoint e integridade

**Já existe:** chave de checkpoint por cena e projeto; arquivo de checkpoint
persistido.

**Pontos para especificar melhor:**

- Um arquivo existente não deve ser considerado reutilizável apenas por existir:
  registrar e conferir tamanho, hash e metadados de saída.
- Associar checkpoint à versão do contrato, às configurações relevantes e às
  referências visuais/sonoras utilizadas.
- Definir invalidação quando personagem, figurino, áudio, visual, câmera, cor,
  formato ou duração mudarem.
- Tornar a gravação do checkpoint resistente a interrupções, sem deixar JSON
  parcial como estado válido.

**Princípio de referência:** hash para integridade e arquivos temporários com
ciclo de vida controlado. A documentação de `hashlib` e `tempfile` descreve
esses fundamentos; a aplicação deve reutilizar os mecanismos internos já
existentes.

### 3. Contratos de projeto e cena

**Já existe:** tipos explícitos para projeto, cena, personagem, diálogo, visual,
regras e configurações cinematográficas.

**Pontos para especificar melhor:**

- Definir compatibilidade e migração entre versões do JSON do projeto.
- Distinguir campos obrigatórios, opcionais, valores padrão e campos derivados.
- Validar números finitos, enumerações, caminhos e referências antes de iniciar
  tarefas.
- Evitar armazenar a mesma decisão em campos diferentes.
- Documentar quais campos afetam a chave de cache/checkpoint.

**Princípio de referência:** estruturas de dados explícitas, validação de
entrada e contratos com tipos claros. A referência a dataclasses é conceitual;
não significa portar o recurso Python.

### 4. Qualidade cinematográfica e continuidade

**Já existe:** identidade de personagens, referências visuais, figurino, local,
ação, câmera, cor, transições, diálogo, áudio e prevenção de cenas duplicadas.

**Pontos para especificar melhor:**

- Definir continuidade temporal e espacial entre cenas adjacentes.
- Rastrear estado de objetos e figurino quando a narrativa exigir.
- Verificar coerência entre personagem presente, diálogo atribuído e referência
  visual.
- Definir critérios objetivos para plano, composição, movimento, iluminação e
  foco.
- Separar validação estrutural (máquina) de aprovação estética (responsável pela
  produção).

**Princípio de referência:** contratos claros, validação em camadas,
rastreabilidade e testes isolados. A documentação Python é apenas referência de
engenharia; os critérios cinematográficos são domínio próprio do Império.

### 5. Eventos e diagnóstico

**Já existe:** estados de job, detalhes de erro e amostragem de recursos.

**Pontos para especificar melhor:**

- Padronizar campos de evento: projeto, cena, job, tentativa, etapa, horário,
  duração e resultado.
- Usar identificadores correlacionáveis entre geração, render, prévia e
  exportação.
- Separar erro recuperável, falha definitiva, cancelamento e interrupção.
- Não registrar segredos, conteúdo privado desnecessário ou dados sensíveis.
- Garantir que a falha ao registrar um evento não transforme um job concluído em
  falso sucesso ou falso fracasso.

**Princípio de referência:** logging hierárquico e contextual, com níveis e
eventos consistentes. A documentação oficial de logging descreve a separação
entre logger, handler, filtro e formatador; o Império deve manter sua própria
implementação.

### 6. Estratégia de testes

**Já existe:** testes do pacote cobrindo perfis, adaptadores, render, voz, score
e comportamento do motor.

**Matriz de cenários a manter documentada:**

- Fila vazia, fila cheia, concorrência máxima e concorrência inválida.
- Cancelamento antes de iniciar, durante execução e enquanto aguarda vaga.
- Interrupção e recuperação de jobs.
- Checkpoint válido, ausente, obsoleto, corrompido e incompatível.
- Referência de personagem ausente ou alterada.
- Projeto com campos inválidos e versões antigas.
- Render concluído, parcial, interrompido e retomado.
- Áudio ausente, duração divergente e sincronismo fora da tolerância.
- Cenas duplicadas, quadros repetidos e continuidade inconsistente.

**Princípio de referência:** testes independentes, setup/cleanup por teste e
isolamento de fixtures. A documentação de `unittest` alerta que fixtures
compartilhadas podem prejudicar isolamento e paralelização. O framework efetivo
continua sendo o já usado pelo repositório.

## Ordem recomendada para futuras decisões

1. Especificar estados e cancelamento da fila.
2. Especificar integridade e invalidação de checkpoint.
3. Fechar compatibilidade/versionamento dos contratos.
4. Definir critérios de continuidade narrativa e visual.
5. Padronizar eventos e diagnóstico.
6. Completar a matriz de testes de falha e recuperação.

Nenhuma dessas etapas deve criar um segundo motor, fila, registro de modelos,
biblioteca de personagens ou contrato de projeto.

## Fontes oficiais de referência

- [concurrent.futures — tarefas, cancelamento, timeout e encerramento](https://docs.python.org/3/library/concurrent.futures.html)
- [tempfile — ciclo de vida e limpeza de arquivos temporários](https://docs.python.org/3/library/tempfile.html)
- [hashlib — funções de hash e integridade](https://docs.python.org/3/library/hashlib.html)
- [logging — eventos, hierarquia e níveis](https://docs.python.org/3/library/logging.html)
- [Logging Cookbook — contexto dos eventos](https://docs.python.org/3/howto/logging-cookbook.html)
- [unittest — isolamento e fixtures](https://docs.python.org/3/library/unittest.html)

**Status:** análise documental baseada nos módulos listados. Não altera código,
dependências, provedores, ferramentas instaladas ou comportamento de produção.
Os pontos de atenção precisam ser confirmados por testes antes de qualquer
futura implementação.
