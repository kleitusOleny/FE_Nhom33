# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.

## Demo Mode (Offline)

Run the app with a fully working chat UI and no backend:

```bash
npm run dev
# open http://localhost:5173/login?demo
```

Or set the environment variable:

```bash
VITE_DEMO_MODE=1 npm run dev
```

Any username/password works in demo mode. The chat is pre-seeded with 3 users, 1 room, and ~40 messages per conversation covering plain text, markdown, long messages, stickers, images, replies, and date separators.
