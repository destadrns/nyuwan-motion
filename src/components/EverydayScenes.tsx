import React from 'react';
import {Easing, interpolate} from 'remotion';
import type {OverlayBeat} from '../types';

const ink = '#202338', cream = '#ffe9bc', gold = '#ffbd47', red = '#e65137';
const ease = (time: number, start: number, end: number) =>
  interpolate(time, [start,end], [0,1], {extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:Easing.inOut(Easing.cubic)});

const Steam = ({t}: {t:number}) => <>{[-1,0,1].map(i=>{
  const phase=(t*.56+(i+1)/3)%1;
  const x=540+i*102, y=800-phase*385;
  return <path key={i} d={`M${x} ${y} q-46 -42 2 -96 t-5 -98`} stroke={cream} fill="none" strokeWidth={15-phase*9} opacity={Math.sin(Math.PI*phase)*.64} strokeLinecap="round"/>;
})}</>;

function LateNight({t}: {t:number}) {
  const blink = ease(t,-1.46,-1.14)-ease(t,-1.07,-.82)+ease(t,-.26,.12);
  const gap=56-55*blink;
  return <>
    <rect width="1080" height="1920" fill="#173854"/>
    <circle cx="780" cy="385" r="122" fill={gold}/><circle cx="731" cy="340" r="110" fill="#173854"/>
    {Array.from({length:15},(_,i)=><g key={i} transform={`translate(${i*78} ${640+(i*119)%296})`}>
      <rect width="83" height="510" fill={ink}/>
      {[0,1,2,3].map(j=><rect key={j} x={12+j%2*33} y={30+Math.floor(j/2)*49} width="18" height="27" fill={i%3===j?gold:'#355879'}/>)}
    </g>)}
    <path d="M0 1130H1080V2140H0" fill="#a5483b"/>
    <ellipse cx="542" cy="1284" rx="446" ry="70" fill="#672f35"/>
    <ellipse cx="522" cy="1240" rx="395" ry="63" fill={cream} stroke={ink} strokeWidth="12"/>
    <path d="M751 902C1043 786 990 1137 735 1112" fill="none" stroke={cream} strokeWidth="55"/>
    <path d="M191 815H825Q819 1233 599 1249H412Q196 1227 191 815" fill="#f5723f" stroke={ink} strokeWidth="12"/>
    <ellipse cx="508" cy="815" rx="316" ry="58" fill="#512532" stroke={cream} strokeWidth="23"/>
    <Steam t={t+100}/>
    {[402,614].map(x=><g key={x} transform={`translate(${x} ${1012+blink*20})`}>
      <ellipse rx="51" ry={gap} fill={cream}/>
      <ellipse rx="23" ry={gap*.9} fill={ink}/>
      <path d={`M-57 0Q0 ${18-2*gap} 57 0`} stroke={ink} strokeWidth="14" fill="none" strokeLinecap="round"/>
    </g>)}
    <ellipse cx="508" cy="1128" rx={16+blink*9} ry={6+blink*27} fill={ink}/>
  </>;
}

