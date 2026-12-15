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


## Current integration status
- LiveKit WebRTC room client and server-side short-lived access-token endpoint are implemented in the Floot prototype.
- Camera/microphone publishing and invite-by-room-link are wired when LiveKit Cloud credentials are securely connected.
- Speech-to-text, translation and translated TTS/dubbing remain explicitly unconnected; the UI does not claim these work.
- Set `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET` only in Floot's secure service connection. Never commit secrets.
