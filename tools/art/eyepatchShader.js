import { LIGHTING } from './lighting.js';

export const EYEPATCH = { width: 640, height: 420 };
export const CORD = { width: 24, height: 26 };

const shader = (piece) => `${LIGHTING}
#define PIECE ${piece}
#if PIECE==1
#define WIDE 24.
#else
#define WIDE 640.
#endif
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
const float PI2=6.2831853;
const vec2 MID=vec2(312,222);
float smoothMax(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}
float patch_(vec2 p){
#if PIECE==1
  return 1e3;
#endif
  p=turn(.24)*(p-MID);
  float top=length(p-vec2(0,250))-352.;float left=length(p-vec2(40,-20))-196.;float right=length(p-vec2(-40,-20))-196.;
  float d=smoothMax(smoothMax(left,right,46.),top,40.);return smoothMax(d,p.y-138.,40.);}
vec2 cord(vec2 p){
#if PIECE==1
  return vec2(p.x-12.,p.y);
#endif
  float yl=286.-.0011*(p.x-10.)*(p.x-10.)-.10*p.x;float yr=171.-.36*(p.x-430.)-.00075*(p.x-430.)*(p.x-430.);
  float y=p.x<312.?yl:yr;float s=p.x<312.?-.0022*(p.x-10.)-.10:-.36-.0015*(p.x-430.);
  return vec2((p.y-y)/sqrt(1.+s*s),p.x*sqrt(1.+s*s));}
float cordHeight(vec2 c){float r=9.5;if(abs(c.x)>r)return -1.;
  float body=sqrt(r*r-c.x*c.x);float u=c.y/13.,v=c.x/r;
  float a=abs(fract(u+v*.55)-.5),b=abs(fract(u-v*.55+.5)-.5);
  return body+4.2*max(sqrt(max(0.,.25-a*a)),sqrt(max(0.,.25-b*b))*.96)+.5*sin((u+v)*62.8319);}
float leatherGrain(vec2 p){float g=1.;vec2 q=p*.19;vec2 i=floor(q);float a=9.,b=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=i+vec2(x,y);vec2 k=o+vec2(hash(o),hash(o+7.7));float d=length(k-q);if(d<a){b=a;a=d;}else b=min(b,d);}
  return smoothstep(.0,.32,b-a);}
float waves(vec2 p){p=turn(.24)*(p-MID);float best=0.;vec2 s=vec2(46,15);
  for(int k=0;k<5;k++){float row=floor(p.y/s.y)+float(k);float x=p.x/s.x+.5*mod(row,2.);
    vec2 c=vec2((floor(x)+.5-.5*mod(row,2.))*s.x,row*s.y+4.);float d=length(p-c);
    if(d<24.){float r=0.;for(int j=0;j<3;j++)r=max(r,smoothstep(1.9,.5,abs(d-(22.-float(j)*7.))));best=r;}}
  return best;}
vec2 seamPoint(float a){vec2 dir=vec2(cos(a),sin(a));float r=140.;for(int i=0;i<4;i++)r-=(patch_(MID+dir*r)+27.)*1.02;return MID+dir*r;}
const int NODES=44;
float gAlong,gPitch;vec2 gSeam,gWay;
void findSeam(vec2 p){gSeam=p;gWay=vec2(1,0);gAlong=0.;gPitch=15.;if(abs(patch_(p)+27.)>5.)return;
  float a=mod(atan(p.y-MID.y,p.x-MID.x)+PI2,PI2),whole=0.,here=0.;vec2 last=seamPoint(0.);
  for(int i=1;i<=NODES;i++){float to=float(i)/float(NODES)*PI2;vec2 next=seamPoint(to);float len=length(next-last),from=to-PI2/float(NODES);
    here+=len*clamp((a-from)/(to-from),0.,1.);whole+=len;last=next;}
  gPitch=whole/floor(whole/17.);gAlong=here/gPitch;gWay=normalize(vec2(patch_(p+vec2(0,.5))-patch_(p-vec2(0,.5)),-patch_(p+vec2(.5,0))+patch_(p-vec2(.5,0))));}
float stitch(vec2 p,out float along){float d=patch_(p)+27.;along=gAlong-dot(p-gSeam,gWay)/gPitch;float a=fract(along)-.5;
  float len=smoothstep(.36,.29,abs(a));return len*sqrt(max(0.,1.-pow(d/3.5,2.)));}
float height(vec2 p){float d=patch_(p);vec2 c=cord(p);float under=cordHeight(c);
  if(d>0.)return under;
  float edge=sqrt(max(0.,1.-pow((d+9.)/9.,2.)))*9.;if(d<-9.)edge=9.-3.8*smoothstep(-9.,-16.,d);
  float dome=26.*(1.-exp(d/62.));float along;float s=stitch(p,along);
  float groove=2.8*exp(-pow((d+27.)/6.,2.));
  float inner=smoothstep(-40.,-50.,d);
  return 12.+edge+dome-groove+s*4.6+(1.-s)*(leatherGrain(p)*.50+fbm(p*.35)*.8)-inner*waves(p)*2.6*smoothstep(170.,260.,p.y);}
vec4 bead(vec2 p,vec2 mid,float slope){
#if PIECE==1
  return vec4(0);
#endif
  vec2 way=normalize(vec2(1,slope)),q=p-mid,s=vec2(dot(q,way),dot(q,vec2(-way.y,way.x)));
  vec2 collar=vec2((abs(s.x)-22.)/5.,s.y/13.5);float c=length(collar);
  if(c<1.){float z=sqrt(1.-c*c);vec2 lean=way*collar.x*sign(s.x)+vec2(-way.y,way.x)*collar.y*.75;
    return vec4(gold(normalize(vec3(lean.x,-lean.y,z)),.86+.14*sin(s.y*2.6),.8),1);}
  float r=length(q)/20.;if(r>=1.)return vec4(0);
  vec3 n=vec3(q.x,-q.y,0)/20.;n.z=sqrt(1.-r*r);
  return vec4(polished(vec3(q/20.,n.z),n,vec3(.16,.001,.004),vec3(.60,.006,.014),.95)*.72*mix(1.,.55,smoothstep(12.,20.,abs(s.x))),1);}
const float RIM=7.5;
vec4 rim(vec2 p,float d){
  float v=(d+RIM)/RIM;if(abs(v)>=1.)return vec4(0);
  vec2 out_=normalize(vec2(patch_(p+vec2(.5,0))-patch_(p-vec2(.5,0)),patch_(p+vec2(0,.5))-patch_(p-vec2(0,.5))));
  float turns=atan(p.y-MID.y,p.x-MID.x)*64.+asin(v)*2.6;
  vec2 side=vec2(-out_.y,out_.x),lean=out_*v*.95+side*cos(turns)*.24;
  return vec4(gold(normalize(vec3(lean.x,-lean.y,sqrt(1.-v*v)+.12)),.45+.55*smoothstep(-1.,-.35,sin(turns)),.95),1);}
vec4 shade(vec2 p){
  vec4 stone=bead(p,vec2(100,268.1),-.298);if(stone.a>0.)return stone;
  stone=bead(p,vec2(512,136.4),-.483);if(stone.a>0.)return stone;
  findSeam(p);
  float d=patch_(p);vec4 edge=rim(p,d);if(edge.a>0.)return edge;vec2 c=cord(p);bool isPatch=d<=0.;if(!isPatch&&abs(c.x)>9.5)return vec4(0);
  float e=.6;vec3 n=normalize(vec3(height(p-vec2(e,0))-height(p+vec2(e,0)),height(p+vec2(0,e))-height(p-vec2(0,e)),2.*e));
  vec3 l=normalize(vec3(-.55,.62,.56)),r=reflect(vec3(0,0,-1),n);
  float diff=max(dot(n,l),0.),side=max(dot(n,normalize(vec3(.8,-.1,.4))),0.);vec3 col;
  if(!isPatch){float strand=.75+.25*sin(c.y*1.9332+c.x);vec3 silk=mix(vec3(.016,.002,.003),vec3(.085,.007,.010),strand);
    col=silk*(.25+1.7*diff)+vec3(1.,.62,.45)*pow(max(dot(r,l),0.),9.)*.07+silk*side*.5;
    float cover=smoothstep(26.,0.,d);col*=1.-.72*cover;return vec4(col,1);}
  float along;float s=stitch(p,along);
  if(s>.12){float twist=.7+.3*sin(fract(along)*46.+(d+27.)*1.3);return vec4(gold(n,twist,.95+.2*diff),1);}
  vec3 hide=mix(vec3(.010,.0052,.0045),vec3(.027,.0125,.0095),fbm(p*.013+4.));hide*=.8+.35*leatherGrain(p);
  float worn=smoothstep(-20.,-4.,d)*.5;hide=mix(hide,vec3(.085,.036,.022),worn*fbm(p*.06));
  col=hide*(.30+1.75*diff+.35*side);
  float gloss=pow(max(dot(r,l),0.),26.);col+=vec3(1.,.86,.72)*gloss*.17*(.5+.8*leatherGrain(p));
  col+=studio(r)*vec3(.9,.72,.6)*(.022+.22*pow(1.-n.z,4.));
  float inner=smoothstep(-40.,-50.,d)*smoothstep(170.,260.,p.y);col*=1.-.38*inner*waves(p);
  col*=1.-.55*exp((d+2.*RIM)/5.);
  col*=1.-.45*exp(-pow((d+27.)/7.,2.))*(1.-s);
  return vec4(col,1);}
void main(){vec4 s=vec4(0);
  for(int i=0;i<16;i++){vec2 o=(vec2(i%4,i/4)+.5)/4.;vec2 xy=vec2(gl_FragCoord.x-.5+o.x,uSize.y-gl_FragCoord.y+.5-o.y)*WIDE/uSize.x;
    vec4 c=shade(xy);s+=vec4(toneMap(c.rgb*1.5)*c.a,c.a);}
  outColor=s/16.;}`;

export const EYEPATCH_SHADER = shader(0);
export const CORD_SHADER = shader(1);