function Cafe({t}: {t:number}) {
  const slide=ease(t,-.92,-.34), food=ease(t,-.42,.08);
  return <>
    <rect width="1080" height="2140" fill="#236863"/>
    <g transform="rotate(-18 540 960)">
      {Array.from({length:14},(_,i)=><path key={i} d={`M${i*124-300} -240v2460`} stroke="#195851" strokeWidth="6"/>)}
      <path d="M-300 100L1170 630V1010L-300 480Z" fill="#ffe7a3" opacity=".12"/>
    </g>
    <g transform={`translate(${520-168*slide} ${846-303*slide}) rotate(-24) scale(.9)`}>
      <circle cy="32" r="284" fill={ink} opacity=".36"/>
      <circle r="280" fill={cream} stroke={ink} strokeWidth="10"/>
      <circle r="248" fill="none" stroke={red} strokeWidth="7"/>
      <rect x="130" y="-54" width="125" height="108" rx="48" fill="none" stroke={red} strokeWidth="32"/>
      <circle r="183" fill="#542d29" stroke={red} strokeWidth="38"/>
      <circle r="156" fill="#b55d30" stroke="#713825" strokeWidth="7"/>
      <g transform={`rotate(${Math.sin(t*8)*Math.exp(-Math.max(0,t)*3)*9})`}>
        {[0,1,2].map(i=><path key={i} transform={`translate(0 ${i*36-29}) scale(${1-i*.24})`} d="M0 58C-207 -27 -64 -107 0 -44C64 -107 207 -27 0 58" fill={cream} stroke="#bd643b" strokeWidth="8"/>)}
        <path d="M0 -79Q-18 10 4 121" stroke={cream} strokeWidth="11" fill="none"/>
      </g>
    </g>
    <g transform={`translate(${1500-food*848} 1010) rotate(${-32+food*47}) scale(.89)`}>
      <circle cy="32" r="288" fill={ink} opacity=".33"/>
      <circle r="285" fill={cream} stroke={ink} strokeWidth="10"/>
      <circle r="250" fill="none" stroke="#209085" strokeWidth="8"/>
      <path d="M-201 113L-145 -160L208 76Z" fill="#aa4b27" stroke={ink} strokeWidth="17" strokeLinejoin="round"/>
      <path d="M-201 74L-145 -197L208 37Z" fill={gold} stroke={ink} strokeWidth="10" strokeLinejoin="round"/>
      <path d="M-196 48L-154 -159" stroke="#ce632b" strokeWidth="38" strokeLinecap="round"/>
      {[-90,-33,21].map((x,i)=><g key={x} transform={`translate(${x} ${i%2?5:-51+i*23})`}><circle r="44" fill={cream}/><circle r="28" fill={red}/><path d="M0 -21q-3 -32 28 -27q-2 23 -28 27" fill="#218365"/></g>)}
    </g>
  </>;
}

function Breakfast({t,sec}: {t:number;sec:number}) {
  const clock=ease(t,-.23,.22);
  const rotation=ease(t,.02,.74);
  const x = -825 * (1-ease(sec,-.12,.58));
  return <>
    <rect width="1080" height="1920" fill={gold}/>
    <path d="M0 0H1080V459L0 1250Z" fill="#ffd679"/>
    <g transform={`translate(${540+x} ${784+22*(1-clock)})`}>
      <circle cy="46" r="368" fill="#b25b36"/>
      <g transform={`rotate(${x/372*180/Math.PI})`}>
      <circle r="372" fill="#e3802d" stroke={ink} strokeWidth="12"/>
      <circle r="330" fill="#f6949c" stroke="#f9a4aa" strokeWidth="49" strokeDasharray="70 28" strokeLinecap="round"/>
      <circle r="325" fill={cream} opacity={clock}/>
      <circle r={110-108*clock} fill={gold} stroke={ink} strokeWidth="12"/>
      {Array.from({length:36},(_,i)=><path key={i} transform={`rotate(${i*10}) translate(0 ${-160-i*47%142+clock*(-130+i*47%142)}) rotate(${(i*67%180)*(1-clock)})`} d="M0 -14V14" stroke={i%3?['#faf1cc','#288b80',red][i%3]:ink} opacity={i%3?1-clock:1} strokeWidth="15" strokeLinecap="round"/>)}
      </g>
      <g opacity={clock} stroke={ink} strokeLinecap="round">
        <path d="M0 0V-170" transform={`rotate(${180+30*rotation})`} strokeWidth="26"/>
        <path d="M0 0V-250" transform={`rotate(${360*rotation})`} strokeWidth="15"/>
        <circle r="23" fill={red} strokeWidth="7"/>
      </g>
    </g>
  </>;
}

export const EverydayScene: React.FC<{beat:OverlayBeat;local:number;fps:number}> = ({beat,local,fps})=>{
  const sec=local/fps;
  const t=sec-(beat.cueSec ?? (beat.endSec-beat.startSec)/2);
  return <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{position:'absolute',inset:0,zIndex:28}}>
    {beat.type!=='scene-donut-clock' && <g transform="translate(0 -180)">
      {beat.type==='scene-sleepy-cup' ? <LateNight t={t}/> : <Cafe t={t}/>}
    </g>}
    {beat.type==='scene-donut-clock' && <Breakfast t={t} sec={sec}/>}
    <defs><linearGradient id="scene-shade" x1="0" y1="0" x2="0" y2="1">
      <stop stopColor={ink} stopOpacity="0"/><stop offset=".32" stopColor={ink} stopOpacity=".74"/><stop offset="1" stopColor={ink} stopOpacity=".94"/>
    </linearGradient></defs>
    <rect y="1030" width="1080" height="890" fill="url(#scene-shade)"/>
  </svg>;
};
