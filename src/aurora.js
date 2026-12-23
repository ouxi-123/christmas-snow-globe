import * as T from 'three';
import {GLOBE_CENTER,GLOBE_RADIUS} from './deskAndGlobe.js';

// A second, much more distant sky takes over as the brass collar dissolves.
// Both surfaces share an azimuth and clock so their folds stay in register.
const vertexShader = /* glsl */ `
 varying vec3 vDirection;
 void main(){
   vDirection=position;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const fragmentShader = /* glsl */ `
 uniform float uTime,uPower,uFar;
 varying vec3 vDirection;
 float hash(float x){
   x=fract(x*.1031); x*=x+33.33; x*=x+x;
   return fract(x);
 }
 float bandNoise(float x,float period){
   x=mod(x,period);
   float i=floor(x), f=fract(x);
   return mix(hash(i),hash(mod(i+1.,period)),f*f*(3.-2.*f));
 }
 float bell(float x){ return exp2(-x*x); }
 vec3 curtain(float a, float y, float t, float seed){
   // Height along the lower edge, and filament coordinates pulled into pleats.
   float k=a+seed+.066*sin(t*.72+a*3.);
   float eddy=sin(5.*k-t+.64*sin(3.*k+t*.71));
   float bend=.14*eddy+.036*sin(11.*k+t*.44)+.061*sin(3.*k+t*.22);
   float h=y-bend;
   float along=(k+.048*sin(7.*k+t+.6*eddy)+.042*h+.019*t)*.15915494;
   float flutes=bandNoise(109.*along,109.);
   float fine=bandNoise(612.*along,612.);
   float longRay=bandNoise(323.*along,323.);
   float f=.36+.52*flutes+.42*longRay+.27*fine;
   float falloff=.29+.14*flutes+.27*longRay+.07*fine;
   float skyward=smoothstep(-.068,.06,h);
   float core=bell(h*18.)*.12 + bell((h-.066)*6.7)*.59;
   float rays=skyward*exp2(-3.9*max(h,0.)/falloff)*f;
   float veil=bell((h-.14)*3.)*.15;
   vec3 mint=vec3(.012,.79,.318);
   vec3 cerulean=vec3(.018,.255,.66);
   vec3 violet=vec3(.386,.056,.67);
   float tint=.5+.5*sin(4.*a+.55*t+seed);
   vec3 low=mix(mint,cerulean,.053+.65*tint);
   vec3 high=mix(cerulean,violet,.59+.41*sin(5.*a-t*.31));
   vec3 light=mix(low,high,smoothstep(.012,.33,h));
   return light*((core+rays*1.2)*(.36+.55*f)+veil)*(.68+.32*sin(6.*a+t+2.*eddy));
 }
 void main(){
   vec3 dir=normalize(vDirection);
   float a=atan(dir.x,-dir.z);
   float alt=dir.y;
   float t=uTime*.19;
   float y=(alt-mix(.066,.128,uFar))*mix(1.26,2.70,uFar);
   vec3 c=vec3(.004,.016,.062)*bell(y*1.6)+vec3(.032,.012,.068)*bell((y-.33)*2.);
   if(y>-.85 && y<1.5){
     c+=curtain(a+.57,y,t,.17)*.52;
     c+=curtain(-a-.94,y-.255,t*.63,1.43).bgr*vec3(.19,.081,.25);
     float fade=smoothstep(-.78,-.28,y)*(1.-smoothstep(.90,1.42,y));
     c*=fade;
   }
   // Keep the gold lettering and the sleigh legible through the luminous folds.
   c*=1.-.61*smoothstep(.927,.996,cos(a));
   gl_FragColor=vec4(c*uPower,1.);
 }`;
export function makeAurora(root) {
  const clock={value:0};
  const layers=[0,1].map(far=>{
    const surface=new T.Mesh(
      new T.SphereGeometry(far?37:GLOBE_RADIUS-.104,80,48,0,2*Math.PI,0,far?1.85:2.08),
      new T.ShaderMaterial({
        uniforms:{uTime:clock,uPower:{value:0},uFar:{value:far}},
        vertexShader,fragmentShader,transparent:true,side:T.BackSide,
        depthWrite:false,blending:T.AdditiveBlending
      }));
    surface.position.y=far ? .18 : GLOBE_CENTER.y;
    surface.renderOrder=-9;
    surface.name=far?'Northern lights over the forest':'Northern lights inside the crystal';
    surface.visible=false;
    root.add(surface);
    return surface;
  });
  return (time,power,expand)=>{
    clock.value=time;
    const f=T.MathUtils.smoothstep(expand,.13,.89);
    for(const [i,m] of layers.entries()){
      const amount=power*(i?f:1-f);
      m.material.uniforms.uPower.value=amount;
      m.visible=amount>.003;
    }
  };
}
