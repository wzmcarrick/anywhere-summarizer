# Anywhere Summarizer (Chrome, MV3)

Summarize / Translate / Rewrite any selected text with a draggable in‑page panel. Privacy‑first, API key stays local.

## Features

- Context menu & hotkey
- In‑page side panel (draggable)
- Modes: summarize, translate, simplify, expand, professional tone
- Configurable model / API base / language

## Setup

1. Clone this repo
2. Load as unpacked extension in Chrome (`chrome://extensions`)
3. Open **Options** and set your Groq API key

## Tech

- Manifest V3, background service worker
- Content script (panel), storage, contextMenus, commands
- OpenAI-compatible Chat Completions API (Groq default)

## Security

No server. Keys stored in `chrome.storage.local` only.

## Roadmap

- [ ] Multi‑selection & batch
- [ ] Summary granularity slider
- [ ] Preserve proper nouns in translation (toggle)
- [ ] Copy as Markdown/HTML
- [ ] Gemini / Claude / local LLM endpoints
- [ ] Unit tests + CI

## License

MIT
