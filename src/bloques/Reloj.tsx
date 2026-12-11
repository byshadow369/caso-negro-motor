import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {CL} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';
import {Lluvia} from './Escena25D';

/**
 * RELOJ DE LA HORA EXACTA (estreno EP005): un reloj de línea blanca con brillo, inclinado en 3D, cuyas
 * agujas corren de una hora a otra y frenan de golpe con un rebote; la hora digital se escribe
 * debajo. Opcional: lluvia encima y un relámpago que ilumina todo en la palabra dicha.
 *
 * params:
 *   de: "19:40"   a: "20:13"   en?: palabra en que empiezan a correr
 *   rotulo?: "PASADAS LAS OCHO"
 *   lluvia?: {fuerza?, angulo?, relampagos?: [{en}]}   (la misma lluvia de Escena25D)
 */
const minutos = (h: string) => {
	const [a, b] = h.split(':').map(Number);
	return a * 60 + b;
};

export const Reloj: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const m0 = minutos(p.params.de ?? '19:40');
	const m1 = minutos(p.params.a ?? '20:13');
	const f0 = p.params.enFrame ?? 4;
	const k = Easing.bezier(0.5, 0, 0.15, 1)(interpolate(f, [f0, f0 + 34], [0, 1], CL));
	const parado = f - (f0 + 34);
	const rebote = parado >= 0 && parado < 14 ? Math.exp(-parado / 3) * Math.sin(parado * 1.6) * 3 : 0;
	const m = m0 + (m1 - m0) * k;
	const angMin = (m % 60) * 6 + rebote;
	const angHora = ((m / 60) % 12) * 30 + rebote * 0.3;
	const dur = p.duracion + p.trans;
	const d = interpolate(f, [0, dur], [0, 1], CL);
	const hh = Math.floor(m / 60);
	const mm = Math.floor(m % 60);
	const R = 300;
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #1b2230 0%, #0b0e14 55%, #030405 100%)', overflow: 'hidden'}}>
			<AbsoluteFill style={{perspective: 1400}}>
				<div style={{position: 'absolute', left: 960 - R, top: 470 - R, width: R * 2, height: R * 2, transform: `rotateY(${-18 + d * 10}deg) rotateX(${8 - d * 4}deg) scale(${1 + d * 0.05})`}}>
					<svg width={R * 2} height={R * 2} viewBox={`${-R} ${-R} ${R * 2} ${R * 2}`} style={{overflow: 'visible', filter: 'drop-shadow(0 0 10px rgba(220,235,255,0.6))'}}>
						<circle r={R - 10} fill="rgba(255,255,255,0.03)" stroke="#eef3fb" strokeWidth={6} />
						<circle r={R - 34} fill="none" stroke="rgba(238,243,251,0.25)" strokeWidth={2} />
						{Array.from({length: 60}, (_, i) => {
							const a = (i * 6 * Math.PI) / 180;
							const largo = i % 5 === 0 ? 34 : 14;
							return <line key={i} x1={Math.sin(a) * (R - 40)} y1={-Math.cos(a) * (R - 40)} x2={Math.sin(a) * (R - 40 - largo)} y2={-Math.cos(a) * (R - 40 - largo)} stroke="#eef3fb" strokeWidth={i % 5 === 0 ? 6 : 2} opacity={i % 5 === 0 ? 1 : 0.6} />;
						})}
						{/* arco rojo del tiempo que pasó */}
						{k > 0 && (
							<path
								d={(() => {
									const a0 = ((m0 % 60) * 6 * Math.PI) / 180;
									const a1 = ((angMin - rebote) * Math.PI) / 180;
									const r = R - 70;
									const vueltas = (m - m0) / 60;
									const grande = vueltas * 360 > 180 ? 1 : 0;
									return `M0,0 L${Math.sin(a0) * r},${-Math.cos(a0) * r} A${r},${r} 0 ${grande} 1 ${Math.sin(a1) * r},${-Math.cos(a1) * r} Z`;
								})()}
								fill="rgba(255,30,30,0.22)"
								stroke="none"
							/>
						)}
						<line x1={0} y1={18} x2={0} y2={-(R * 0.48)} stroke="#fff" strokeWidth={14} strokeLinecap="round" transform={`rotate(${angHora})`} />
						<line x1={0} y1={26} x2={0} y2={-(R * 0.74)} stroke="#ff2a2a" strokeWidth={8} strokeLinecap="round" transform={`rotate(${angMin})`} style={{filter: 'drop-shadow(0 0 8px rgba(255,30,30,0.9))'}} />
						<circle r={14} fill="#fff" />
					</svg>
				</div>
			</AbsoluteFill>
			<div style={{position: 'absolute', left: 0, right: 0, top: 820, textAlign: 'center', fontFamily: F.mono, fontWeight: 600, fontSize: 96, letterSpacing: 10, color: '#fff', textShadow: '0 0 18px rgba(255,255,255,0.45)'}}>
				{String(hh).padStart(2, '0')}
				<span style={{opacity: f % 30 < 15 || k < 1 ? 1 : 0.2}}>:</span>
				{String(mm).padStart(2, '0')}
			</div>
			{p.params.rotulo && (
				<div style={{position: 'absolute', left: 0, right: 0, top: 960, textAlign: 'center', fontFamily: F.redonda, fontWeight: 600, fontSize: 30, letterSpacing: 14, color: 'rgba(235,238,245,0.8)', opacity: interpolate(f, [f0 + 30, f0 + 44], [0, 1], CL)}}>
					{p.params.rotulo}
				</div>
			)}
			{p.params.lluvia && <Lluvia ll={p.params.lluvia} f={f} />}
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.75) 100%)'}} />
		</AbsoluteFill>
	);
};
