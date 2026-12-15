import React, { useState } from 'react';
import styles from './_index.module.css';

export default function Home() {
  const [room, setRoom] = useState(false);
  const [lobby, setLobby] = useState(false);
  const [consent, setConsent] = useState(false);
  const [myLanguage, setMyLanguage] = useState('Persian');
  const [theirLanguage, setTheirLanguage] = useState('English');
  const [mic, setMic] = useState(true);
  const [camera, setCamera] = useState(true);
  const [dub, setDub] = useState(true);
  const [original, setOriginal] = useState(false);
  const [copied, setCopied] = useState(false);

  return <main className={styles.app}>
    <header className={styles.nav}>
      <a className={styles.brand} href="#top"><span className={styles.brandMark}>ll</span><span>lingua<span className={styles.brandAccent}>live</span></span></a>
      <div className={styles.navRight}><span className={styles.pill}><i/> Private beta</span><button className={styles.avatar}>S</button></div>
    </header>
    {!room && !lobby ? <section className={styles.home} id="top">
      <div className={styles.heroCopy}>
        <div className={styles.eyebrow}><span className={styles.spark}>✦</span> LANGUAGE SHOULD NEVER BE A WALL</div>
        <h1>Speak naturally.<br/><em>Understand</em> instantly.</h1>
        <p className={styles.lead}>A video call where everyone speaks their own language. LinguaLive translates and voices the conversation as it happens.</p>
        <div className={styles.heroActions}><button className={styles.primary} onClick={()=>setLobby(true)}>Start a demo call <span>↗</span></button><button className={styles.secondary} onClick={()=>document.getElementById('how')?.scrollIntoView({behavior:'smooth'})}>See how it works <span>↓</span></button></div>
        <div className={styles.trust}><span className={styles.avatarStack}><b>م</b><b>J</b><b>A</b></span><span><strong>Made for real conversations</strong><small>Persian ↔ English · More languages coming</small></span></div>
      </div>
      <div className={styles.visual}>
        <div className={`${styles.orbit} ${styles.orbitOne}`}/><div className={`${styles.orbit} ${styles.orbitTwo}`}/>
        <div className={styles.callCard}>
          <div className={styles.callTop}><span className={styles.liveDot}/> LIVE TRANSLATION <span className={styles.callTime}>00:18</span></div>
          <div className={styles.people}>
            <div className={`${styles.person} ${styles.personA}`}><div className={styles.personGlow}/><div className={styles.portrait}><span>م</span></div><div className={styles.personLabel}><b>Maryam</b><small>فارسی · Original</small></div></div>
            <div className={`${styles.person} ${styles.personB}`}><div className={styles.personGlow}/><div className={styles.portrait}><span>J</span></div><div className={styles.personLabel}><b>James</b><small>English · Dubbed</small></div></div>
          </div>
          <div className={styles.translation}><div className={styles.transHead}><span className={styles.soundIcon}>♫</span><span><b>Translated voice</b><small>Persian → English</small></span><span className={styles.wave}><i/><i/><i/><i/><i/><i/><i/><i/></span></div><p>“It’s wonderful to finally meet you.<br/>I’ve heard so much about your work.”</p></div>
          <div className={styles.miniControls}><span>◉</span><span>▣</span><span className={styles.activeControl}>♫</span><span>•••</span><span className={styles.endCall}>☎</span></div>
        </div>
        <div className={styles.floatTag}><span>✦</span> Your voice, their language</div>
      </div>
      <div className={styles.bottomStrip}><span><b>01</b> <strong>Natural voice</strong><small>Not robotic subtitles</small></span><span><b>02</b> <strong>Two-way understanding</strong><small>Both sides feel heard</small></span><span><b>03</b> <strong>Face-to-face</strong><small>Connection stays human</small></span></div>
    </section> : lobby ? <section className={styles.lobby}>
      <div className={styles.lobbyCard}><div className={styles.eyebrow}>BEFORE YOU CONNECT</div><h2>Make it <em>your</em> conversation.</h2><p className={styles.lobbyIntro}>Choose the languages for this demo and review how audio is handled.</p><div className={styles.languageRow}><label><span>You speak</span><select value={myLanguage} onChange={e=>setMyLanguage(e.target.value)}><option>Persian</option><option>English</option></select></label><span className={styles.swap}>↔</span><label><span>They speak</span><select value={theirLanguage} onChange={e=>setTheirLanguage(e.target.value)}><option>English</option><option>Persian</option></select></label></div><div className={styles.consentBox}><b>Privacy & demo notice</b><p>This preview simulates the call and translated audio. No real peer connection or speech processing is active yet. In a live version, audio would be processed by configured speech services.</p><label className={styles.consentCheck}><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> I understand this is a simulated demo.</label></div><div className={styles.lobbyActions}><button className={styles.secondary} onClick={()=>setLobby(false)}>Back</button><button className={styles.primary} disabled={!consent || myLanguage===theirLanguage} onClick={()=>{setLobby(false);setRoom(true)}}>Enter demo room ↗</button></div>{myLanguage===theirLanguage&&<small className={styles.validation}>Choose two different languages to continue.</small>}</div>
    </section> : <section className={styles.room}>
      <div className={styles.roomHeader}><div><div className={styles.eyebrow}>DEMO ROOM <span className={styles.demoBadge}>SIMULATED</span></div><h2>Persian <span>↔</span> English</h2></div><button className={styles.invite} onClick={()=>{setCopied(true);setTimeout(()=>setCopied(false),2200)}}>{copied?'✓ Invite copied':'↗ Invite a friend'}</button></div>
      <div className={styles.roomGrid}><div className={styles.videoTile}><div className={`${styles.tilePortrait} ${styles.self}`}><span>م</span></div><div className={styles.tileName}><span className={styles.liveDot}/> You · Persian <small>{mic?'Mic on':'Muted'}</small></div><span className={styles.tileBadge}>YOU</span></div><div className={`${styles.videoTile} ${styles.guest}`}><div className={`${styles.tilePortrait} ${styles.guestPortrait}`}><span>J</span></div><div className={styles.tileName}>James · English <small>Connected</small></div><span className={styles.guestTag}>INVITED</span></div></div>
      <div className={styles.translationBar}><div><span className={styles.soundIcon}>♫</span><span><b>Live dubbing</b><small>{dub?'Persian → English · English → Persian':'Translation paused'}</small></span></div><div className={styles.wave}><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div><span className={styles.simulated}>DEMO AUDIO</span></div>
      <div className={styles.controls}><button className={!mic?styles.controlOff:styles.control} onClick={()=>setMic(!mic)}>{mic?'🎙':'🔇'}<small>{mic?'Mute':'Unmute'}</small></button><button className={!camera?styles.controlOff:styles.control} onClick={()=>setCamera(!camera)}>{camera?'▣':'▧'}<small>{camera?'Camera':'Camera off'}</small></button><button className={dub?styles.controlActive:styles.control} onClick={()=>setDub(!dub)}>♫<small>{dub?'Dub on':'Dub off'}</small></button><button className={original?styles.controlActive:styles.control} onClick={()=>setOriginal(!original)}>◖<small>{original?'Original audio':'Hear original'}</small></button><button className={styles.hangup} onClick={()=>setRoom(false)}>☎<small>End call</small></button></div>
      <p className={styles.demoNote}>Prototype preview: call media and translated audio are simulated. Live peer-to-peer video and open-source speech models are the next integration milestone.</p>
    </section>}
    <section className={styles.how} id="how"><div className={styles.eyebrow}>A NEW KIND OF CONVERSATION</div><h2>Two languages.<br/><em>One connection.</em></h2><div className={styles.steps}><article><span>01</span><h3>Start a call</h3><p>Invite anyone with a simple link. No language lessons, no awkward pauses.</p></article><article><span>02</span><h3>Speak your way</h3><p>Talk in Persian. Your words are translated and voiced naturally in English.</p></article><article><span>03</span><h3>Feel understood</h3><p>Hear their words in your language and keep the conversation flowing.</p></article></div></section>
    <footer className={styles.footer}><a className={styles.brand} href="#top"><span className={styles.brandMark}>ll</span><span>lingua<span className={styles.brandAccent}>live</span></span></a><span>Built to bring people closer. <small>© LinguaLive · Prototype</small></span><span className={styles.footerStatus}><i/> Translation engine: not connected</span></footer>
  </main>;
}