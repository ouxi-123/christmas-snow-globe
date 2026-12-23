import * as T from 'three';
import { GLOBE_CENTER, GLOBE_RADIUS, STAGE_BASE_Y } from './deskAndGlobe.js';

const tau=Math.PI*2;
const random=Math.random;
const middle=GLOBE_CENTER.y-STAGE_BASE_Y;
// Each instance is one ember. A camera-facing ribbon traces its last fraction
// of a second and a soft disc marks its tip. One draw for every live shell.
function createSparks(parent) {
  const limit=4096;
  const geo=new T.InstancedBufferGeometry();
  const v=[],ix=[];
  const steps=11;
  for(let k=0;k<=steps;k++){
    v.push(-1,k/steps,0, 1,k/steps,0);
    const i=2*k;
    if(k<steps)ix.push(i,i+1,i+2, i+2,i+1,i+3);
  }
  const head=v.length/3;
  v.push(-1,-1,1, 1,-1,1, -1,1,1, 1,1,1);
  ix.push(head,head+1,head+2, head+2,head+1,head+3);
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
  geo.setIndex(ix);
  const channels=['source','velocity','tint','style'];
  const stream=new T.InstancedInterleavedBuffer(new Float32Array(16*limit),16);
  stream.setUsage(T.DynamicDrawUsage);
  channels.forEach((key,i)=>geo.setAttribute(key,new T.InterleavedBufferAttribute(stream,4,i*4)));
  geo.instanceCount=0;
  const uniforms={
    uNow:{value:0},uExpand:{value:0},uEnergy:{value:0},uCenterY:{value:middle},uRadius:{value:GLOBE_RADIUS-.1}
  };
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader: /* glsl */ `
      uniform float uNow,uEnergy,uExpand,uCenterY,uRadius;
      attribute vec4 source,velocity,tint,style;
      varying vec3 vLight;
      varying vec3 vUV;
      // source.w = birth, velocity.w = lifetime, style = width, trail, gravity, seed
      vec3 orbit(float t){
        if(style.z<0.){
          float q=max(0.,1.-t/velocity.w);
          return source.xyz-velocity.xyz*q*(.50+.50*q);
        }
        float f=1.-exp(-2.28*t);
        vec3 p=source.xyz+velocity.xyz*f;
        p.y+=style.z*(.28*t-.31*t*t);
        p.x+=.051*t*t*style.z;
        return p;
      }
      void main(){
        float age=uNow-source.w;
        float life=age/velocity.w;
        if(life<0. || life>=1.){
          gl_Position=vec4(2.,2.,2.,1.);return;
        }
        bool tip=position.z>.5;
        float back=tip?0.:position.y;
        float t=age-back*min(age,style.y);
        vec3 p=orbit(t);
        float r=distance(p,vec3(0.,uCenterY,0.));
        float mask=mix(1.-smoothstep(uRadius-.26,uRadius,r),1.,uExpand);
        if(tint.w<0.)mask*=uExpand;
        float seed=style.w;
        float flicker=.71+.29*sin(seed*97.+age*(17.+18.*seed));
        float decay=1.-smoothstep(.43,1.,life);
        float onset=smoothstep(.0,.085,age);
        float glow=decay*mix(1.,flicker,smoothstep(.13,.7,life));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float size=style.x*clamp(-mv.z*.078,.76,1.5)*clamp(.88/projectionMatrix[1][1],.73,1.30);
        vUV=position;
        if(tip){
          mv.xy+=position.xy*size;
        }else{
          vec4 adjacent=modelViewMatrix*vec4(orbit(t+.012),1.);
          vec2 tangent=adjacent.xy*mv.z-mv.xy*adjacent.z;
          vec2 normal=vec2(-tangent.y,tangent.x)/max(.00001,length(tangent));
          mv.xy+=normal*position.x*size*(.048+.149*(1.-back));
          float grain=.79+.21*sin(t*126.+seed*89.);
          glow*=pow(1.-back,1.24)*grain*onset;
        }
        float late=mix(.0,.43,smoothstep(.44,.98,life));
        vec3 color=mix(tint.rgb,vec3(1.,.38,.036),late);
        float energy=(.048+.952*onset)*glow;
        if(style.z<0.)energy=smoothstep(0.,.18,life)*(1.-.62*life)*(tip?1.:pow(1.-back,1.28));
        vLight=color*abs(tint.w)*mask*energy*uEnergy*smoothstep(.65,2.5,-mv.z);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vUV,vLight;
      void main(){
        vec3 c;
        if(vUV.z>.5){
          float rr=dot(vUV.xy,vUV.xy);
          float halo=.085*exp(-4.8*rr)+.41*exp(-24.*rr);
          float core=exp(-91.*rr);
          c=vLight*(halo+core*1.7)+vec3(.15*core*max(vLight.x,max(vLight.y,vLight.z)));
        }else{
          float a=max(0.,1.-abs(vUV.x));
          c=vLight*(.91*a*a+.058*a);
        }
        gl_FragColor=vec4(c,1.);
      }`
  });
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(geo,mat);
  mesh.name='Firework trails';
  mesh.frustumCulled=false;
  mesh.renderOrder=8;
  parent.add(mesh);
  let cursor=0,changed=0;
  function spark(origin,when,x,y,z,life,color,intensity,width,tail,gravity){
    const i=cursor*16,b=stream.array;
    b[i]=origin.x;b[i+1]=origin.y;b[i+2]=origin.z;b[i+3]=when;
    b[i+4]=x;b[i+5]=y;b[i+6]=z;b[i+7]=life;
    b[i+8]=color[0];b[i+9]=color[1];b[i+10]=color[2];b[i+11]=intensity;
    b[i+12]=width;b[i+13]=tail;b[i+14]=gravity;b[i+15]=random();
    geo.instanceCount=Math.max(geo.instanceCount,cursor+1);
    cursor=(cursor+1)%limit;changed++;
  }
  function draw(time,expand,power){
    if(changed){
      const count=Math.min(limit,changed);
      const start=(cursor+limit-count)%limit;
      stream.addUpdateRange(start*16,Math.min(limit-start,count)*16);
      if(start+count>limit)stream.addUpdateRange(0,(start+count-limit)*16);
      stream.needsUpdate=true;changed=0;
    }
    uniforms.uNow.value=time;uniforms.uExpand.value=expand;uniforms.uEnergy.value=power;
    mesh.visible=power>.004 && geo.instanceCount>0;
  }
  return {spark,draw,clear(){geo.instanceCount=cursor=changed=0;mesh.visible=false;}};
}

