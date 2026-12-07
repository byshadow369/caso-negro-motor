import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Caveat';
import {Losa} from '../comun/Losa';
import {CL} from '../comun/util';
import type {BloqueProps} from '../tipos';

const MANO = loadFont('normal', {weights: ['500', '700'], subsets: ['latin', 'latin-ext']}).fontFamily;
const frena = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * NOTAS (2D/2.5D): apuntes escritos a mano que flotan en el estudio.
 * - estilo "postit": notas adhesivas que caen en 2.5D una por una (cuando la voz dice «en»),
 *   cada una con su cinta, sombra y una leve inclinación.
 * - estilo "libreta": una hoja rayada en una tarjeta; cada línea se escribe a mano con la voz.
 * params: {estilo?: 'postit' | 'libreta', titulo?: string, notas: [{texto, en?, color?, x?, y?, giro?}]}
 */
const COLORES: Record<string, string> = {amarillo: '#ffe27a', rosa: '#ffb3c1', celeste: '#a9dcff', verde: '#b8f0a8', blanco: '#f4f1e8'};

type Nota = {texto: string; enFrame?: number; color?: string; x?: number; y?: number; giro?: number};

const Postits: React.FC<{notas: Nota[]}> = ({notas}) => {
	const f = useCurrentFrame();
	const n = notas.length;
	return (
		<AbsoluteFill style={{perspective: 1400}}>
			<AbsoluteFill style={{transformStyle: 'preserve-3d'}}>
				{notas.map((nt, k) => {
					const d = f - (nt.enFrame ?? k * 20);
					if (d < 0) return null;
					const q = interpolate(d, [0, 18], [0, 1], {...CL, easing: frena});
					const col = n <= 3 ? k : k % 3;
					const fila = n <= 3 ? 0 : Math.floor(k / 3);
					const x = nt.x ?? (col - (Math.min(n, 3) - 1) / 2) * 430;
					const y = nt.y ?? (n <= 3 ? -10 : -170 + fila * 370);
					const giro = (nt.giro ?? (k % 2 === 0 ? -4 : 3.5)) + Math.sin(f / 50 + k) * 1.2;
					const lado = 360;
					return (
						<div
							key={k}
							style={{
								position: 'absolute',
								left: 960 + x - lado / 2 + Math.sin(f / 43 + k) * 6,
								top: 540 + y - lado / 2 + Math.cos(f / 51 + k) * 5,
								width: lado,
								height: lado,
								transformOrigin: '50% 0%',
								transform: `translateZ(${-(1 - q) * 300}px) rotateX(${(1 - q) * -70}deg) rotateZ(${giro}deg)`,
								opacity: interpolate(q, [0, 0.3], [0, 1], CL),
								filter: q < 0.99 ? `blur(${(1 - q) * 8}px)` : undefined,
							}}
						>
							<div
								style={{
									position: 'absolute',
									inset: 0,
									background: `linear-gradient(170deg, ${COLORES[nt.color ?? 'amarillo'] ?? nt.color} 0%, ${COLORES[nt.color ?? 'amarillo'] ?? nt.color} 78%, rgba(0,0,0,0.08) 100%)`,
									boxShadow: '0 30px 40px rgba(0,0,0,0.5), 0 4px 8px rgba(0,0,0,0.3)',
									padding: '58px 34px 30px',
									boxSizing: 'border-box',
									fontFamily: MANO,
									fontWeight: 700,
									fontSize: nt.texto.length > 60 ? 40 : 50,
									lineHeight: 1.08,
									color: '#2b2118',
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									textAlign: 'center',
								}}
							>
								{nt.texto}
							</div>
							{/* cinta adhesiva */}
							<div style={{position: 'absolute', left: lado / 2 - 70, top: -18, width: 140, height: 40, background: 'rgba(240,240,230,0.55)', transform: `rotate(${k % 2 ? 3 : -2}deg)`, boxShadow: '0 2px 4px rgba(0,0,0,0.15)'}} />
						</div>
					);
				})}
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

const Libreta: React.FC<{notas: Nota[]; titulo?: string; i: number}> = ({notas, titulo}) => {
	const f = useCurrentFrame();
	const W = 900;
	const H = 675; // 4:3
	return (
		<AbsoluteFill style={{perspective: 1700}}>
			<AbsoluteFill style={{transformStyle: 'preserve-3d', transform: `translate(${Math.sin(f / 40) * 10}px, ${Math.cos(f / 50) * 7}px) rotateX(${Math.sin(f / 55) * 2}deg)`}}>
				<Losa w={W} h={H} y={-10} rx={8} ry={-10} rz={-2} fondo="#f6f1e2" radio={22}>
					<div
						style={{
							position: 'absolute',
							inset: 0,
							background: 'repeating-linear-gradient(180deg, transparent 0 62px, rgba(70,110,170,0.35) 62px 64px)',
							backgroundPosition: '0 40px',
						}}
					/>
					<div style={{position: 'absolute', top: 0, bottom: 0, left: 110, width: 3, background: 'rgba(210,60,60,0.55)'}} />
					<div style={{position: 'absolute', left: 140, right: 40, top: 46, fontFamily: MANO, color: '#1d2a44'}}>
						{titulo && <div style={{fontSize: 62, fontWeight: 700, lineHeight: '64px', textDecoration: 'underline', textDecorationThickness: 3}}>{titulo}</div>}
						{notas.map((nt, k) => {
							const d = f - (nt.enFrame ?? k * 25);
							if (d < 0) return <div key={k} style={{height: 64}} />;
							// se escribe a mano: las letras aparecen de izquierda a derecha
							const n = Math.floor(interpolate(d, [0, Math.max(10, nt.texto.length * 1.3)], [0, nt.texto.length], CL));
							return (
								<div key={k} style={{fontSize: 50, fontWeight: 500, lineHeight: '64px', whiteSpace: 'nowrap'}}>
									{'• '}
									{nt.texto.slice(0, n)}
								</div>
							);
						})}
					</div>
				</Losa>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

export const Notas: React.FC<BloqueProps> = ({p}) => {
	const notas: Nota[] = p.params.notas ?? [];
	return p.params.estilo === 'libreta' ? <Libreta notas={notas} titulo={p.params.titulo} i={0} /> : <Postits notas={notas} />;
};
