<p align="center">
  <img src="./spyware-logo.svg" alt="Besouro preto com olho sobre fundo vermelho" width="225" />
</p>

# Agente de Simulação Social e Defesa

Agente especialista **defensivo e somente autorizado** do Império Pro
(`social_engineering_simulator`), cruzado com o Agente Investigador Geral,
a central de agentes, o painel, a agenda, a memória e a catraca. Ele planeja
simulações de conscientização (phishing simulado, pretexting, vishing e
smishing) e reconhece spyware/malware/stalkerware para detecção e remoção —
nunca para implantar, operar ou coletar dado de terceiro.

## Travas

- Só simulação com autorização explícita do usuário/responsável, com escopo,
  alvo, janela e canal definidos por ele. Sem isso, o agente para e pede.
- Nunca coletar credencial real: a métrica é abertura, clique e denúncia em
  forma agregada, sem campo de senha.
- Enviar e-mail ou mensagem de simulação sempre pede autorização do usuário
  no painel antes do disparo.
- Quem revisa não executa: segurança e supervisor conferem plano e relatório.
- Ferramentas do Kali seguem o
  [catálogo oficial](https://www.kali.org/tools/) integrado em
  [`kali-tools-catalog.md`](./kali-tools-catalog.md): bloqueadas nunca
  executam, as de laboratório só com contas/dispositivos sintéticos e o
  restante só com autorização e escopo definidos.

## Nosso laboratório

O agente trabalha isolado no laboratório dele, dentro do mesmo agente: rede
desligada pelo sandbox, identidades sintéticas `@lab.invalid`, sessão com
objetivo, escopo e autorização do usuário, prazo e fechamento com limpeza
registrada. Amostra suspeita nunca roda em sistema real nem sai do
laboratório.

## Defesa contra spyware

O conhecimento defensivo fica em
`packages/core/src/agents/malwareDefense.ts`: perfis de spyware, stalkerware,
malware, keylogger, rootkit e trojan de acesso remoto com indicadores de
comprometimento, técnicas de detecção forense, contenção e remoção segura —
com a segurança da pessoa primeiro em caso de stalkerware.

Perfil conhecido catalogado para detecção: **SpyWare (mauricelambert)**
(`felipe1587/SpyWare`, fork de `mauricelambert/SpyWare`, GPL-3.0), com os
módulos KeyLogger, ClipboardLogger, Domains/IP logger, Webcam spy, Screen
spy, Files logger e Recorder; artefatos `keySpy.txt`, `clipboard.txt`,
`domains.txt`, `files.csv` e as pastas `screenshots/`, `pictures/` e
`records/`; persistência via `--install`/`--enable` na inicialização.
Achou artefato: preservar evidência somente leitura, nunca executar o
binário nem o `--remove`/`--tar` dele, remover a persistência pelo caminho
oficial do sistema e trocar senhas a partir de aparelho limpo, com MFA.
