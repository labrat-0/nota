<div align="center">

<a href="https://ratlabs.tech"><img src="https://raw.githubusercontent.com/labrat-0/nota/main/.github/ratlabs-banner.svg?v=202611290858" alt="RatLabs · Nota" width="100%"></a>

![typescript](https://img.shields.io/badge/typescript-svelte-24283b?style=for-the-badge&labelColor=1a1b26&color=24283b&logo=svelte&logoColor=7aa2f7)
![data](https://img.shields.io/badge/data-local--first-24283b?style=for-the-badge&labelColor=1a1b26&color=24283b)
![license](https://img.shields.io/badge/license-MIT-24283b?style=for-the-badge&labelColor=1a1b26&color=24283b)
[![ratlabs](https://img.shields.io/badge/ratlabs-lab-24283b?style=for-the-badge&labelColor=1a1b26&color=24283b)](https://ratlabs.tech)

</div>

<div align="center">

# ✍️ Nota

### A fast, local-first markdown editor in your browser.

**Write. Preview. Export. Done, entirely on your machine.**

![PWA](https://img.shields.io/badge/PWA-installable-blueviolet)
![BYOK AI](https://img.shields.io/badge/AI-bring%20your%20own%20key-black)
![License](https://img.shields.io/badge/license-MIT-green)

</div>

---

## What is Nota?

Nota is a distraction-free **markdown editor that runs fully in your browser**: no account, no sign-up, no telemetry, no server. Open it, write, and your words
stay on *your* machine.

It's a single static web app. Clone it, run it, and everything works offline:
live preview, 40+ templates, a visual table editor, focus mode, DOCX import,
PDF/Markdown export, and optional AI that fills in templates using *your own*
API key.

There is no backend and nothing to host. The editor for people who love markdown
and hate friction.

---

## Features

| | |
|---|---|
| ⚡ **Instant** | Loads in a blink. Static app, no onboarding, cursor's already blinking. |
| 👁️ **Live preview** | Rendered markdown side-by-side as you type, with word/character counts. |
| 🔒 **Yours by default** | Files live in your browser storage and on *your* disk via the File System Access API. Nothing leaves your machine. |
| 📐 **40+ templates** | Meeting notes, READMEs, blog posts, specs, and more. |
| ▦ **Visual table editor** | Build GFM tables without counting pipes. |
| 🎯 **Focus mode** | Word-goal tracking to hit your daily target. |
| 📥 **DOCX → Markdown** | Drop in a Word doc, get clean markdown out (mammoth.js, client-side). |
| 📦 **Export** | One click to `.md` or **PDF** (via the browser print dialog). |
| 🧠 **AI, on your terms (BYOK)** | Bring your own key (OpenAI, Anthropic, OpenRouter, or any compatible endpoint). Your key stays in your browser. |
| 🌙 **Dark mode** | Of course. |
| 📱 **Installable PWA** | Add to home screen. Works offline. Feels native. |

---

## Run it locally

You need [Node.js](https://nodejs.org) 18+ and npm.

```bash
git clone <your-fork-url>
cd nota
npm install
npm run dev            # http://localhost:5173
```

That's it, open the URL and start writing.

To produce a static bundle you can host anywhere (or just open from disk):

```bash
npm run build          # outputs to ./build
npm run preview        # serve the production build locally
```

The build in `./build` is plain static files, drop them on any static host
(Netlify, GitHub Pages, an S3 bucket, your own box) or serve them locally.

---

## AI template-fill (optional, bring your own key)

AI is entirely opt-in and runs **directly from your browser to your provider**: no key ever touches a server.

1. Open **Settings** (gear icon).
2. Choose a provider: OpenAI, Anthropic, OpenRouter, or a custom OpenAI-compatible endpoint.
3. Paste your API key.

The key is stored in your browser's `localStorage`. You pay your provider
directly; Nota takes no cut and sees nothing.

---

## Development

```bash
npm test               # run the vitest suite
npm run check          # svelte-check (types + a11y)
```

---

## Tech stack

`SvelteKit 2` · `Svelte 5 runes` · `CodeMirror 6` · `marked` · `mammoth.js` ·
`vite-plugin-pwa` · `@sveltejs/adapter-static`

Lean, static, offline-first.

---

## License

[MIT](./LICENSE), use it, fork it, ship it.

---

<div align="center">

<a href="https://github.com/labrat-0"><img src="https://raw.githubusercontent.com/labrat-0/nota/main/.github/ratlabs-footer.svg?v=202611290858" alt="Loss is nothing else but change, and change is Nature's delight. Marcus Aurelius" width="100%"></a>

<sub>Built by <a href="https://github.com/labrat-0">Mick Donahue</a> at <a href="https://ratlabs.tech">RatLabs</a> · <a href="https://mickdonahue.io">write-ups</a></sub>

</div>
