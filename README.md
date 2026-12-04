# CodeLyrics_Project

Interactive **Code-Lyrics Video Studio** built with React + TypeScript + HTML5 Canvas (1080×1920 60fps) and Web Audio API.

## Features
- **Upload Your Own Song** (`.mp3`, `.wav`, `.mp4`, `.m4a`) + paste any lyrics.
- **Poetic TypeScript Styler**: automatically transforms plain song lyrics into expressive TypeScript syntax (`async function`, `await`, `throw`, `// comments`, `return`).
- **Dramatic 60fps Canvas Renderer**: macro zoom, whip-pan cursor tracking, bass-reactive camera shake, bokeh blur on inactive lines, glowing neon syntax highlighting, glass reflection, and VS Code autocomplete popups.
- **Sync Tools**: `-0.2s / +0.2s` live offset + **Tap Sync Mode (`T` / `Enter`)** + `lyrics.json` import/export.
- **Export Video**: record Canvas 60fps + Audio track directly to downloadable `.webm` video.
- **Optional `scripts/transcribe.py`**: generate word-level `lyrics.json` from any audio file using `faster-whisper`.

## Quick Start
```bash
npm install
npm run dev
```
