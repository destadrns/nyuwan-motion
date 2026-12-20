#version 330
uniform float t, turn;
out vec4 frag;

mat2 rot(float a) {return mat2(cos(a),sin(a),-sin(a),cos(a));}
float tube(vec3 p,vec3 a,vec3 b,float r){
    vec3 ab=b-a;
    return length(p-a-ab*clamp(dot(p-a,ab)/dot(ab,ab),0.,1.))-r;
}
float hull(vec3 p,vec3 size){
    return (length(p/size)-1.)*min(size.x,min(size.y,size.z));
}
float model(vec3 p){
    float d=hull(p,vec3(1.07,.51,.51));
    d=min(d,hull(p-vec3(.44,-.095,0),vec3(.76,.398,.475)));
    d=min(d,hull(p-vec3(-.28,.42,0),vec3(.62,.225,.285)));
    d=min(d,tube(p,vec3(-.68,.15,0),vec3(-2.72,.395,0),clamp(.19+p.x*.054,.049,.14)));
    d=min(d,tube(p,vec3(-2.62,.33,0),vec3(-2.81,.87,0),.069));
    d=min(d,tube(p,vec3(-2.37,.33,-.45),vec3(-2.37,.33,.45),.039));
    d=min(d,tube(p,vec3(-.12,.54,0),vec3(-.12,.83,0),.048));
    d=min(d,tube(p,vec3(-.12,.8,0),vec3(-.12,.84,0),.105));
    p.z=abs(p.z);
    d=min(d,tube(p,vec3(-.48,.46,.18),vec3(-.88,.52,.19),.094));
    d=min(d,tube(p,vec3(-.97,-.745,.48),vec3(.86,-.745,.48),.032));
    d=min(d,tube(p,vec3(.86,-.745,.48),vec3(1.01,-.67,.48),.032));
    p.x=abs(p.x);
    return min(d,tube(p,vec3(.495,-.32,.25),vec3(.495,-.745,.48),.03));
}
vec3 finish(vec3 p,vec3 n,vec3 eye){
    vec3 light=normalize(vec3(-.75,.9,.55));
    float diffuse=max(0.,dot(light,n));
    vec3 base=vec3(.98,.55,.095);
    if(p.y<-.235 || p.y>.606 || (p.x<-.69 && p.y>.415 && p.x>-1.)) base=vec3(.08,.135,.16);
    if(abs(p.y+.20)<.027 || (p.x< -1.6 && p.x> -1.95 && sin(p.x*43.)>0.)) base=vec3(.96,.91,.76);
    if(p.x<-.96 && p.x> -2.28 && p.y>.32) base=vec3(.96,.91,.76);
    if(abs(p.x+.39)<.008 && abs(p.y)<.37) base*=.44;
    if(p.y>.41 && p.y<.56 && p.x<.08 && p.x>-.36 && sin(67.*p.x)>.35) base*=.25;
    float spec=pow(max(0.,dot(n,normalize(light+eye))),25.);
    vec3 lit=base*(.39+.65*diffuse+.12*n.y)+vec3(.03,.055,.077)+spec*.55;
    bool glass=p.y>-.115 && p.y<.375 && (p.x>.39 || (p.x<.33 && p.x>-.15) || (p.x<-.22 && p.x>-.58));
    if(glass && abs(p.z)>.025 && (p.x<.88 || p.x>.93)){
        vec3 r=reflect(-eye,n);
        lit=mix(vec3(.023,.065,.098),vec3(.54,.73,.79),smoothstep(.12,.9,r.y))+.08*spec;
        lit+=.16*exp(-abs(r.y-.45)*31.);
    }
    if(p.x< -2.75 && p.y>.86) lit=vec3(1.,.08,.01);
    return lit;
}
void main(){
    vec2 uv=(gl_FragCoord.xy-vec2(480,216))/153.;
    vec3 o=vec3(uv.x-.32,uv.y,4.),d=vec3(0,0,-1);
    mat2 yaw=rot(-.61+.83*turn), bank=rot(.095+.15*sin(turn*3.14159));
    o.xy=rot(.09-.18*turn)*o.xy;
    o.yz=bank*o.yz; d.yz=bank*d.yz;
    o.xz=yaw*o.xz; d.xz=yaw*d.xz;
    float z=.5;
    frag=vec4(0.);
    for(int i=0;i<85;i++){
        vec3 p=o+d*z;
        float dist=model(p);
        if(dist<.0025){
            vec2 e=vec2(.002,0);
            vec3 n=normalize(vec3(model(p+e.xyy)-model(p-e.xyy),model(p+e.yxy)-model(p-e.yxy),model(p+e.yyx)-model(p-e.yyx)));
            frag=vec4(finish(p,n,-d),1.);
            break;
        }
        z+=dist*.92;
        if(z>8.) break;
    }
    // Integrate the rotating blades across a short shutter interval.
    for(int rotor=0;rotor<2;rotor++){
        bool mainRotor=rotor==0;
        float h=mainRotor?(.83-o.y)/d.y:(.108-o.z)/d.z;
        vec3 hit=o+h*d;
        vec2 q=mainRotor?hit.xz+vec2(.12,0):hit.xy+vec2(2.68,-.425);
        float radius=mainRotor?2.27:.327;
        float a=atan(q.y,q.x)+t*(mainRotor?40.:143.);
        if(h>0. && h<z && length(q)<radius){
            float streak=pow(abs(cos(a*2.)),18.);
            frag=vec4(.04,.09,.12,.18+.46*streak);
        }
    }
}
