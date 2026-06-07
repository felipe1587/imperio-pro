# 📄 Authentication Setup (Império Pro)

Overview

The Império Pro CLI requires authentication to enable secure access to cloud features, agents, skills synchronization, and remote execution capabilities.

This guide describes how to configure authentication for local and distributed environments.


---

1. Supported Authentication Methods

Império Pro supports multiple authentication strategies:

🔐 API Token (Recommended for CI/CD)

Static token-based authentication

Ideal for automation, pipelines, and headless environments


# 🔑 OAuth Session (Interactive Users)

Browser-based login flow

Stores secure session locally

Supports multi-device identity sync


# 🧠 Enterprise Identity Provider (SSO)

SAML / OIDC integration

Used in organizational deployments

Centralized access control



---

# 2. Quick Setup

Option A — API Token

Set environment variable:

export IMPERIO_API_KEY="your_secure_token_here"

Or persist it:

echo 'export IMPERIO_API_KEY="your_secure_token_here"' >> ~/.bashrc
source ~/.bashrc


---

Option B — Interactive Login

Run:

imperio auth login

This will:

1. Open authentication flow in browser


2. Request secure session approval


3. Store encrypted credentials locally



Session is saved in:

~/.imperio/auth/session.json


---

# Option C — Enterprise SSO

For enterprise environments:

imperio auth login --provider sso

Configuration example:

{
  "auth": {
    "provider": "sso",
    "issuer": "https://sso.company.com",
    "client_id": "imperio-cli",
    "audience": "imperio-pro-api"
  }
}


---

# 3. Verify Authentication

Check current session:

imperio auth status

Expected output:

Authenticated: true
User: developer@company.com
Tier: enterprise | pro | free
Session: active


---

# 4. Logout / Session Reset

imperio auth logout

Removes:

Local session cache

Refresh tokens

Stored credentials



---

# 5. Security Model

Império Pro implements:

Encrypted token storage (AES-256 local vault)

Rotating session refresh tokens

Scoped permissions per agent/skill execution

Optional hardware-backed key storage (enterprise mode)



---

# 6. Troubleshooting

Token not recognized

Verify IMPERIO_API_KEY

Check expiration policy


Login loop

Clear session cache:


rm -rf ~/.imperio/auth

SSO failure

Validate issuer URL

Check redirect URI configuration



---

### Next Step

After authentication is configured, you can proceed to:

Agent Skills activation

Remote execution runtime

Distributed task scheduling

Secure tool invocation layer



