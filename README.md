# Tynbook Frontend

React + TypeScript web application for **Tynbook** — multi-tenant business OS, invoicing, receivables, and workspace management.

## Tech Stack

- **Framework**: React + TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Linting**: Oxlint (`oxlint`)
- **Real-Time**: Laravel Echo / Reverb WebSockets

## Local Setup

```bash
npm install
npm run dev
```

## Available Scripts

```bash
npm run dev      # Start Vite dev server (http://localhost:5173)
npm run build    # Type-check (tsc -b) and build production bundle
npm run lint     # Run oxlint across src/
npm run preview  # Preview production build locally
```

## Environment Variables

Configure these in `.env` (or via Docker environment):

```env
VITE_API_PROXY_TARGET=http://localhost:8000
VITE_REVERB_APP_KEY=tynbook-local-key
VITE_REVERB_HOST=localhost
VITE_REVERB_PORT=8080
VITE_REVERB_SCHEME=http
```

## License, Contributions & Security

**Tynbook** is proprietary source-available software owned and operated by **Keviloq**. Public visibility of this repository does not grant permission to deploy, host, or use Tynbook in any production, commercial, or organizational setting.

- **License:** You may view this code on GitHub and clone it strictly for private, local evaluation or Pull Request preparation under the terms of the [LICENSE](./LICENSE). All other uses and distributions are prohibited.
- **Contributions:** By submitting an issue, suggestion, or Pull Request, you agree to the inbound commercial license grant in [CONTRIBUTING.md](./CONTRIBUTING.md).
- **Security:** Do not open public issues for security vulnerabilities. Report them privately in accordance with [SECURITY.md](./SECURITY.md).
