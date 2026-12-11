import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {CL} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

/**
 * PIRÁMIDE Y OJO (estreno EP006): motion graphic de línea grabada, como el billete. Una pirámide de
 * 13 hileras se arma piedra por piedra desde abajo (cada hilera cae y rebota); la punta flota encima,
 * los rayos se dibujan (trim paths) y el ojo se abre. En la base, el año en números romanos se enciende
 * letra por letra en rojo y una flecha lo traduce a cifras grandes a la derecha. La escena gira
 * apenas en 2.5D y la cámara empuja hacia adentro.
 *
 * params:
 *   en?: palabra en que empieza a armarse     hileras?: 13
 *   ojo?: {en}                                (sin "en", cuando termina la pirámide)
 *   anio?: {texto: "MDCCLXXVI", cifra: "1776", en}
 *   rotulo?: "REVERSO DEL GRAN SELLO · 1782"
 */
const TINTA = '#cfd8c8';

export const PiramideOjo: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const n: number = p.params.hileras ?? 13;
	const f0: number = p.params.enFrame ?? 2;
	const paso = 2.2;
	const fArmada = f0 + n * paso + 10;
	const fOjo: number = p.params.ojo?.enFrame ?? fArmada;
	const anio = p.params.anio ?? {texto: 'MDCCLXXVI', cifra: '1776'};
	const fAnio: number = anio.enFrame ?? fOjo + 24;
	const dur = p.duracion + p.trans;
	const d = interpolate(f, [0, dur], [0, 1], CL);

	// geometría (unidades del SVG, centro de la base en 0,0)
	const B = 820; // ancho de la base
	const T = 250; // ancho de la última hilera (pirámide trunca)
	const hH = 40; // alto de cada hilera
	const ancho = (i: number) => B - ((B - T) * i) / (n - 1);
	const topeY = -n * hH;

	// punta flotante con el ojo
	const kPunta = Easing.out(Easing.back(1.4))(interpolate(f, [fArmada - 6, fArmada + 12], [0, 1], CL));
	const puntaY = topeY - 34 - (1 - kPunta) * 160 + Math.sin(f / 18) * 4;
	const puntaB = T - 30;
	const puntaH = 190;
	const abre = Easing.inOut(Easing.cubic)(interpolate(f, [fOjo, fOjo + 10], [0, 1], CL));
	const parpadeo = f > fOjo + 40 && (f - fOjo) % 70 < 4 ? 0.1 : 1;
	const apertura = abre * parpadeo;
	const kRayos = Easing.out(Easing.quad)(interpolate(f, [fOjo - 4, fOjo + 22], [0, 1], CL));
	const ojoC = {x: 0, y: puntaY - puntaH * 0.42};

	// año
	const letras: string[] = String(anio.texto).split('');
	const kFlecha = Easing.inOut(Easing.cubic)(interpolate(f, [fAnio + letras.length * 2 + 2, fAnio + letras.length * 2 + 16], [0, 1], CL));
	const kCifra = Easing.out(Easing.back(1.6))(interpolate(f, [fAnio + letras.length * 2 + 12, fAnio + letras.length * 2 + 22], [0, 1], CL));

	const giro = -14 + d * 10;
	const zoom = 0.94 + Easing.inOut(Easing.sin)(d) * 0.1;
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 40% 45%, #1d2620 0%, #0b100d 55%, #030403 100%)', overflow: 'hidden'}}>
			{/* rayos de fondo muy tenues que giran */}
			<AbsoluteFill style={{opacity: 0.12 * kRayos, background: `repeating-conic-gradient(from ${f * 0.15}deg at 38% 30%, rgba(207,216,200,0.5) 0deg 2deg, rgba(0,0,0,0) 2deg 12deg)`}} />
			<AbsoluteFill style={{perspective: 1500}}>
				<div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `rotateY(${giro}deg) rotateX(4deg) scale(${zoom})`, transformOrigin: '38% 60%'}}>
					<svg width={1920} height={1080} viewBox="-730 -860 1920 1080" style={{overflow: 'visible'}}>
						<defs>
							<filter id={`${p.id}-brillo`} x="-50%" y="-50%" width="200%" height="200%">
								<feGaussianBlur stdDeviation="6" result="b" />
								<feMerge>
									<feMergeNode in="b" />
									<feMergeNode in="SourceGraphic" />
								</feMerge>
							</filter>
							<clipPath id={`${p.id}-parpado`}>
								<path d={`M -70 0 Q 0 ${-46 * apertura} 70 0 Q 0 ${46 * apertura} -70 0 Z`} transform={`translate(${ojoC.x} ${ojoC.y})`} />
							</clipPath>
						</defs>
						{/* hileras de piedra */}
						{Array.from({length: n}, (_, i) => {
							const fi = f0 + i * paso;
							const k = interpolate(f, [fi, fi + 9], [0, 1], CL);
							if (k <= 0) return null;
							const caida = (1 - Easing.out(Easing.back(2.2))(k)) * -70;
							const w = ancho(i);
							const y = -(i + 1) * hH + caida;
							const piedras = Math.max(3, Math.round(w / 90));
							return (
								<g key={i} opacity={Math.min(1, k * 2)}>
									<rect x={-w / 2} y={y} width={w} height={hH - 3} fill="rgba(207,216,200,0.07)" stroke={TINTA} strokeWidth={2.5} />
									{/* rayado de grabado en cada hilera */}
									{Array.from({length: 3}, (_, r) => (
										<line key={r} x1={-w / 2 + 6} x2={w / 2 - 6} y1={y + 9 + r * 10} y2={y + 9 + r * 10} stroke={TINTA} strokeWidth={0.8} opacity={0.35} />
									))}
									{Array.from({length: piedras - 1}, (_, s) => {
										const x = -w / 2 + ((s + 1 + (i % 2 ? 0.5 : 0)) * w) / piedras;
										return x < w / 2 - 10 ? <line key={s} x1={x} x2={x} y1={y} y2={y + hH - 3} stroke={TINTA} strokeWidth={2} /> : null;
									})}
								</g>
							);
						})}
						{/* año en la hilera de abajo */}
						{letras.map((c, i) => {
							const k = interpolate(f, [fAnio + i * 2, fAnio + i * 2 + 6], [0, 1], CL);
							const x = (i - (letras.length - 1) / 2) * 62;
							return (
								<text key={i} x={x} y={-12} textAnchor="middle" fontFamily={F.serif} fontWeight={700} fontSize={36} fill={k > 0 ? '#ff2a2a' : TINTA} opacity={0.35 + k * 0.65} style={{filter: k > 0 ? 'drop-shadow(0 0 8px rgba(255,40,40,0.9))' : undefined}} transform={`translate(0 ${-(1 - k) * 0})`}>
									{c}
								</text>
							);
						})}
						{/* flecha que traduce el año */}
						<path d="M 300 -18 C 420 -18, 470 -120, 560 -170" fill="none" stroke="#ff2a2a" strokeWidth={5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - kFlecha} strokeLinecap="round" />
						{/* rayos */}
						<g opacity={kRayos}>
							{Array.from({length: 28}, (_, i) => {
								const a = (-90 + (i - 13.5) * 9.5) * (Math.PI / 180);
								const r0 = 120;
								const r1 = 150 + (i % 2 ? 120 : 220) * kRayos;
								return <line key={i} x1={ojoC.x + Math.cos(a) * r0} y1={ojoC.y + Math.sin(a) * r0} x2={ojoC.x + Math.cos(a) * r1} y2={ojoC.y + Math.sin(a) * r1} stroke={TINTA} strokeWidth={i % 2 ? 1.5 : 3} opacity={0.75} />;
							})}
						</g>
						{/* punta con el ojo */}
						{kPunta > 0 && (
							<g filter={`url(#${p.id}-brillo)`}>
								<path d={`M ${-puntaB / 2} ${puntaY} L 0 ${puntaY - puntaH} L ${puntaB / 2} ${puntaY} Z`} fill="rgba(255,225,150,0.10)" stroke="#f2e3b0" strokeWidth={4} />
								<path d={`M -70 0 Q 0 ${-46 * apertura} 70 0 Q 0 ${46 * apertura} -70 0 Z`} transform={`translate(${ojoC.x} ${ojoC.y})`} fill="none" stroke="#f2e3b0" strokeWidth={4} />
								<g clipPath={`url(#${p.id}-parpado)`}>
									<circle cx={ojoC.x + Math.sin(f / 25) * 6} cy={ojoC.y} r={26} fill="#f2e3b0" />
									<circle cx={ojoC.x + Math.sin(f / 25) * 6} cy={ojoC.y} r={11} fill="#0b100d" />
								</g>
							</g>
						)}
					</svg>
				</div>
			</AbsoluteFill>
			{/* cifra grande */}
			<div
				style={{
					position: 'absolute',
					left: 1330,
					top: 520,
					fontFamily: F.impacto,
					fontSize: 250,
					lineHeight: 1,
					color: '#fff',
					letterSpacing: 6,
					transform: `scale(${kCifra})`,
					opacity: kCifra > 0 ? 1 : 0,
					textShadow: '0 0 30px rgba(255,40,40,0.55)',
				}}
			>
				{anio.cifra ?? '1776'}
			</div>
			{p.params.rotulo && (
				<div style={{position: 'absolute', left: 0, right: 0, bottom: 70, textAlign: 'center', fontFamily: F.redonda, fontWeight: 600, fontSize: 28, letterSpacing: 12, color: 'rgba(235,238,245,0.75)', opacity: interpolate(f, [fArmada, fArmada + 14], [0, 1], CL)}}>
					{p.params.rotulo}
				</div>
			)}
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 45% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.7) 100%)'}} />
		</AbsoluteFill>
	);
};
