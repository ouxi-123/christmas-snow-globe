/**
 * The six stereo recordings are embedded for offline playback. The clock,
 * sleigh, winter air, bells and short reflections are synthesized live.
 */
import jingle from '../assets/music/jingle-bells.mp3';
import night from '../assets/music/silent-night.mp3';
import halls from '../assets/music/deck-the-halls.mp3';
import tree from '../assets/music/o-christmas-tree.mp3';
import wish from '../assets/music/we-wish-you.mp3';
import letters from '../assets/MusicLoop.mp3';

const playlist = [
  { title: '铃儿响叮当', data: jingle },
  { title: '平安夜', data: night },
  { title: '装饰大厅', data: halls },
  { title: '圣诞树', data: tree },
  { title: '祝你圣诞快乐', data: wish },
  // The original loop is 1.4 LU louder and ends on a sustained chord.
  { title: 'Winter Letters', data: letters, gain: .85, fade: 2.2 },
];

function base64ToArrayBuffer(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

const TAU = 2*Math.PI;
const clamp = (x,a=0,b=1) => Math.min(b,Math.max(a,x));
const pitch = m => 440*2**((m-69)/12);
function scale(ctx,amount,out) {
  const g=ctx.createGain();
  g.gain.value=amount;
  if(out) g.connect(out);
  return g;
}
function filter(ctx,type,hz,q=.707) {
  const f=ctx.createBiquadFilter();
  f.type=type; f.frequency.value=hz; f.Q.value=q;
  return f;
}
function panner(ctx,side) {
  const n=ctx.createStereoPanner();
  n.pan.value=clamp(side,-1,1);
  return n;
}
function approach(param,value,t,tau) {
  param.cancelScheduledValues(t);
  param.setTargetAtTime(value,t,tau);
}
function meter(analyser,data) {
  if (!analyser) return 0;
  analyser.getFloatTimeDomainData(data);
  let ss=0;
  for (const v of data) ss+=v*v;
  return Math.sqrt(ss/data.length);
}

// Measured in seconds, not frames, so the indoor and outdoor timing is
// independent of the renderer's frame rate and the user's sound device.
function chamber(ctx) {
  const sr=ctx.sampleRate, b=ctx.createBuffer(2,Math.ceil(sr*1.41),sr);
  for(let ch=0;ch<2;ch++) {
    const x=b.getChannelData(ch);
    let last=0,dc=0,sum=0;
    for (let i=Math.ceil(sr*.025);i<x.length;i++) {
      const t=i/sr-.025;
      last+=.45*((Math.random()*2-1)-last);
      dc+=.014*(last-dc);
      x[i]=(last-dc)*clamp(t/.052)*Math.exp(-5.9*t);
      sum+=x[i]*x[i];
    }
    const g=.84/Math.sqrt(sum);
    for(let i=0;i<x.length;i++) x[i]*=g;
    for(const [t,a] of [[.019,.28],[.027,.23],[.038,.15],[.057,.14],[.085,.09]]) {
      x[Math.round((t+.003*ch+Math.random()*.002)*sr)]+=a;
    }
  }
  const conv=ctx.createConvolver();
  conv.normalize=false;
  conv.buffer=b;
  return conv;
}

export class SpatialChristmasAudio {
  constructor() {
    this.ctx=null;
    this.muted=false;
    this.playing=false;
    this.immersion=0;
    this.musicRequest=0;
    this.musicEl=null;
    this.musicUrl=null;
    this.trackIndex=0;
    this.usingBuffer=false;
    this.sampleCache=new Map();
    this.nextField=0;
    this.lastBoom=-1;
    this.nextTick=0;
    this.tickCount=0;
    this.nextBell=0;
    this.nextFallback=0;
    this._bindWeChat();
  }

  _bindWeChat() {
    if (typeof document==='undefined') return;
    const retry=()=>this.ensureRunning();
    document.addEventListener('WeixinJSBridgeReady',retry,false);
  }

  _setPlaybackSession() {
    try {
      if (typeof navigator!=='undefined' && navigator.audioSession && navigator.audioSession.type!=='playback') {
        navigator.audioSession.type='playback';
      }
    } catch {}
  }

  _musicVolume() {
    if(this.muted) return 0;
    const track=playlist[this.trackIndex], el=this.musicEl;
    const fade=track.fade && Number.isFinite(el?.duration)
      ? clamp((el.duration-el.currentTime)/track.fade) : 1;
    return (.56+.32*this.immersion)*(track.gain??1)*fade;
  }

  _nextTrack(token) {
    if(!this.playing || token!==this.musicRequest) return;
    this.trackIndex=(this.trackIndex+1)%playlist.length;
    this._playTrack();
  }

  _playTrack() {
    const token=++this.musicRequest;
    this.fallback=false;
    if(this.usingBuffer || typeof Audio==='undefined') {
      return this._playBuffer(token);
    }
    // Reuse the element unlocked by the switch gesture on mobile browsers.
    // Only the current MP3 needs a Blob, even after many trips around the list.
    try {
      const el=this.musicEl??=new Audio();
      el.setAttribute('playsinline','');
      el.setAttribute('webkit-playsinline','');
      el.onended=()=>{ if(el.ended) this._nextTrack(token); };
      const previous=this.musicUrl;
      const bytes=base64ToArrayBuffer(playlist[this.trackIndex].data);
      this.musicUrl=URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}));
      el.src=this.musicUrl;
      if(previous) URL.revokeObjectURL(previous);
      el.muted=this.muted;
      el.volume=this._musicVolume();
      el.play()?.catch(()=>this._playBuffer(token));
    } catch {
      this._playBuffer(token);
    }
  }

  async _playBuffer(token) {
    const ctx=this.ctx;
    if(!ctx || token!==this.musicRequest || !this.playing || this.bufferRequest===token) return;
    // Several resume gestures can reject the same play request. Decode it once.
    this.bufferRequest=token;
    this.usingBuffer=true;
    if(this.musicEl) {
      this.musicEl.onended=null;
      this.musicEl.pause();
    }
    try {
      const track=playlist[this.trackIndex];
      const buffer=await ctx.decodeAudioData(base64ToArrayBuffer(track.data));
      if(token!==this.musicRequest || !this.playing) return;
      const source=this.musicSource=ctx.createBufferSource();
      source.buffer=buffer;
      const gate=this.musicGate=scale(ctx,0,this.musicFilter);
      source.connect(gate);
      source.onended=()=>{
        gate.disconnect();
        if(this.musicSource===source) this.musicSource=null;
        this._nextTrack(token);
      };
      const t=ctx.currentTime+.018;
      approach(this.musicGain.gain,.648*(track.gain??1),t,.05);
      gate.gain.setValueAtTime(0,t);
      gate.gain.linearRampToValueAtTime(1,t+.066);
      if(track.fade) {
        gate.gain.setValueAtTime(1,t+buffer.duration-track.fade);
        gate.gain.linearRampToValueAtTime(0,t+buffer.duration);
      }
      source.start(t);
    } catch {
      if(token!==this.musicRequest || !this.playing) return;
      this.fallback=true;
      approach(this.musicGain.gain,.648,ctx.currentTime,.05);
      this.nextFallback=ctx.currentTime;
    }
  }

  init() {
    this._setPlaybackSession();
    if (this.ctx) {this.ensureRunning();return;}
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    const ctx=this.ctx=new AC();
    // Play a 1-sample silent buffer synchronously to unlock iOS WebKit Web Audio.
    try {
      const s=ctx.createBufferSource();
      s.buffer=ctx.createBuffer(1,1,22050);
      s.connect(ctx.destination);
      s.start(0);
    } catch {}
    // Transparent soft ceiling. Headroom is reserved before the master.
    const limit=ctx.createDynamicsCompressor();
    limit.threshold.value=-6;
    limit.knee.value=5;
    limit.ratio.value=9;
    limit.attack.value=.003;
    limit.release.value=.16;
    limit.connect(ctx.destination);
    this.analyser=ctx.createAnalyser();
    this.analyser.fftSize=1024;
    this.analyserBuf=new Float32Array(1024);
    this.analyser.connect(limit);
    this.master=scale(ctx,this.muted?0:.925,this.analyser);

    this.room=chamber(ctx);
    const shade=filter(ctx,'lowpass',7900);
    this.room.connect(shade).connect(this.master);

    // The score already includes its own printed orchestral room.
    this.musicFilter=filter(ctx,'lowpass',3000);
    this.musicGain=scale(ctx,0,this.master);
    this.musicFilter.connect(this.musicGain);
    this.foley=scale(ctx,.84,this.master);
    this.foley.connect(scale(ctx,.198,this.room));

    // Unrelated, smoothly tapered loops avoid a conspicuous simultaneous
    // seam. A narrow indoor band opens into wide, slower outdoor wind.
    this.air=this.ambience(6.219,240,.83,.075);
    this.snow=this.ambience(4.838,3450,.58,.164);
    this.ensureRunning();
  }

  ambience(seconds,frequency,q,rate) {
    const ctx=this.ctx, sr=ctx.sampleRate;
    const b=ctx.createBuffer(2,Math.round(seconds*sr),sr);
    for(let c=0;c<2;c++) {
      const x=b.getChannelData(c);
      for(let i=0;i<x.length;i++)
        x[i]=(Math.random()*2-1)*clamp(Math.min(i,x.length-1-i)/(sr*.026));
    }
    const src=ctx.createBufferSource();
    src.buffer=b;
    src.loop=true;
    const bp=filter(ctx,'bandpass',frequency,q);
    const oscillator=ctx.createOscillator();
    oscillator.frequency.value=rate;
    oscillator.connect(scale(ctx,frequency*.33,bp.frequency));
    const gain=scale(ctx,0,this.master);
    src.connect(bp).connect(gain);
    oscillator.start();
    src.start();
    return gain.gain;
  }

  ensureRunning() {
    this._setPlaybackSession();
    const ctx=this.ctx;
    if(ctx?.state==='suspended'||ctx?.state==='interrupted')ctx.resume().catch(()=>{});
    const el=this.musicEl;
    if(this.playing && !this.usingBuffer && el?.paused && !el.ended) {
      const token=this.musicRequest;
      try {
        el.play()?.catch(()=>this._playBuffer(token));
      } catch {
        this._playBuffer(token);
      }
    }
  }
  getStatus() {
    const el=this.musicEl;
    const elPlaying=Boolean(el && !el.paused && !el.ended && el.readyState>=2);
    return {state:this.ctx?.state||'uninitialized',playing:this.playing,muted:this.muted,
      trackIndex:this.trackIndex,trackTitle:playlist[this.trackIndex].title,trackCount:playlist.length,
      bufferPlaying:!!this.musicSource,
      musicElPlaying:elPlaying,musicElTime:el?Number(el.currentTime.toFixed(2)):0,
      rms:meter(this.analyser,this.analyserBuf)};
  }
  setMuted(m) {
    this.muted=Boolean(m);
    this.ensureRunning();
    if(this.musicEl) {
      this.musicEl.muted=this.muted;
      this.musicEl.volume=this._musicVolume();
    }
    if(this.ctx) approach(this.master.gain,m?0:.925,this.ctx.currentTime,.022);
  }

  startMusic() {
    this.init();
    if(this.playing)return;
    this.playing=true;
    this.trackIndex=0;
    this.usingBuffer=false;
    const ctx=this.ctx;
    if(ctx) {
      const t=ctx.currentTime;
      this.nextTick=t+.34;
      this.nextBell=t+2.7;
      this.nextField=t;
      this.fallback=false;
      approach(this.musicGain.gain,0,t,.05);
    }
    this._playTrack();
  }
  stopMusic() {
    ++this.musicRequest;
    this.playing=false;
    if(this.musicEl) {
      this.musicEl.onended=null;
      try {
        this.musicEl.pause();
        this.musicEl.removeAttribute('src');
        this.musicEl.load();
      } catch {}
    }
    if(this.musicUrl) URL.revokeObjectURL(this.musicUrl);
    this.musicUrl=null;
    if(!this.ctx)return;
    const t=this.ctx.currentTime;
    if(this.musicSource) {
      approach(this.musicGate.gain,0,t,.047);
      this.musicSource.stop(t+.32);
      this.musicSource=null;
    }
    approach(this.musicGain.gain,0,t,.083);
    approach(this.air,0,t,.1);
    approach(this.snow,0,t,.09);
  }
  // Small reusable mono samples. A single strike can be positioned and
  // pitched differently on each repetition without creating oscillator banks.
  sample(name,duration,make) {
    if(!this.sampleCache.has(name)) {
      const ctx=this.ctx,sr=ctx.sampleRate;
      const b=ctx.createBuffer(1,Math.ceil(duration*sr),sr);
      const x=b.getChannelData(0);
      let low=0,mid=0,hiss=0;
      for(let i=0;i<x.length;i++) {
        const t=i/sr, w=Math.random()*2-1;
        low+=(w-low)*Math.min(1,TAU*185/sr);
        mid+=(w-mid)*Math.min(1,TAU*1680/sr);
        hiss+=(w-hiss)*Math.min(1,TAU*5700/sr);
        const body=make(t,low,mid-low,hiss-mid);
        x[i]=body*clamp(t/.00075)*clamp((duration-t)/.008);
      }
      this.sampleCache.set(name,b);
    }
    return this.sampleCache.get(name);
  }
  strike(buffer,delay=0,amp=1,side=0,rate=1,bus=this.foley) {
    if(this.muted||!this.ctx)return;
    const ctx=this.ctx, s=ctx.createBufferSource();
    s.buffer=buffer;
    s.playbackRate.value=rate;
    const pan=panner(ctx,side);
    s.connect(scale(ctx,amp,pan));
    pan.connect(bus);
    s.start(ctx.currentTime+delay+.004);
  }
  bell(midi,delay,amp,side,bus) {
    const b=this.sample('silver',2.5,(t,lo,m,h)=>{
      const u=TAU*659.255*t;
      return clamp(t/.003)*(Math.sin(u)*Math.exp(-2.66*t)
        +.19*Math.sin(2.006*u)*Math.exp(-4.1*t)
        +.18*Math.sin(2.734*u)*Math.exp(-6.4*t)
        +.13*Math.sin(4.042*u)*Math.exp(-10*t)
        +.26*(m+h)*Math.exp(-88*t));
    });
    this.strike(b,delay,amp,side,pitch(midi)/659.255,bus);
  }
  tick() {
    const b=this.sample('tick',.119,(t,l,m,h)=>
      (m*.73+h)*Math.exp(-188*t)+.23*Math.sin(TAU*762*t)*Math.exp(-85*t)
      +.24*Math.sin(TAU*1829*t)*Math.exp(-123*t));
    const level=.048*(1-this.immersion)**2;
    this.strike(b,0,level,.48,this.tickCount++%2 ? 1.16 : .96);
    this.strike(b,.032,level*.33,.45,.83);
  }
  playSwitchClick(turningOn=true) {
    this.init();
    if(!this.ctx||this.muted)return;
    const snap=this.sample('latch',.24,(t,l,m,h)=>
      (1.06*h+.82*m)*Math.exp(-158*t)
      +.31*Math.sin(TAU*885*t)*Math.exp(-105*t)
      +.41*Math.sin(TAU*312*t)*Math.exp(-46*t)
      +.34*Math.sin(TAU*111*t)*Math.exp(-32*t));
    this.strike(snap,0,.36,.08,turningOn?1.14:.91);
    this.strike(snap,.049,.22,0,turningOn ? .74:.61);
    if(turningOn) {
      [74,81,86].forEach((note,k)=>this.bell(note,.09+k*.096,.077-k*.018,-.25+.22*k));
    }
  }
  playSleighBell(pan=0,vol=.14) {
    if(!this.ctx||this.muted)return;
    const b=this.sample('sleigh',.53,(t,l,m,h)=>{
      const x=TAU*t;
      const brass=.35*Math.sin(1794*x)+.27*Math.sin(2313*x)+.25*Math.sin(3094*x)
         +.21*Math.sin(4624*x)+.17*Math.sin(6770*x);
      return clamp(t/.002)*(brass*Math.exp(-18*t)+h*Math.exp(-61*t));
    });
    const rate=.94+Math.random()*.14;
    this.strike(b,0,vol*.85,pan,rate);
    this.strike(b,.055,vol*.49,pan+.044,rate*1.19);
    this.strike(b,.145,vol*.35,pan-.024,rate*.83);
    if(vol>=.20) this.bell(81,.047,vol*.21,pan);
  }
  playFootstep(surface,side) {
    if(!this.ctx||!this.playing||this.muted)return;
    const foot=this.sample('sole-'+surface,.235,(t,l,m,h)=>{
      const heel=(l*.87+.085*Math.sin(TAU*92*t))*Math.exp(-38*t);
      if(surface==='ice')return heel+.084*(m+1.3*h)*Math.exp(-12*t)+.044*Math.sin(TAU*966*t)*Math.exp(-42*t);
      if(surface==='stone')return heel*1.24+(.52*m+.27*h)*Math.exp(-92*t);
      return heel*.86+(.58*m+.68*h+.38*l)*(.74+.26*Math.cos(122*t))*clamp(t/.018)*Math.exp(-14*t)
    });
    this.strike(foot,0,.093,.19*side,.91+.14*Math.random())
  }
  playFireworkBoom(pan=null,gain=1) {
    if(!this.ctx||!this.playing||this.muted)return;
    const t=this.ctx.currentTime;
    if(t-this.lastBoom<.33)return;
    this.lastBoom=t;
    const b=this.sample('bloom',1.91,(t,l,m,h)=>{
      const phase=TAU*(42*t+3.6*(1-Math.exp(-t*17)));
      return clamp(t/.011)*((l*5+.31*Math.sin(phase))*Math.exp(-4.59*t)
            +.59*m*Math.exp(-18*t)+.25*h*Math.exp(-40*t));
    });
    const sparkle=this.sample('sparkle',.115,(t,l,m,h)=>(h+.7*m)*Math.exp(-76*t));
    const side=pan==null?(Math.random()-.5)*1.31:clamp(pan,-.82,.82);
    const level=(.053+.102*this.immersion)*gain;
    const distance=.078+.15*Math.random();
    const rate=.84+.32*Math.random();
    this.strike(b,distance,level,side,rate);
    this.strike(b,distance+.178,level*.38,-side,.96*rate);
    for(let i=0;i<13;i++) {
      this.strike(sparkle,distance+.18+Math.random()*.69,level*(.08+Math.random()*.15),
        side+(Math.random()-.5)*.58,.65+Math.random()*.75);
    }
  }
  playSnowShake() {
    this.ensureRunning();
    if(!this.ctx||this.muted)return;
    const b=this.sample('drift',1.18,(t,l,m,h)=>{
      const scatter=.55+.31*Math.sin(t*73)+.14*Math.sin(t*157);
      return (m+.73*h+.58*l)*scatter*clamp(t/.078)*Math.exp(-t*4.9);
    });
    this.strike(b,0,.32,-.62,1.1);
    this.strike(b,.103,.22,.57,.76);
    for(const [k,off] of [[0,.064],[1,.28],[2,.58]]) this.bell([86,81,78][k],off,.026,.47-.4*k);
  }
  playGiftOpen(isGrandUnlock=false) {
    if(!this.ctx||this.muted)return;
    const notes=isGrandUnlock?[62,69,74,78,81,83,86,90]:[74,78,81,86];
    notes.forEach((m,k)=>this.bell(m,k*.082,.091-k*.004,-.31+.62*k/(notes.length-1)));
    if(isGrandUnlock)this.playSleighBell(.23,.127);
  }
  playLockedClink() {
    if(!this.ctx||this.muted)return;
    const key=this.sample('key',.34,(t,l,m,h)=>
      (h+1.55*m)*Math.exp(-96*t)+.46*Math.sin(TAU*684*t)*Math.exp(-44*t)
       +.25*Math.sin(TAU*1924*t)*Math.exp(-25*t));
    this.strike(key,0,.245,.33);
    this.strike(key,.093,.19,.36,.81);
  }

  update(immersion01,sleighAzimuth) {
    const k=this.immersion=clamp(immersion01);
    if(this.musicEl && this.playing && !this.usingBuffer && !this.muted) {
      const targetVol=this._musicVolume();
      if(Math.abs(this.musicEl.volume-targetVol)>.01) this.musicEl.volume=targetVol;
    }
    if(!this.ctx||!this.playing||this.ctx.state!=='running')return;
    const t=this.ctx.currentTime;
    if(t<this.nextField)return;
    this.nextField=t+1/30;
    approach(this.musicFilter.frequency,3120+11000*k,t,.16);
    approach(this.air,.021+.036*k,t,.27);
    approach(this.snow,.0019+.0052*k,t,.27);
    if(this.muted)return;
    if(t>=this.nextTick) {
      if(k<.83)this.tick();
      this.nextTick=t+1;
    }
    if(t>=this.nextBell) {
      this.playSleighBell(Math.sin(sleighAzimuth||0),.031+.047*k);
      this.nextBell=t+3.21+Math.random()*2.16;
    }
    if(this.fallback&&t>=this.nextFallback) {
      const pattern=[69,74,78,81,76,74,71,69];
      this.bell(pattern[this.tickCount%pattern.length],0,.175,0,this.musicFilter);
      this.nextFallback=t+.667;
    }
  }
}
