# LinguaLive open-source architecture

## Product rule
No OpenAI/Anthropic/Deepgram/Google/Azure inference APIs, no metered AI tokens, and no mandatory hosted media service. Run the media server and speech models on infrastructure controlled by the operator.

## Components
- Media: LiveKit OSS WebRTC SFU, self-hosted.
- STT: faster-whisper. MIT software license; model-weight licensing is separate.
- MT: Argos Translate with separately installed Persian↔English packages. Package availability, license and quality must be checked per package; the service fails closed when a route is missing.
- TTS: Piper, with per-voice model-card and dataset-license checks. Do not assume the runtime license grants rights to a voice.
- Transport: FastAPI HTTP + WebSocket speech service.

## Runtime flow
Participant audio → chunk/VAD → Whisper transcription → Argos translation → Piper speech → translated audio playback.
The current API implements file-based pipeline and a chunked WebSocket proof of concept. Production-grade LiveKit track ingestion/publication is a separate integration milestone and must not be advertised as complete.

## Deployment and security
- Self-hosted LiveKit key/secret live only in server environment.
- TLS/WSS required for public deployments.
- Restrict CORS, add authentication and per-room authorization before public release.
- Add rate limiting, retention controls, deletion policy and explicit consent.
- Use licensed voice models and preserve required attribution.
- Keep model downloads out of Git; use persistent model volumes.

## License gate
Before commercial deployment, archive the exact model card/license for every Whisper model, Argos language package and Piper voice. A repository's software license does not automatically cover downloaded weights or datasets.
