import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Fondo, Vineta} from '../comun/Escena';
import {Texto3D} from '../comun/Texto3D';
import {iv} from '../comun/util';
import {brillo, C, F} from '../marca';
import type {BloqueProps} from '../tipos';

type Hito = {anio: string; t: string; d?: string; enFrame: number};
const PASO = 980;

/** Línea de tiempo en perspectiva: la cámara viaja por la línea y cada hito se levanta en su palabra. */
export const LineaTiempo: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const dur = p.duracion + p.trans;
	const hitos: Hito[] = p.params.hitos ?? [];
	// posición de cámara: se mueve con resorte hacia el último hito que apareció
	let destino = 0;
	let desde = 0;
	let cambio = 0;
	hitos.forEach((h, i) => {
		if (f >= h.enFrame - 10) {
			desde = destino;
			destino = i * PASO;
			cambio = h.enFrame - 10;
		}
	});
	const s = spring({frame: f - cambio, fps, config: {damping: 20, stiffness: 70}});
	const camX = desde + (destino - desde) * s;
	const linea = iv(f, [0, (hitos.at(-1)?.enFrame ?? 0) + 10], [0, (hitos.length - 1) * PASO + 400]);
	return (
		<AbsoluteFill>
			<Fondo ep={ep} tipo="niebla" dur={dur} />
			<AbsoluteFill style={{perspective: 1500, alignItems: 'center', justifyContent: 'center'}}>
				<div
					style={{
						position: 'relative',
						width: 0,
						height: 0,
						transformStyle: 'preserve-3d',
						transform: `rotateX(10deg) rotateY(${iv(f, [0, dur], [-24, -14])}deg) translateX(${-camX - 200}px) translateY(60px)`,
					}}
				>
					{/* línea y su brillo */}
					<div style={{position: 'absolute', left: -600, top: 0, width: linea + 600, height: 6, background: C.ambar, boxShadow: brillo('rgba(255,176,0,0.6)', 18)}} />
					<div style={{position: 'absolute', left: -600, top: 2, width: (hitos.length + 1) * PASO + 600, height: 2, background: 'rgba(237,230,214,0.18)'}} />
					{hitos.map((h, i) => {
						const e = spring({frame: f - h.enFrame + 4, fps, config: {damping: 12, stiffness: 120}});
						const x = i * PASO;
						const visible = f >= h.enFrame - 4;
						const pulso = ((f - h.enFrame) % 30) / 30;
						return (
							<div key={i} style={{position: 'absolute', left: x, top: 0, transformStyle: 'preserve-3d'}}>
								{visible && (
									<>
										<div style={{position: 'absolute', left: -16, top: -13, width: 32, height: 32, borderRadius: 16, background: C.ambar, boxShadow: brillo('rgba(255,176,0,0.8)', 16)}} />
										<div
											style={{
												position: 'absolute',
												left: -16 - pulso * 40,
												top: -13 - pulso * 40,
												width: 32 + pulso * 80,
												height: 32 + pulso * 80,
												borderRadius: '50%',
												border: `3px solid ${C.ambar}`,
												opacity: 1 - pulso,
											}}
										/>
									</>
								)}
								<div
									style={{
										position: 'absolute',
										left: -40,
										bottom: 60,
										transformOrigin: '50% 100%',
										transform: `rotateX(${(1 - e) * -90}deg)`,
										opacity: visible ? 1 : 0,
										transformStyle: 'preserve-3d',
									}}
								>
									<Texto3D texto={h.anio} tam={190} capas={14} paso={2.2} rotY={0} brilloX={iv(f, [h.enFrame, h.enFrame + 20], [-0.3, 1.3])} />
								</div>
								<div
									style={{
										position: 'absolute',
										left: -40,
										top: 40,
										width: 760,
										transformOrigin: '50% 0%',
										transform: `rotateX(${(1 - e) * 90}deg)`,
										opacity: visible ? 1 : 0,
										background: 'rgba(14,15,17,0.85)',
										borderLeft: `8px solid ${C.ambar}`,
										padding: '20px 28px',
									}}
								>
									<div style={{fontFamily: F.impacto, fontSize: 62, lineHeight: 1.05, color: C.hueso, letterSpacing: 1}}>{h.t}</div>
									{h.d && <div style={{fontFamily: F.texto, fontWeight: 600, fontSize: 32, color: '#b9b3a6', marginTop: 8}}>{h.d}</div>}
								</div>
							</div>
						);
					})}
				</div>
			</AbsoluteFill>
			<Vineta fuerza={0.8} />
		</AbsoluteFill>
	);
};
