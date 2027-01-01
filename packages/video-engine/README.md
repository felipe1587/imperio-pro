# Império Video Engine

Motor de filme próprio do Império Pro, local e sem provedor externo. Ele
planeja, valida, monta e exporta filmes em MP4 de 3, 5, 10, 15, 30 minutos e até
1 hora a partir de storyboard, referências visuais de personagens,
imagens/vídeos locais e áudios de diálogo locais, usando `ffmpeg` na máquina do
dono.

## O que ele impõe por padrão

- Nenhum texto sobreposto na imagem (título, temporada, episódio).
- Diálogo não fala o título do projeto, temporada nem episódio.
- Nenhuma cena duplicada: mesma localização/ação, mesmo hash visual ou frames
  iguais/parecidos são rejeitados.
- Duração alvo só é atingida com cenas distintas; se faltarem cenas, ele falha
  em vez de repetir cena para encher o tempo.
- Um frame de conferência é extraído de cada cena antes da entrega.
- Personagem consistente: descrição, figurino e referências visuais com SHA-256
  geram o brief de consistência usado em toda cena; quando uma biblioteca é
  fornecida, divergências de identidade, figurino e referências canônicas são
  rejeitadas antes da geração/renderização. Os arquivos de referência são
  conferidos no disco por SHA-256; referências ausentes ou alteradas bloqueiam
  a produção. Figurinos e cenários precisam corresponder aos registros.
- Direção de cena: `shotSize` (`establishing`, `wide`, `medium`, `close-up`,
  `two-shot`) e `cameraMove` são transportados no brief de geração e validados
  no contrato da cena. Enquadramento e movimento também são aplicados às cenas
  com vídeo de origem, mantendo a saída na taxa de quadros configurada.
- Brief cinematográfico determinístico por cena: enquadramento (establishing, wide, medium, close-up ou two-shot), composição, movimento de câmera, direção de luz, tratamento de cor, foco narrativo e regras de continuidade. O plano usa os campos de câmera/cor já existentes no projeto e é enviado ao gerador local junto do brief; não cria um segundo storyboard nem outro renderizador.

## Fluxo

1. `imperio video init filme.json --title "Meu Filme" --minutes 5`
2. Registre personagens e referências com `characters add`.
3. Monte as cenas distintas (30 cenas de 10s para 5 minutos), cada uma com
   localização, ação, diálogo e visual local (`image` ou `video`).
4. `imperio video validate filme.json`
5. `imperio video render filme.json --output filme.mp4 [--concurrency 1-8] [--library biblioteca.json] [--require-approval]`
   - renderiza cada cena localmente (imagem ganha movimento de câmera, vídeo é
     cortado/enquadrado), junta o áudio de diálogo da cena, monta tudo e exporta
     o MP4 na duração alvo;
   - extrai `frames/frame-*.jpg` de cada cena e aponta frames duplicados;
   - verifica decodificação de áudio/vídeo, tamanho e SHA-256 de cada cena
     antes da montagem; falhas bloqueiam a montagem final;
   - com `--library`, exige aprovação explícita de todas as cenas antes da
     montagem e compara personagens, figurinos, referências e cenários com a
     biblioteca canônica.

Exemplo completo de projeto (30 cenas distintas, 5 minutos):
`examples/felipe-pupo-o-imperio.json`. Ele é só exemplo; o motor não tem nenhum
projeto fixo no código.

## MCP

`imperio video mcp` (ou `imperio-video mcp`) sobe um servidor MCP (stdio) com as
ferramentas `video_validate_project`, `video_plan_storyboard`,
`video_character_brief` e `video_render_project`, para o cliente MCP que já
existe no Core chamar o motor sem duplicar o agente.

## Continuidade visual mensurável

