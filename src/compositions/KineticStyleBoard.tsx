import React, { useEffect, useState } from 'react';
import {
  AbsoluteFill,
  Img,
  OffthreadVideo,
  continueRender,
  delayRender,
  staticFile,
  useCurrentFrame,
} from 'remotion';

const loadLocalFonts = async () => {
  const specs: Array<[string, string, string]> = [
    ['NyuwanDisplay', 'fonts/nyuwan/BricolageGrotesque.ttf', '400 800'],
    ['NyuwanSerif', 'fonts/nyuwan/InstrumentSerif-Italic.ttf', '400'],
    ['NyuwanMono', 'fonts/nyuwan/SpaceMono-Bold.ttf', '700'],
    ['NyuwanSans', 'fonts/dm-sans/DM-Sans.ttf', '400 700'],
  ];
  await Promise.all(
    specs.map(async ([family, relPath, weight]) => {
      const ff = new FontFace(family, `url(${staticFile(relPath)})`, {
        weight,
        style: family === 'NyuwanSerif' ? 'italic' : 'normal',
      });
      await ff.load();
      document.fonts.add(ff);
    })
  );
};

const useFonts = () => {
  const [h] = useState(() => delayRender('style-board-fonts'));
  useEffect(() => {
    loadLocalFonts()
      .then(() => continueRender(h))
      .catch(() => continueRender(h));
  }, [h]);
};

const GRAIN = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`
)}`;