// Linear-light pairs. Change the hue between the outer crown and the delayed centre.
const gold=[1,.455,.043], pearl=[1,.885,.512], coral=[1,.025,.045], jade=[.022,1,.408],
  blue=[.027,.234,1], lilac=[.43,.044,1], rose=[1,.041,.37], ice=[.18,.77,1];
const pairs=[[gold,pearl],[rose,ice],[blue,gold],[coral,pearl],[jade,lilac],[lilac,rose],[ice,pearl],[gold,coral]];
const styles=['willow','peony','rings','dahlia','heart','peony','willow','rings','dahlia'];
// Alternate heights, with the low flares wide and the high ones beside the star.
const lanes=[[2.34,5.03,1.39],[3.33,3.38,1.05],[2.11,4.32,1.19],[2.56,4.91,1.28],[1.89,5.62,1.05],[3.03,4.16,1.25]];
export function buildFireworkShow(root){
  // Keep bursts in the night sky when the carousel turns beneath them.
  const sky=new T.Group();
  sky.position.y=STAGE_BASE_Y;
  root.add(sky);
  const {spark,draw,clear}=createSparks(sky);
  const lights=[0,1].map(()=>{
    const l=new T.PointLight(0xffcf8d,0,7,2);
    sky.add(l);
    return l;
  });
  let time=0,az=0,wide=0,onBoom=null,active=false,next=0,nextFar=0,beat=0,distant=0,lastSound=-1;
  let launched=0,bursts=0,manual=0;
  const pending=[];
  const local=(x,y,z,angle=az)=>new T.Vector3(x,y,z).applyAxisAngle(T.Object3D.DEFAULT_UP,angle);
  const azimuth=p=>p.x*Math.cos(az)-p.z*Math.sin(az);

  function bloom(o,shape,index,scale,far=false,cb=null){
    const [outer,inner]=pairs[index%pairs.length];
    const sign=far?-1:1;
    const intensity=sign*(far?1.84:2.09);
    const size=(far ? .143 : .108)*Math.sqrt(scale);
    const ca=Math.cos(az),sa=Math.sin(az);
    const emit=(x,y,z,color,life,width,tail,g,delay=0,light=1)=>{
      spark(o,time+delay,scale*(ca*x+sa*z),scale*y,scale*(-sa*x+ca*z),life,color,light*intensity,width*size,tail,g*scale);
    };
    // The outer stars follow a Fibonacci sphere or a pair of tilted ellipses.
    const n=shape==='heart'?98:shape==='rings'?134:shape==='willow'?106:122;
    const phase=random()*tau;
    for(let i=0;i<n;i++){
      const a=i*tau/n,phi=i*2.39996323+phase;
      const v=1-(i+.5)*2/n, side=Math.sqrt(1-v*v);
      const f=random();
      let r=.88+.19*f, x=r*side*Math.cos(phi),y=r*v,z=r*side*Math.sin(phi);
      let life=1.54+f*.91,tail=.42+.32*f,g=.83,light=.9;
      let color=i%11===0?pearl:outer;
      if(shape==='heart'){
        x=Math.sin(a)**3;
        y=(13*Math.cos(a)-5*Math.cos(a*2)-2*Math.cos(a*3)-Math.cos(a*4)+2)/16;
        z=.13*Math.sin(a*2);
        g=.36;tail=.22;life=1.8+.46*f;
      }else if(shape==='rings'){
        const tilt=i%2===0?1:-1;
        x=.84*Math.cos(a)-.27*tilt*Math.sin(a);
        y=.54*tilt*Math.cos(a)+.42*Math.sin(a);
        z=.83*Math.sin(a)*tilt;
        color=i%2===0?outer:inner;
        g=.57;tail=.25;
      }else if(shape==='willow'){
        y+=.16;
        life=2.02+f*.64;tail=.94+.36*f;g=1.02;
        color=i%8===0?inner:outer;
      }else if(shape==='dahlia'){
        const ray=i%14;
        const angle=ray*tau/14+phase+.064*(random()-.5);
        x=Math.cos(angle)*(.52+f*.59);
        y=Math.sin(angle)*(.52+f*.59);
        z=.34*(random()-.5);
        color=ray%2===0?outer:inner;tail=.45;light=.62;
      }
      emit(x,y,z,color,life,.64+.47*f,tail,g,.035*random(),light);
    }
    if(shape!=='heart'){
      for(let i=0;i<49;i++){
        const v=1-(i+.5)*2/49,d=Math.sqrt(1-v*v),a=i*2.39996323;
        const r=.34+.18*random();
        emit(d*r*Math.cos(a),v*r,d*r*Math.sin(a),i%8?inner:pearl,1.14+.51*random(),.73,.26,.91,.15+.12*random(),.94);
      }
    }
    // Break the peony into a second set of small, contrasting flowers.
    if(shape==='peony'){
      for(let j=0;j<7;j++){
        const a=phase+tau*j/7,when=time+.54+random()*.16;
        const p=o.clone().add(local(.72*scale*Math.cos(a),.72*scale*Math.sin(a),0));
        for(let k=0;k<11;k++){
          const d=tau*k/11+phase, r=(.14+.15*random())*scale;
          spark(p,when,ca*r*Math.cos(d),r*Math.sin(d),-sa*r*Math.cos(d),
            .59+random()*.47,k%3?inner:pearl,intensity*.94,.63*size,.18,.61);
        }
      }
    }
    // Tiny glints break away and fall behind the coloured shell.
    for(let i=0;shape!=='heart'&&i<56;i++){
      const phi=random()*tau,r=.27+.66*random();
      const delay=.3+random()*.45;
      emit(Math.cos(phi)*r,Math.sin(phi)*r,(random()-.5)*.47,
        i%4?pearl:inner,.68+random()*.88,.36+random()*.34,.097,1.2,delay,.98);
    }
    spark(o,time,0,0,0,.28,outer,sign*1.5,scale*.64,0,0);
    spark(o,time,0,0,0,.16,pearl,sign*2.1,scale*.23,0,0);
    if(!far){
      const light=lights[bursts%2];
      light.position.copy(o);light.color.setRGB(...outer);light.intensity=2.68*scale;
    }
    bursts++;
    if(cb || (time-lastSound>(far?1.61:.87)&&onBoom)){
      (cb||onBoom)(T.MathUtils.clamp(azimuth(o)/4,-.78,.78),cb ? 1 : far ? .26 : .58);
      lastSound=time;
    }
  }
  function launch(o,shape,index,r,dt,far=false){
    const run=.12+.17*random(),vy=o.y-(far ? .13 : 1.12),width=far ? .12 : .088,dir=far?-1:1;
    spark(o,time,o.x*run,vy,o.z*run,dt,pearl,dir*2.25,width,.29,-1);
    for(let k=0;k<11;k++){
      spark(o,time+.02*random(),o.x*run+.14*(random()-.5),vy+.24*random(),o.z*run+.12*(random()-.5),
        dt+.066*random(),gold,dir*.65,width*.32,.18,-1);
    }
    pending.push({at:time+dt,o,shape,index,r,far});
    launched++;
  }
  function sideShell(sign,k,delay=0){
    const [x,y,r]=lanes[k%lanes.length];
    const shape=styles[(k+Math.floor(k/lanes.length))%styles.length];
    const index=shape==='heart'?1:shape==='willow'&&k%2===0?0:(k*3+Math.floor(k/6))%pairs.length;
    const point=local((x+random()*.12)*sign,y+random()*.15,-.69-random()*.68);
    launch(point,shape,index,r,.59+delay);
  }
  function burstAt(o,{shape='peony',colorIdx=-1,onBoom:cb=null,scale=1,far=false}={}){
    if(!active)return;
    manual++;
    const color=colorIdx<0?(shape==='heart'?1:Math.floor(random()*pairs.length)):colorIdx;
    bloom(o,shape,color,scale,far,cb);
  }
  function celebrate(){
    if(!active)return;
    bloom(local(-2.01,5.16,-.91),'heart',1,1.07);
    bloom(local(2.01,5.16,-.91),'heart',7,1.07);
    for(const side of [-1,1])launch(local(3.23*side,3.97,-.9),'willow',0,.85,.57);
  }
  function reset(on,boom){
    active=on;onBoom=boom;
    pending.length=0;clear();
    for(const l of lights)l.intensity=0;
    time=beat=distant=bursts=manual=launched=0;
    next=.15;nextFar=0;lastSound=-1;
  }
  function update(dt,expand,power,camera){
    if(!active)return;
    const pos=camera.position;
    az=Math.atan2(pos.x,pos.z);
    wide=T.MathUtils.smoothstep(camera.aspect,.54,1.7);
    time+=dt;
    for(const l of lights)l.intensity*=Math.exp(-4.45*dt);
    if(time>=next){
      const sign=(beat+Math.floor(beat/6))%2===0?-1:1;
      sideShell(sign,beat);
      if(beat%8===0 || beat%8===5)sideShell(-sign,beat+3,.16);
      next=time+[.77,.51,.66,.48,.68,.93,.44,.68][beat%8];
      beat++;
    }
    if(expand>.7&&time>=nextFar){
      const side=distant%2===0?1:-1;
      const x=4.33+wide*2.48+(distant%4<2?0:.35+1.83*wide);
      const point=local(x*side,4.24+random()*1.35-.34*wide,-4.43-random()*1.32);
      launch(point,styles[(distant+2)%styles.length],(distant+4)%pairs.length,1.35+.5*random()+.24*wide,.76,true);
      nextFar=time+.63+.28*random();distant++;
    }
    for(let i=pending.length-1;i>=0;i--){
      const s=pending[i];
      if(s.at>time)continue;
      if(!s.far||expand>.1)bloom(s.o,s.shape,s.index,s.r,s.far);
      pending.splice(i,1);
    }
    draw(time,expand,power);
  }
  return {update,reset,burstAt,celebrate,debug:()=>({launched,bursts,manual,queued:pending.length})};
}
