# LinguaLive MVP architecture

## Current prototype
The React landing page and demo room are UI-only. Call media, transcript, translated text and audio are simulated. No live inference or peer connection is implemented yet.

## Proposed real-time pipeline
1. Browser obtains microphone/camera permission and joins a LiveKit room using a short-lived server-issued token.
2. Server-side audio worker consumes participant audio streams and runs streaming speech recognition (evaluate faster-whisper and latency/compute requirements).
3. Translation adapter converts Persian ↔ English text. Select a model only after verifying its code, weights, and dataset licenses for the intended commercial use.
4. TTS adapter generates translated speech; playback is synchronized with call audio. Include interruption, buffering, and original-audio controls.
5. UI reports actual connection, transcript, latency, and processing state; no simulated indicators in production.

## Security and privacy
- Keep LiveKit API secret and inference credentials exclusively server-side.
- Issue short-lived room tokens; validate room membership and permissions.
- Obtain explicit consent before recording/processing audio; default to no retention.
- Document data residency, retention, deletion, and subprocessors before a public beta.
- Do not claim end-to-end encryption for translated processing unless the architecture supports it.

## Deployment prerequisites
A backend service, media server/cloud, and GPU or managed inference capacity may be needed. Configure secrets in deployment environment variables, not `.env` committed to Git. `.env.example` contains placeholders only.
