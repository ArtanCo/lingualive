# LinguaLive

A self-hostable Persian ↔ English interpreted video-call prototype.

## Architecture (open-source-first)

- **Video/media:** self-hosted LiveKit OSS WebRTC server (Apache-2.0).
- **Speech recognition:** faster-whisper (MIT software license; verify model-weight terms separately).
- **Translation:** Argos Translate with separately installed Persian ↔ English language packages. The installer fails loudly if a direction is unavailable; each package license and quality must be checked before commercial use.
- **Speech synthesis:** Piper runtime with separately selected voice models. Every voice's MODEL_CARD/dataset license must be checked independently.
- **Orchestration:** Python FastAPI, WebSocket and Docker Compose.
- **No hosted AI inference keys or metered AI tokens are required.**

## Repository

- `infra/`: LiveKit + Redis + speech service Docker Compose configuration.
- `services/speech/`: STT, translation, TTS, room-token endpoint and WebSocket pipeline.
- `pages/`: browser client prototype.

## Run your own backend

See [infra/README.md](infra/README.md) and [docs/OPEN_SOURCE_STACK.md](docs/OPEN_SOURCE_STACK.md).

Quick start on a Linux host with Docker Compose:

1. Copy `.env.example` to `.env` and change all sample secrets.
2. Install license-cleared Argos packages and Piper voice files in the persistent model volume.
3. Start with `docker compose -f infra/docker-compose.yml up --build -d`.
4. Put the public HTTPS/WSS backend URL into the app's pre-call lobby.
5. Check `/health` on port 8000.

## Current implementation status

- Browser room client connects to a self-hosted LiveKit URL and obtains a short-lived token from the Python API.
- Browser can forward local microphone audio to the speech WebSocket in short recordings and play translated audio returned by the pipeline.
- FastAPI implements upload STT, translation, TTS, an end-to-end file pipeline and chunked WebSocket processing.
- This is an early prototype, not a production simultaneous interpreter. Chunked transcription adds several seconds of delay; audio routing, concurrency, echo cancellation, interruption handling, authentication, rate limiting, monitoring and real-device QA remain before public release.
- The repository does not include downloaded model weights or voice data.

## Security and commercial-use gate

Never expose LiveKit API secrets in the browser or commit them. Replace development secrets, use TLS/WSS, restrict CORS, add authentication and room authorization, and define audio retention/deletion controls before public launch. Preserve notices/attribution for every model and voice; software licenses do not automatically grant rights to downloaded weights or datasets.
