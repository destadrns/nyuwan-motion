#version 330
out vec4 frag;
uniform float t;
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){return n(p)*.5+n(p*2.1)*.25+n(p*4.3)*.125+n(p*9.2)*.06+n(p*19.)*.03;}
float ground(vec2 p){
 float x=p.x-1.35*sin(p.y*.79)-.28*cos(p.y*1.9);
 float v=abs(x)-.55-.5*fb(p*2.);
 return min(1.,v)*.42+fb(p*2.)*.43-.19+smoothstep(1.,3.,abs(x))*(.55+fb(p*.8));
}
float map(vec3 p){
 vec3 q=p;q.x=abs(q.x)-3.6;q.z=mod(q.z+1.3,2.6)-1.3;
 float b=max(abs(q.x),abs(q.z))-.29-.1*step(2.8,p.y)-.14*step(p.y,1.43);
 return min(min(b,3.5-p.y),p.y-ground(p.xz));
}
void main(){
 vec2 uv=(gl_FragCoord.xy-vec2(360.,640.))/720.;
 vec3 ro=vec3(1.35*sin((t*4.-3.4)*.79)-.28*cos((t*4.-3.4)*1.9),2.76-1.91*smoothstep(0.,1.,t),-3.4+4.*t);
 vec3 f=normalize(vec3(1.35*sin((ro.z+1.45)*.79)-ro.x,-ro.y+.02,1.45));
 vec3 r=normalize(cross(vec3(0,1,0),f)); vec3 rd=normalize(f*1.35+uv.x*r+uv.y*cross(f,r));
 float s=.01;vec3 p;bool hit=false;
 for(int i=0;i<98;i++){p=ro+rd*s;float h=min(p.y,map(p));if(h<.002){hit=true;break;}s+=h*.68;if(s>20.)break;}
 vec3 col=vec3(.05,.035,.023);
 if(hit){
 vec2 v=p.xz;float grain=fb(v*54.);vec3 light=normalize(vec3(-1,1,.6));
 if(p.y<.0025){
 float wave=fb(v*vec2(8,4)+vec2(0,t*6.));
 vec3 no=normalize(vec3(.06*sin(v.y*16.+wave*10.),1.,.12*(wave-.5)));
 vec3 a=reflect(rd,no);
 float w=sin((a.x+v.x*.4)*10.+wave*2.)*.5+.5;
 col=mix(vec3(.07,.115,.14),vec3(.92,.97,1.),smoothstep(.18,.85,w));
 col+=vec3(1,.64,.28)*pow(w,16.)*.67+vec3(.34)*smoothstep(.65,.95,grain);
 }else{
 vec2 h=vec2(.006,0.);
 vec3 no=normalize(vec3(map(p+h.xyy)-map(p-h.xyy),map(p+h.yxy)-map(p-h.yxy),map(p+h.yyx)-map(p-h.yyx)));
 col=mix(vec3(.14,.055,.031),vec3(.86,.51,.24),grain)*(.22+.78*max(0.,dot(no,light)));
 col*=.6+.7*fb(p.xy*20.);
 }
 col=mix(col,vec3(.13,.083,.06),smoothstep(3.,16.,s));
 }
 frag=vec4(pow(col,vec3(.87))*(1.-.38*dot(uv,uv)),1);
}
