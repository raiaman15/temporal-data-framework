# Credential rotation utility (spec)

One generic utility that rotates any credential in **1Password**, **AWS Secrets Manager DEV** and **AWS Secrets Manager PROD**.
Mockup: `CredentialRotation.dc.html` (Operate › Utilities › Credential rotation).

## Rules
- It runs only on the engineer's machine (local runner) and uses their own 1Password and AWS sign-ins. It never runs on shared workers.
- Values are made locally with Python `secrets` and `cryptography`. They are never shown in the UI and never written to Temporal history, logs or Slack.
- Rollback uses each store's own history: 1Password item history and the AWS `AWSPREVIOUS` staging label. There is no custom versioning.
- PROD writes go through the normal 1Password and AWS approval prompts.

## Flow
```
Pick credential ─► Pick stores ─► Pick type ─► Generate / paste / get from provider
     │                                                     │
     └── registry: 1Password item, AWS secret, JSON key, policy, hook
                                                           ▼
   Write 1Password ─► Write AWS DEV ─► Write AWS PROD ─► Update system (hook) ─► Test ─► Slack note
                                        (any failure: restore previous versions, stop)
```

## Screen sections
1. **Credential**: one picker over all credentials, with age, policy and who uses it.
2. **Where to update**: checkboxes for 1Password, AWS DEV and AWS PROD; the AWS format (JSON or plain) and the main JSON key.
3. **Type of value**: a dropdown with 16 types, defaulting to the current type. The source can be Generate randomly, Enter it myself, or (for provider-issued types) Get it from the provider.
4. **How to generate it**: options for the chosen type (see below). Picking manual entry replaces this with a paste box and a format check.
5. **After writing**: update the system (optional hook per credential), test the new value, post a note in Slack.
- **Summary panel**: format, strength in bits, stores, a masked format preview, the step list, and the Dry run and Rotate buttons.
- **History tab**: past rotations with who ran them, where, and the test result.

## Types and options
| Type | Options |
|---|---|
| Password | System rules preset (Snowflake, PostgreSQL/RDS, MySQL, SQL Server, Oracle, AD/LDAP, Salesforce); length 8–128; sets A‑Z a‑z 0‑9 symbols; symbol set (all 32, shell/connection-safe, URL-safe, custom); minimum per set; no look-alikes; start with a letter; no repeats |
| Passphrase | 3–12 words; list (EFF long 7,776, EFF short 1,296, BIP‑39 2,048); separator (hyphen, space, period, underscore, random digit, none); capitals (none, first, every, random); add number; add symbol |
| PIN | 4–12 digits; block weak PINs (runs, repeats, pairs, years) |
| API token / random secret | 16–64 random bytes; encoding (base62, hex lower/upper, base64, base64url no padding, base32, base58); prefix; CRC32 checksum suffix; grouping every 4/8 |
| UUID | v4 random or v7 time-ordered; standard, no hyphens, uppercase, braces, URN |
| SSH key pair | Ed25519, ECDSA P‑256/384/521, RSA 3072/4096; private format OpenSSH, PEM (PKCS#1/SEC1), PKCS#8; passphrase none/generate/enter; bcrypt KDF rounds; comment; public format authorized_keys, RFC 4716, PEM; fingerprint SHA256 or MD5; optional OpenSSH certificate (principals, validity) |
| Key pair (RSA/EC/EdDSA) | RSA 2048/3072/4096, EC P‑256/384/521, Ed25519, Ed448; private format PKCS#8, PKCS#1, SEC1, DER, JWK; optional encryption (AES‑256 PBES2, scrypt or PBKDF2); public format SPKI PEM, one-line body (Snowflake `RSA_PUBLIC_KEY`), JWK, OpenSSH; fingerprint SHA256 base64 (Snowflake `RSA_PUBLIC_KEY_FP`), hex, JWK thumbprint; fields to save |
| Encryption or signing key | AES‑256/128, ChaCha20‑Poly1305, HMAC‑SHA256/512, JWT HS256/384/512, Fernet, Django SECRET_KEY, webhook `whsec_`; encoding base64, base64url, hex, JWK; version label; keep older versions for reading |
| TLS certificate | Self-signed, internal CA, or CSR; key EC P‑256/384, RSA 2048/3072/4096, Ed25519; validity 30–825 days; CN, organization, SANs; server, client or both; output PEM fields, PEM bundle, PKCS#12 |
| PGP key pair | Ed25519+Cv25519 or RSA 3072/4096; expiry; user ID; sign/encrypt subkeys; passphrase; armored or binary; revocation certificate |
| TOTP seed | Seed 10–64 bytes (base32); SHA1/256/512; 6 or 8 digits; 30 or 60 s; issuer and account (`otpauth://` URI) |
| Database login | Engine (PostgreSQL, MySQL, SQL Server, Oracle, Redshift, MongoDB); same user or two alternating users; user, host and port; password length; store as RDS JSON, URL or password only |
| AWS IAM access key | Issued by IAM; IAM user; what happens to the old key (deactivate after test, deactivate now and delete in 7 days, delete, keep); stored as JSON, two fields, or a credentials profile |
| OAuth client secret | Provider (Salesforce, Entra ID, Okta, Google, other); through the API where one exists, otherwise pasted; client ID; expiry (Entra); old secret handling; JSON or secret only |
| Issued token | Snowflake access token, OpenMetadata bot token, GitHub, dbt Cloud, Slack, PagerDuty, Datadog, other; expiry; role or scopes; old token handling |
| Other (manual) | Shape (single line, multi-line, JSON); check (matches type, JSON, PEM, regex, none) |

## Credential registry (config, not UI)
Each credential has: id, name, system, type, policy days, 1Password vault/item/field, AWS secret name per environment, main JSON key, users, and an optional apply hook (for example `ALTER USER … SET RSA_PUBLIC_KEY_2`). Hooks and tests are small Python functions on the same base class, so adding a credential means adding config, not a new screen.