As cenas podem cadastrar âncoras visuais locais (`face`, `wardrobe`,
`lighting`, `setting`, `object`) com imagem canônica e região normalizada.
O motor compara amostras da mídia com as referências usando assinaturas RGB
determinísticas: histogramas por canal, luminância, contraste, bordas,
estrutura espacial e crominância. Vídeos são amostrados em três pontos da
duração real da fonte; imagens são avaliadas uma vez.

A comparação calcula histogramas de cromaticidade normalizada (proporção entre canais RGB) e um histograma de luminância normalizada por média/desvio-padrão da própria região. A métrica `normalizedLuminance` acompanha a distribuição tonal relativa, enquanto `illuminationInvariant` combina cromaticidade (60%) e luminância normalizada (40%). As métricas de luminância e contraste absolutos continuam visíveis para diagnóstico, mas têm peso reduzido na pontuação final. Isso melhora a tolerância a mudanças globais de exposição e ganho de contraste; não corrige iluminação direcional, sombras novas, balanço de branco complexo ou mudanças locais de luz e não equivale a uma correção cinematográfica de cor.

O relatório de renderização inclui cada âncora, amostra, métricas, score,
limiar e motivo de falha. Uma âncora configurada que não possa ser lida ou que
fique abaixo do limiar bloqueia a montagem. Sem âncoras cadastradas, o relatório
informa zero avaliações — não declara reconhecimento semântico.

**Limite:** a análise mede aparência de pixels em regiões cadastradas. Não
reconhece identidade facial, não classifica objetos e não entende semanticamente
o cenário. O cadastro das regiões de referência é explícito e local.

Quando a âncora tem `region`, o motor também procura a mesma assinatura em uma grade espacial do quadro reduzido. Cada amostra registra a posição normalizada encontrada (`position`) e o deslocamento em relação à amostra anterior (`displacementFromPrevious`). É rastreamento local por correspondência de aparência, limitado à escala e à grade de busca; não é detector facial/semântico, não resolve oclusões complexas e pode perder o alvo se a aparência mudar muito.

A continuidade temporal agora também compara amostras consecutivas de cada âncora dentro da mesma tomada. O relatório expõe `temporalTracks` e `temporalTracksEvaluated`, com score entre amostras consecutivas e bloqueio quando o desvio visual ultrapassa o limiar configurado. Quando existe `region`, a busca espacial reposiciona a mesma referência no quadro antes de comparar as amostras; o deslocamento encontrado é exposto no histórico temporal. Sem `region`, a análise permanece restrita à região padrão do quadro.

### Histórico persistente entre episódios e temporadas

