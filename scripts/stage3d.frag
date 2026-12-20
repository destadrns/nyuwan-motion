#version 330
uniform vec2 resolution;
uniform float u,t;
out vec4 frag;
const float PI=3.14159265;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float sphere(vec3 p,float r){return length(p)-r;}
float box(vec3 p, vec3 halfSize,float r){
    vec3 d=abs(p)-halfSize+r;
    return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-r;
}
float cylinder(vec3 p,float r,float halfHeight){
    vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,halfHeight);
    return min(max(d.x,d.y),0.)+length(max(d,0.));
}
float rod(vec3 p,vec3 a,vec3 b,float r){
    vec3 v=b-a;
    return length(p-a-v*clamp(dot(p-a,v)/max(.000001,dot(v,v)),0.,1.))-r;
}
void add(inout vec4 hit,float d,vec3 c){if(d<hit.x)hit=vec4(d,c);}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
    vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
// SCENE
vec3 normalAt(vec3 p){
    vec2 e=vec2(.0018,0);
    return normalize(vec3(mapScene(p+e.xyy).x-mapScene(p-e.xyy).x,
        mapScene(p+e.yxy).x-mapScene(p-e.yxy).x,mapScene(p+e.yyx).x-mapScene(p-e.yyx).x));
}
void main(){
    vec2 uv=(2.*gl_FragCoord.xy-resolution)/resolution.x;
    vec3 eye,look,key;
    float lens;
    camera(eye,look,key,lens);
    vec3 f=normalize(look-eye),r=normalize(cross(f,vec3(0,1,0)));
    vec3 ray=normalize(f*lens+r*uv.x+cross(r,f)*uv.y);
    vec3 sky=backdrop(ray);
    vec3 col=sky;
    float z=.05;
    for(int i=0;i<130;i++){
        vec3 p=eye+z*ray;
        vec4 hit=mapScene(p);
        if(hit.x<.0015){
            vec3 n=normalAt(p),l=normalize(key);
            float shade=1.,h=.012;
            for(int j=0;j<22;j++){
                float d=mapScene(p+n*.006+l*h).x;
                shade=min(shade,12.*d/h);
                h+=clamp(d,.014,.35);
                if(h>3. || d<.001) break;
            }
            float ao=clamp(.99-1.7*(.2-mapScene(p+.2*n).x),.52,1.);
            float fresnel=pow(1.-max(0.,dot(n,-ray)),3.);
            float spec=pow(max(0.,dot(n,normalize(l-ray))),38.);
            vec3 refl=reflect(ray,n);
            vec3 base=hit.yzw;
            col=base*(vec3(.54,.59,.68)+.15*n.y)*ao;
            col+=max(0.,shade)*(base*max(dot(n,l),0.)*.66+spec*.34)*vec3(1.,.89,.73);
            col+=backdrop(refl)*(.035+.32*fresnel);
            col=mix(col,sky,smoothstep(8.,28.,z)*.48);
            break;
        }
        z+=hit.x*.82;
        if(z>34.)break;
    }
    col*=1.-.10*smoothstep(.7,2.1,length(uv));
    frag=vec4(col+(hash(gl_FragCoord.xy)-.5)*.012,1.);
}
