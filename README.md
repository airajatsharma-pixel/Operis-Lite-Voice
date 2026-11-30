# Operis Lite – Voice First

Hands-free AI assistant for the operating room. Say **“Hey Jarvis”** or tap the microphone to ask questions; Operis transcribes speech, calls the KSI agent, and speaks the reply.

This repository contains **only** the Voice-First product extracted for the hackathon. It is independent of the full Operis Lite platform.

## What it does

1. **Wake word** — openWakeWord listens locally in the browser for “Hey Jarvis”. No Picovoice key is required.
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

For a local or public hackathon demo, set `OPERIS_DEMO_MODE=true` (see below) and open [http://localhost:3000/voice](http://localhost:3000/voice). No sign-in is required.

To use Supabase accounts instead, leave `OPERIS_DEMO_MODE` unset or `false`, open [http://localhost:3000/login](http://localhost:3000/login), sign in, then use [http://localhost:3000/voice](http://localhost:3000/voice).

Allow the microphone when the browser prompts. Hey Jarvis runs on-device and does not need `PICOVOICE_ACCESS_KEY`.

## Environment variables

See `.env.example`. Required:

| Variable | Purpose |
| --- | --- |
| `OPERIS_DEMO_MODE` | `true` opens `/voice` without Supabase. Unset or `false` keeps login. Server-only. |
| `NEXT_PUBLIC_SUPABASE_URL` | Auth, used only when demo mode is off |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Auth, used only when demo mode is off |
| `N8N_KSI_AGENT_WEBHOOK_URL` | Agent replies |
| `OPENAI_API_KEY` | Whisper + TTS |
| `PICOVOICE_ACCESS_KEY` | Not used by the Voice-First page. Hey Jarvis does not read it. |

## Hackathon demo

Set this on your machine and in the Vercel project (Production and Preview). Do not prefix it with `NEXT_PUBLIC_`.

```bash
OPERIS_DEMO_MODE=true
```

With the flag on, `/` and `/login` redirect to `/voice`. The page uses a synthetic “Hackathon Judge” session. No patient records are loaded. The text chat API stays behind Supabase.

With the flag off or missing, `/voice` requires a Supabase session again.

Voice requests from the public demo are same-origin only and rate-limited. Limits are per server instance. Set a real `OPENAI_API_KEY` and `N8N_KSI_AGENT_WEBHOOK_URL` or spoken replies will report that those services are not configured. Hey Jarvis itself stays in the browser.

## Browser notes

- Use Chrome or Edge with HTTPS or `localhost`.
- Wake-word and recording both need microphone permission.
- If Hey Jarvis fails to load, tap the microphone. Tap-to-talk does not need the wake word.