A biblioteca local registra `seriesId`, `seasonNumber`, `episodeNumber` e `episodeId` em cada render. A gravação exige os três campos de série/temporada/episódio em conjunto e rejeita duplicidade da mesma série, temporada e episódio. `imperio video library episodes <library.json> [--series <id>] [--season <n>] consulta o histórico. O estado de continuidade persiste fatos, estado de personagens, objetos (`objectState`) e cenários (`settingState`) em JSON local; essas informações são injetadas no brief de geração seguinte para preservar consequências e itens entre capítulos. Bibliotecas antigas continuam carregáveis: os novos campos de estado são preenchidos com valores vazios quando ausentes.

### Composição e posição de câmera entre tomadas

O relatório agora extrai de cada mídia renderizada um descritor de composição: centro visual estimado pela estrutura espacial, ocupação normalizada dos quatro quadrantes, tamanho de plano, movimento configurado e `cameraId` opcional. Entre cenas consecutivas, compara a estrutura/bordas/cromaticidade e verifica a identidade declarada da câmera e o enquadramento. Quando o mesmo personagem atravessa o corte, divergência forte ou troca explícita de câmera/enquadramento bloqueia a continuidade e aparece em `compositionTransitions`. A medição é um descritor visual de baixa resolução; não reconstrói pose 3D, lente física ou trajetória real da câmera.

### Continuidade de objetos entre cenas

Cada cena pode declarar `objectIds` (identificadores estáveis do inventário) e cadastrar âncoras `kind: 'object'` com `objectId` e imagem canônica. A validação exige uma âncora para cada objeto declarado e rejeita IDs vazios/duplicados. Entre tomadas adjacentes, o motor procura a mesma identidade de objeto, compara a assinatura visual nas mídias renderizadas e registra `objectTransitions`. Se o objeto permanece declarado na cena seguinte mas sua âncora some, a montagem é bloqueada. A identidade é fornecida pelo projeto/biblioteca; o motor não infere sozinho que dois objetos diferentes são o mesmo item.

### Continuidade de figurino e acessórios por personagem

Âncoras `wardrobe` agora precisam identificar o `characterId` dono e classificar `wardrobeElement` como `garment` (peça de roupa) ou `accessory` (acessório). O validador rejeita âncoras sem vínculo com personagem existente ou sem classificação. Entre cenas renderizadas adjacentes, o motor exige a mesma âncora, personagem e classe de elemento; se o personagem continua na cena mas a âncora de roupa/acessório desaparece, bloqueia a continuidade. A correspondência aceita IDs de âncora diferentes quando personagem e classe do elemento são os mesmos; compara as assinaturas visuais e registra `wardrobeTransitions` com score, limiar e motivo de bloqueio. A regra impede trocar silenciosamente o figurino/acessório de um personagem por outra referência. A medição continua sendo correspondência de aparência em pixels e não reconhecimento semântico automático de marcas, tecidos ou objetos.

A etapa de continuidade também avalia os **arquivos MP4 de cada cena já renderizada**
antes da montagem final, em vez de depender apenas das mídias de origem. O
relatório identifica `mediaBasis: rendered-artifacts`. Quando cenas adjacentes
cadastram a mesma âncora (mesmo ID e categoria), o motor compara suas amostras
centrais e registra `shotTransitions`, com score, métricas e limiar. Divergências
bloqueiam a montagem. Essa verificação mede aparência nas regiões cadastradas;
não equivale a rastreamento semântico de identidade.

O mapeamento das referências técnicas e cenários para a implementação nativa
está em
[`docs/native-visual-continuity-reference-map.md`](docs/native-visual-continuity-reference-map.md).
A documentação Python permanece apenas referência conceitual; o runtime é
TypeScript/Node.js e não adiciona Python, provedores, SDKs ou dependências.

## Limite honesto: geração por modelo

Este pacote **não** contém um modelo próprio de geração de vídeo por IA e não
finge que contém. O que é próprio e funciona de verdade aqui é o motor local:
planejamento, continuidade, anti-duplicação, personagens, diálogo,
renderização/montagem com ffmpeg e exportação MP4.

Geração de cena por modelo e síntese de voz entram só por comando local do dono,
sem shell e fail-closed quando não configurados:

- `IMPERIO_VIDEO_GENERATOR_COMMAND`: comando local que recebe o brief JSON da
  cena (com briefs de personagem e as regras do filme) e o caminho de saída.
- `IMPERIO_VIDEO_TTS_COMMAND`: comando local que recebe o texto da fala e o
  caminho de saída do áudio.

Sem esses comandos, cena sem visual e fala sem áudio local falham com erro
claro, em vez de gerar material falso ou repetido.

## Recursos cinematográficos locais

- Câmera virtual no render: `static`, `dolly-in`, `dolly-out`, `pan-left`,
  `pan-right`, `tilt-up`, `tilt-down` por cena ou no projeto.
- Cortes e transições `cut`, `fade`, `fadeblack`, `dissolve` com crossfade real
  entre cenas (`xfade`/`acrossfade`), preservando a duração total.
- Color grade `cinematic`, `noir`, `warm`, `cold`, `vintage`, LUT `.cube` local
  opcional, brilho/contraste/saturação, vinheta e grão de filme.
- Trilha local com ducking por sidechain sob o diálogo (`musicDucking`, ligado
  por padrão), volumes separados e normalização de loudness opcional.
- Legendas desligadas por padrão; `sidecar` gera `.srt` ao lado do MP4 e `burn`
  só é aceito se a regra de texto sobreposto for desligada no projeto.
- Presets de formato `kwai-vertical` (1080x1920), `vertical-hd`,
  `horizontal-fullhd`, `cinema-wide` e `square`; perfis de qualidade `draft`,
  `standard`, `high` e `master`.
- Fila de render paralela controlada (`--concurrency 1-8`, padrão 4), com
  estado persistido por escrita atômica, recuperação fail-closed de estado
  corrompido, IDs únicos por execução, cancelamento também durante a espera e
  checkpoint por cena com chave, tamanho e SHA-256 do artefato. Na retomada, o
  arquivo é verificado antes de ser reutilizado.

## Gerador local operacional (modelos, biblioteca, projetos)

Tudo pelo terminal principal, sem outro repositório e sem duplicar o Core:

- Projetos: `imperio video projects list <dir>`, `projects create`,
  `projects status`. Saúde da instalação local: `imperio video doctor`
  (ffmpeg/ffprobe, GPU, modelos registrados; não instala nem publica nada).
- Modelos de IA locais: `imperio video models register/list/verify/gpu`. O motor
  **nunca baixa pesos nem escolhe modelo**: o dono registra o comando local e os
  arquivos de peso já presentes na máquina, com hash SHA-256 verificado antes de
  qualquer geração. Sem modelo verificado, a geração falha fechado. Detecção de
  GPU/VRAM via `nvidia-smi` quando disponível.
- Geração de cena:
  `imperio video generate <projeto> <cena> --registry <models.json> --model <id> --output <cena.mp4>`
  envia prompt, múltiplas imagens de referência e o brief de consistência
  (rosto/cabelo/corpo/ figurino) ao comando local do dono, com as regras do
  filme e anti-duplicação de imagem/movimento entre cenas geradas.
- Biblioteca permanente (`imperio video library ...`): personagens, cenários e
  figurinos com referências e hash, histórico de episódios, continuidade entre
  temporadas (fatos e estado dos personagens que atravessam projetos) e
  aprovação/rejeição por cena antes da exportação.
- Fila de tarefas com cancelamento e recuperação após interrupção, monitoramento
  local de CPU/memória/GPU durante o render, pré-visualização leve
  (`imperio video preview`) e conferência de sincronia áudio/vídeo no render e
  no preview.
- MCP embutido também expõe `video_doctor`, `video_list_projects`,
  `video_project_status`, `video_verify_model` e `video_unapproved_scenes`, além
  das ferramentas de validação, plano, brief e render.

## Modelo, hardware, voz e trilha oficiais (decisão aplicada)

- **Perfis de hardware** (`imperio video models profiles`, `doctor` mostra o
  perfil detectado e o que falta por perfil):
  - `cpu` (sem GPU): nenhum modelo aberto de vídeo roda de forma honesta só em
    CPU — cena generativa falha fechado e o filme sai pelo storyboard local do
    motor, com voz local e trilha procedural.
  - `gpu-intermediaria` (GPU com pelo menos 8.19 GB de VRAM): **Wan2.1
    T2V-1.3B** (Apache-2.0), 480x832, clipes de 5s.
  - `gpu-forte` (GPU com pelo menos 24 GB de VRAM): **Wan2.2 TI2V-5B**
    (Apache-2.0), texto-e-imagem-para-vídeo, 704x1280 a 24fps, clipes de 5s, com
    a primeira imagem de referência do personagem ancorando rosto/figurino.
  - Registro pronto:
    `imperio video models preset <models.json> --profile gpu-forte --repo <checkout Wan> --ckpt-dir <checkpoint> --weights <arquivo[,arquivo]>`
    grava o comando do adaptador do motor (que traduz o brief para o
    `generate.py` oficial do Wan, com `--offload_model True --t5_cpu`), os
    argumentos esperados, o piso de VRAM e o SHA-256 dos pesos já na máquina.
    Sem pesos na máquina, o registro falha fechado; o motor nunca baixa código
    nem pesos. Alternativas ficaram fora por licença/hardware: HunyuanVideo
    (licença comunitária Tencent, não aplicável em UE/Reino Unido/Coreia do
    Sul), LTX (licença comunitária Lightricks nos pesos) e CogVideoX-5B (licença
    própria; só o 2B é Apache-2.0).
- **Voz oficial preparável**: perfil de voz por personagem na biblioteca
  (`imperio video library set-voice <library.json> <personagem> --engine piper --model <voz.onnx>`
  ou `--engine kokoro --voice-id <id> --language p`), seguindo o personagem
  entre episódios/temporadas. Piper é o padrão (binário local, texto via stdin,
  voz `.onnx` + `.onnx.json` do dono; engine GPL-3.0 e cada voz com a licença
  dos seus dados de treino no MODEL_CARD — confira a voz registrada). Kokoro-82M
  (pesos Apache-2.0, pt-BR) entra por comando local do dono com `KPipeline`,
  pois não tem CLI oficial. `voice check` diz exatamente o que falta e
  `voice synth` sintetiza a fala e anexa o áudio à cena; sem binário/voz
  prontos, falha fechado, sem voz falsa e sem baixar voz de terceiro.
- **Trilha oficial gerada pelo próprio motor**: sem arquivo de música do dono, o
  render sintetiza localmente (ffmpeg) a trilha procedural do clima do projeto
  (`cinema.musicMood`: `cinematico` padrão, `tensao`, `vitoria`, `melancolia`,
  `acao`) — pads de acordes, baixo e arpejo, sem nenhum arquivo de terceiro — e
  mistura com o ducking por sidechain já existente. Arquivo do dono em
  `cinema.musicPath` sempre vence; caminho apontado e ausente falha fechado em
  vez de ser trocado em silêncio. `imperio video score generate` gera a trilha
  avulsa.
- MCP também expõe `video_hardware_profiles` e `video_generate_score`.

Sem GPU/pesos/voz na máquina, nada disso é fingido: o `doctor` declara o perfil
detectado e a falta exata, e geração/voz falham fechado.


## Motor espacial 3D nativo e iluminação

O Império Pro agora possui uma fundação espacial 3D própria em TypeScript. A cena usa coordenadas em metros, sistema destro Y-up, malhas trianguladas, transformações de objeto, materiais, câmera em perspectiva, clipping e buffer de profundidade. O renderizador CPU produz quadros PPM localmente e o pipeline existente codifica o quadro em vídeo, mantendo áudio, checkpoints, integridade e montagem.

A iluminação suporta fontes ambiente, direcional, pontual, spot e área; materiais com albedo, metalicidade, rugosidade e emissão; exposição EV, balanço de branco Kelvin e tone mapping ACES/Reinhard/linear. Sombras duras usam interseção raio/triângulo; sombras suaves usam amostragem de luzes de área; oclusão de ambiente usa amostras determinísticas de hemisfério.

Uma cena pode usar `spatialScene` no lugar de `visual`. Não pode declarar os dois simultaneamente. O relatório de render inclui `lightingContinuity`; alterações de inventário de luzes, direção, exposição ou balanço de branco entre tomadas consecutivas podem bloquear a montagem.

Limites atuais: rasterização CPU e iluminação direta amostrada, sem GI/path tracing, texturas, rigging/esqueleto, importação de malhas, blur óptico de profundidade de campo ou reconstrução automática de imagens comuns em geometria 3D. A continuidade de iluminação compara rigs 3D declarados; não afirma inferir luzes físicas de vídeos arbitrários. Veja `docs/native-3d-engine.md`.


Cross-shot spatial continuity reports compare camera pose and persistent object IDs. Dialogue timing and viseme cues compile into a global lip-sync timeline for compatible local character rigs; no external provider or automatic speech inference is used.
