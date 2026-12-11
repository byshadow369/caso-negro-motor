import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, useCurrentFrame} from 'remotion';
import {CL} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

/**
 * NOTA QUE SE DESPLIEGA (estreno EP005): un papel doblado en dos cae sobre una mesa oscura bajo una
 * luz cálida, la mitad de arriba se abre en 3D sobre el doblez y la letra a mano se escribe sola,
 * línea por línea, cuando la voz la lee. La palabra clave se subraya en rojo con un trazo de marcador.
 * Sirve para cartas, notas y mensajes de los que no hay foto real (se recrean, no se inventa el texto).
 *
 * params:
 *   lineas: [{t: "Señorita,", en?}, {t: "tengo una bomba", en?}, ...]
 *   subraya?: "bomba"     palabra que se subraya en rojo (al terminar su línea)
 *   abre?: {en}           cuándo se abre (por defecto a los 0,4 s)
 */
const frena = Easing.bezier(0.16, 1, 0.3, 1);
const W = 900;
const H = 620;

type Linea = {t: string; enFrame?: number};

export const NotaDoblada: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const lineas: Linea[] = p.params.lineas ?? [];
	const fAbre = p.params.abre?.enFrame ?? 12;
	const cae = frena(interpolate(f, [0, 16], [0, 1], CL));
	const abre = Easing.bezier(0.5, 0, 0.2, 1)(interpolate(f, [fAbre, fAbre + 18], [0, 1], CL));
	const sub = (p.params.subraya ?? '').toLowerCase();
	const deriva = interpolate(f, [0, p.duracion + p.trans], [0, 1], CL);
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 52% 40%, #3a3127 0%, #1a1612 45%, #070605 100%)', overflow: 'hidden'}}>
			{/* veta de la mesa */}
			<AbsoluteFill style={{opacity: 0.22, backgroundImage: 'repeating-linear-gradient(8deg, rgba(0,0,0,0) 0 22px, rgba(0,0,0,0.35) 23px 25px, rgba(0,0,0,0) 26px 61px)'}} />
			<AbsoluteFill style={{perspective: 1600, perspectiveOrigin: '50% 30%'}}>
				<div
					style={{
						position: 'absolute',
						left: 960 - W / 2,
						top: 560 - H / 2,
						width: W,
						height: H,
						transformStyle: 'preserve-3d',
						transform: `translateY(${(1 - cae) * -500}px) rotateX(${28 - deriva * 6}deg) rotateZ(${-5 + (1 - cae) * 14 + deriva * 1.5}deg) scale(${1.02 + deriva * 0.04})`,
						opacity: interpolate(f, [0, 4], [0, 1], CL),
					}}
				>
					{/* sombra en la mesa */}
					<div style={{position: 'absolute', inset: 0, transform: 'translateZ(-2px) translate(26px, 34px)', background: 'rgba(0,0,0,0.55)', filter: 'blur(26px)'}} />
					{/* mitad de abajo (fija) */}
					<Mitad abajo />
					{/* mitad de arriba: gira sobre el doblez (en la mitad del papel) */}
					<div
						style={{
							position: 'absolute',
							left: 0,
							top: 0,
							width: W,
							height: H / 2,
							transformOrigin: '50% 100%',
							transformStyle: 'preserve-3d',
							transform: `rotateX(${(1 - abre) * -178}deg)`,
						}}
					>
						<Mitad />
						{/* el dorso (se ve mientras está doblada) */}
						<div style={{position: 'absolute', inset: 0, background: '#e9e2d0', transform: 'rotateX(180deg) translateZ(1px)', backfaceVisibility: 'hidden', boxShadow: 'inset 0 -30px 40px rgba(0,0,0,0.12)'}} />
					</div>
					{/* sombra del doblez que se va */}
					<div style={{position: 'absolute', left: 0, width: W, top: H / 2 - 10, height: 20, background: 'linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,0.22), rgba(0,0,0,0))', opacity: 0.4 + (1 - abre) * 0.6, transform: 'translateZ(1px)'}} />
					{/* la letra */}
					<div style={{position: 'absolute', left: 80, top: 70, right: 60, transform: 'translateZ(2px)', opacity: abre}}>
						{lineas.map((l, i) => {
							const f0 = l.enFrame ?? fAbre + 20 + i * 24;
							const largo = Math.max(8, l.t.length * 1.7);
							const k = interpolate(f, [f0, f0 + largo], [0, 1], CL);
							const palabras = l.t.split(' ');
							return (
								<div key={i} style={{position: 'relative', height: 132, display: 'flex', alignItems: 'flex-end'}}>
									<div
										style={{
											fontFamily: F.mano,
											fontWeight: 700,
											fontSize: 98,
											color: '#1d2a5a',
											whiteSpace: 'nowrap',
											clipPath: `inset(-30px ${(1 - k) * 100}% -40px -20px)`,
											transform: `rotate(${(random(`nl${i}`) - 0.5) * 2.5}deg)`,
										}}
									>
										{palabras.map((w, j) => {
											const marca = sub && w.toLowerCase().replace(/[^a-záéíóúñ]/g, '') === sub;
											const ks = interpolate(f, [f0 + largo + 4, f0 + largo + 14], [0, 1], CL);
											return (
												<span key={j} style={{position: 'relative'}}>
													{w}
													{marca && (
														<svg width="100%" height={40} viewBox="0 0 100 40" preserveAspectRatio="none" style={{position: 'absolute', left: 0, bottom: -18, overflow: 'visible'}}>
															<path d="M2,22 C30,14 60,30 98,16" stroke="#e01515" strokeWidth={6} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ks} vectorEffect="non-scaling-stroke" />
														</svg>
													)}
													{j < palabras.length - 1 ? ' ' : ''}
												</span>
											);
										})}
									</div>
								</div>
							);
						})}
					</div>
				</div>
			</AbsoluteFill>
			{/* luz cálida de lámpara */}
			<AbsoluteFill style={{background: 'radial-gradient(circle at 40% 25%, rgba(255,200,140,0.20), rgba(0,0,0,0) 55%)', mixBlendMode: 'screen'}} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.7) 100%)'}} />
		</AbsoluteFill>
	);
};

/** Media hoja de papel: color hueso, renglones azules muy suaves y una textura de fibras. */
const Mitad: React.FC<{abajo?: boolean}> = ({abajo}) => (
	<div
		style={{
			position: 'absolute',
			left: 0,
			top: abajo ? H / 2 : 0,
			width: W,
			height: H / 2,
			backfaceVisibility: 'hidden',
			background: `repeating-linear-gradient(180deg, rgba(0,0,0,0) 0 ${abajo ? 52 : 70}px, rgba(70,110,180,0.16) ${abajo ? 52 : 70}px ${abajo ? 54 : 72}px, rgba(0,0,0,0) ${abajo ? 54 : 72}px 132px), linear-gradient(${abajo ? 180 : 0}deg, #f3eddd, #e8e0cc)`,
			boxShadow: abajo ? 'inset 0 24px 30px rgba(0,0,0,0.10)' : 'inset 0 -24px 30px rgba(0,0,0,0.08)',
		}}
	/>
);
