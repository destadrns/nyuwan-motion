import React from 'react';
import {
  AbsoluteFill,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  anticipation,
  arcPath,
  contactPulse,
  followThrough,
  idleBreath,
  materialSpring,
  pendulumSwing,
  physicalEnter,
  physicalExit,
  squashStretch,
} from '../components/OrganicMotion';
import {ContactShadow, InkStroke, PaperSheet, materialGradient} from '../components/OrganicProps';

/**
 * DemoOrganicMotion — bukti fondasi motion baru (2026-12-20), BUKAN batch upload.
 * Tiga mekanisme adaptif dari tiga jenis momen, di atas footage clip 07:
 *  A. Angka/bukti   — satuan fisik (koin) terkumpul satu-satu dengan kontak.
 *  B. Kontradiksi   — klaim di kertas dicoret tinta lalu kertasnya robek jatuh.
 *  C. Proses        — amplop berjalan lintasan melengkung, dicap, masuk kotak.
 * Setiap beat 4 detik: ancang-ancang → kontak → hold terbaca → exit bersebab.
 * Tidak ada band/panel generik, tidak ada teks mengulang caption, tidak ada
 * idle loop abadi (semua secondary motion meluruh lalu diam).
 */

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const DemoLabel: React.FC<{text: string}> = ({text}) => (
  <div
    style={{
      position: 'absolute',
      top: 64,
      left: 0,
      right: 0,
      textAlign: 'center',
      fontFamily: 'DM Sans, sans-serif',
      fontWeight: 700,
      fontSize: 34,
      letterSpacing: 3,
      color: 'rgba(255,250,238,0.92)',
      textShadow: '0 2px 14px rgba(0,0,0,0.55)',
    }}
  >
    {text}
  </div>
);

/** A. Angka/bukti: 7 koin jatuh satu-satu menumpuk, tiap kontak ada squash+bayangan. */
const UnitCount: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const coins = 7;
  const baseX = 330;
  const groundY = 1620;
  const exit = physicalExit(frame, 104, 'slide-friction', 16);
  return (
    <AbsoluteFill style={{opacity: 1 - exit}}>
      <DemoLabel text="DEMO A · ANGKA / BUKTI" />
      {Array.from({length: coins}, (_, i) => {
        const delay = 12 + i * 11;
        const drop = physicalEnter(frame, fps, 'drop', 'metal', delay, 13);
        const contactFrame = delay + 13;
        const pulse = contactPulse(frame, contactFrame, 8);
        const stackY = groundY - i * 34;
        const startY = stackY - 620;
        const y = interpolate(drop, [0, 1], [startY, stackY], clamp);
        const lift = interpolate(drop, [0, 1], [1, 0], clamp);
        const {sx, sy} = squashStretch(pulse, 'metal');
        const wobble = pendulumSwing(frame, fps, contactFrame, 2.2, 0.7, 0.55);
        const x = baseX + (i % 2 === 0 ? -14 : 16) + anticipation(frame, delay, 4, 4);
        return (
          <React.Fragment key={i}>
            <ContactShadow cx={x} cy={groundY + 42} width={230} lift={lift} pulse={pulse} />
            <div
              style={{
                position: 'absolute',
                left: x - 115,
                top: y - 30,
                width: 230,
                height: 60,
                borderRadius: '50%',
                background: materialGradient('metal', '#d9a441'),
                border: '3px solid rgba(122,78,18,0.65)',
                boxShadow:
                  'inset 0 -10px 14px rgba(122,78,18,0.45), inset 0 6px 8px rgba(255,255,255,0.55)',
                transform: `scale(${sx}, ${sy}) rotate(${wobble}deg)`,
                opacity: frame < delay - 4 ? 0 : 1,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: '18% 12%',
                  borderRadius: '50%',
                  border: '3px dashed rgba(122,78,18,0.55)',
                }}
              />
            </div>
          </React.Fragment>
        );
      })}
      {/* Angka muncul SETELAH satuan terkumpul — bukti dulu, label kemudian. */}
      <div
        style={{
          position: 'absolute',
          left: 620,
          top: 1330,
          fontFamily: 'DM Sans, sans-serif',
          fontWeight: 900,
          fontSize: 150,
          color: '#fff7e8',
          textShadow: '0 6px 26px rgba(0,0,0,0.6)',
          opacity: materialSpring(frame, fps, 'paper', 92),
          transform: `translateY(${(1 - materialSpring(frame, fps, 'paper', 92)) * 26}px)`,
        }}
      >
        ×7
      </div>
    </AbsoluteFill>
  );
};

