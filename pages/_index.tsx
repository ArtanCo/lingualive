import React, { useEffect, useRef, useState } from 'react';
import { Room, RoomEvent, Track, type RemoteTrack, type RemoteTrackPublication, type RemoteParticipant } from 'livekit-client';
import styles from './_index.module.css';

export default function Home() {
  const [room, setRoom] = useState(false);
  const [lobby, setLobby] = useState(false);
  const [consent, setConsent] = useState(false);
  const [myLanguage, setMyLanguage] = useState('Persian');
  const [theirLanguage, setTheirLanguage] = useState('English');
  const [backendUrl, setBackendUrl] = useState(() => typeof window !== 'undefined' ? window.localStorage.getItem('lingualive-server-url') || '' : '');
  const [mic, setMic] = useState(true);
  const [camera, setCamera] = useState(true);
  const [dub, setDub] = useState(true);
  const [original, setOriginal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [remoteVideoActive, setRemoteVideoActive] = useState(false);
  const [localVideoActive, setLocalVideoActive] = useState(false);
  const [liveStatus, setLiveStatus] = useState<'idle'|'connecting'|'live'|'demo'|'error'>('idle');
  const [liveMessage, setLiveMessage] = useState('Waiting to connect');
  const [lastTranslation, setLastTranslation] = useState('');
  const [lastTranscript, setLastTranscript] = useState('');
  const speechSocketRef = useRef<WebSocket|null>(null);
  const translatedPlayerRef = useRef<HTMLAudioElement|null>(null);
  const dubRef = useRef(dub);
  const [roomName] = useState(() => {
    if (typeof window !== 'undefined') return new URLSearchParams(window.location.search).get('room') || 'll-' + Math.random().toString(36).slice(2,10);
    return 'll-preview';
  });
  const liveRoomRef = useRef<Room|null>(null);
  const localVideoRef = useRef<HTMLVideoElement|null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement|null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement|null>(null);

  useEffect(() => {
    if (!room || !consent) return;
    let cancelled = false;
    let current: Room | null = null;
    const start = async () => {
      setLiveStatus('connecting');
      setLiveMessage('Preparing secure media connection…');
      try {
        const identity = 'guest-' + Math.random().toString(36).slice(2,10);
        if (!backendUrl.trim()) throw new Error('Enter your self-hosted LinguaLive server URL in the lobby first.');
        const apiBase = backendUrl.trim().replace(/\/+$/, '');
        const tokenResponse = await fetch(apiBase + '/v1/rooms/token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ room: roomName, identity, display_name: myLanguage === 'Persian' ? 'Persian guest' : 'English guest' }) });
        if (!tokenResponse.ok) throw new Error('Self-hosted server token request failed (' + tokenResponse.status + '). Check server URL and CORS.');
        const credentials = await tokenResponse.json() as { url: string; token: string };
        if (cancelled) return;
        current = new Room({ adaptiveStream: true, dynacast: true });
        liveRoomRef.current = current;
        current.on(RoomEvent.TrackSubscribed, (track: RemoteTrack, _publication: RemoteTrackPublication, _participant: RemoteParticipant) => {
          if (track.kind === Track.Kind.Video && remoteVideoRef.current) { track.attach(remoteVideoRef.current); setRemoteVideoActive(true); }
          if (track.kind === Track.Kind.Audio && remoteAudioRef.current) track.attach(remoteAudioRef.current);
        });
        current.on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => { track.detach(); if (track.kind === Track.Kind.Video) setRemoteVideoActive(false); });
        current.on(RoomEvent.Disconnected, () => { if (!cancelled) { setLiveStatus('demo'); setLiveMessage('Call disconnected · preview controls only'); } });
        await current.connect(credentials.url, credentials.token);
        if (cancelled) { await current.disconnect(); return; }
        await current.localParticipant.setCameraEnabled(camera);
        await current.localParticipant.setMicrophoneEnabled(mic);
        const videoPublication = Array.from(current.localParticipant.videoTrackPublications.values()).find(p => p.track);
        if (videoPublication?.track && localVideoRef.current) { videoPublication.track.attach(localVideoRef.current); setLocalVideoActive(true); }
        setLiveStatus('live');
        setLiveMessage('Self-hosted WebRTC connected · starting open-source speech pipeline');
        const socketUrl = apiBase.replace(/^http/, 'ws') + '/v1/stream';
        const speechSocket = new WebSocket(socketUrl);
        speechSocketRef.current = speechSocket;
        speechSocket.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);
            if (payload.type === 'translation') {
              setLastTranscript(payload.transcript || '');
              setLastTranslation(payload.translation || '');
              if (payload.audio_base64 && dubRef.current) {
                if (!translatedPlayerRef.current) translatedPlayerRef.current = new Audio();
                translatedPlayerRef.current.src = 'data:audio/wav;base64,' + payload.audio_base64;
                void translatedPlayerRef.current.play().catch(() => setLiveMessage('Translation ready · tap the page once to enable audio playback'));
              }
            }
          } catch { /* ignore malformed service messages */ }
        };
        speechSocket.onerror = () => setLiveMessage('Video connected · speech WebSocket unavailable; check the speech service');
        const audioPub = Array.from(current.localParticipant.audioTrackPublications.values()).find(p => p.track);
        const mediaTrack = audioPub?.track?.mediaStreamTrack;
        if (mediaTrack && typeof MediaRecorder !== 'undefined') {
          const audioStream = new MediaStream([mediaTrack]);
          let stopped = false;
          let timer: ReturnType<typeof setTimeout> | null = null;
          let recorder: MediaRecorder | null = null;
          const recordNext = () => {
            if (stopped || speechSocket.readyState !== WebSocket.OPEN) return;
            try {
              recorder = new MediaRecorder(audioStream);
              const chunks: Blob[] = [];
              recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
              recorder.onstop = () => {
                const blob = new Blob(chunks, { type: recorder?.mimeType || 'audio/webm' });
                if (blob.size && speechSocket.readyState === WebSocket.OPEN) speechSocket.send(blob);
                if (!stopped) timer = setTimeout(recordNext, 120);
              };
              recorder.start();
              timer = setTimeout(() => { if (recorder?.state === 'recording') recorder.stop(); }, 4000);
            } catch { setLiveMessage('Video connected · this browser cannot stream microphone chunks to the speech engine'); }
          };
          speechSocket.onopen = () => recordNext();
          speechSocket.addEventListener('close', () => { stopped = true; if (timer) clearTimeout(timer); if (recorder?.state === 'recording') recorder.stop(); });
        }
      } catch (e) {
        if (cancelled) return;
        const message = e instanceof Error ? e.message : 'Live connection could not be established';
        setLiveStatus(message.includes('credentials') || message.includes('503') ? 'demo' : 'error');
        setLiveMessage(message);
      }
    };
    void start();
    return () => { cancelled = true; const socket = speechSocketRef.current; if (socket) socket.close(); speechSocketRef.current = null; if (translatedPlayerRef.current) translatedPlayerRef.current.pause(); if (current) void current.disconnect(); liveRoomRef.current = null; };
  }, [room, consent, roomName, myLanguage, backendUrl]);

  useEffect(() => { const r=liveRoomRef.current; if(r && r.state==='connected') void r.localParticipant.setMicrophoneEnabled(mic).catch(()=>{}); }, [mic]);
  useEffect(() => { const r=liveRoomRef.current; if(r && r.state==='connected') void r.localParticipant.setCameraEnabled(camera).catch(()=>{}); }, [camera]);
  useEffect(() => { if (typeof window !== 'undefined') window.localStorage.setItem('lingualive-server-url', backendUrl); }, [backendUrl]);
  useEffect(() => { if (remoteAudioRef.current) remoteAudioRef.current.muted = !original; }, [original]);
  useEffect(() => { dubRef.current = dub; if (!dub && translatedPlayerRef.current) translatedPlayerRef.current.pause(); }, [dub]);

  return <main className={styles.app}>
    <header className={styles.nav}>
      <a className={styles.brand} href="#top"><span className={styles.brandMark}>ll</span><span>lingua<span className={styles.brandAccent}>live</span></span></a>
      <div className={styles.navRight}><span className={styles.pill}><i/> Private beta</span><button className={styles.avatar}>S</button></div>
    </header>
    {!room && !lobby ? <section className={styles.home} id="top">
      <div className={styles.heroCopy}>
        <div className={styles.eyebrow}><span className={styles.spark}>✦</span> LANGUAGE SHOULD NEVER BE A WALL</div>
        <h1>Speak naturally.<br/><em>Understand</em> instantly.</h1>
        <p className={styles.lead}>A video call where everyone speaks their own language. LinguaLive is being built to translate and voice conversations in real time.</p>
        <div className={styles.heroActions}><button className={styles.primary} onClick={()=>setLobby(true)}>Start a call <span>↗</span></button><button className={styles.secondary} onClick={()=>document.getElementById('how')?.scrollIntoView({behavior:'smooth'})}>See how it works <span>↓</span></button></div>
        <div className={styles.trust}><span className={styles.avatarStack}><b>م</b><b>J</b><b>A</b></span><span><strong>Made for real conversations</strong><small>Persian ↔ English · More languages coming</small></span></div>
      </div>
      <div className={styles.visual}>
        <div className={`${styles.orbit} ${styles.orbitOne}`}/><div className={`${styles.orbit} ${styles.orbitTwo}`}/>
        <div className={styles.callCard}>
          <div className={styles.callTop}><span className={styles.liveDot}/> LIVE TRANSLATION <span className={styles.callTime}>Preview</span></div>
          <div className={styles.people}>
            <div className={`${styles.person} ${styles.personA}`}><div className={styles.personGlow}/><div className={styles.portrait}><span>م</span></div><div className={styles.personLabel}><b>Persian speaker</b><small>فارسی · Original</small></div></div>
            <div className={`${styles.person} ${styles.personB}`}><div className={styles.personGlow}/><div className={styles.portrait}><span>J</span></div><div className={styles.personLabel}><b>English speaker</b><small>English · Target</small></div></div>
          </div>
          <div className={styles.translation}><div className={styles.transHead}><span className={styles.soundIcon}>♫</span><span><b>Translated voice</b><small>Speech pipeline planned</small></span><span className={styles.wave}><i/><i/><i/><i/><i/><i/><i/><i/></span></div><p>Live speech recognition, translation and synthesized dubbing are being integrated.</p></div>
          <div className={styles.miniControls}><span>◉</span><span>▣</span><span className={styles.activeControl}>♫</span><span>•••</span><span className={styles.endCall}>☎</span></div>
        </div>
        <div className={styles.floatTag}><span>✦</span> Your voice, their language</div>
      </div>
      <div className={styles.bottomStrip}><span><b>01</b> <strong>Natural voice</strong><small>Designed for spoken translation</small></span><span><b>02</b> <strong>Two-way understanding</strong><small>Persian ↔ English</small></span><span><b>03</b> <strong>Face-to-face</strong><small>Connection stays human</small></span></div>
    </section> : lobby ? <section className={styles.lobby}>
      <div className={styles.lobbyCard}><div className={styles.eyebrow}>BEFORE YOU CONNECT</div><h2>Make it <em>your</em> conversation.</h2><p className={styles.lobbyIntro}>Choose your languages and consent to connecting camera and microphone.</p><div className={styles.languageRow}><label><span>You speak</span><select value={myLanguage} onChange={e=>setMyLanguage(e.target.value)}><option>Persian</option><option>English</option></select></label><span className={styles.swap}>↔</span><label><span>They speak</span><select value={theirLanguage} onChange={e=>setTheirLanguage(e.target.value)}><option>English</option><option>Persian</option></select></label></div><label className={styles.serverField}><span>Your self-hosted server URL</span><input type="url" value={backendUrl} onChange={e=>setBackendUrl(e.target.value)} placeholder="https://lingualive.your-domain.com" /></label><div className={styles.consentBox}><b>Privacy & connection notice</b><p>The app connects directly to the self-hosted server URL you enter below. Your server issues a short-lived room token and runs open-source speech components. No hosted AI API key is used.</p><label className={styles.consentCheck}><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> I consent to camera/microphone access and understand translation is not enabled.</label></div><div className={styles.lobbyActions}><button className={styles.secondary} onClick={()=>setLobby(false)}>Back</button><button className={styles.primary} disabled={!consent || myLanguage===theirLanguage || !backendUrl.trim()} onClick={()=>{setLobby(false);setRoom(true)}}>Connect to room ↗</button></div>{myLanguage===theirLanguage&&<small className={styles.validation}>Choose two different languages to continue.</small>}</div>
    </section> : <section className={styles.room}>
      <div className={styles.roomHeader}><div><div className={styles.eyebrow}>VIDEO ROOM <span className={styles.demoBadge}>{liveStatus==='live'?'SELF-HOSTED LIVEKIT':liveStatus==='connecting'?'CONNECTING':liveStatus==='error'?'CONNECTION ERROR':'SIMULATED / NOT CONNECTED'}</span></div><h2>{myLanguage} <span>↔</span> {theirLanguage}</h2></div><button className={styles.invite} onClick={async()=>{const link=window.location.origin+'/?room='+encodeURIComponent(roomName);try{await navigator.clipboard.writeText(link);setCopied(true)}catch{setLiveMessage('Invite link: '+link);setCopied(false)} }}>{copied?'✓ Invite copied':'↗ Invite a friend'}</button></div>
      <div className={styles.connectionBanner}>{liveStatus==='live'?'Self-hosted LiveKit media is connected. Speech processing is not yet attached to the live audio track.':liveStatus==='connecting'?'Requesting secure room token and connecting media…':liveMessage}</div>
      <div className={styles.roomGrid}><div className={styles.videoTile}><video ref={localVideoRef} autoPlay playsInline muted className={localVideoActive?styles.liveVideo:styles.liveVideoHidden}/>{!localVideoActive&&<div className={`${styles.tilePortrait} ${styles.self}`}><span>م</span></div>}<div className={styles.tileName}><span className={styles.liveDot}/> You · {myLanguage} <small>{mic?'Mic on':'Muted'}</small></div><span className={styles.tileBadge}>YOU</span></div><div className={`${styles.videoTile} ${styles.guest}`}><video ref={remoteVideoRef} autoPlay playsInline className={remoteVideoActive?styles.liveVideo:styles.liveVideoHidden}/>{!remoteVideoActive&&<div className={`${styles.tilePortrait} ${styles.guestPortrait}`}><span>J</span></div>}<div className={styles.tileName}>Guest · {theirLanguage}<small>{liveStatus==='live'?'Waiting for other participant':'Not connected'}</small></div><span className={styles.guestTag}>{liveStatus==='live'?'ROOM':'SHARE LINK'}</span></div></div><audio ref={remoteAudioRef} autoPlay/>
      <div className={styles.translationBar}><div><span className={styles.soundIcon}>♫</span><span><b>Translation engine</b><small>{lastTranslation ? lastTranslation : dub?'Waiting for translated speech…':'Translation paused'}</small></span></div><div className={styles.wave}><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div><span className={styles.simulated}>NOT CONNECTED</span></div>
      <div className={styles.controls}><button className={!mic?styles.controlOff:styles.control} onClick={()=>setMic(!mic)}>{mic?'🎙':'🔇'}<small>{mic?'Mute':'Unmute'}</small></button><button className={!camera?styles.controlOff:styles.control} onClick={()=>setCamera(!camera)}>{camera?'▣':'▧'}<small>{camera?'Camera':'Camera off'}</small></button><button className={dub?styles.controlActive:styles.control} onClick={()=>setDub(!dub)}>♫<small>{dub?'Dub on':'Dub off'}</small></button><button className={original?styles.controlActive:styles.control} onClick={()=>setOriginal(!original)}>◖<small>{original?'Original audio':'Hear original'}</small></button><button className={styles.hangup} onClick={()=>{setRoom(false);setLiveStatus('idle')}}>☎<small>End call</small></button></div>
      <p className={styles.demoNote}>{lastTranscript ? 'Original: ' + lastTranscript + ' · ' : ''}Audio is sent in short chunks to your own speech server for transcription, translation and TTS. Expect several seconds of delay in this prototype; not production-grade simultaneous dubbing.</p>
    </section>}
    <section className={styles.how} id="how"><div className={styles.eyebrow}>A NEW KIND OF CONVERSATION</div><h2>Two languages.<br/><em>One connection.</em></h2><div className={styles.steps}><article><span>01</span><h3>Start a call</h3><p>Create a room and invite someone with its private room link.</p></article><article><span>02</span><h3>Speak your way</h3><p>The planned speech pipeline transcribes, translates and synthesizes speech.</p></article><article><span>03</span><h3>Feel understood</h3><p>Hear translated speech while keeping the original audio available.</p></article></div></section>
    <footer className={styles.footer}><a className={styles.brand} href="#top"><span className={styles.brandMark}>ll</span><span>lingua<span className={styles.brandAccent}>live</span></span></a><span>Built to bring people closer. <small>© LinguaLive · MVP</small></span><span className={styles.footerStatus}><i/> {liveStatus==='live'?'Self-hosted media · Speech integration pending':'Translation engine: not connected'}</span></footer>
  </main>;
}