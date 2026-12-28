# Império Video Engine

Motor de filme próprio do Império Pro, local e sem provedor externo.
Ele planeja, valida, monta e exporta filmes em MP4 de 3, 5, 10, 15, 30 minutos e até 1 hora a partir de storyboard, referências visuais de personagens,
imagens/vídeos locais e áudios de diálogo locais, usando `ffmpeg` na máquina
do dono.

## O que ele impõe por padrão

- Nenhum texto sobreposto na imagem (título, temporada, episódio).
- Diálogo não fala o título do projeto, temporada nem episódio.
- Nenhuma cena duplicada: mesma localização/ação, mesmo hash visual ou
  frames iguais/parecidos são rejeitados.
- Duração alvo só é atingida com cenas distintas; se faltarem cenas, ele
  falha em vez de repetir cena para encher o tempo.
- Um frame de conferência é extraído de cada cena antes da entrega.
- Personagem consistente: descrição, figurino e referências visuais com
  SHA-256 geram o brief de consistência usado em toda cena.

## Fluxo

1. `imperio video init filme.json --title "Meu Filme" --minutes 5`
2. Registre personagens e referências com `characters add`.
3. Monte as cenas distintas (30 cenas de 10s para 5 minutos), cada uma com
   localização, ação, diálogo e visual local (`image` ou `video`).
4. `imperio video validate filme.json`
5. `imperio video render filme.json --output filme.mp4 [--concurrency 1-8]`
   - renderiza cada cena localmente (imagem ganha movimento de câmera,
     vídeo é cortado/enquadrado), junta o áudio de diálogo da cena,
     monta tudo e exporta o MP4 na duração alvo;
   - extrai `frames/frame-*.jpg` de cada cena e aponta frames duplicados.

Exemplo completo de projeto (30 cenas distintas, 5 minutos):
`examples/felipe-pupo-o-imperio.json`. Ele é só exemplo; o motor não tem
nenhum projeto fixo no código.

## MCP

`imperio video mcp` (ou `imperio-video mcp`) sobe um servidor MCP (stdio) com as ferramentas
`video_validate_project`, `video_plan_storyboard`,
`video_character_brief` e `video_render_project`, para o cliente MCP que
já existe no Core chamar o motor sem duplicar o agente.

## Limite honesto: geração por modelo

Este pacote **não** contém um modelo próprio de geração de vídeo por IA e
não finge que contém. O que é próprio e funciona de verdade aqui é o motor
local: planejamento, continuidade, anti-duplicação, personagens, diálogo,
renderização/montagem com ffmpeg e exportação MP4.

Geração de cena por modelo e síntese de voz entram só por comando local do
dono, sem shell e fail-closed quando não configurados:

- `IMPERIO_VIDEO_GENERATOR_COMMAND`: comando local que recebe o brief JSON
  da cena (com briefs de personagem e as regras do filme) e o caminho de
  saída.
- `IMPERIO_VIDEO_TTS_COMMAND`: comando local que recebe o texto da fala e o
  caminho de saída do áudio.

Sem esses comandos, cena sem visual e fala sem áudio local falham com erro
claro, em vez de gerar material falso ou repetido.

## Recursos cinematográficos locais

- Câmera virtual no render: `static`, `dolly-in`, `dolly-out`, `pan-left`,
  `pan-right`, `tilt-up`, `tilt-down` por cena ou no projeto.
- Cortes e transições `cut`, `fade`, `fadeblack`, `dissolve` com crossfade
  real entre cenas (`xfade`/`acrossfade`), preservando a duração total.
- Color grade `cinematic`, `noir`, `warm`, `cold`, `vintage`, LUT `.cube`
  local opcional, brilho/contraste/saturação, vinheta e grão de filme.
- Trilha local com ducking por sidechain sob o diálogo (`musicDucking`,
  ligado por padrão), volumes separados e normalização de loudness opcional.
- Legendas desligadas por padrão; `sidecar` gera `.srt` ao lado do MP4 e
  `burn` só é aceito se a regra de texto sobreposto for desligada no projeto.
- Presets de formato `kwai-vertical` (1080x1920), `vertical-hd`,
  `horizontal-fullhd`, `cinema-wide` e `square`; perfis de qualidade
  `draft`, `standard`, `high` e `master`.
- Fila de render paralela controlada (`--concurrency 1-8`, padrão 4) com
  checkpoint por cena (`checkpoint.json`, escrita serializada): se o render
  de até 1 hora parar, rodar de novo reaproveita as cenas já renderizadas
  e continua de onde parou.

## Gerador local operacional (modelos, biblioteca, projetos)

Tudo pelo terminal principal, sem outro repositório e sem duplicar o Core:

- Projetos: `imperio video projects list <dir>`, `projects create`,
  `projects status`. Saúde da instalação local: `imperio video doctor`
  (ffmpeg/ffprobe, GPU, modelos registrados; não instala nem publica nada).
- Modelos de IA locais: `imperio video models register/list/verify/gpu`.
  O motor **nunca baixa pesos nem escolhe modelo**: o dono registra o
  comando local e os arquivos de peso já presentes na máquina, com hash
  SHA-256 verificado antes de qualquer geração. Sem modelo verificado,
  a geração falha fechado. Detecção de GPU/VRAM via `nvidia-smi` quando
  disponível.
- Geração de cena: `imperio video generate <projeto> <cena> --registry
  <models.json> --model <id> --output <cena.mp4>` envia prompt, múltiplas
  imagens de referência e o brief de consistência (rosto/cabelo/corpo/
  figurino) ao comando local do dono, com as regras do filme e
  anti-duplicação de imagem/movimento entre cenas geradas.
- Biblioteca permanente (`imperio video library ...`): personagens,
  cenários e figurinos com referências e hash, histórico de episódios,
  continuidade entre temporadas (fatos e estado dos personagens que
  atravessam projetos) e aprovação/rejeição por cena antes da exportação.
- Fila de tarefas com cancelamento e recuperação após interrupção,
  monitoramento local de CPU/memória/GPU durante o render, pré-visualização
  leve (`imperio video preview`) e conferência de sincronia áudio/vídeo
  no render e no preview.
- MCP embutido também expõe `video_doctor`, `video_list_projects`,
  `video_project_status`, `video_verify_model` e
  `video_unapproved_scenes`, além das ferramentas de validação, plano,
  brief e render.

Modelo, pesos, GPU/hardware, voz e trilha continuam sendo decisão do dono;
sem eles configurados, nada é fingido.
