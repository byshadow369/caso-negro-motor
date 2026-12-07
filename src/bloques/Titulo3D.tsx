import React from 'react';
import {AbsoluteFill, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Vineta} from '../comun/Escena';
import {Texto3D, TextoGlitch} from '../comun/Texto3D';
import {iv} from '../comun/util';
import {C, F} from '../marca';
import type {BloqueProps} from '../tipos';
import {RejillaFondo} from './Rejilla3D';

/** Título del caso: letras con volumen que llegan desde el fondo girando, con fallas de señal,
 *  reflejo que las cruza y la rejilla 3D detrás. */
export const Titulo3D: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const dur = p.duracion;
	const titulo: string = p.params.titulo ?? '';
	const sub: string = p.params.sub ?? '';
	const s = spring({frame: f - 2, fps, config: {damping: 15, stiffness: 70}});
	const falla = f < 10 || (random(`tf${Math.floor(f / 3)}`) > 0.9 && f < dur - 10);
	const tam = titulo.length > 14 ? 190 : 240;
	const letras = Math.floor(iv(f, [14, 14 + sub.length * 1.2], [0, sub.length]));
	return (
		<AbsoluteFill style={{background: '#050607'}}>
			<RejillaFondo dur={dur} />
			<AbsoluteFill style={{background: 'radial-gradient(circle at 50% 50%, rgba(255,176,0,0.16) 0%, rgba(0,0,0,0) 45%)'}} />
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', perspective: 1500}}>
				<div
					style={{
						transformStyle: 'preserve-3d',
						transform: `translateZ(${(1 - s) * -2200}px) translateY(-40px)`,
						opacity: Math.min(1, s * 2),
					}}
				>
					{falla ? (
						<TextoGlitch texto={titulo} tam={tam} fuerza={0.9} />
					) : (
						<Texto3D
							texto={titulo}
							tam={tam}
							rotX={iv(f, [0, dur], [16, 4]) * (0.4 + 0.6 * s)}
							rotY={(1 - s) * -60 + iv(f, [0, dur], [-10, 10])}
							capas={26}
							paso={2.4}
							brilloX={iv(f, [16, 40], [-0.3, 1.3])}
						/>
					)}
				</div>
				<div
					style={{
						marginTop: 40,
						display: 'flex',
						alignItems: 'center',
						gap: 24,
						opacity: iv(f, [12, 20], [0, 1]),
					}}
				>
					<div style={{width: iv(f, [12, 30], [0, 160]), height: 3, background: C.ambar}} />
					<div style={{fontFamily: F.maquina, fontSize: 40, letterSpacing: 8, color: C.hueso}}>{sub.slice(0, letras)}</div>
					<div style={{width: iv(f, [12, 30], [0, 160]), height: 3, background: C.ambar}} />
				</div>
			</AbsoluteFill>
			<AbsoluteFill style={{background: '#fff', opacity: iv(f, [2, 5, 12], [0, 0.7, 0])}} />
			<Vineta fuerza={0.85} />
		</AbsoluteFill>
	);
};
