# Mapeamento de princípios da documentação Python para o Império Pro

> Este documento é uma pesquisa de referência. Python **não** será incorporado
> ao Império Pro. Não adicionar arquivos `.py`, runtime Python, pacotes Python,
> provedores, SDKs, executáveis externos ou novas dependências por causa deste
> mapeamento. As ideias abaixo devem ser aplicadas somente com os módulos,
> contratos e recursos nativos que o repositório já mantém.

## Objetivo

Extrair princípios de engenharia da biblioteca padrão documentada pelo Python e
traduzi-los para decisões de arquitetura do Império Pro. Não copiar código
Python nem reproduzir APIs Python em outra linguagem. O projeto continua sendo
dono dos seus contratos, dados, processamento, fila, renderização e validação.

## Mapa de referência → aplicação interna

| Referência oficial                 | Princípio técnico aproveitável                                                                   | Aplicação no Império Pro                                                                                                                                                                     |
| ---------------------------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tempfile`                         | Artefatos temporários com nomes exclusivos, ciclo de vida definido e limpeza garantida.          | Usar o mecanismo de staging já existente no próprio motor. Só promover um artefato depois de todas as validações internas; limpar staging em sucesso, erro e cancelamento.                   |
| `subprocess`                       | Processos têm argumentos explícitos, prazo máximo, resultado verificável e tratamento de falhas. | Aplicar aos jobs internos e aos limites entre módulos do próprio projeto. Não introduzir subprocessos, comandos, ferramentas ou executáveis externos como nova arquitetura.                  |
| `hashlib`                          | Hash incremental para identidade e integridade de conteúdo.                                      | Reutilizar o SHA-256 e os registros de integridade já existentes. Padronizar o que é hasheado, quando recalcular e como detectar conteúdo alterado; não criar um segundo registro de hashes. |
| `concurrent.futures`               | Concorrência limitada, resultados rastreáveis, timeout e cancelamento de tarefas pendentes.      | Evoluir a fila/checkpoint já existente, respeitando capacidade de hardware, limite de concorrência, cancelamento e retomada idempotente. Não criar outra fila paralela.                      |
| `logging`                          | Eventos hierárquicos, níveis, contexto e separação entre evento e destino.                       | Padronizar eventos nativos do Império: projeto, cena, job, etapa, duração, estado e erro. Reutilizar a infraestrutura de logs atual; não adicionar serviço de observabilidade.               |
| `unittest`                         | Testes isolados, fixtures previsíveis e verificação de comportamento e falhas.                   | Seguir o padrão de testes já adotado no repositório, cobrindo sucesso, falha, cancelamento, retomada, integridade e concorrência. Não trocar o framework de testes.                          |
| `pathlib`                          | Operações de caminho consistentes e independentes de plataforma.                                 | Reutilizar as abstrações de caminhos já usadas pelo projeto; validar caminhos relativos, absolutos, traversal e diretórios de saída.                                                         |
| `dataclasses` e anotações de tipos | Estruturas de dados explícitas e contratos legíveis.                                             | Fortalecer os tipos/contratos TypeScript existentes, evitando campos duplicados e formatos paralelos para projeto, cena, personagem e job.                                                   |

## Tradução para o fluxo cinematográfico

1. **Projeto:** um contrato canônico define formato, duração, taxa de quadros,
   resolução, áudio e regras globais.
2. **Storyboard:** cada cena tem identidade estável, ordem, duração, intenção
   narrativa, local, personagens, ação e referências.
3. **Continuidade:** biblioteca interna é a fonte única para identidade,
   figurino, objetos, cenário e fatos entre cenas/episódios.
4. **Planejamento:** câmera, enquadramento, luz, cor, composição e transição são
   decisões explícitas da cena, não texto solto espalhado por adaptadores.
5. **Execução:** jobs têm estado, tentativas, prazo, cancelamento, checkpoint e
   chave idempotente.
6. **Artefatos:** saídas são staged, verificadas pelas regras internas e
   promovidas atomicamente; falhas não podem deixar um resultado parcial como se
   estivesse pronto.
7. **Qualidade:** validar metadados e estrutura do arquivo com código próprio do
   projeto; conferir duração, dimensões, taxa de quadros, faixas de áudio,
   sincronismo, quadros ausentes e continuidade. Não introduzir FFprobe, FFmpeg,
   MediaInfo ou outra ferramenta externa como dependência deste plano.
8. **Auditoria:** registrar eventos estruturados e evidências reproduzíveis por
   projeto/cena/job, sem expor segredos ou conteúdo sensível nos logs.

## Regras de arquitetura

- Uma implementação por responsabilidade; ampliar o módulo existente antes de
  propor outro.
- Sem provedor, serviço remoto, API de terceiros, SDK, runtime adicional ou
  biblioteca nova como consequência deste estudo.
- Sem copiar ou portar código da biblioteca Python. Só conceitos e critérios de
  engenharia.
- Não alterar outros softwares, repositórios ou configurações da máquina.
- Não baixar modelos, pesos, mídia ou dependências automaticamente.
- Qualquer futura mudança de código deve permanecer na stack e nos contratos que
  o próprio Império Pro já possui.
- Uma ideia só entra no produto depois de identificar o módulo interno dono, o
  contrato existente, os impactos e os testes necessários.

## Fontes oficiais consultadas

- [Python — tempfile](https://docs.python.org/3/library/tempfile.html)
- [Python — subprocess](https://docs.python.org/3/library/subprocess.html)
- [Python — hashlib](https://docs.python.org/3/library/hashlib.html)
- [Python — concurrent.futures](https://docs.python.org/3/library/concurrent.futures.html)
- [Python — logging](https://docs.python.org/3/library/logging.html)
- [Python — unittest](https://docs.python.org/3/library/unittest.html)
- [Python — pathlib](https://docs.python.org/3/library/pathlib.html)
- [Python — dataclasses](https://docs.python.org/3/library/dataclasses.html)

Este mapa é documentação de arquitetura, não declaração de que todas as
capacidades já estão implementadas. Cada item precisa ser comparado ao código
real antes de ser marcado como concluído.

## Auditoria do código atual (referência `main`)

Esta seção registra evidências da implementação consultada. É um mapa de
responsabilidades e lacunas, não uma autorização para introduzir dependências.

| Área                     | Implementação encontrada                                                                                                              | Oportunidade identificada                                                                                                                                                              |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contrato de filme/cena   | `src/types.ts`: `FilmProject`, `Scene`, `Character`, `CinemaSettings`, presets de formato e qualidade.                                | Consolidar critérios de validação sem criar um segundo formato de projeto.                                                                                                             |
| Validação do storyboard  | `src/validate.ts`: duração, IDs, referências de personagens, diálogo, texto proibido, duplicação e duração total.                     | Verificar limites numéricos finitos, strings vazias após normalização, referências de mídia e consistência de transições.                                                              |
| Fila e recuperação       | `src/jobs.ts`: estados queued/running/done/failed/cancelled/interrupted, AbortController, persistência JSON e amostragem de recursos. | Tornar persistência resistente a gravação interrompida, validar versão/schema do arquivo recuperado, garantir IDs únicos e evitar corrida na espera/cancelamento de jobs enfileirados. |
| Checkpoint de render     | `src/ffmpeg.ts`: chave por cena, gravação serializada do checkpoint e reaproveitamento após interrupção.                              | Ao retomar, verificar também a existência e integridade do artefato, não apenas a chave e a presença do caminho.                                                                       |
| Integridade e duplicação | `src/models.ts`, `src/ffmpeg.ts`: SHA-256 de pesos e mídia, hash médio e assinatura de quadros.                                       | Definir política única para algoritmo, conteúdo coberto, versão do cálculo e invalidação do checkpoint quando o conteúdo muda.                                                         |
| Qualidade de áudio/vídeo | `src/ffmpeg.ts`: extração de quadros, duração, sincronismo A/V e comparação de quadros.                                               | Formalizar relatório único de qualidade por cena e projeto, com limites explícitos e motivos de reprovação.                                                                            |
| Ambiente local           | `src/workspace.ts`: diagnóstico de ferramentas locais, GPU, perfis de hardware, modelos, voz e trilha.                                | Separar claramente disponibilidade do ambiente, capacidade de geração e capacidade de render; um status agregado não deve esconder qual etapa está indisponível.                       |

### Lacunas prioritárias para estudo (não implementadas nesta entrega)

1. **Persistência resiliente da fila:** gravação atômica do estado, validação de
   versão e recuperação segura de JSON inválido sem apagar silenciosamente o
   histórico.
2. **Idempotência de jobs:** impedir duas execuções simultâneas com o mesmo ID;
   definir transições válidas entre estados e comportamento de cancelamento
   enquanto o job ainda está aguardando vaga.
3. **Checkpoint verificável:** associar chave da cena, parâmetros de render e
   integridade do arquivo; descartar checkpoint cujo artefato não corresponda
   mais ao projeto.
4. **Validação completa de entrada:** rejeitar NaN/infinito, referências
   inexistentes, durações impossíveis, configurações fora dos limites e caminhos
   que escapem do diretório de trabalho quando houver essa restrição.
5. **Relatório de qualidade:** produzir uma estrutura única de avisos/erros para
   duração, resolução, fps, áudio, sincronismo, quadros e continuidade, sem
   misturar validação do storyboard com diagnóstico da máquina.
6. **Observabilidade interna:** associar cada evento ao projeto, cena e job, com
   tempos de etapa e códigos de erro estáveis; evitar registrar prompts
   privados, tokens ou caminhos sensíveis desnecessariamente.

### Critério para avançar

Antes de qualquer alteração de código, conferir se a lacuna ainda existe na
branch-alvo, localizar o módulo responsável e seus testes, propor a menor
mudança nativa possível e validar regressões. Esta auditoria não modifica código
e não marca as oportunidades acima como concluídas.
