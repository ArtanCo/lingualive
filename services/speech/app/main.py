import io, os, tempfile, subprocess, wave
from pathlib import Path
from typing import Literal
from fastapi import FastAPI, File, Form, HTTPException, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from livekit import api
from faster_whisper import WhisperModel
import argostranslate.translate

app = FastAPI(title="LinguaLive Open Speech API", version="0.1.0")
origins = [x.strip() for x in os.getenv("CORS_ORIGINS", "*").split(",") if x.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=False, allow_methods=["*"], allow_headers=["*"])
whisper = None

def get_whisper():
    global whisper
    if whisper is None:
        whisper = WhisperModel(os.getenv("WHISPER_MODEL", "small"), device=os.getenv("MODEL_DEVICE", "cpu"), compute_type=os.getenv("WHISPER_COMPUTE_TYPE", "int8"))
    return whisper

def translate_text(text: str, source: str, target: str) -> str:
    langs = argostranslate.translate.get_installed_languages()
    src = next((x for x in langs if x.code == source), None)
    dst = next((x for x in langs if x.code == target), None)
    if not src or not dst:
        raise RuntimeError(f"Argos language package missing: {source}->{target}. Install and verify the package license first.")
    translation = src.get_translation(dst)
    if translation is None:
        raise RuntimeError(f"No installed translation route: {source}->{target}")
    return translation.translate(text)

def synthesize(text: str, language: str) -> bytes:
    voice = os.getenv("PIPER_VOICE_FA" if language == "fa" else "PIPER_VOICE_EN", "")
    if not voice or not Path(voice).exists():
        raise RuntimeError(f"Piper voice not configured for {language}; install a voice whose model card permits your intended use.")
    with tempfile.NamedTemporaryFile(suffix=".wav") as out:
        proc = subprocess.run(["python", "-m", "piper", "--model", voice, "--output_file", out.name], input=text.encode("utf-8"), capture_output=True, timeout=60)
        if proc.returncode:
            raise RuntimeError(proc.stderr.decode("utf-8", "ignore")[-800:])
        return Path(out.name).read_bytes()


class RoomTokenRequest(BaseModel):
    room: str = Field(min_length=3, max_length=64, pattern=r"^[a-zA-Z0-9_-]+$")
    identity: str = Field(min_length=3, max_length=64, pattern=r"^[a-zA-Z0-9_-]+$")
    display_name: str = Field(min_length=1, max_length=80)

@app.post("/v1/rooms/token")
async def room_token(body: RoomTokenRequest):
    key = os.getenv("LIVEKIT_API_KEY", "devkey")
    secret = os.getenv("LIVEKIT_API_SECRET", "devsecret-change-this-before-exposing")
    url = os.getenv("LIVEKIT_PUBLIC_URL", "ws://localhost:7880")
    token = api.AccessToken(key, secret).with_identity(body.identity).with_name(body.display_name).with_ttl(__import__("datetime").timedelta(minutes=10)).with_grants(api.VideoGrants(room_join=True, room=body.room, can_publish=True, can_subscribe=True, can_publish_data=True))
    return {"token": token.to_jwt(), "url": url, "room": body.room, "identity": body.identity}

class TranslateRequest(BaseModel):
    text: str = Field(min_length=1, max_length=4000)
    source: Literal["fa", "en"]
    target: Literal["fa", "en"]

@app.get("/health")
def health():
    return {"ok": True, "service": "lingualive-open-speech", "stt": "faster-whisper", "translation": "argos-translate", "tts": "piper", "models_loaded": whisper is not None}

@app.post("/v1/transcribe")
async def transcribe(file: UploadFile = File(...), language: str = Form("auto")):
    if language not in ("auto", "fa", "en"):
        raise HTTPException(400, "language must be auto, fa or en")
    raw = await file.read()
    if not raw:
        raise HTTPException(400, "empty audio")
    suffix = Path(file.filename or "audio.webm").suffix or ".webm"
    with tempfile.NamedTemporaryFile(suffix=suffix) as f:
        f.write(raw); f.flush()
        segments, info = get_whisper().transcribe(f.name, language=None if language == "auto" else language, vad_filter=True, beam_size=1)
        text = " ".join(s.text.strip() for s in segments).strip()
    return {"text": text, "language": info.language, "language_probability": info.language_probability}

@app.post("/v1/translate")
def translate(body: TranslateRequest):
    try:
        return {"text": translate_text(body.text, body.source, body.target), "source": body.source, "target": body.target}
    except RuntimeError as e:
        raise HTTPException(503, str(e))

@app.post("/v1/synthesize")
def tts(text: str = Form(..., min_length=1, max_length=2000), language: Literal["fa", "en"] = Form(...)):
    try:
        return __import__("fastapi").responses.Response(content=synthesize(text, language), media_type="audio/wav")
    except (RuntimeError, subprocess.TimeoutExpired) as e:
        raise HTTPException(503, str(e))

@app.post("/v1/pipeline")
async def pipeline(file: UploadFile = File(...), source: Literal["fa", "en"] = Form(...)):
    target = "en" if source == "fa" else "fa"
    raw = await file.read()
    suffix = Path(file.filename or "audio.webm").suffix or ".webm"
    with tempfile.NamedTemporaryFile(suffix=suffix) as f:
        f.write(raw); f.flush()
        segments, info = get_whisper().transcribe(f.name, language=source, vad_filter=True, beam_size=1)
        transcript = " ".join(s.text.strip() for s in segments).strip()
    if not transcript:
        return {"transcript": "", "translation": "", "audio_base64": None, "source": source, "target": target}
    translated = translate_text(transcript, source, target)
    audio = synthesize(translated, target)
    import base64
    return {"transcript": transcript, "translation": translated, "audio_base64": base64.b64encode(audio).decode(), "source": source, "target": target, "detected_language": info.language}

@app.websocket("/v1/stream")
async def stream(ws: WebSocket):
    await ws.accept()
    await ws.send_json({"type": "ready", "message": "Send binary audio chunks; each chunk is transcribed, translated and synthesized independently."})
    try:
        while True:
            data = await ws.receive_bytes()
            if not data:
                continue
            with tempfile.NamedTemporaryFile(suffix=".webm") as f:
                f.write(data); f.flush()
                segments, info = get_whisper().transcribe(f.name, vad_filter=True, beam_size=1)
                transcript = " ".join(s.text.strip() for s in segments).strip()
            if not transcript:
                await ws.send_json({"type": "empty"})
                continue
            source = "fa" if info.language == "fa" else "en"
            target = "en" if source == "fa" else "fa"
            translated = translate_text(transcript, source, target)
            audio = synthesize(translated, target)
            import base64
            await ws.send_json({"type": "translation", "transcript": transcript, "translation": translated, "source": source, "target": target, "audio_base64": base64.b64encode(audio).decode()})
    except WebSocketDisconnect:
        return
