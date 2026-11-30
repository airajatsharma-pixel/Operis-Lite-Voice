# Operis Lite – Voice First

Hands-free AI assistant for the operating room. Say **“Hey Operis”** or tap the microphone to ask questions; Operis transcribes speech, calls the KSI agent, and speaks the reply.

This repository contains **only** the Voice-First product extracted for the hackathon. It is independent of the full Operis Lite platform.

## What it does

1. **Wake word** — Picovoice Porcupine listens locally for “Hey Operis”.
2. **Microphone** — tap-to-talk or wake-word starts a recording turn with VAD.
3. **Speech-to-text** — OpenAI Whisper via `/api/ai/operis-agent/voice`.
4. **Agent** — n8n KSI webhook (`operis-ksi-agent`) returns the answer.
5. **Text-to-speech** — OpenAI TTS plays the spoken reply in the browser.

## Setup

```bash
npm install
cp .env.example .env.local
```

Fill `.env.local` with your keys (never commit that file). Then:

```bash
npm run dev
```

Open [http://localhost:3000/login](http://localhost:3000/login), sign in, then use [http://localhost:3000/voice](http://localhost:3000/voice).

Allow the microphone when the browser prompts. Picovoice AccessKey domains must include `localhost`.

## Environment variables

See `.env.example`. Required:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Auth |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Auth |
| `N8N_KSI_AGENT_WEBHOOK_URL` | Agent replies |
| `OPENAI_API_KEY` | Whisper + TTS |
| `PICOVOICE_ACCESS_KEY` | Hey Operis (after login) |

## Browser notes

- Use Chrome or Edge with HTTPS or `localhost`.
- Wake-word and recording both need microphone permission.
- If Picovoice is not configured, tap-to-talk still works.
