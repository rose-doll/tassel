import { LIGHTING } from './lighting.js';

export const CHARM = { width: 240, height: 370 };
export const HOOP = { width: 240, height: 240 };

const shader = (piece) => `${LIGHTING}
#define PIECE ${piece}
const float PI=3.14159265;
float torus(vec3 p,float R,float r){return length(vec2(length(p.xy)-R,p.z))-r;}
float capRadius(float y){float t=clamp((y-262.)/82.,0.,1.);
  float bell=mix(21.,45.,1.-pow(1.-t,2.2));
  bell+=5.*exp(-pow((y-266.)/5.,2.))+4.5*exp(-pow((y-338.)/5.,2.))+2.6*exp(-pow((y-288.)/2.6,2.));
  return bell;}
vec2 pickNear(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 scene(vec3 p){
#if PIECE==1
  vec3 h=p-vec3(120,120,0);float turns=atan(h.y,h.x);
  return vec2(torus(h,103.,9.6+1.5*sin(turns*84.+atan(h.z,length(h.xy)-103.)*2.)),1.);
#else
  vec3 q=p-vec3(120,64,0);
  float twist=atan(q.y,q.x);
  float rope=1.1*sin(twist*46.+atan(q.z,length(q.xy)-43.)*2.);
  vec2 d=vec2(torus(q,43.,7.6+rope),1.);
  d=pickNear(d,vec2(torus((p-vec3(120,122,0)).zyx*vec3(1,.82,1),13.,3.6),1.));
  d=pickNear(d,vec2(torus((p-vec3(120,143,0))*vec3(1,.9,1),9.,3.2),1.));
  for(int i=0;i<2;i++){float y=i==0?160.:250.;vec3 b=p-vec3(120,y,0);
    float a=atan(b.z,b.x);d=pickNear(d,vec2(length(vec2(length(b.xz)-(13.+1.6*cos(a*14.)),b.y))-5.2,1.));}
  vec3 j=p-vec3(120,205,0);d=pickNear(d,vec2((length(j*vec3(1.,1.06,1.))-39.5),2.));
  float y=clamp(p.y,262.,344.);float a=atan(p.z,p.x-120.);
  float petals=smoothstep(.0,.9,abs(sin(a*7.)))*2.4*smoothstep(292.,300.,p.y)*smoothstep(333.,322.,p.y);
  float cap=max(length(p.xz-vec2(120,0))-capRadius(y)-petals*.8,abs(p.y-303.)-41.)*.6;
  d=pickNear(d,vec2(cap,3.));
  float ring=length(vec2(length(p.xz-vec2(120,0))-46.,p.y-331.))-1.;
  float beadA=a*13./PI;vec2 c=vec2((fract(beadA)-.5)*PI/13.*47.,p.y-329.);
  float grains=length(vec3(c,length(p.xz-vec2(120,0))-48.5))-4.3;
  float pin=max(length(p.xz-vec2(120,0))-4.2,abs(p.y-211.5)-54.5);
  return pickNear(d,vec2(min(pin,min(ring,grains)*.7),1.));
#endif
}
vec3 normalAt(vec3 p){vec2 e=vec2(.35,0);return normalize(vec3(scene(p+e.xyy).x-scene(p-e.xyy).x,
  -(scene(p+e.yxy).x-scene(p-e.yxy).x),scene(p+e.yyx).x-scene(p-e.yyx).x));}
float occlusion(vec3 p,vec3 n){float o=0.;vec3 d=vec3(n.x,-n.y,n.z);
  for(int i=1;i<=4;i++){float h=float(i)*3.2;o+=(h-scene(p+d*h).x)/(h*float(i)*1.6);}return clamp(1.-o*.62,.18,1.);}
vec4 shoot(vec2 xy){
  float z=80.;vec2 hit=vec2(1e3,0);vec3 p;
  for(int i=0;i<150;i++){p=vec3(xy,z);hit=scene(p);if(hit.x<.05||z<-80.)break;z-=max(hit.x*.55,.04);}
  if(z<-80.)return vec4(0);
  vec3 n=normalAt(p);float ao=occlusion(p,n);vec3 c;
  if(hit.y==2.)c=jade((p-vec3(120,205,0))/40.,n)*mix(.5,1.,ao);
  else{float a=atan(p.z,p.x-120.);float cut=1.;
    if(hit.y==3.){float w=a*15./PI;vec2 cell=vec2(fract(w)-.5,(p.y-281.)/9.);
      float wave=abs(length(cell*vec2(1.,1.))-.42);cut=mix(.32,1.,smoothstep(.03,.10,wave));
      if(p.y<275.||p.y>287.)cut=1.;
      float petal=abs(sin(a*7.));if(p.y>294.&&p.y<326.)cut=mix(.3,1.,smoothstep(.04,.24,petal));
      n=normalize(n+vec3(0,(cut-1.)*.25,0));}
    float rub=.86+.28*fbm(xy*.22);c=gold(n,cut*rub,ao);}
  return vec4(c,1);}
void main(){vec4 s=vec4(0);
  for(int i=0;i<16;i++){vec2 o=(vec2(i%4,i/4)+.5)/4.;vec2 xy=vec2(gl_FragCoord.x-.5+o.x,uSize.y-gl_FragCoord.y+.5-o.y)*240./uSize.x;
    vec4 c=shoot(xy);s+=vec4(toneMap(c.rgb)*c.a,c.a);}
  outColor=s/16.;}`;

export const CHARM_SHADER = shader(0);
export const HOOP_SHADER = shader(1);