/** A — GLASS-CREATOR (Devin Jatho / Iman Gadzhi / Liquid Glass UI) */
const StyleGlassCreator: React.FC = () => (
  <AbsoluteFill style={{ background: '#07090D', overflow: 'hidden' }}>
    {/* Live blurred/darkened speaker background for real frosted glass depth */}
    <OffthreadVideo
      src={staticFile('media/timothy-c02-test.mp4')}
      startFrom={460}
      muted
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        transform: 'scale(1.06)',
        filter: 'brightness(0.68) contrast(1.08)',
      }}
    />
    <AbsoluteFill
      style={{
        background:
          'linear-gradient(180deg, rgba(6,10,16,0.72) 0%, rgba(6,10,16,0.18) 38%, rgba(6,10,16,0.88) 100%)',
      }}
    />
    {/* Ambient emerald luxury glow */}
    <div
      style={{
        position: 'absolute',
        left: '50%',
        top: '56%',
        width: 720,
        height: 460,
        transform: 'translate(-50%,-50%)',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(52,211,153,0.34) 0%, transparent 68%)',
        filter: 'blur(30px)',
      }}
    />

    {/* Top glass notification pill */}
    <div
      style={{
        position: 'absolute',
        left: 72,
        right: 72,
        top: 220,
        borderRadius: 34,
        background: 'rgba(255,255,255,0.09)',
        border: '1.5px solid rgba(255,255,255,0.24)',
        backdropFilter: 'blur(26px)',
        padding: '22px 30px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        <div
          style={{
            width: 58,
            height: 58,
            borderRadius: 16,
            background: 'linear-gradient(135deg, #34D399, #059669)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'NyuwanMono',
            fontSize: 28,
            color: '#051510',
          }}
        >
          %
        </div>
        <div>
          <div style={{ fontFamily: 'NyuwanSans', fontWeight: 700, fontSize: 26, color: '#FFFFFF' }}>
            Voucher Midnight Berhasil
          </div>
          <div style={{ fontFamily: 'NyuwanSans', fontSize: 21, color: 'rgba(255,255,255,0.68)' }}>
            Durasi berburu · 03 jam 00 menit
          </div>
        </div>
      </div>
      <div style={{ fontFamily: 'NyuwanMono', fontSize: 20, color: '#6EE7B7' }}>00:00</div>
    </div>

    {/* Main floating Liquid Glass hero card */}
    <div
      style={{
        position: 'absolute',
        left: 72,
        right: 72,
        top: 1005,
        borderRadius: 42,
        background: 'linear-gradient(145deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.04) 100%)',
        border: '1.5px solid rgba(255,255,255,0.28)',
        backdropFilter: 'blur(34px)',
        padding: '44px 44px 48px',
        boxShadow: '0 40px 90px rgba(0,0,0,0.58), inset 0 1px 0 rgba(255,255,255,0.42)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <span style={{ fontFamily: 'NyuwanMono', fontSize: 22, letterSpacing: 3, color: 'rgba(255,255,255,0.68)' }}>
          TOTAL HEMAT
        </span>
        <span
          style={{
            fontFamily: 'NyuwanMono',
            fontSize: 20,
            color: '#062017',
            background: '#34D399',
            padding: '7px 16px',
            borderRadius: 99,
          }}
        >
          CUMA 9%
        </span>
      </div>
      <div
        style={{
          fontFamily: 'NyuwanDisplay',
          fontWeight: 800,
          fontSize: 132,
          letterSpacing: -6,
          lineHeight: 0.96,
          background: 'linear-gradient(180deg, #FFFFFF 20%, #6EE7B7 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}
      >
        Rp27.000
      </div>
      <div
        style={{
          marginTop: 26,
          paddingTop: 22,
          borderTop: '1px solid rgba(255,255,255,0.16)',
          display: 'flex',
          justifyContent: 'space-between',
          fontFamily: 'NyuwanSans',
          fontSize: 26,
          color: 'rgba(255,255,255,0.78)',
        }}
      >
        <span>Dari barang Rp300.000</span>
        <span style={{ color: '#6EE7B7', fontWeight: 700 }}>≈ Rp9rb / jam</span>
      </div>
    </div>

    {/* Subtle style label */}
    <div style={{ position: 'absolute', left: 72, top: 108, fontFamily: 'NyuwanMono', fontSize: 22, color: '#6EE7B7', letterSpacing: 4 }}>
      A · LIQUID GLASS CREATOR
    </div>
    <div style={{ position: 'absolute', right: 64, top: 96, width: 96, opacity: 0.34 }}>
      <Img src={staticFile('media/bd-watermark.png')} style={{ width: '100%' }} />
    </div>
  </AbsoluteFill>
);

/** B — HALFTONE-RISO (Retro-Print / Cultural Essay / Risograph Poster) */
const StyleHalftoneRiso: React.FC = () => (
  <AbsoluteFill style={{ background: '#F2ECE0', overflow: 'hidden' }}>
    {/* Halftone dot-matrix field */}
    <AbsoluteFill
      style={{
        backgroundImage: 'radial-gradient(#1D38C4 1.8px, transparent 2px)',
        backgroundSize: '18px 18px',
        opacity: 0.14,
      }}
    />
    {/* Huge risograph blue ink circle */}
    <div
      style={{
        position: 'absolute',
        left: -140,
        top: 520,
        width: 820,
        height: 820,
        borderRadius: '50%',
        background: '#1D38C4',
        opacity: 0.92,
      }}
    />
    {/* Duotone high-contrast Xerox portrait window */}
    <div
      style={{
        position: 'absolute',
        right: 54,
        top: 410,
        width: 560,
        height: 760,
        overflow: 'hidden',
        border: '5px solid #161414',
        transform: 'rotate(2.4deg)',
        background: '#FF432E',
      }}
    >
      <OffthreadVideo
        src={staticFile('media/timothy-c02-test.mp4')}
        startFrom={460}
        muted
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          filter: 'grayscale(1) contrast(1.65) brightness(1.02)',
          mixBlendMode: 'multiply',
        }}
      />
    </div>
    {/* Misregistered giant poster headline (red + blue print shift!) */}
    <div style={{ position: 'absolute', left: 54, right: 54, top: 185 }}>
      <div style={{ fontFamily: 'NyuwanMono', fontSize: 22, color: '#161414', letterSpacing: 4, marginBottom: 12 }}>
        EDISI 027 // OPERASI 3 JAM
      </div>
      <div style={{ position: 'relative' }}>
        <div
          style={{
            position: 'absolute',
            left: 6,
            top: 5,
            fontFamily: 'NyuwanDisplay',
            fontWeight: 800,
            fontSize: 136,
            lineHeight: 0.86,
            letterSpacing: -6,
            color: '#1D38C4',
            opacity: 0.52,
          }}
        >
          AGEN
          <br />
          DISKON.
        </div>
        <div
          style={{
            position: 'relative',
            fontFamily: 'NyuwanDisplay',
            fontWeight: 800,
            fontSize: 136,
            lineHeight: 0.86,
            letterSpacing: -6,
            color: '#FF432E',
          }}
        >
          AGEN
          <br />
          DISKON.
        </div>
      </div>
    </div>

    {/* Bottom ripped-tape bold stat block */}
    <div
      style={{
        position: 'absolute',
        left: 54,
        right: 54,
        bottom: 245,
        background: '#161414',
        color: '#F2ECE0',
        padding: '36px 40px',
        transform: 'rotate(-1.8deg)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 54, color: '#FFD84D' }}>
          cuma hemat
        </span>
        <span style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 112, letterSpacing: -5 }}>
          Rp27rb
        </span>
      </div>
      <div style={{ fontFamily: 'NyuwanMono', fontSize: 22, letterSpacing: 3, marginTop: 10, color: '#F2ECE0' }}>
        SHOPEE → TIKTOK → HP ADEK → 00:00 WIB
      </div>
    </div>

    <AbsoluteFill style={{ backgroundImage: `url("${GRAIN}")`, backgroundSize: '200px 200px', opacity: 0.08, mixBlendMode: 'multiply' }} />
    <div style={{ position: 'absolute', left: 54, top: 100, fontFamily: 'NyuwanMono', fontSize: 22, color: '#1D38C4', letterSpacing: 4 }}>
      B · HALFTONE RISOGRAPH
    </div>
  </AbsoluteFill>
);

/** C — NEO-BRUTAL-ZINE (Raw Acid Yellow + Thick Black Grid + Hard Offsets) */
const StyleNeoBrutal: React.FC = () => (
  <AbsoluteFill style={{ background: '#F7F4E8', overflow: 'hidden' }}>
    {/* Hard structural grid */}
    <div
      style={{
        position: 'absolute',
        inset: 42,
        border: '7px solid #0E0E0E',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top ticker band */}
      <div
        style={{
          background: '#D9FF2F',
          borderBottom: '7px solid #0E0E0E',
          padding: '22px 30px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontFamily: 'NyuwanMono',
          fontSize: 24,
          color: '#0E0E0E',
        }}
      >
        <span>C · NEO-BRUTAL ZINE</span>
        <span style={{ background: '#0E0E0E', color: '#D9FF2F', padding: '6px 14px' }}>LIVE!</span>
      </div>

      {/* Giant stacked edge-to-edge headline */}
      <div style={{ padding: '34px 34px 26px', borderBottom: '7px solid #0E0E0E', background: '#FFFFFF' }}>
        <div
          style={{
            fontFamily: 'NyuwanDisplay',
            fontWeight: 800,
            fontSize: 126,
            lineHeight: 0.88,
            letterSpacing: -6,
            color: '#0E0E0E',
          }}
        >
          3 JAM
          <br />
          <span style={{ background: '#D9FF2F', padding: '0 10px' }}>RP27RB</span>
          <br />
          DOANG.
        </div>
      </div>

      {/* B&W stark speaker panel */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden', borderBottom: '7px solid #0E0E0E' }}>
        <OffthreadVideo
          src={staticFile('media/timothy-c02-test.mp4')}
          startFrom={460}
          muted
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: 'grayscale(1) contrast(1.28)',
          }}
        />
        {/* Hard-offset brutalist sticker */}
        <div
          style={{
            position: 'absolute',
            right: 34,
            bottom: 36,
            background: '#FF3B30',
            color: '#FFFFFF',
            border: '6px solid #0E0E0E',
            boxShadow: '10px 10px 0 #0E0E0E',
            padding: '16px 28px',
            fontFamily: 'NyuwanDisplay',
            fontWeight: 800,
            fontSize: 54,
            letterSpacing: -2,
            transform: 'rotate(-4deg)',
          }}
        >
          CUMA 9%!
        </div>
      </div>

      {/* Bottom split math bar */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', background: '#0E0E0E', color: '#FFFFFF' }}>
        <div style={{ padding: '28px 30px', borderRight: '5px solid #D9FF2F' }}>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 19, color: '#D9FF2F' }}>MODAL WAKTU</div>
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 58 }}>3 JAM</div>
        </div>
        <div style={{ padding: '28px 30px' }}>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 19, color: '#FF3B30' }}>HASIL / JAM</div>
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 58 }}>RP9.000</div>
        </div>
      </div>
    </div>
  </AbsoluteFill>
);

