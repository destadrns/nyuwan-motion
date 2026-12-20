// Hinges, counterweighted leaves, tyres and sunset reflections in world space.
const vec3 steel=vec3(.19,.36,.43), amber=vec3(.99,.50,.11), ink=vec3(.03,.054,.075);
void camera(out vec3 eye,out vec3 look,out vec3 key,out float lens){
    eye=vec3(-1.8+3.7*u,1.55+.5*sin(PI*u),8.9-.85*u);
    look=vec3(.48*(smoothstep(.43,.97,u)-.5),.24,0);
    key=vec3(-.8,1.2,.45);
    lens=2.38;
}
vec3 backdrop(vec3 r){
    vec2 uv=r.xy/(.75+abs(r.z));
    float sun=length(uv-vec2(.08,.086));
    vec3 c=mix(vec3(1.,.61,.36),vec3(.09,.17,.33),smoothstep(-.06,.38,uv.y));
    c+=vec3(.12,.13,.095)*smoothstep(.48,.79,noise(uv*vec2(5,38)+t*.06));
    c+=vec3(1.,.84,.5)*(.36*exp(-sun*11.)+.8*(1.-smoothstep(.041,.043,sun)));
    for(int i=0;i<3;i++){
        float k=float(i);
        float x=uv.x*(6.+2.*k)+k*9.+u*.05*(k+1.);
        float ridge=noise(vec2(x,1.))*.11+noise(vec2(4.*x,7.))*.025-.055-.043*k;
        c=mix(c,mix(vec3(.65,.34,.32),vec3(.1,.17,.22),k*.42),1.-smoothstep(ridge-.003,ridge+.003,uv.y));
    }
    if(r.y<-.105){
        vec2 w=r.xz/(-r.y);
        float ripple=noise(vec2(w.x*6.+t*.46,w.y*43.+t*2.));
        float glint=exp(-abs(w.x-.16)*5.)*smoothstep(.35,.82,ripple);
        vec3 water=mix(vec3(.045,.13,.19),vec3(.18,.29,.35),ripple)+glint*vec3(1.,.54,.23);
        c=mix(c,water,smoothstep(.105,.138,-r.y));
    }
    return c;
}
vec4 mapScene(vec3 p){
    vec4 h=vec4(50.);
    float side=p.x<0.?-1.:1.;
    vec3 q=vec3(abs(p.x)-1.82,p.y,p.z);
    add(h,box(q-vec3(2.,-.10,0),vec3(2.,.1,.66),.033),steel);
    vec3 pier=q-vec3(.23,-2.07,0);
    add(h,box(pier-vec3(0,1.08,0),vec3(.28,.86,.58),.065),vec3(.18,.225,.29));
    add(h,box(pier-vec3(0,.29,0),vec3(.38,.095,.67),.04),steel);
    add(h,box(pier-vec3(0,1.62,0),vec3(.36,.12,.64),.025),amber);
    float a=1.03*(1.-smoothstep(.06+side*.047,.437+side*.047,u));
    q.xy=rot(a)*q.xy;
    vec3 deck=q+vec3(.91,.07,0);
    add(h,box(deck,vec3(.91,.07,.65),.012),vec3(.28,.32,.34));
    vec3 truss=vec3(deck.x,deck.y+.19,abs(q.z)-.54);
    vec3 paint=side<0.?amber:vec3(.12,.68,.71);
    add(h,box(truss+vec3(0,.145,0),vec3(.91,.037,.052),.014),paint);
    if(abs(truss.x)<.92){
        truss.x=abs(mod(truss.x+.91,.455)-.2275);
        add(h,rod(truss,vec3(.0,.145,0),vec3(.2275,-.145,0),.031),paint);
    }
    add(h,cylinder((q+vec3(0,.125,0)).xzy,.123,.69),ink);
    add(h,cylinder((q+vec3(0,.125,0)).xzy,.075,.705),amber);
    float travel=5.14*smoothstep(.46,.975,u);
    vec3 v=p-vec3(travel-2.57,0.,0.);
    if(abs(v.x)>1.){
        h.x=min(h.x,abs(v.x)-.87);
        return h;
    }
    vec3 b=v-vec3(0,.255+.009*sin(7.*travel),0);
    vec3 red=vec3(.96,.225,.078);
    add(h,box(b,vec3(.655,.142,.304),.078),red);
    vec3 glass=b-vec3(-.055,.16,0);
    glass.x+=.35*glass.y;
    add(h,box(glass,vec3(.438-.34*glass.y,.158,.267),.066)*.7,vec3(.075,.16,.21));
    add(h,box(b-vec3(-.10,.313,0),vec3(.336,.024,.244),.021),red);
    add(h,box(b-vec3(-.145,.22,0),vec3(.022,.1,.268),.009),red);
    b.z=abs(b.z);
    add(h,box(b-vec3(-.075,.069,.306),vec3(.046,.012,.008),.005),steel);
    add(h,box(b-vec3(.246,.15,.30),vec3(.04,.026,.039),.018),red);
    add(h,box(b-vec3(.644,-.024,.0),vec3(.015,.036,.208),.009),ink);
    add(h,box(b-vec3(.0,-.092,.29),vec3(.51,.023,.022),.009),ink);
    add(h,box(b-vec3(.64,.031,.19),vec3(.025,.043,.067),.018),vec3(1.7,1.55,.96));
    add(h,box(b-vec3(-.64,.031,.19),vec3(.023,.051,.081),.015),vec3(1.,.02,.01));
    vec3 wheel=vec3(abs(v.x)-.406,abs(v.z)-.274,v.y-.15);
    add(h,cylinder(wheel,.15,.065),ink*.45);
    add(h,cylinder(wheel,.094,.069),vec3(.68,.72,.72));
    wheel.xz=rot(sign(v.x)*travel/.15)*wheel.xz;
    add(h,box(wheel,vec3(.072,.072,.015),.006),ink);
    add(h,box(wheel,vec3(.015,.072,.072),.006),ink);
    return h;
}