/** B. Kontradiksi: kertas klaim meluncur masuk, dicoret tinta, robek jadi dua dan jatuh. */
const ClaimTear: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = physicalEnter(frame, fps, 'slide-friction', 'paper', 8, 24);
  const strike = interpolate(frame, [44, 66], [0, 1], {
    ...clamp,
    easing: (t: number) => 1 - Math.pow(1 - t, 3),
  });
  const tear = materialSpring(frame, fps, 'paper', 76);
  const exit = physicalExit(frame, 108, 'drop', 14);
  const cx = interpolate(enter, [0, 1], [1180, 540], clamp);
  const cy = 1560 + idleBreath(frame, fps, 2) * (frame < 76 ? 1 : 0);
  const halves = [
    {dir: -1, rot: -13},
    {dir: 1, rot: 11},
  ];
  return (
    <AbsoluteFill style={{opacity: 1 - exit}}>
      <DemoLabel text="DEMO B · KONTRADIKSI" />
      <ContactShadow cx={cx} cy={1628} width={560} lift={0.12} pulse={contactPulse(frame, 32, 8)} />
      {halves.map((h, i) => {
        const fall = tear * tear * 300;
        const x = cx + h.dir * tear * 150 - 290;
        const y = cy - 190 + fall;
        const [lag] = followThrough(frame, fps, 'cloth', 1, 2, 76 + i * 3);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: 580,
              height: 380,
              transform: `rotate(${h.rot * tear + pendulumSwing(frame, fps, 76, 3, 1.0, 0.8) * h.dir}deg)`,
              transformOrigin: h.dir < 0 ? '90% 20%' : '10% 20%',
              clipPath:
                i === 0
                  ? 'polygon(0 0, 54% 0, 47% 38%, 55% 66%, 46% 100%, 0 100%)'
                  : 'polygon(54% 0, 100% 0, 100% 100%, 46% 100%, 55% 66%, 47% 38%)',
              opacity: 1 - lag * 0.12,
            }}
          >
            <PaperSheet width={580} height={380} lift={0.12 + tear * 0.3}>
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: 'DM Sans, sans-serif',
                  fontWeight: 900,
                  fontSize: 92,
                  letterSpacing: 2,
                  color: '#2b2419',
                }}
              >
                PENIPUAN?
              </div>
            </PaperSheet>
          </div>
        );
      })}
      {/* Coretan mengikuti posisi kertas sebelum robek. */}
      {frame < 80 && (
        <InkStroke
          d={`M ${cx - 250} ${cy + 26} C ${cx - 90} ${cy - 34}, ${cx + 90} ${cy + 44}, ${cx + 258} ${cy - 22}`}
          length={560}
          progress={strike}
          width={26}
        />
      )}
    </AbsoluteFill>
  );
};