/** D — CINEMA-MONO (Luxury A24 / Dan Koe Obsidian + Single Surgical Amber Accent) */
const StyleCinemaMono: React.FC = () => (
  <AbsoluteFill style={{ background: '#060607', overflow: 'hidden' }}>
    {/* Moody full-bleed monochrome speaker */}
    <OffthreadVideo
      src={staticFile('media/timothy-c02-test.mp4')}
      startFrom={460}
      muted
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        filter: 'grayscale(1) brightness(0.46) contrast(1.22)',
        transform: 'scale(1.08)',
      }}
    />
    <AbsoluteFill
      style={{
        background:
          'radial-gradient(ellipse at 50% 42%, rgba(6,6,7,0.12) 0%, rgba(6,6,7,0.92) 78%)',
      }}
    />
    {/* Subtle vertical editorial hairline */}
    <div style={{ position: 'absolute', left: 90, top: 150, bottom: 210, width: 1.5, background: 'rgba(245,240,232,0.18)' }} />

    <div style={{ position: 'absolute', left: 118, top: 150, fontFamily: 'NyuwanMono', fontSize: 21, letterSpacing: 5, color: 'rgba(245,240,232,0.58)' }}>
      D · CINEMA MONO
    </div>

    {/* Dramatic theatrical oversized typography spanning frame — ZERO boxes, ZERO icons! */}
    <div style={{ position: 'absolute', left: 118, right: 72, top: 650 }}>
      <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 82, color: 'rgba(245,240,232,0.82)', lineHeight: 1.0 }}>
        tiga jam begadang
      </div>
      <div
        style={{
          fontFamily: 'NyuwanDisplay',
          fontWeight: 800,
          fontSize: 162,
          letterSpacing: -7,
          lineHeight: 0.90,
          color: '#F5F0E8',
          marginTop: 12,
        }}
      >
        CUMA
        <br />
        <span style={{ color: '#F0B429' }}>27 RIBU.</span>
      </div>
      <div style={{ width: 190, height: 3, background: '#F0B429', marginTop: 42 }} />
      <div
        style={{
          fontFamily: 'NyuwanMono',
          fontSize: 25,
          letterSpacing: 4,
          color: 'rgba(245,240,232,0.62)',
          marginTop: 26,
        }}
      >
        RP9.000 PER JAM.
      </div>
    </div>

    {/* Minimal closing quote line */}
    <div style={{ position: 'absolute', left: 118, right: 72, bottom: 245, fontFamily: 'NyuwanSans', fontSize: 34, color: 'rgba(245,240,232,0.78)' }}>
      “Orang fokus kepastian kecil, lupa cari penghasilan.”
    </div>
    <AbsoluteFill style={{ backgroundImage: `url("${GRAIN}")`, backgroundSize: '200px 200px', opacity: 0.06, mixBlendMode: 'screen' }} />
  </AbsoluteFill>
);

export const KineticStyleBoard: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  if (frame === 0) return <StyleGlassCreator />;
  if (frame === 1) return <StyleHalftoneRiso />;
  if (frame === 2) return <StyleNeoBrutal />;
  return <StyleCinemaMono />;
};
