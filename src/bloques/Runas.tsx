import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, useCurrentFrame} from 'remotion';
import {Polvo, Vineta} from '../comun/Escena';
import {CL} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

/**
 * RUNAS (EP004, Cicada 3301): una página de un libro escrito en runas (como el Liber Primus), inclinada
 * en perspectiva (2.5D). Las líneas de runas se entintan una tras otra, una franja de luz recorre la
 * página y, en la palabra "en", un grupo de runas se pone rojo y encima aparece lo que significan.
 * Las demás runas quedan sin descifrar (se apagan un poco).
 *
 * params: texto (lo descifrado, en mayúsculas), en?, filas? (9), por? (runas por fila, 22)
 */
const RUNAS = 'ᚠᚢᚦᚩᚱᚳᚷᚹᚻᚾᛁᛄᛇᛈᛉᛋᛏᛒᛖᛗᛚᛝᛟᛞᚪᚫᚣᛡᛠ';
const frena = Easing.bezier(0.16, 1, 0.3, 1);

export const Runas: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const filas = p.params.filas ?? 9;
	const por = p.params.por ?? 22;
	const texto = String(p.params.texto ?? '').toUpperCase();
	const a = p.params.enFrame ?? Math.round(p.duracion * 0.5);
	const filaClave = Math.floor(filas / 2);
	const desde = Math.max(0, Math.floor((por - texto.length) / 2));
	const gira = interpolate(f, [0, p.duracion], [0, 1], CL);
	const barrido = interpolate(f, [8, a], [-20, 120], {...CL, easing: Easing.inOut(Easing.quad)});
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse 70% 70% at 50% 45%, #1d1712 0%, #060504 100%)', perspective: 1400, overflow: 'hidden'}}>
			<div
				style={{
					position: 'absolute',
					left: 960 - 760,
					top: 120,
					width: 1520,
					height: 860,
					transform: `rotateX(${24 - gira * 6}deg) rotateZ(${-4 + gira * 2}deg) scale(${1.02 + gira * 0.1})`,
					borderRadius: 6,
					background: 'radial-gradient(ellipse 80% 80% at 45% 40%, #d9c7a3 0%, #b49a6c 70%, #7d6643 100%)',
					boxShadow: '0 50px 120px rgba(0,0,0,0.8), inset 0 0 120px rgba(60,35,10,0.55)',
					overflow: 'hidden',
				}}
			>
				{/* manchas del papel */}
				{new Array(7).fill(0).map((_, i) => (
					<div key={i} style={{position: 'absolute', left: `${random(`rm${i}`) * 90}%`, top: `${random(`rn${i}`) * 85}%`, width: 120 + random(`ro${i}`) * 200, height: 90 + random(`rp${i}`) * 160, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(90,55,20,0.22), rgba(0,0,0,0) 70%)'}} />
				))}
				{new Array(filas).fill(0).map((_, fi) => {
					const tinta = interpolate(f, [4 + fi * 4, 18 + fi * 4], [0, 1], CL);
					return (
						<div key={fi} style={{position: 'absolute', left: 70, top: 60 + fi * 86, display: 'flex', gap: 10}}>
							{new Array(por).fill(0).map((__, ci) => {
								const clave = fi === filaClave && ci >= desde && ci < desde + texto.length && texto[ci - desde] !== ' ';
								const kd = clave ? interpolate(f, [a + (ci - desde) * 2, a + (ci - desde) * 2 + 8], [0, 1], {...CL, easing: frena}) : 0;
								const apaga = !clave ? interpolate(f, [a, a + 20], [1, 0.55], CL) : 1;
								const ch = RUNAS[Math.floor(random(`ru${fi}-${ci}`) * RUNAS.length)];
								return (
									<div key={ci} style={{position: 'relative', width: 52, textAlign: 'center'}}>
										<span
											style={{
												fontFamily: F.runas,
												fontSize: 50,
												color: kd > 0 ? `rgb(${Math.round(43 + 212 * kd)},${Math.round(33 - 10 * kd)},${Math.round(24 - 4 * kd)})` : '#2b2118',
												opacity: tinta * apaga,
												filter: kd > 0 ? `drop-shadow(0 0 ${kd * 8}px rgba(255,30,30,0.7))` : 'blur(0.3px)',
											}}
										>
											{ch}
										</span>
										{clave && (
											<div style={{position: 'absolute', left: 0, right: 0, top: -46, fontFamily: F.redonda, fontWeight: 800, fontSize: 34, color: '#b30f0f', opacity: kd, transform: `translateY(${(1 - kd) * 12}px)`}}>
												{texto[ci - desde]}
											</div>
										)}
									</div>
								);
							})}
						</div>
					);
				})}
				{/* franja de luz que lee la página */}
				<div style={{position: 'absolute', top: 0, bottom: 0, left: `${barrido}%`, width: 220, marginLeft: -110, background: 'linear-gradient(90deg, rgba(255,240,200,0), rgba(255,240,200,0.28), rgba(255,240,200,0))', mixBlendMode: 'screen'}} />
			</div>
			<Polvo ancho={1920} alto={1080} n={35} />
			<Vineta fuerza={0.8} />
		</AbsoluteFill>
	);
};
