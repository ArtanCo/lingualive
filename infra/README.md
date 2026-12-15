# Self-hosted runtime

This stack uses the open-source LiveKit server, Redis, and a Python speech service. No hosted AI API key is required.

## Start

1. Install Docker Engine + Compose on a Linux host.
2. Copy the repo's `.env.example` to `.env`; replace the LiveKit dev secret in BOTH `.env` and `infra/livekit.yaml` so token signing and the media server match. Configure the public URL.
3. Put compatible Piper voice files under the Docker volume `model_data` (or mount a host directory in compose); verify each voice's MODEL_CARD and dataset license before commercial use.
4. Install Argos Translate language packages for both `fa->en` and `en->fa`. The app intentionally returns 503 until both routes are installed and licensed for your use.
5. Run `docker compose -f infra/docker-compose.yml up --build -d`.
6. Expose LiveKit UDP/TCP ports and HTTPS/WSS through a firewall/reverse proxy. Do not expose the development key or use the sample secret in production.
7. Check `http://localhost:8000/health`.

## Important limitations

The speech API includes upload-based STT → MT → TTS and a chunked WebSocket prototype. It is not yet a production LiveKit audio agent: browser audio-track forwarding, per-participant language routing, jitter buffering, echo control, interruption handling and latency tuning must be integrated and tested. Chunked transcription is not true simultaneous speech translation.

## Model policy

- STT runtime: faster-whisper (MIT code); Whisper model weights retain their own license terms.
- Translation: Argos Translate runtime; install a Persian↔English package only after checking that specific package's license and quality.
- TTS: Piper runtime; each voice model has its own dataset/model-card terms. The default paths are examples, not an assertion that those exact voices are cleared for commercial use.
- LiveKit server: Apache-2.0.
