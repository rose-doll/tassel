import { LIGHTING } from './lighting.js';

export const LACQUER = { width: 512, height: 512 };
const SPOT = '.35+.9*exp(-pow(length((p-vec2(170,120))/vec2(300,260)),2.))';
const EVEN = '.98';

const shader = (light, cloud, zoom = '1.') => `${LIGHTING}
vec2 fan(vec2 p){vec2 s=vec2(64,16);
  for(int k=2;k>=0;k--){float row=floor(p.y/s.y)+float(k);float odd=mod(row,2.);
    float cx=(floor(p.x/s.x-.5*odd)+.5+.5*odd)*s.x;float d=length(p-vec2(cx,row*s.y));
    if(d<32.){float r=0.,id=0.;for(int j=0;j<4;j++){float w=j==0?1.25:.75;float l=smoothstep(w+.8,w-.3,abs(d-(30.8-float(j)*7.2)));if(l>r){r=l;id=float(j);}}
      return vec2(r,id+d/64.);}}
  return vec2(0);}
void main(){vec4 s=vec4(0);
  for(int i=0;i<9;i++){vec2 o=(vec2(i%3,i/3)+.5)/3.;vec2 p=vec2(gl_FragCoord.x-.5+o.x,uSize.y-gl_FragCoord.y+.5-o.y)*512./uSize.x;
    vec2 f=fan(p*${zoom});float dust=hash(floor(p*2.2))*.75+hash(floor(p*1.1+9.))*.45;
    float light=${light};
    vec3 base=mix(vec3(.0030,.0012,.0012),vec3(.030,.0030,.0045),light*light*.8);
    base+=vec3(.022,.004,.004)*light*light*${cloud};
    vec3 inlay=vec3(.62,.30,.10)*(.015+.34*light*light)*(.35+dust*.75);
    vec3 c=mix(base,inlay,f.x*(.72-.10*floor(f.y))*smoothstep(.10,.75,dust+light*.4));
    s+=vec4(toneMap(c*1.35),1);}
  outColor=s/9.;}`;

export const LACQUER_SHADER = shader(`.8*(${SPOT})`, 'fbm(p*.006)', '.46');
export const LACQUER_TILE_SHADER = shader(EVEN, '.5');
