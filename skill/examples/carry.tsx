import React from 'react';
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,useVideoConfig,spring,interpolate} from 'remotion';
import {FONTS} from '../../src/themes';
const ink='#17262c';
const Wheel=({x,angle}: {x:number;angle:number})=><g transform={'translate('+x+' 300) rotate('+angle+')'}>
 <circle r="59" fill="#111a20"/><circle r="52" fill="none" stroke="#36444c" strokeWidth="4"/><circle r="38" fill="#d2d7cd" stroke="#656f73" strokeWidth="5"/>
 {Array.from({length:8},(_,i)=><rect key={i} x="-4" y="-32" width="8" height="11" rx="4" fill={ink} transform={'rotate('+45*i+')'}/>)}
 <circle r="17" fill="#78868a" stroke="#f8f2d9" strokeWidth="3"/><circle r="8" fill={ink}/>
</g>
function Van({color='#e54d32',angle=0,pitch=0,lift=0}){
 return <g>
  <ellipse cx="345" cy="355" rx="349" ry="20" fill="#14222a" opacity=".43"/>
  <g transform={'translate(0 '+lift+') rotate('+pitch+' 345 300)'}>
   <path d="M20 296V53Q20 24 52 24H551Q582 24 596 51L667 180Q685 204 685 229V302H20Z" fill={color} stroke={ink} strokeWidth="7"/>
   <path d="M21 71V48Q25 19 51 19H558Q580 19 590 39L601 60H20Z" fill="#fff4db" stroke={ink} strokeWidth="6"/>
   <path d="M22 202H681V230H22Z" fill="#ffb635"/><path d="M22 236H683V245H22Z" fill="#fff4d8"/>
   {[46,228,410].map((x,i)=><g key={x}><rect x={x} y="79" width={i===2?98:163} height="104" rx="9" fill="url(#glass)" stroke={ink} strokeWidth="8"/><path d={'M'+(x+12)+' 172l47-82h22l-47 82z'} fill="white" opacity=".17"/></g>)}
   <path d="M531 81H584L638 182H531Z" fill="url(#glass)" stroke={ink} strokeWidth="8" strokeLinejoin="round"/>
   <path d="M527 68V285M218 68V288M514 191H227M645 185V273" stroke={ink} strokeWidth="3" fill="none"/>
   <path d="M20 284H685V309H20Z" fill="#29393e"/>
   {[144,565].map(x=><path key={x} d={'M'+(x-71)+' 305a71 71 0 0 1 142 0'} stroke="#485055" strokeWidth="5" fill={ink}/>)}
   <path d="M607 169h47v-32" fill="none" stroke={ink} strokeWidth="8"/><rect x="644" y="115" width="26" height="42" rx="8" fill={ink}/>
   <rect x="664" y="213" width="23" height="35" rx="5" fill="#fff5ac" stroke={ink} strokeWidth="4"/><rect x="13" y="217" width="22" height="48" rx="4" fill="#ad3329" stroke={ink} strokeWidth="4"/>
   {[0,635].map(x=><rect key={x} x={x} y="274" rx="5" width="62" height="23" fill="#869495" stroke={ink} strokeWidth="5"/>)}
   {[241,543].map(x=><rect key={x} x={x} y="194" rx="4" width="32" height="8" fill={ink}/>)}
   <path d="M56 258H89M56 265H82M56 272H77" stroke={ink} strokeWidth="4"/>
   <text x="276" y="226" fill={ink} fontFamily={FONTS.mono} fontWeight="800" fontSize="21" letterSpacing="5">CARRY</text>
  </g>
  <Wheel x={144} angle={angle}/><Wheel x={565} angle={angle}/>
 </g>
}
// A locked camera keeps the dealership still. Only the van reacts to the clutch.
export const CarryScene: React.FC<{lot?: boolean; cueSec?: number}> = ({lot=false, cueSec=43/30}) => {
 const frame = useCurrentFrame();
 const {fps} = useVideoConfig();
 const sec = frame / fps;
 const u = interpolate(sec, [0, 0.6], [0, 1], {extrapolateRight:'clamp'});
 const pop = spring({frame, fps, config:{damping:17, stiffness:145}});
 const t = lot ? Math.max(0, sec - cueSec) : 0;
 const scale = lot ? 1.03 : 1.15;
 // Short acceleration, then braking. Wheel radius in the SVG is 59 local units.
 const progress = Math.min(1, t / 0.54);
 const x = lot ? 155 * progress ** 2 * (3 - 2 * progress) : -430 * Math.exp(-3.6 * sec) + sec * 19;
 const angle = x / (scale * 59) * 180 / Math.PI;
 // Negative SVG rotation raises the nose. Wheel contact stays on the road.
 const tilt = -5.5 * Math.sin(t * 15) * Math.exp(-4.5 * t);
 const lift = -8 * Math.sin(t * 20) * Math.exp(-5 * t);
 return <AbsoluteFill style={{background:'linear-gradient(#123d47,#528b86 52%,#ffcd82 65%,#263e45 65%,#142e39)',fontFamily:FONTS.display}}>
  <svg width="1080" height="1920" style={{position:'absolute'}}>
   <defs><linearGradient id="glass" x2="0.2" y2="1"><stop stopColor="#23404b"/><stop offset="1" stopColor="#779e9e"/></linearGradient></defs>
   <circle cx="755" cy="773" r="296" fill="#ffd578"/>
   <path d="M0 868L216 698 317 776 530 627 860 856 950 749 1080 820V1250H0Z" fill="#24505a" opacity=".7"/>
   <g>
   {Array.from({length:8},(_,i)=><g key={i} transform={'translate('+i*165+' 0)'}><path d="M0 805L81 761 165 805V1130H0Z" fill="#f2ddae" stroke={ink} strokeWidth="5"/><rect x="13" y="829" width="140" height="295" fill="#49686e"/>{[844,868,892,916,940].map(y=><path key={y} d={'M13 '+y+'h140'} stroke="#a3bdbc" strokeWidth="4"/>)}</g>)}
   </g>
   <path d="M0 1110H1080V1920H0Z" fill="#29414a"/>
   {[-1,0,1,2,3,4].map(i=><path key={i} d={'M'+(i*300+30)+' 1120l-400 800'} stroke="#f2dbaa" strokeWidth="9" opacity=".42"/>)}
   {lot&&[-1,0,1,2].map(i=><g key={i} transform={'translate('+(15+375*i)+' 864) scale(.51)'}><Van color={['#e8cd96','#6aabb1','#b7b9b0','#719398'][i+1]}/></g>)}
   <g transform={'translate('+((lot?54:111)+x)+' '+(lot?854:755)+') scale('+scale+')'}><Van angle={angle} pitch={tilt} lift={lift}/></g>
  </svg>
  <div style={{position:'absolute',top:304,width:1010,textAlign:'center',transform:'translateY('+(1-pop)*90+'px)',opacity:u,color:'#fff3d4'}}>
   <div style={{fontFamily:FONTS.mono,fontSize:29,letterSpacing:6,fontWeight:700}}>{lot?'DI PARKIRAN DEALER':'BELAJAR NYETIR'}</div>
   <div style={{fontFamily:FONTS.condensed,fontSize:lot?120:110,fontWeight:700,letterSpacing:-2,lineHeight:1.32,color:'#ffda64',textShadow:'0 8px #152d32'}}>{lot?(sec<cueSec?'GIGI SATU…':'LONCAT!'):'SUZUKI CARRY'}</div>
  </div>
 </AbsoluteFill>
};
registerRoot(() => <>
 <Composition id="First" component={CarryScene} width={1080} height={1920} durationInFrames={90} fps={30}/>
 <Composition id="Jump" component={CarryScene} defaultProps={{lot:true, cueSec:43/30}} width={1080} height={1920} durationInFrames={108} fps={30}/>
</>);
