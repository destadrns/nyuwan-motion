void camera(out vec3 eye,out vec3 look,out vec3 key,out float lens){
 eye=vec3(-.7+1.1*u,4.5,4.1-u*.62);look=vec3(0,.3,.6);key=vec3(-.66,1.,.53);lens=2.65;}
vec3 backdrop(vec3 r){return mix(vec3(.07,.09,.15),vec3(.92,.72,.41),.52+.44*sin(r.x*8.));}
vec4 mapScene(vec3 p){
 vec4 h=vec4(100.);
 vec3 ink=vec3(.032,.064,.11),gold=vec3(.99,.68,.24);
 vec3 q=p;q.xz=rot(-.16)*q.xz;
 add(h,p.y+.11,vec3(.24,.114,.061)+.07*noise(p.xz*vec2(3.,110.)));
 add(h,box(q+vec3(.05,.063,.2),vec3(2.45,.04,3.0),.033),ink);
 add(h,box(q,vec3(2.31,.02,2.84),.012),vec3(.96,.89,.72));
 add(h,box(q-vec3(0,.025,.97),vec3(1.73,.006,.016),.005),ink);
 for(int i=0;i<6;i++){float w=1.42+.29*cos(float(i)*4.);
 add(h,box(q-vec3(w-1.73,.022,-1.96+float(i)*.235),vec3(w,.006,.027),.004),vec3(.42,.42,.405));}
 vec3 b=p-vec3(-1.13+.78*smoothstep(.06,.62,u),.091+.62*(1.-smoothstep(.06,.5,u))+.43*smoothstep(.66,.93,u),.63);
 b.xy=rot(.63+.046*sin(6.*u))*b.xy;
 b.yz=rot(.29)*b.yz;
 add(h,cylinder(b-vec3(0,2.35,0),.151,1.78),ink);
 add(h,cylinder(b-vec3(0,.69,0),.157,.088),gold);
 add(h,cylinder(b-vec3(0,1.46,0),.157,.023),gold);
 add(h,cylinder(b-vec3(0,1.53,0),.157,.012),gold);
 add(h,rod(b,vec3(.155,2.23,0),vec3(.155,3.69,0),.04),gold);
 add(h,max(length(b.xz)-.025-.2*b.y,abs(b.y-.308)-.308)*.94,gold);
 add(h,sphere(b,.032),ink);
 return h;}
