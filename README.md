# deploy-pipeline

A minimal link-shortener API used as the vehicle for a real CI/CD + Infrastructure-as-Code pipeline: GitHub Actions builds and deploys a Dockerized Node/Postgres app to a self-managed VPS provisioned with Ansible, behind nginx.

The app itself is intentionally small — the point of this project is the pipeline and infrastructure around it, not the API.

## Stack

- Node 22 + TypeScript (strict) + Express
- PostgreSQL
- Docker + Docker Compose
- Ansible (VPS provisioning: Docker, nginx, firewall)
- GitHub Actions (test → build → deploy over SSH)
- nginx reverse proxy (+ Let's Encrypt TLS once a domain is pointed at the server)

## Run locally

```bash
cp .env.example .env
docker compose up --build
```

API is available at `http://localhost:3000`.

```bash
# create a short link
curl -X POST localhost:3000/links -H 'content-type: application/json' -d '{"url":"https://example.com"}'

# follow it
curl -i localhost:3000/<code>
```

## Tests

```bash
npm install
npm run build && npm start &   # or docker compose up -d
SMOKE_BASE_URL=http://localhost:3000 npm test
```

## Infrastructure setup (one-time)

1. Provision an Ubuntu 24.04 VPS (this project used a DigitalOcean droplet via the GitHub Student Developer Pack credit).
2. Copy `ansible/inventory.ini.example` to `ansible/inventory.ini` and fill in the droplet's IP.
3. Run the playbook to provision Docker, nginx, and the firewall:
   ```bash
   ansible-playbook -i ansible/inventory.ini ansible/playbook.yml -e domain_name=your.domain.com
   ```
4. Point your domain's DNS `A` record at the droplet IP (skip if deploying by IP only).
5. Once DNS resolves, get a TLS cert:
   ```bash
   ssh root@<droplet-ip> certbot --nginx -d your.domain.com
   ```

## Continuous deployment

`.github/workflows/deploy.yml` runs on every push to `main`: typechecks and builds, then copies the app to the VPS and runs `docker compose up -d --build`.

The deploy job is opt-in: it only runs when the repository variable `DEPLOY_ENABLED` is `true` (Settings → Secrets and variables → Actions → Variables). Without it, CI runs the typecheck and build and skips the deploy, so forks stay green.

Required GitHub Actions secrets (repo Settings → Secrets and variables → Actions):

| Secret | Value |
|---|---|
| `VPS_HOST` | Droplet IP address |
| `VPS_SSH_KEY` | Private key for a root-capable SSH keypair (add the matching public key to the droplet) |
| `POSTGRES_USER` | Same as local `.env` |
| `POSTGRES_PASSWORD` | Same as local `.env` |
| `POSTGRES_DB` | Same as local `.env` |

## What this project intentionally does not do

A learning/portfolio project, not a production company product — scope was kept honest:

- No blue-green/zero-downtime deploy (brief downtime on each `docker compose up -d --build`).
- No automated database backups.
- No secrets manager — secrets live in GitHub Actions secrets and a server-side `.env` file.
- Firewall is basic UFW allow-list (22/80/443), not a full hardening pass.