/** C. Proses: amplop melintasi lintasan melengkung, dicap (kontak), lalu masuk kotak. */
const ProcessArc: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const travel = materialSpring(frame, fps, 'paper', 14);
  const stampIn = physicalEnter(frame, fps, 'drop', 'wood', 58, 11);
  const stampPulse = contactPulse(frame, 69, 9);
  const intoBox = materialSpring(frame, fps, 'cloth', 84);
  const exit = physicalExit(frame, 110, 'rise-settle', 12);
  const start = {x: 210, y: 1560};
  const mid = {x: 540, y: 1408};
  const pos = arcPath(Math.min(1, travel), start.x, start.y, mid.x, mid.y, -150);
  const x = interpolate(intoBox, [0, 1], [pos.x, 838], clamp);
  const y = interpolate(intoBox, [0, 1], [pos.y, 1566], clamp) + intoBox * intoBox * 60;
  const shrink = interpolate(intoBox, [0, 1], [1, 0.72], clamp);
  const angle = pos.angle * (1 - intoBox) + pendulumSwing(frame, fps, 69, 4, 0.9, 0.7);
  const lift = interpolate(travel, [0, 0.5, 1], [0, 0.75, 0.08], clamp) * (1 - intoBox);
  const {sx, sy} = squashStretch(stampPulse, 'paper');
  return (
    <AbsoluteFill style={{opacity: 1 - exit}}>
      <DemoLabel text="DEMO C · PROSES" />
      {/* Jejak lintasan digambar mengikuti amplop */}
      <InkStroke
        d={`M ${start.x} ${start.y + 66} Q 375 ${1296} ${mid.x} ${mid.y + 66}`}
        length={520}
        progress={travel}
        color="rgba(255,244,220,0.75)"
        width={6}
      />
      <ContactShadow cx={x} cy={1664} width={330} lift={lift} pulse={stampPulse} />
      {/* Kotak tujuan: benda spesifik, bukan panel */}
      <div
        style={{
          position: 'absolute',
          left: 716,
          top: 1496,
          width: 252,
          height: 190,
          background: materialGradient('leather', '#6e421f'),
          borderRadius: '10px 10px 16px 16px',
          boxShadow: 'inset 0 14px 0 rgba(0,0,0,0.35), 14px 20px 34px rgba(20,12,6,0.4)',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 26,
            right: 26,
            top: 16,
            height: 20,
            borderRadius: 10,
            background: 'rgba(24,14,7,0.85)',
          }}
        />
      </div>
      {/* Amplop */}
      <div
        style={{
          position: 'absolute',
          left: x - 210,
          top: y - 132,
          width: 420,
          height: 264,
          transform: `rotate(${angle}deg) scale(${sx * shrink}, ${sy * shrink})`,
          zIndex: intoBox > 0.55 ? 0 : 2,
        }}
      >
        <PaperSheet width={420} height={264} lift={lift}>
          <svg viewBox="0 0 420 264" style={{position: 'absolute', inset: 0}}>
            <path d="M6 10 L210 150 L414 10" fill="none" stroke="rgba(120,96,58,0.55)" strokeWidth="5" />
            <path d="M6 254 L164 132 M414 254 L256 132" fill="none" stroke="rgba(120,96,58,0.35)" strokeWidth="4" />
          </svg>
          {/* Cap tinta muncul saat kontak stempel */}
          <div
            style={{
              position: 'absolute',
              right: 26,
              bottom: 22,
              padding: '4px 14px',
              border: '5px solid rgba(201,58,34,0.85)',
              borderRadius: 8,
              color: 'rgba(201,58,34,0.92)',
              fontFamily: 'DM Sans, sans-serif',
              fontWeight: 900,
              fontSize: 34,
              letterSpacing: 2,
              transform: 'rotate(-8deg)',
              opacity: stampPulse > 0 || frame > 69 ? 0.92 : 0,
            }}
          >
            SAH
          </div>
        </PaperSheet>
      </div>
      {/* Stempel kayu jatuh dari atas, kontak di frame 69 */}
      {frame >= 50 && frame < 92 && (
        <div
          style={{
            position: 'absolute',
            left: mid.x + 62,
            top: interpolate(stampIn, [0, 1], [980, 1246], clamp),
            width: 92,
            height: 150,
            transform: `rotate(${pendulumSwing(frame, fps, 69, 5, 0.8, 0.6)}deg)`,
            transformOrigin: '50% 0%',
            zIndex: 3,
          }}
        >
          <div
            style={{
              width: 44,
              height: 86,
              margin: '0 auto',
              borderRadius: '22px 22px 8px 8px',
              background: materialGradient('leather', '#a06a3b'),
              boxShadow: 'inset -6px 0 10px rgba(0,0,0,0.3)',
            }}
          />
          <div
            style={{
              width: 92,
              height: 52,
              borderRadius: 8,
              background: materialGradient('metal', '#5b4a38'),
              boxShadow: '0 10px 18px rgba(20,12,6,0.35)',
            }}
          />
        </div>
      )}
    </AbsoluteFill>
  );
};

export const DemoOrganicMotion: React.FC = () => {
  return (
    <AbsoluteFill style={{backgroundColor: '#171310'}}>
      <OffthreadVideo
        src={staticFile('media/07-berantem-dimintain-foto.mp4')}
        startFrom={30}
        muted
        style={{width: '100%', height: '100%', objectFit: 'cover'}}
      />
      {/* Vignette tipis saja — bukan band gelap generik. */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(10,8,6,0.34) 0%, transparent 22%, transparent 72%, rgba(10,8,6,0.42) 100%)',
        }}
      />
      <Sequence from={0} durationInFrames={120}>
        <UnitCount />
      </Sequence>
      <Sequence from={120} durationInFrames={120}>
        <ClaimTear />
      </Sequence>
      <Sequence from={240} durationInFrames={120}>
        <ProcessArc />
      </Sequence>
    </AbsoluteFill>
  );
};
