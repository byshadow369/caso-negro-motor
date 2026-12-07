import React from 'react';
import {AbsoluteFill, Img, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Fondo, Vineta} from '../comun/Escena';
import {iv, rec} from '../comun/util';
import {C, F} from '../marca';
import type {BloqueProps, Recurso} from '../tipos';

type Persona = {img: string; pie: string; enFrame: number};
const PW = 500;
const PH = 620;

/** Foto anónima: borrosa, sin color y con las caras tapadas por bloques negros. */
const FotoAnonima: React.FC<{r?: Recurso; f: number; i: number}> = ({r, f, i}) => {
	if (!r?.src) return <AbsoluteFill style={{background: '#2a2d31'}} />;
	const esc = Math.max(PW / r.w, PH / r.h) * 1.08;
	const w = r.w * esc;
	const h = r.h * esc;
	const caras = r.caras && r.caras.length ? r.caras : [];
	// encuadre: centra la primera cara si la hay
	const foco = caras[0] ? caras[0][0] + caras[0][2] / 2 : 0.5;
	const focoY = caras[0] ? caras[0][1] + caras[0][3] / 2 : 0.35;
	const x0 = Math.min(0, Math.max(PW - w, PW / 2 - foco * w));
	const y0 = Math.min(0, Math.max(PH - h, PH * 0.38 - focoY * h));
	const deriva = iv(f, [0, 120], [0, -14]);
	return (
		<div style={{position: 'absolute', left: x0 + deriva * (i % 2 ? -1 : 1), top: y0, width: w, height: h}}>
			<Img src={staticFile(r.src)} style={{width: '100%', height: '100%', filter: 'blur(5px) grayscale(0.75) contrast(1.15) brightness(0.85)'}} />
			{(caras.length ? caras : [[0.36, 0.14, 0.28, 0.24]]).map((c, k) => (
				<div
					key={k}
					style={{
						position: 'absolute',
						left: (c[0] - c[2] * 0.12) * w,
						top: (c[1] - c[3] * 0.1) * h,
						width: c[2] * 1.24 * w,
						height: c[3] * 1.25 * h,
						background: '#050505',
						borderRadius: 6,
						boxShadow: '0 0 12px rgba(0,0,0,0.8)',
					}}
				/>
			))}
		</div>
	);
};

/** Enumeración de personas: cada una entra con flash de cámara y zoom, anónima (borrosa y con la cara
 *  tapada), y queda en un tríptico 3D con su rótulo. */
export const Personas: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const {fps, width: W} = useVideoConfig();
	const dur = p.duracion + p.trans;
	const gente: Persona[] = p.params.personas ?? [];
	const n = gente.length;
	const ultima = gente.reduce((acc, g, i) => (f >= g.enFrame - 6 ? i : acc), -1);
	const golpe = ultima >= 0 ? 1 - spring({frame: f - gente[ultima].enFrame, fps, config: {damping: 18, stiffness: 90}}) : 0;
	const slotX = (i: number) => (i - (n - 1) / 2) * (PW + 70);
	const enfoqueX = ultima >= 0 ? slotX(ultima) : 0;
	return (
		<AbsoluteFill>
			<Fondo ep={ep} tipo="gris" dur={dur} polvo />
			<AbsoluteFill style={{perspective: 1700, alignItems: 'center', justifyContent: 'center'}}>
				<div
					style={{
						position: 'relative',
						width: 0,
						height: 0,
						transformStyle: 'preserve-3d',
						transform: `translateX(${-enfoqueX * golpe * 0.6}px) scale(${1 + golpe * 0.22 + iv(f, [0, dur], [0, 0.05])}) translateY(-30px)`,
					}}
				>
					{gente.map((g, i) => {
						const s = spring({frame: f - g.enFrame + 6, fps, config: {damping: 14, stiffness: 120}});
						if (f < g.enFrame - 6) return null;
						const gy = (i - (n - 1) / 2) * -16;
						const letras = Math.floor(iv(f, [g.enFrame + 4, g.enFrame + 4 + g.pie.length * 1.2], [0, g.pie.length]));
						const barrido = ((f - g.enFrame) * 6) % (PH + 200);
						return (
							<div
								key={i}
								style={{
									position: 'absolute',
									left: slotX(i) - PW / 2,
									top: -PH / 2,
									width: PW,
									transform: `translateZ(${(1 - s) * 700}px) rotateY(${gy * s + (1 - s) * 25}deg) rotateZ(${(1 - s) * -6}deg)`,
									opacity: Math.min(1, s * 2),
								}}
							>
								<div style={{position: 'relative', width: PW, height: PH, overflow: 'hidden', border: `6px solid ${C.hueso}`, boxShadow: '0 30px 70px rgba(0,0,0,0.7)'}}>
									<FotoAnonima r={rec(ep, g.img)} f={f - g.enFrame} i={i} />
									<div style={{position: 'absolute', left: 0, right: 0, top: barrido - 100, height: 100, background: 'linear-gradient(180deg, transparent, rgba(63,193,201,0.18), transparent)'}} />
									<div style={{position: 'absolute', left: 16, top: 14, fontFamily: F.mono, fontSize: 22, color: C.cian, letterSpacing: 2}}>ID: DESCONOCIDO</div>
									<div style={{position: 'absolute', inset: 0, background: '#fff', opacity: iv(f, [g.enFrame - 3, g.enFrame, g.enFrame + 8], [0, 0.9, 0])}} />
								</div>
								<div style={{marginTop: 22, fontFamily: F.impacto, fontSize: 58, letterSpacing: 3, color: C.hueso, textAlign: 'center'}}>{g.pie.slice(0, letras)}</div>
								<div style={{margin: '8px auto 0', height: 5, width: iv(f, [g.enFrame + 4, g.enFrame + 16], [0, PW * 0.6]), background: C.ambar}} />
							</div>
						);
					})}
				</div>
			</AbsoluteFill>
			<AbsoluteFill style={{background: '#fff', opacity: ultima >= 0 ? iv(f, [gente[ultima].enFrame - 2, gente[ultima].enFrame, gente[ultima].enFrame + 5], [0, 0.45, 0]) : 0}} />
			<Vineta fuerza={0.75} />
			<div style={{position: 'absolute', left: W / 2 - 300, width: 600, bottom: 0}} />
		</AbsoluteFill>
	);
};
