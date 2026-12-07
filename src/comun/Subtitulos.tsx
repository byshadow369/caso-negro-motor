import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, F} from '../marca';
import type {Subtitulo} from '../tipos';
import {CL} from './util';

/** Subtítulos palabra por palabra: cada palabra entra girando en 3D en el instante en que se dice,
 *  la palabra activa se enciende en ámbar y crece un poco. */
export const Subtitulos: React.FC<{subs: Subtitulo[]}> = ({subs}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const s = subs.find((x) => f >= x.frame && f < x.hasta);
	if (!s) return null;
	const sale = interpolate(f, [s.hasta - 4, s.hasta], [1, 0], CL);
	const activa = s.palabras.reduce((acc, w, i) => (f >= w.f ? i : acc), -1);
	return (
		<AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 78, pointerEvents: 'none'}}>
			<div style={{display: 'flex', gap: 18, perspective: 700, opacity: sale}}>
				{s.palabras.map((w, i) => {
					const e = spring({frame: f - w.f + 2, fps, config: {damping: 13, stiffness: 220}});
					const esActiva = i === activa;
					const pulso = esActiva ? spring({frame: f - w.f, fps, config: {damping: 9, stiffness: 260}}) : 0;
					return (
						<span
							key={i}
							style={{
								display: 'inline-block',
								fontFamily: F.impacto,
								fontSize: 66,
								lineHeight: 1.1,
								letterSpacing: 1.5,
								textTransform: 'uppercase',
								color: esActiva ? C.ambar : C.hueso,
								opacity: f < w.f - 2 ? 0.0 : Math.min(1, e * 1.3),
								transform: `rotateX(${(1 - e) * -80}deg) translateY(${(1 - e) * 26}px) scale(${1 + pulso * 0.12 - (esActiva ? 0.06 * (pulso > 0.99 ? 1 : 0) : 0)})`,
								transformOrigin: '50% 100%',
								WebkitTextStroke: '2px rgba(0,0,0,0.85)',
								paintOrder: 'stroke fill',
								textShadow: esActiva
									? '0 4px 0 #7a4f00, 0 8px 18px rgba(0,0,0,0.8), 0 0 28px rgba(255,176,0,0.55)'
									: '0 4px 0 #3a3a3a, 0 8px 18px rgba(0,0,0,0.85)',
							}}
						>
							{w.t}
						</span>
					);
				})}
			</div>
		</AbsoluteFill>
	);
};
