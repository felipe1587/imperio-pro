## 📄 1. imperio-pro-cli-v0.28.0-preview.0.md

# Império Pro CLI — v0.28.0-preview.0

Released: February 3, 2026

Preview release with experimental features, improvements in skills, hooks, planning system and background execution.

---

## 📦 Install

```bash
npm install -g @imperio/imperio-cli@preview


---

🚀 Highlights

Improved Hooks Management aligned with Skills system

Custom Themes for Extensions

User Identity display (auth, email, tier)

Plan Mode refactor with Checklist system

Background Shell Commands support



---

⚙️ What’s Changed

CLI command system improvements

Skills system stabilization

Extension theme support added

OAuth flow improvements

Plan Mode refactor (Checklist + Todo)

Background shell execution support

Session resume + checkpoint improvements


---

# 📄 2. `auth/authentication-setup.md`

```md
# Authentication Setup — Império Pro CLI

Authentication enables secure access to APIs, extensions and enterprise systems.

---

## ⚙️ Configuration File

```bash
~/.imperio/config.json


---

Example

{
  "auth": {
    "method": "oauth",
    "clientId": "YOUR_CLIENT_ID",
    "clientSecret": "YOUR_CLIENT_SECRET",
    "tokenEndpoint": "https://auth.imperio.local/token"
  }
}


---

🌱 Environment Variables

export IMPERIO_AUTH_METHOD=oauth
export IMPERIO_CLIENT_ID=your_client_id
export IMPERIO_CLIENT_SECRET=your_client_secret
export IMPERIO_TOKEN_ENDPOINT=https://auth.imperio.local/token


---

🔍 Verify Auth

imperio auth status

---

# 📄 3. `tutorials/getting-started-agent-skills.md`

```md
# Getting Started — Agent Skills

Agent Skills extend Império Pro CLI with specialized execution modules.

---

## 🧱 Create Skill Structure

```bash
mkdir -p .imperio/skills/api-auditor/scripts


---

📄 Skill Definition

Path:

.imperio/skills/api-auditor/SKILL.md

---
name: api-auditor
description: API testing and auditing for HTTP/HTTPS endpoints
---

# API Auditor Skill

When activated:

1. Run audit script
2. Analyze response status
3. Report latency and failures
4. Warn if endpoint is not HTTPS


---

🧪 Audit Script

Path:

.imperio/skills/api-auditor/scripts/audit.js

const url = process.argv[2];

if (!url) {
  console.error("Usage: node audit.js <url>");
  process.exit(1);
}

console.log(`Auditing: ${url}`);

fetch(url, { method: "HEAD" })
  .then(res => {
    console.log(`Status: ${res.status}`);
  })
  .catch(err => {
    console.error(`Error: ${err.message}`);
  });


---

▶️ Verify Skills

imperio skills list


---

💬 Usage

Audit http://example.com

---

# 📄 4. `tutorials/checkpointing.md`

```md
# Checkpointing — Império Pro CLI

Checkpointing saves project state before AI tool modifications.

---

## 🧠 How it works

Before file changes:

- Git snapshot is created (shadow repo)
- Conversation history is saved
- Tool call metadata is stored

---

## 📁 Storage

```bash
~/.imperio/history/<project_hash>
~/.imperio/tmp/<project_hash>/checkpoints


---

🔄 Restore System

List checkpoints

/restore


---

Restore specific checkpoint

/restore <checkpoint_file>

Example:

/restore 2026-02-03T10-00-00Z-main-write_file


---

⚙️ Enable Feature

~/.imperio/settings.json

{
  "general": {
    "checkpointing": {
      "enabled": true
    }
  }
}


---

🔁 Behavior

Restoring a checkpoint:

Reverts project files

Restores conversation

Replays original tool call


---

# ✅ Resultado final

Agora você tem:

- estrutura de docs real do repo
- nomes consistentes com **Império Pro**
- zero referência a Google/Gemini
- skills + auth + checkpointing organizados como sistema único

---

