import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, useCurrentFrame} from 'remotion';
import {CL} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

/**
 * DESEMBARCO (estreno EP005): el avión visto desde arriba como un plano de línea blanca con brillo,
 * inclinado en 3D. Los pasajeros son puntos con cabeza en sus asientos; cuando la voz lo dice salen
 * uno tras otro por el pasillo hacia la puerta y se apagan, mientras un contador baja. Uno, al fondo,
 * se queda: se pone rojo y late (el secuestrador).
 *
 * params:
 *   n: 36                 pasajeros que bajan
 *   en?: palabra en que empiezan a salir
 *   queda?: "18E"         rótulo del que se queda (opcional)
 *   etiqueta?: "PASAJEROS A BORDO"
 */
const frena = Easing.bezier(0.16, 1, 0.3, 1);
// plano del avión en coordenadas propias (morro a la izquierda), 1500 x 420
const FILAS = 9;
const X0 = 420;
const PASO = 92;
const ASIENTOS_Y = [-120, -80, -40, 40, 80, 120];

export const Desembarco: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const n: number = p.params.n ?? 36;
	const f0 = p.params.enFrame ?? 20;
	const dur = p.duracion + p.trans;
	// asientos ocupados: n + el que se queda (último de la última fila, a la derecha)
	const asientos: {x: number; y: number}[] = [];
	for (let r = 0; r < FILAS; r++) for (const y of ASIENTOS_Y) asientos.push({x: X0 + r * PASO, y});
	const elegidos = asientos
		.map((a, i) => ({...a, i, k: random(`asiento${i}`)}))
		.filter((a) => a.i !== asientos.length - 1)
		.sort((a, b) => a.k - b.k)
		.slice(0, n)
		.sort((a, b) => a.x - b.x); // salen primero los de adelante
	const queda = asientos[asientos.length - 1];
	const ventana = Math.max(30, dur - f0 - 24);
	const salidos = elegidos.filter((_, j) => f > f0 + (j / n) * ventana + 20).length;
	const giro = interpolate(f, [0, dur], [0, 1], CL);
	const entra = frena(interpolate(f, [0, 20], [0, 1], CL));
	const puerta = {x: 300, y: -175};
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, #1d2026 0%, #0c0d10 60%, #040405 100%)', overflow: 'hidden'}}>
			<AbsoluteFill style={{opacity: 0.12, backgroundImage: 'linear-gradient(rgba(140,170,220,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(140,170,220,0.6) 1px, transparent 1px)', backgroundSize: '60px 60px'}} />
			<AbsoluteFill style={{perspective: 1500}}>
				<div
					style={{
						position: 'absolute',
						left: 960 - 750,
						top: 560 - 210,
						width: 1500,
						height: 420,
						transform: `rotateX(${42 - giro * 6}deg) rotateZ(${-10 + giro * 4}deg) scale(${0.92 + entra * 0.1})`,
						opacity: entra,
					}}
				>
					<svg width={1500} height={420} viewBox="0 -210 1500 420" style={{overflow: 'visible', position: 'absolute'}}>
						<g fill="none" stroke="#e9eef7" strokeWidth={4} strokeLinejoin="round" style={{filter: 'drop-shadow(0 0 6px rgba(200,220,255,0.7))'}}>
							{/* fuselaje: morro redondo a la izquierda, cola en punta a la derecha */}
							<path d="M120,0 C120,-120 220,-170 330,-170 L1250,-170 C1340,-170 1420,-90 1480,-30 L1480,30 C1420,90 1340,170 1250,170 L330,170 C220,170 120,120 120,0 Z" />
							{/* cabina */}
							<path d="M170,-40 C190,-90 240,-110 290,-110 M170,40 C190,90 240,110 290,110" opacity={0.6} />
							{/* puerta delantera */}
							<rect x={puerta.x - 30} y={-178} width={60} height={14} fill="#e9eef7" opacity={0.9} />
						</g>
						{/* pasillo */}
						<line x1={330} y1={0} x2={1300} y2={0} stroke="rgba(233,238,247,0.25)" strokeWidth={30} strokeLinecap="round" />
						{/* asientos */}
						{asientos.map((a, i) => (
							<rect key={i} x={a.x - 15} y={a.y - 16} width={30} height={32} rx={6} fill="none" stroke="rgba(233,238,247,0.35)" strokeWidth={2} />
						))}
						{/* pasajeros */}
						{elegidos.map((a, j) => {
							const fs = f0 + (j / n) * ventana;
							const t = interpolate(f, [fs, fs + 22], [0, 1], CL);
							// asiento -> pasillo -> adelante por el pasillo -> puerta
							let x = a.x;
							let y = a.y;
							if (t > 0) {
								const t1 = Math.min(1, t / 0.2);
								const t2 = Math.min(1, Math.max(0, (t - 0.2) / 0.6));
								const t3 = Math.max(0, (t - 0.8) / 0.2);
								y = a.y * (1 - t1);
								x = a.x + (puerta.x - a.x) * t2;
								y = y + (puerta.y - 0) * t3;
							}
							const op = 1 - Math.max(0, (t - 0.85) / 0.15);
							if (op <= 0) return null;
							return (
								<g key={j} opacity={op} transform={`translate(${x},${y})`}>
									<circle r={11} fill="#ffffff" style={{filter: 'drop-shadow(0 0 5px rgba(255,255,255,0.9))'}} />
								</g>
							);
						})}
						{/* el que se queda */}
						<g transform={`translate(${queda.x},${queda.y})`}>
							<circle r={13 + Math.max(0, Math.sin(f / 6)) * 2} fill="#ff2222" style={{filter: 'drop-shadow(0 0 10px rgba(255,20,20,1))'}} />
							<circle r={26 + ((f * 0.8) % 30)} fill="none" stroke="#ff2a2a" strokeWidth={2} opacity={Math.max(0, 1 - ((f * 0.8) % 30) / 30) * (salidos >= n * 0.5 ? 1 : 0)} />
						</g>
					</svg>
				</div>
			</AbsoluteFill>
			{/* contador */}
			<div style={{position: 'absolute', right: 140, top: 110, textAlign: 'right', opacity: interpolate(f, [6, 16], [0, 1], CL)}}>
				<div style={{fontFamily: F.impacto, fontSize: 170, color: '#fff', lineHeight: 1, textShadow: '0 0 20px rgba(255,255,255,0.4)'}}>{n - salidos}</div>
				<div style={{fontFamily: F.redonda, fontWeight: 600, fontSize: 28, letterSpacing: 10, color: '#d8dbe2'}}>{p.params.etiqueta ?? 'PASAJEROS A BORDO'}</div>
			</div>
			{p.params.queda && salidos >= n && (
				<div style={{position: 'absolute', left: 140, bottom: 120, fontFamily: F.redonda, fontWeight: 700, fontSize: 40, letterSpacing: 12, color: '#ff3030', textShadow: '0 0 16px rgba(255,30,30,0.8)'}}>
					{p.params.queda}
				</div>
			)}
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.75) 100%)'}} />
		</AbsoluteFill>
	);
};
