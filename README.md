# LinguaLive

A Persian ↔ English real-time interpreted video-call MVP concept, built for founder demos and investor validation.

## Current status

This repository is being initialized alongside the Floot UI prototype. The current demo interface is simulated: it does not yet provide real peer-to-peer video, speech recognition, machine translation, or synthesized dubbing.

## Planned architecture

- WebRTC media transport (LiveKit)
- Streaming speech-to-text adapter (evaluate faster-whisper)
- Translation adapter (license-verified Persian/English model)
- Text-to-speech adapter for natural dubbed audio
- Server-side orchestration; never expose provider credentials in client code

## Product goals

- Persian (fa) ↔ English (en)
- Two-way speech translation and natural voice dubbing
- Original-audio toggle, mute, camera, invite and call controls
- Clear privacy/consent and simulated-vs-live indicators

## Next milestone

Bring the React prototype source into this repository, then implement the backend adapter interfaces and a real LiveKit test call. Verify model and dataset licenses before selecting production inference components.
