export const LIGHTING = `#version 300 es
precision highp float;
uniform vec2 uSize; out vec4 outColor;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+17.1;a*=.5;}return s;}
vec3 studio(vec3 d){
  vec3 c=mix(vec3(.05,.03,.025),vec3(.20,.15,.13),smoothstep(-.6,.9,d.y));
  float key=smoothstep(.62,.80,dot(d,normalize(vec3(-.55,.62,.56))));
  float bars=.72+.28*smoothstep(.0,.03,abs(fract(d.x*3.1+.2)-.5)-.06);
  c+=vec3(2.6,2.35,2.0)*key*bars;
  c+=vec3(1.25,1.0,.85)*smoothstep(.05,.0,abs(d.x-.80))*smoothstep(-.7,.2,d.y);
  c+=vec3(.55,.18,.13)*smoothstep(.75,.98,dot(d,normalize(vec3(.35,-.85,.35))));
  return c;}
vec3 gold(vec3 n,float wear,float shade){
  vec3 v=vec3(0,0,1),r=reflect(-v,n);
  float f=pow(1.-max(n.z,0.),5.);
  vec3 tint=mix(vec3(.93,.60,.22),vec3(1.,.86,.55),f);
  vec3 c=studio(r)*tint*1.05+vec3(.20,.105,.03)*(.4+.6*max(dot(n,normalize(vec3(-.5,.6,.6))),0.));
  return mix(c*vec3(.33,.22,.14),c,clamp(wear,0.,1.))*shade;}
vec3 silver(vec3 n,float wear,float shade){
  vec3 v=vec3(0,0,1),r=reflect(-v,n);
  float f=pow(1.-max(n.z,0.),5.),grey=dot(studio(r),vec3(.35,.4,.25));
  vec3 c=mix(vec3(.74,.79,.86),vec3(.96,.98,1.),f)*(grey*1.15+.05+.16*max(dot(n,normalize(vec3(-.5,.6,.6))),0.));
  return mix(c*vec3(.24,.26,.31),c,clamp(wear,0.,1.))*shade;}
vec3 polished(vec3 q,vec3 n,vec3 deep,vec3 bright,float gloss){
  float cloud=fbm(q.xy*1.5+q.z*1.1+7.);
  vec3 body=mix(deep,bright,smoothstep(.2,.9,cloud)*.55+.2);
  vec3 l=normalize(vec3(-.5,.65,.55));
  float wrap=max((dot(n,l)+.4)/1.4,0.),through=pow(max(dot(n,normalize(vec3(.45,-.72,.45))),0.),2.4);
  vec3 c=body*(.16+1.45*wrap)+bright*through*.42;
  float f=.04+.7*pow(1.-max(n.z,0.),4.5);
  return c+studio(reflect(vec3(0,0,-1),n))*f*gloss+vec3(1.,.97,.92)*pow(max(dot(reflect(vec3(0,0,-1),n),l),0.),220.)*1.5*gloss;}
vec3 toneMap(vec3 c){c=c*(1.+c*.12)/(1.+c*.62);return pow(clamp(c,0.,1.),vec3(1./2.2));}
`;
