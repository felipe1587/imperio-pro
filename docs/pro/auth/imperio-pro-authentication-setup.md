# 🔐 Império Pro CLI — Authentication Setup

O Império Pro CLI suporta múltiplos métodos de autenticação para ambientes individuais, corporativos e sistemas distribuídos.

Este guia ajuda você a escolher o método ideal com base no seu tipo de uso.


---

# 🧭 Escolha seu método de autenticação

Cenário / Usuário	Método recomendado	Projeto Cloud necessário

Usuário individual	Login Império ID	Não
Organização / empresa	Login corporativo	Sim
Usuário com API Key	API Key Império Pro	Não
Infraestrutura cloud (Vertex-like)	Cloud Runtime Auth	Sim
Modo headless (CI/CD)	API Key ou Service Auth	Depende



---

# 👤 Tipos de conta

🟢 Conta individual Império Pro

Inclui:

acesso gratuito

planos premium

ambientes locais


➡️ Não requer projeto cloud


---

# 🏢 Conta organizacional

Inclui:

empresas

escolas

ambientes governamentais

clusters privados


# ➡️ Pode exigir projeto cloud interno


---

# 🚀 (Recomendado) Login com Império ID

Para uso local, este é o método mais simples.


---

# ▶️ Iniciar CLI

imperio


---

# 🔑 Login

Selecione:

Login with Império ID

O sistema abrirá o navegador para autenticação.

Após login, o token será armazenado localmente.


---

# 📦 Persistência

Credenciais ficam armazenadas em:

~/.imperio/auth/session.json


---

#;🔐 API Key (modo direto)

Se você não quiser login interativo, use chave de API.


---

# 🧪 Configuração

export IMPERIO_API_KEY="SUA_CHAVE_AQUI"


---

# ▶️ Uso

imperio

Escolha:

Use API Key Authentication


---

### ⚠️ Aviso de segurança

trate sua API Key como credencial sensível

não exponha em repositórios

use variáveis de ambiente seguras



---

##☁️ Cloud Runtime Authentication (Enterprise)

Para sistemas distribuídos, CI/CD ou infraestrutura privada.


---

# 🔧 Configuração base

export IMPERIO_PROJECT_ID="seu-projeto"
export IMPERIO_REGION="sa-east-1"


---

# 🔐 Service Account (modo seguro)

export IMPERIO_SERVICE_ACCOUNT="/caminho/key.json"


---

#;▶️ Inicialização

imperio

Escolha:

Cloud Runtime


---

# 🔁 Modo Headless (CI/CD)

Usado em:

pipelines

automação

containers

servidores sem interface



---

# ✔️ Requisitos

Defina uma das opções:

API Key

export IMPERIO_API_KEY="key"

ou Service Account

export IMPERIO_SERVICE_ACCOUNT="/secure/key.json"


---

# ▶️ Execução

imperio run


---

# 🌐 Configuração de projeto cloud

Necessário apenas para organizações.


---

# 🔧 Variáveis

export IMPERIO_PROJECT_ID="project-id"
export IMPERIO_REGION="sa-east-1"


---

# 📌 Persistência

Bash / Zsh

echo 'export IMPERIO_PROJECT_ID="project-id"' >> ~/.bashrc
source ~/.bashrc


---

Arquivo .env (recomendado)

mkdir -p ~/.imperio
cat >> ~/.imperio/.env <<EOF
IMPERIO_PROJECT_ID="project-id"
IMPERIO_REGION="sa-east-1"
EOF


---

# ☁️ Ambientes gerenciados

O Império Pro CLI pode detectar automaticamente ambientes:

containers

VMs

clusters internos

runtime corporativo


Se disponível, autenticação ocorre automaticamente.


---

# 🔍 Verificação de autenticação

imperio auth status


---

# 🧠 Resumo de prioridade

Ordem de fallback:

1. Império ID (login interativo)


2. API Key


3. Service Account


4. Cloud Runtime Auto-auth




---

# ⚙️ Segurança

Regras do sistema:

credenciais nunca são enviadas em logs

tokens são isolados por projeto

service accounts exigem permissões mínimas

sessões expiram automaticamente



---
