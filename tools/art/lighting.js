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
vec3 jade(vec3 q,vec3 n){
  float cloud=fbm(q.xy*1.7+q.z*1.3+3.),vein=1.-abs(2.*fbm(q.xy*vec2(2.2,3.6)+cloud*2.2)-1.);
  vec3 deep=vec3(.003,.050,.030),milk=vec3(.055,.30,.17);
  vec3 body=mix(deep,milk,smoothstep(.25,.85,cloud)*.62);
  body=mix(body,vec3(.30,.60,.42),pow(vein,9.)*.42);
  vec3 l=normalize(vec3(-.5,.65,.55));
  float wrap=max((dot(n,l)+.45)/1.45,0.),through=pow(max(dot(n,normalize(vec3(.45,-.72,.45))),0.),2.2);
  vec3 c=body*(.22+1.35*wrap)+vec3(.05,.40,.18)*through*.5;
  float f=.035+.75*pow(1.-max(n.z,0.),4.5);
  return c+studio(reflect(vec3(0,0,-1),n))*f*1.15+vec3(1.,.97,.9)*pow(max(dot(reflect(vec3(0,0,-1),n),l),0.),240.)*1.4;}
vec3 toneMap(vec3 c){c=c*(1.+c*.12)/(1.+c*.62);return pow(clamp(c,0.,1.),vec3(1./2.2));}
`;
