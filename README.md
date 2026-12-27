<div align="center">

<a href="https://github.com/labrat-0/nota"><img src="https://cdn.jsdelivr.net/gh/labrat-0/nota@f0cc880d6048c77c0ed38c3ff822b90f2ddbc4ba/.github/hero.svg" alt="Nota: A fast markdown editor in your browser." width="100%"></a>

<a href="https://ratlabs.tech"><img src="https://cdn.jsdelivr.net/gh/labrat-0/nota@f0cc880d6048c77c0ed38c3ff822b90f2ddbc4ba/.github/badges.svg" alt="typescript: svelte, data: local-first, license: MIT, ratlabs: lab" width="641"></a>

</div>

<h1 align="center">Nota</h1>

<p align="center"><b>Write. Preview. Export. Done, entirely on your machine.</b></p>

<p align="center">
<a href="#features"><b>Features</b></a> ·
<a href="#run-it-locally"><b>Run it</b></a> ·
<a href="#ai-template-fill-optional-bring-your-own-key"><b>AI fill</b></a> ·
<a href="#tech-stack"><b>Tech stack</b></a>
</p>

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
| **Instant** | Loads in a blink. Static app, no onboarding, cursor's already blinking. |
| **Live preview** | Rendered markdown side-by-side as you type, with word/character counts. |
| **Yours by default** | Files live in your browser storage and on *your* disk via the File System Access API. Nothing leaves your machine. |
| **40+ templates** | Meeting notes, READMEs, blog posts, specs, and more. |
| **Visual table editor** | Build GFM tables without counting pipes. |
| **Focus mode** | Word-goal tracking to hit your daily target. |
| **DOCX → Markdown** | Drop in a Word doc, get clean markdown out (mammoth.js, client-side). |
| **Export** | One click to `.md` or **PDF** (via the browser print dialog). |
| **AI, on your terms (BYOK)** | Bring your own key (OpenAI, Anthropic, OpenRouter, or any compatible endpoint). Your key stays in your browser. |
| **Dark mode** | Of course. |
| **Installable PWA** | Add to home screen. Works offline. Feels native. |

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

<a href="https://github.com/labrat-0"><img src="https://cdn.jsdelivr.net/gh/labrat-0/nota@f0cc880d6048c77c0ed38c3ff822b90f2ddbc4ba/.github/ratlabs-footer.svg" alt="Loss is nothing else but change, and change is Nature's delight. Marcus Aurelius" width="100%"></a>

<sub>Built by <a href="https://github.com/labrat-0">Mick Donahue</a> at <a href="https://ratlabs.tech">RatLabs</a> · <a href="https://mickdonahue.io">write-ups</a></sub>

</div>
