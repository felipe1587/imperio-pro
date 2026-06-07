

📄 ARQUIVO COMPLETO ATUALIZADO

# Getting Started with Agent Skills (Império Pro)

Agent Skills allow you to extend Império Pro CLI with specialized expertise. This tutorial guides you through creating your first skill and using it in a session.

---

## 1. Create your first skill

A skill is a directory containing a `SKILL.md` file. We will create an **API Auditor Skill** that verifies whether local or remote endpoints are responding correctly.

### Create the skill structure

```bash
mkdir -p .imperio/skills/api-auditor/scripts


---

Create the SKILL.md

Create the file:

.imperio/skills/api-auditor/SKILL.md

---
name: api-auditor
description:
  Expertise in auditing and testing API endpoints. Use when the user asks to
  "check", "test", or "audit" a URL or API.
---

# API Auditor Instructions

You act as a QA engineer specialized in API reliability. When this skill is active, you MUST:

1. **Audit**: Use the bundled `scripts/audit.js` utility to check the status of the provided URL.
2. **Report**: Analyze output (status codes, latency) and explain failures in plain English.
3. **Secure**: Warn the user if testing a sensitive endpoint without `https://`.


---

2. Create the audit script

Create:

.imperio/skills/api-auditor/scripts/audit.js

// api-auditor audit script (Império Pro)

const url = process.argv[2];

if (!url) {
  console.error("Usage: node audit.js <url>");
  process.exit(1);
}

console.log(`Auditing: ${url}`);

fetch(url, { method: "HEAD" })
  .then((r) => {
    console.log(`Result: SUCCESS`);
    console.log(`Status: ${r.status}`);
  })
  .catch((e) => {
    console.error(`Result: FAILED`);
    console.error(`Error: ${e.message}`);
  });


---

3. Verify skill discovery

No terminal da CLI:

/skills list

Você deve ver:

api-auditor

na lista de skills disponíveis.


---

4. Use the skill in a chat

Exemplo de uso:

User: Can you audit http://example.com

O Império Pro CLI deve:

1. Detectar o skill api-auditor


2. Solicitar ativação (permission gate)


3. Executar o script:



node .imperio/skills/api-auditor/scripts/audit.js http://example.com

4. Retornar análise do resultado




---

Next Steps

Expandir skills com múltiplos scripts

Criar Skills Marketplace interno do Império Pro

Integrar Skills com Agents distribuídos

Automatizar execução via hooks



---

---

Se qu
