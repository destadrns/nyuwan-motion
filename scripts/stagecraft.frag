#version 330
// One set of studio props and moving sets. Same light, same clay-like material, so they read as one family.
uniform int kind; uniform float k; uniform float t; uniform vec3 accent; uniform vec2 res; uniform int layer;
out vec4 color;
const float PI=3.14159265;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hash(float n){return fract(sin(n*127.1)*43758.5453);}
float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cyl(vec3 p,float r,float h,float e){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h)+e;return min(max(d.x,d.y),0.)+length(max(d,0.))-e;}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,c=b-a;return length(q-c*clamp(dot(q,c)/dot(c,c),0.,1.))-r;}
float ring(vec3 p,float R,float r){return length(vec2(length(p.xy)-R,p.z))-r;}
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}
float smin(float a,float b,float h){float u=clamp(.5+.5*(b-a)/h,0.,1.);return mix(b,a,u)-h*u*(1.-u);}
vec2 add(vec2 a,float d,float m){return d<a.x?vec2(d,m):a;}
// 0 accent, 1 cream, 2 dark, 3 brass, 4 brown, 5 light, 6 green, 7 red, 8 steel

vec2 wallet(vec3 p){
  p.xz*=rot(-.42);p.yz*=rot(-.12);p.y+=.25;
  float fat=.07+.15*clamp(k,0.,1.);
  float back=box(p-vec3(0,.05,-fat),vec3(1.05,.72,.045),.05);
  float front=box(p-vec3(0,-.03,fat),vec3(1.05,.64,.045),.05);
  float side=box(p-vec3(0,-.6,0),vec3(1.03,.09,fat+.03),.06);
  vec2 d=vec2(min(min(back,front),side),4.);
  vec2 e=abs(p.xy-vec2(0,-.03))-vec2(.95,.54);
  float seam=max(abs(max(e.x,e.y))-.011,abs(p.z-fat-.045)-.012);
  seam=max(seam,(abs(fract((e.x>e.y?p.y:p.x)*8.)-.5)-.3)*.12);
  d=add(d,seam,1.);
  d=add(d,cyl((p-vec3(.78,-.05,fat+.06)).xzy,.1,.035,.02),3.);
  for(int i=0;i<5;i++){
    float up=clamp(k*5.-float(i),0.,1.);
    if(up<=0.)continue;
    vec3 q=p-vec3(-.08+.05*float(i),mix(-.12,.3+.075*float(4-i),up),-fat*.75+fat*.36*float(i));
    q.xy*=rot(.035*float(i)-.07);q.z+=.03*sin(q.x*3.+float(i));
    d=add(d,box(q,vec3(.84,.5,.013),.01)*.85,length(q.xy)<.2?1.:6.);
  }
  return d;
}
vec2 coins(vec3 p){
  p.xz*=rot(.35);vec2 d=vec2(9.,3.);
  for(int i=0;i<4;i++){
    float x=-.93+.62*float(i),full=float(2+i*3+(i==2?-1:0));
    float n=max(1.,floor(mix(1.,full,clamp(k*1.25-.08*float(i),0.,1.))+.001));
    vec3 q=p-vec3(x,-1.,.1*sin(float(i)*2.4));
    float id=clamp(floor(q.y/.13),0.,n-1.);
    for(int j=-1;j<2;j++){float c=clamp(id+float(j),0.,n-1.);
      vec3 r=q-vec3(.035*sin(c*2.7+float(i)),.13*c+.065,.03*cos(c*3.1));
      float body=cyl(r,.28,.057,.018);
      body=max(body,-cyl(r-vec3(0,.06,0),.215,.012,.004));
      d=add(d,body,3.);}
  }
  return d;
}
vec2 clock(vec3 p){
  p.x+=.035*sin(t*52.)*smoothstep(.75,1.,k);p.xz*=rot(-.32);p.y+=.05;
  vec2 d=vec2(max(cyl(p.xzy,.9,.2,.09),-cyl((p-vec3(0,0,.2)).xzy,.77,.09,.02)),0.);
  d=add(d,cyl((p-vec3(0,0,.08)).xzy,.78,.03,.01),1.);
  float a=atan(p.x,p.y),s=PI/6.;float b=mod(a+s*.5,s)-s*.5;
  vec3 q=vec3(sin(b),cos(b),0)*length(p.xy);q.z=p.z;
  float big=mod(floor(a/s+.5),3.)==0.?1.:.0;
  d=add(d,box(q-vec3(0,.64,.12),vec3(.016+.012*big,.05+.03*big,.012),.006),2.);
  float turn=.7+k*2.*PI*2.5;
  vec3 m=p;m.xy*=rot(turn);d=add(d,cap(m,vec3(0,-.08,.17),vec3(0,.56,.17),.022),2.);
  m=p;m.xy*=rot(-1.0+turn/12.);d=add(d,cap(m,vec3(0,-.06,.145),vec3(0,.36,.145),.034),2.);
  d=add(d,length(p-vec3(0,0,.17))-.055,0.);
  for(int i=-1;i<2;i+=2){float f=float(i);
    vec3 u=p-vec3(.52*f,.88,0);u.xy*=rot(.52*f);
    d=add(d,max(ell(u,vec3(.27,.2,.27)),-u.y-.02),3.);
    d=add(d,cap(p,vec3(.45*f,-.72,0),vec3(.62*f,-.95,0),.055),2.);}
  d=add(d,cap(p,vec3(0,.88,0),vec3(.09*sin(t*52.)*smoothstep(.75,1.,k),1.12,0),.035),2.);
  return d;
}
float mug(vec3 p){
  float body=max(cyl(p,.66,.78,.07),-cyl(p-vec3(0,.14,0),.57,.78,.05));
  vec3 q=p-vec3(.74,-.02,0);
  return smin(body,max(ring(q,.34,.075),-p.x+.6),.05);
}
vec2 cup(vec3 p){
  p.y+=.18;p.xz*=rot(-.45);vec2 d=vec2(9.,0.);float g=clamp(k,0.,1.);
  if(g<.004){d=vec2(mug(p),0.);}
  else for(int i=0;i<6;i++){
    float f=float(i),a=(f+.5)*PI/3.+.24*sin(f*5.);
    vec3 dir=vec3(cos(a),0,sin(a));
    float low=mod(f,2.);
    vec3 q=p-dir*g*(.24+.13*hash(f+2.))-vec3(0,-.10*g*low,0);
    q-=dir*.4;q.xy*=rot(-dir.x*g*(.25+.2*hash(f)));q.yz*=rot(dir.z*g*(.25+.2*hash(f+4.)));q+=dir*.4;
    float jag=.05*sin(q.y*13.+f*2.)+.03*sin(q.y*31.+f);
    float b=mod(atan(q.z,q.x)-a+PI,2.*PI)-PI;
    float wedge=(abs(b)-PI/6.)*length(q.xz)*.8+jag*.6+.006;
    d=add(d,max(mug(q),wedge)*.8,0.);
  }
  return d;
}
vec2 phone(vec3 p){
  float buzz=.022*sin(t*70.)*step(.02,k)*step(fract(t*1.4),.34);
  p.x+=buzz;p.xz*=rot(-.46);p.yz*=rot(.1);p.y+=.02;
  vec2 d=vec2(box(p,vec3(.6,1.06,.075),.075),2.);
  d=add(d,box(p-vec3(0,0,.07),vec3(.545,1.,.012),.01),9.);
  for(int i=0;i<4;i++){
    float on=clamp(k*4.-float(i),0.,1.);on=1.-pow(1.-on,3.);if(on<=0.01)continue;
    float s=mod(float(i),2.)<.5?-1.:1.,w=.25+.1*hash(float(i)+3.);
    vec3 q=p-vec3(s*(.5-w)*1.02,.66-.4*float(i),.09+.2*on);
    d=add(d,box(q,vec3(w,.14,.035)*mix(.4,1.,on),.03),s<0.?1.:0.);
  }
  return d;
}
vec2 glove(vec3 p){
  // Wind up, lunge at the lens, then rest slightly forward.
  float u=clamp(k,0.,1.),go=smoothstep(.12,.42,u)*(1.-.72*smoothstep(.5,1.,u))-.22*smoothstep(0.,.1,u)*(1.-smoothstep(.12,.3,u));
  p.z-=1.7*go;p.y-=.12*go;p.xy*=rot(.2-.2*go);p.yz*=rot(-.55*go-.08);p.xz*=rot(-.5);p.y-=.02;
  float f=ell(p-vec3(.04,.36,.04),vec3(.62,.56,.5));
  f=smin(f,ell(p-vec3(.06,-.08,-.02),vec3(.5,.52,.42)),.2);
  f=smin(f,ell(p-vec3(.05,.3,.34),vec3(.5,.34,.24)),.12);
  float th=cap(p,vec3(-.42,-.2,.16),vec3(-.5,.3,.3),.185);
  float m=min(f,th);m=smin(m,max(f,th),.0001);
  m=min(m,smin(f+.02,th,.035));
  vec2 d=vec2(m*.9,0.);
  d=add(d,cyl(p-vec3(.06,-.72,-.02),.4,.24,.07),1.);
  d=add(d,cyl(p-vec3(.06,-.58,-.02),.418,.05,.02),2.);
  return d;
}
vec2 trophy(vec3 p){
  float tip=smoothstep(1.,2.,k);
  p.y+=.98;p.x-=.72*tip;p.xy*=rot(-1.45*tip*tip);p.x+=.5*tip*tip;p.xz*=rot(.4+(1.-clamp(k,0.,1.))*2.2);
  float r=length(p.xz);
  vec2 d=vec2(box(p-vec3(0,.14,0),vec3(.42,.14,.42),.03),2.);
  d=add(d,box(p-vec3(0,.15,.42),vec3(.24,.065,.012),.01),3.);
  float stem=cyl(p-vec3(0,.45,0),.09+.16*pow(abs(p.y-.52)/.26,2.),.22,.02);
  float h=clamp((p.y-.68)/.95,0.,1.);
  float R=.2+.37*pow(h,.55)+.05*smoothstep(.9,1.,h);
  float bowl=max(abs(r-R+.03)-.03,max(p.y-1.63,.66-p.y))*.6;
  float base=ell(p-vec3(0,.72,0),vec3(.25,.12,.25));
  float g=min(smin(stem,base,.06),bowl);
  vec3 q=p;q.x=abs(q.x)-.56;q.y-=1.24;
  g=min(g,max(ring(q*vec3(1,.8,1),.25,.045),-q.x-.04));
  d=add(d,g*.85,3.);
  vec2 s=p.xy-vec2(0,1.24);float a=atan(s.x,s.y),e=PI/5.;a=mod(a+e,2.*e)-e;
  vec2 v=length(s)*vec2(abs(sin(a)),cos(a));
  float star=max(dot(v-vec2(0,.19),normalize(vec2(.62,.42))),abs(p.z-.55)-.05);
  d=add(d,star,1.);
  return d;
}
float heartS(vec3 p){
  // An exact flat heart, inflated like a pillow.
  vec2 q=vec2(abs(p.x),p.y+.86)/1.52;float d;
  if(q.x+q.y>1.)d=sqrt(dot(q-vec2(.25,.75),q-vec2(.25,.75)))-sqrt(2.)/4.;
  else{float a=max(q.x+q.y,0.)*.5;vec2 u=q-vec2(0,1),v=q-a;d=sqrt(min(dot(u,u),dot(v,v)))*sign(q.x-q.y);}
  d=d*1.52+.34;float z=abs(p.z)-.05;
  return min(max(d,z),0.)+length(max(vec2(d,z),0.))-.34;
}
vec2 heart(vec3 p){
  float g=clamp(k,0.,1.);
  float beat=1.+.05*pow(max(0.,sin(t*5.2)),8.)*(1.-g);p/=beat;p.xz*=rot(-.35);
  if(g<.004)return vec2(heartS(p)*.8,7.);
  float d=9.;
  for(int i=-1;i<2;i+=2){float s=float(i);
    vec3 q=p-vec3(.27*s*g,-.06*g,0);q.y+=.8;q.xy*=rot(.2*s*g);q.y-=.8;
    float z=abs(fract(q.y*2.1)-.5)*.42-.1;
    d=min(d,max(heartS(q),(z-q.x)*s*.75+.004));}
  return vec2(d*.8,7.);
}
vec2 car(vec3 p){
  p.x-=mix(-2.6,0.,1.-pow(1.-clamp(k,0.,1.),3.));p.xz*=rot(-.5);p.y+=.5+.014*sin(t*23.);
  float b=box(p-vec3(0,.05,0),vec3(1.22,.26,.52),.16);
  vec3 c=p-vec3(-.1,.44,0);c.x*=1.+.32*max(0.,c.y+.05);
  b=smin(b,box(c,vec3(.68,.29,.45),.15),.08);
  for(int i=-1;i<2;i+=2)b=max(b,-cyl((p-vec3(.72*float(i),-.2,0)).xzy,.29,.8,.02));
  vec2 d=vec2(b,0.);
  float win=box(c-vec3(0,.03,0),vec3(.58,.18,.462),.08);
  win=max(win,-(abs(c.x-.02)-.028));d=add(d,win,2.);
  d=add(d,box(c-vec3(.03,.03,0),vec3(.69,.17,.36),.08),2.);
  for(int i=-1;i<2;i+=2){vec3 w=p-vec3(.72*float(i),-.22,0);w.z=abs(w.z)-.43;
    d=add(d,cyl(w.xzy,.235,.1,.04),2.);d=add(d,cyl((w-vec3(0,0,.09)).xzy,.12,.03,.01),8.);}
  vec3 l=p-vec3(1.2,.08,0);l.z=abs(l.z)-.33;d=add(d,ell(l,vec3(.06,.09,.12)),5.);
  return d;
}
vec2 house(vec3 p){
  p.xz*=rot(-.55);p.y+=1.;
  vec2 d=vec2(box(p-vec3(0,.5,0),vec3(.82,.5,.66),.03),1.);
  vec3 q=p-vec3(0,1.02,0);q.x=abs(q.x);
  float slope=dot(q.xy-vec2(0,.66),normalize(vec2(.66,.98)));
  float roof=max(abs(slope)-.055,max(abs(p.z)-.8,-q.y-.12));
  d=add(d,max(max(slope,-q.y),abs(p.z)-.64),1.);
  d=add(d,roof-.012,0.);
  d=add(d,box(p-vec3(.46,1.42,-.25),vec3(.12,.33,.12),.02),4.);
  d=add(d,box(p-vec3(-.36,.36,.66),vec3(.19,.36,.03),.02),4.);
  d=add(d,length(p-vec3(-.23,.36,.71))-.028,3.);
  vec3 w=p-vec3(.36,.56,.66);d=add(d,box(w,vec3(.25,.22,.035),.02),1.);
  d=add(d,max(box(w-vec3(0,0,.02),vec3(.2,.17,.03),.01),-min(abs(w.x),abs(w.y))+.014),10.);
  vec3 s=p-vec3(.83,.55,0);s.z=abs(s.z)-.3;d=add(d,box(s,vec3(.02,.19,.16),.01),10.);
  return d;
}
vec2 bowl(vec3 p){
  p.yz*=rot(-.36);p.y+=.3;float r=length(p.xz);
  float o=ell(p-vec3(0,.42,0),vec3(1.02,.98,1.02));
  float shell=max(max(o,-ell(p-vec3(0,.47,0),vec3(.94,.92,.94))),p.y-.42);
  vec2 d=vec2(shell*.8,0.);d=add(d,cyl(p-vec3(0,-.55,0),.4,.08,.03),0.);
  float lv=mix(-.32,.27,clamp(k,0.,1.));
  float R=.93*sqrt(max(.02,1.-pow((lv-.47)/.92,2.)));
  float a=atan(p.z,p.x);
  float wave=.055*sin(r*34.+3.*sin(a*3.))*smoothstep(R,.0,r)+.05*sin(a*5.+r*9.);
  float food=max(ell(p-vec3(0,.47,0),vec3(.94,.92,.94)),p.y-lv-wave)*.5;
  d=add(d,food,3.);
  if(k>.25){vec3 e=p-vec3(-.34,lv+.1,.24);d=add(d,ell(e,vec3(.25,.1,.25)),1.);d=add(d,ell(e-vec3(0,.05,0),vec3(.12,.085,.12)),3.);}
  float lift=.0;
  d=add(d,cap(p,vec3(.12,.3+lift,.1),vec3(1.12,1.3+lift,-.3),.032),4.);
  d=add(d,cap(p,vec3(.28,.28+lift,.16),vec3(1.28,1.18+lift,-.16),.032),4.);
  return d;
}
vec2 battery(vec3 p){
  p.x+=.02*sin(t*45.)*step(k,.16)*step(fract(t),.25);p.xz*=rot(-.4);
  float shell=max(cyl(p,.6,.96,.12),-cyl(p-vec3(0,0,0),.52,.86,.06));
  shell=max(shell,-box(p-vec3(0,0,.6),vec3(.36,.76,.4),.06));
  vec2 d=vec2(shell,2.);d=add(d,cyl(p-vec3(0,1.04,0),.22,.09,.04),8.);
  for(int i=0;i<4;i++){
    float on=clamp(k*4.-float(i),0.,1.);
    d=add(d,cyl(p-vec3(0,-.6+.4*float(i),0),.47,.155,.05),on>.02?(k<.3?11.:12.):13.);}
  return d;
}
vec2 bike(vec3 p){
  // Side view. The saddle swells into a small sofa while the frame sinks under it.
  float g=clamp(k,0.,1.);p.x+=.02;p.xz*=rot(-.38);p.y+=.32+.03*sin(g*PI);
  vec2 d=vec2(9.,2.);
  for(int i=-1;i<2;i+=2){vec3 w=p-vec3(.78*float(i),-.22,0);
    d=add(d,ring(w,.46,.045),2.);d=add(d,ring(w,.405,.014),8.);
    float a=atan(w.y,w.x)+float(i)*.2,s=PI/7.;a=mod(a,s)-s*.5;vec2 q=length(w.xy)*vec2(cos(a),sin(a));
    d=add(d,max(length(vec2(q.y,w.z))-.007,q.x-.4),8.);d=add(d,cyl(w.xzy,.05,.07,.02),8.);}
  vec3 A=vec3(-.78,-.22,0),B=vec3(-.1,-.24,0),C=vec3(-.27,.34,0),D=vec3(.52,.36,0),E=vec3(.78,-.22,0);
  float f=min(min(cap(p,B,C,.036),cap(p,B,D,.042)),min(cap(p,C,D,.036),cap(p,A,B,.026)));
  f=min(f,min(cap(p,A,C,.024),min(cap(p,D,E,.032),cap(p,D,D+vec3(-.05,.2,0),.034))));
  d=add(d,f,1.);
  vec3 h=p-vec3(.47,.58,0);d=add(d,cap(h,vec3(0,0,-.3),vec3(0,0,.3),.024),8.);
  vec3 hz=vec3(h.x,h.y,abs(h.z));d=add(d,cap(hz,vec3(0,0,.3),vec3(-.16,.03,.32),.036),2.);
  d=add(d,cyl((p-B).xzy,.13,.02,.01),8.);
  for(int i=-1;i<2;i+=2){float s=float(i);vec3 e=B+vec3(.12*s,-.17*s,.09*s);d=add(d,cap(p,B+vec3(0,0,.09*s),e,.018),8.);d=add(d,box(p-e-vec3(0,0,.07*s),vec3(.08,.018,.055),.01),2.);}
  d=add(d,cap(p,C,vec3(-.31,.5,0),.022),8.);
  if(g<.999)d=add(d,smin(ell(p-vec3(-.38,.54,0),vec3(.17,.06,.13)*(1.-.6*g)),ell(p-vec3(-.22,.54,0),vec3(.15,.045,.05)*(1.-.6*g)),.05),2.);
  if(g>.02){float z=.25+.75*g;vec3 q=(p-vec3(-.34,.5,0))/z;
    float seat=box(q-vec3(.04,.12,0),vec3(.36,.12,.5),.07);
    float c=box(vec3(q.x-.08,q.y-.27,abs(q.z)-.2),vec3(.29,.075,.19),.06);
    float back=box(q-vec3(-.33,.36,0),vec3(.12,.36,.56),.1);
    float arm=box(vec3(q.x-.02,q.y-.24,abs(q.z)-.49),vec3(.36,.22,.1),.09);
    d=add(d,min(min(seat,c),min(back,arm))*z,0.);}
  return d;
}
vec2 globe(vec3 p){
  // A small world taken in three bites, down to the hot core.
  p.y-=.04*sin(t*1.7);float r=length(p);
  vec3 q=p;q.xy*=rot(.38);q.xz*=rot(t*.35);
  float land=sin(q.x*3.1+1.3*sin(q.y*2.7+.6))+sin(q.y*3.7+1.1*sin(q.z*3.3))+sin(q.z*2.9+1.7*sin(q.x*2.3+1.));
  float up=smoothstep(.1,.32,land);
  vec2 d=vec2(r-.95-.035*up,up>.5?6.:0.);
  float cut=9.;
  for(int i=0;i<3;i++){float n=float(i),g=clamp(k*3.-n,0.,1.);if(g<=0.)continue;
    vec2 c=i==0?vec2(.84,.46):i==1?vec2(.93,-.3):vec2(.22,.95);
    vec2 e=p.xy-c*(1.55-.55*g);
    cut=min(cut,length(e)-.46+.05*abs(sin(atan(e.y,e.x)*5.+n)));}
  if(-cut>d.x)d=vec2(-cut,r>.84?1.:r>.62?4.:3.);
  return add(vec2(d.x*.7,d.y),r-.36,11.);
}
vec2 map(vec3 p){
  if(kind==0)return wallet(p);if(kind==1)return coins(p);if(kind==2)return clock(p);if(kind==3)return cup(p);
  if(kind==4)return phone(p);if(kind==5)return glove(p);if(kind==6)return trophy(p);if(kind==7)return heart(p);
  if(kind==8)return car(p);if(kind==9)return house(p);if(kind==10)return bowl(p);if(kind==11)return battery(p);if(kind==12)return bike(p);return globe(p);
}
vec3 normal(vec3 p){vec2 e=vec2(.0012,0);float d=map(p).x;return normalize(vec3(map(p+e.xyy).x-d,map(p+e.yxy).x-d,map(p+e.yyx).x-d));}
float shade(vec3 p,vec3 l){float s=1.,h=.03;for(int i=0;i<28;i++){float d=map(p+l*h).x;s=min(s,9.*d/h);h+=clamp(d,.03,.16);if(s<.01||h>3.5)break;}return clamp(s,0.,1.);}
float occ(vec3 p,vec3 n){float o=0.,w=1.;for(int i=1;i<5;i++){float h=.05*float(i);o+=(h-map(p+n*h).x)*w;w*=.7;}return clamp(1.-1.5*o,0.,1.);}
vec4 material(float m,vec3 p){
  // rgb and gloss. Negative gloss means it gives light.
  if(m<.5)return vec4(accent,.35);if(m<1.5)return vec4(.92,.87,.77,.2);if(m<2.5)return vec4(.085,.082,.095,.55);
  if(m<3.5)return vec4(.93,.62,.2,.8);if(m<4.5)return vec4(.33,.165,.085,.3);if(m<5.5)return vec4(1.,.9,.66,-1.1);
  if(m<6.5)return vec4(.34,.56,.38,.12);if(m<7.5)return vec4(.8,.075,.075,.65);if(m<8.5)return vec4(.62,.64,.68,.75);
  if(m<9.5)return vec4(.16,.2,.29,-.8);
  if(m<10.5)return vec4(mix(vec3(.1,.13,.2),vec3(1.,.72,.32),clamp(k,0.,1.)),-mix(.7,1.5,clamp(k,0.,1.)));
  if(m<11.5)return vec4(.95,.16,.1,-1.);if(m<12.5)return vec4(.33,.82,.42,-.9);return vec4(.12,.12,.13,.2);
}
vec4 prop(vec2 uv){
  vec3 ro=vec3(0,.75,5.6),f=normalize(vec3(0,-.02,0)-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
  vec3 rd=normalize(uv.x*r+uv.y*u+4.05*f),l=normalize(vec3(-.55,.95,.7));
  float d=2.;vec2 h=vec2(1.,-1.);bool hit=false;
  for(int i=0;i<110;i++){h=map(ro+rd*d);if(h.x<.0012*d){hit=true;break;}d+=h.x*.82;if(d>9.)break;}
  if(!hit){
    float g=(-1.02-ro.y)/rd.y;if(g<0.)return vec4(0);
    vec3 p=ro+rd*g;float s=1.-shade(p+vec3(0,.01,0),l);
    float c=1.-clamp(map(p+vec3(0,.02,0)).x/.42,0.,1.);
    float a=clamp(.42*s+.4*c*c,0.,.72)*smoothstep(2.6,1.2,length(p.xz));
    return vec4(0,0,0,a);}
  vec3 p=ro+rd*d,n=normal(p),v=-rd;vec4 m=material(h.y,p);
  if(m.w<0.)return vec4(m.rgb*-m.w*(.82+.18*max(0.,dot(n,v))),1);
  float key=max(0.,dot(n,l))*shade(p+n*.01,l),ao=occ(p,n);
  float sky=.5+.5*n.y,back=pow(1.-max(0.,dot(n,v)),3.);
  vec3 hv=normalize(l+v),ref=reflect(rd,n);
  float spec=pow(max(0.,dot(n,hv)),mix(12.,90.,m.w))*key*m.w;
  float soft=smoothstep(.55,.95,ref.y)*.35+smoothstep(.75,.9,dot(ref,normalize(vec3(.9,.25,.35))))*.3;
  vec3 c=m.rgb*(key*vec3(1.75,1.58,1.36)+ao*sky*vec3(.4,.43,.52)+ao*.13);
  c+=spec*vec3(1.1,1.,.86)+soft*ao*m.w*(m.w>.6?m.rgb*1.6+.12:vec3(.55))+back*ao*vec3(.24,.27,.34);
  c+=m.rgb*max(0.,dot(n,normalize(vec3(.9,.1,-.4))))*.32;
  c=c/(1.+.42*c);
  return vec4(pow(clamp(c,0.,1.),vec3(1./2.05)),1);
}
float bokeh(vec2 p,vec2 cell,float r,float seed,float on){
  vec2 q=p/cell,i=floor(q);float s=0.;
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 j=i+vec2(x,y);float h=hash2(j+seed);
    vec2 c=(j+.5+.42*vec2(h*2.-1.,hash2(j+seed+7.)*2.-1.))*cell;
    s+=smoothstep(r,r*.86,length(p-c))*step(1.-on,h)*(.35+.65*hash2(j+seed+3.))*(.8+.2*sin(t*(1.+3.*h)+h*40.));}
  return s;
}
vec3 place(vec2 uv){
  // uv.y runs from -1.78 at the foot to 1.78 at the top.
  vec3 c=vec3(0);vec3 warm=vec3(1.,.7,.4),cool=vec3(.3,.42,.66),tone=mix(vec3(dot(accent,vec3(.33))),accent,.6);
  if(kind==0){ // boxing ring at canvas height
    c=mix(vec3(.018,.02,.032),vec3(.05,.045,.06),smoothstep(-.4,1.6,uv.y));
    float crowd=bokeh(uv+vec2(.01*sin(t*.7),0),vec2(.17,.13),.045,3.,.55)*smoothstep(-.1,.25,uv.y)*smoothstep(1.2,.6,uv.y);
    c+=crowd*mix(cool,warm,.45)*.12;
    for(int i=0;i<4;i++){float x=-.75+.5*float(i);vec2 q=uv-vec2(x,1.72);float a=abs(q.x+(q.y)*.18*(float(i)-1.5))/(.05-.3*q.y);
      c+=warm*.10*exp(-a*a*2.2)*smoothstep(-2.6,0.,q.y);c+=warm*.75*smoothstep(.1,.03,length(q*vec2(.6,1.6)));}
    float fl=smoothstep(-.62,-.68,uv.y);float dep=1./max(.05,-uv.y-.5);
    c=mix(c,vec3(.24,.25,.28)*(.35+.9*exp(-dot(uv-vec2(0,-1.1),uv-vec2(0,-1.1))*1.3))+.015*sin(uv.x*dep*22.),fl);
    for(int i=0;i<3;i++){float s=float(i),y=-.42+.34*s+.05*uv.x*uv.x*(s-1.)+.006*sin(t*3.+uv.x*4.+s)*(1.-uv.x*uv.x);
      float e=abs(uv.y-y);vec3 q=i==1?tone:vec3(.8,.78,.74);
      c=mix(c,q*(.35+.6*smoothstep(-.03,.03,uv.y-y+.01)),smoothstep(.026,.019,e));}
    for(int i=-1;i<2;i+=2){float x=.92*float(i);c=mix(c,tone*(.28+.3*smoothstep(.08,-.05,uv.x-x)),smoothstep(.075,.068,abs(uv.x-x))*step(-.75,uv.y)*step(uv.y,.42));}
  }else if(kind==1){ // night road
    float hor=.12;vec2 q=uv-vec2(.05*sin(t*.5),hor);
    c=mix(vec3(.05,.045,.075),vec3(.012,.014,.03),smoothstep(0.,1.5,q.y));
    c+=bokeh(uv+vec2(t*.01,0),vec2(.21,.12),.05,11.,.45)*smoothstep(.0,.05,q.y)*smoothstep(.5,.1,q.y)*mix(warm,cool,step(.5,fract(floor(uv.x*4.)*.37)))*.3;
    if(q.y<0.){float z=.35/(-q.y),x=q.x*z;c=vec3(.028,.03,.038)+.012*hash2(floor(vec2(x*60.,(z+t*3.)*30.)));
      float edge=smoothstep(.62,.6,abs(x));c=mix(vec3(.012,.016,.018),c,edge);
      float fade=exp(-z*.16);
      c+=vec3(.75,.72,.62)*smoothstep(.016,.01,abs(x))*step(.45,fract((z+t*3.)*.55))*fade;
      c+=vec3(.7,.66,.55)*smoothstep(.012,.007,abs(abs(x)-.57))*fade*.7;
      c+=warm*.32*exp(-pow((x)*2.2,2.))*exp(-pow((z-1.1)*.7,2.));}
    for(int i=0;i<5;i++){float z=mod(float(i)*1.6-t*3.,8.)+.22;float s=mod(float(i),2.)<.5?-1.:1.;
      vec2 l=vec2(s*1.05,.95)/z*.62;vec2 w=q-l;float f=exp(-z*.22);
      c+=warm*f*(.9*smoothstep(.055/z,.02/z,length(w*vec2(.6,1.6)))+.10*exp(-length(w)*z*3.));
      c=mix(c,vec3(.02),smoothstep(.014/z,.008/z,abs(q.x-s*1.18/z*.62))*step(-.35/z,q.y)*step(q.y,l.y)*f);}
  }else if(kind==2){ // rain on a window
    vec2 off=vec2(0);float wet=0.;
    for(int i=0;i<3;i++){float s=3.2+2.6*float(i);vec2 g=uv*vec2(s,s*.42);float id=floor(g.x);g.y+=t*(.16+.22*hash(id+float(i)*17.))+hash(id*3.1)*9.;
      vec2 f=vec2(fract(g.x)-.5-.2*sin(g.y*3.+id),fract(g.y)-.5);float h=hash2(vec2(id,floor(g.y))+float(i));
      float drop=smoothstep(.13,.02,length(f*vec2(1.,.42*2.4)))*step(.45,h);
      float trail=smoothstep(.05,.0,abs(f.x))*smoothstep(-.05,.45,f.y)*step(.45,h)*.5;
      off+=drop*f*2.;wet+=drop+trail*.4;}
    vec2 q=uv+off*.35;
    c=mix(vec3(.05,.065,.09),vec3(.018,.026,.045),smoothstep(-1.2,1.4,q.y));
    c+=bokeh(q,vec2(.42,.36),.12,21.,.5)*smoothstep(.75,-.1,abs(q.y+.25))*mix(cool,warm,step(.55,fract(floor(q.x*2.3)*.61)))*.34;
    c+=bokeh(q+3.,vec2(.27,.23),.06,5.,.35)*smoothstep(.55,.0,abs(q.y+.35))*tone*.3;
    c+=wet*vec3(.10,.13,.17)*.6;
  }else if(kind==3){ // theatre stage
    float fold=.5+.5*sin(uv.x*26.+1.4*sin(uv.x*5.)+.12*sin(t*.8+uv.y*2.));
    c=mix(tone*.05,tone*.34,fold*fold)*(.35+.65*smoothstep(-1.2,1.2,uv.y));
    float fl=smoothstep(-.78,-.8,uv.y);
    c=mix(c,vec3(.085,.055,.035)*(.6+.4*step(.03,fract(uv.x/max(.2,-uv.y-.3)*3.))),fl);
    for(int i=-1;i<2;i+=2){float s=float(i);vec2 a=vec2(.95*s,1.95);float g=-s*.42+.09*sin(t*.8+s);
      vec2 q=uv-a;float along=-q.y,e=abs(q.x-g*along)/(.05+.13*along);
      c+=vec3(1.,.88,.68)*.17*exp(-e*e*1.8)*step(0.,along)*(1.1-.25*along);
      vec2 o=uv-vec2(a.x+g*2.95,-1.05);c+=vec3(1.,.86,.62)*.3*smoothstep(.62,.1,length(o*vec2(1.,2.7)))*fl;}
  }else{ // desk under a lamp at night
    c=vec3(.03,.034,.05);vec2 w=abs(uv-vec2(-.35,.75))-vec2(.5,.62);
    if(max(w.x,w.y)<0.){c=mix(vec3(.05,.07,.12),vec3(.02,.03,.07),smoothstep(.2,1.4,uv.y))+bokeh(uv,vec2(.13,.11),.026,9.,.5)*smoothstep(1.0,.2,uv.y)*warm*.5;
      c*=smoothstep(.012,.02,abs(uv.x+.35))*smoothstep(.012,.02,abs(uv.y-.8));}
    float fl=smoothstep(-.62,-.64,uv.y);
    float pl=-uv.y-.6;vec3 wood=vec3(.19,.10,.052)*(.86+.14*sin(uv.x*7.+sin(pl*60.+uv.x*2.)*1.6))*(.7+.3*smoothstep(.0,.03,abs(fract(pl*4.2)-.5)));
    vec2 p=uv-vec2(.35,-1.02);float pool=exp(-dot(p*vec2(1.,1.9),p*vec2(1.,1.9))*1.5);
    c=mix(c,wood*(.12+2.1*pool),fl);
    vec2 q=uv-vec2(.62,.28);float cone=abs(q.x+.24*(-q.y))/(.1-.42*q.y);
    c+=warm*.13*exp(-cone*cone*2.)*step(q.y,0.)*smoothstep(-1.4,0.,q.y);
    float sh=max(abs(q.x)-(.13-.6*(q.y-.02)),max(q.y-.17,-q.y-.02));c=mix(c,tone*.42,smoothstep(.006,-.006,sh));
    c+=warm*.9*smoothstep(.02,.0,abs(q.y+.02))*smoothstep(.15,.11,abs(q.x));
    c=mix(c,vec3(.05),smoothstep(.014,.008,abs(uv.x-.62-.0))*step(.43,uv.y)*step(uv.y,1.9));
    for(int i=0;i<10;i++){float h=hash(float(i));vec2 m=vec2(.45+.35*sin(t*.2+h*9.),mod(h*3.-t*.03*(1.+h),1.)-.75);c+=warm*.10*smoothstep(.008,.0,length(uv-m));}
  }
  c*=.62*(1.-.35*dot(uv*vec2(.7,.42),uv*vec2(.7,.42)));
  return pow(clamp(c,0.,1.),vec3(1./2.05));
}
void main(){
  vec4 sum=vec4(0);int n=layer==0?2:1;
  for(int y=0;y<n;y++)for(int x=0;x<n;x++){
    vec2 q=gl_FragCoord.xy+(vec2(x,y)+.5)/float(n)-.5;
    if(layer==0){vec4 c=prop((2.*q-res)/res.y);sum+=vec4(c.rgb*c.a,c.a);}
    else sum+=vec4(place((2.*q-res)/res.x),1);}
  color=sum/float(n*n);
}
