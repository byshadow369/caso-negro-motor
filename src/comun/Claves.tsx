import React from 'react';
import {AbsoluteFill, Sequence, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, F} from '../marca';
import type {Clave} from '../tipos';
import {Texto3D, TextoGlitch} from './Texto3D';
import {iv} from './util';

/** Palabras clave sincronizadas con la voz:
 *  caja = rótulo ámbar que entra girando en 3D con reflejo · titulo = letras con volumen · glitch = señal rota */
export const Claves: React.FC<{claves: Clave[]}> = ({claves}) => (
	<>
		{claves.map((c, i) => (
			<Sequence key={i} from={c.frame} durationInFrames={Math.max(1, c.hasta - c.frame)} layout="none">
				{c.estilo === 'titulo' ? <Titulo c={c} /> : c.estilo === 'glitch' ? <Glitch c={c} /> : <Caja c={c} />}
			</Sequence>
		))}
	</>
);

const Caja: React.FC<{c: Clave}> = ({c}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const dur = c.hasta - c.frame;
	const s = spring({frame: f, fps, config: {damping: 12, stiffness: 170}});
	const fuera = iv(f, [dur - 7, dur], [0, 1]);
	const reflejo = iv(f, [6, 22], [-0.3, 1.3]);
	return (
		<AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'flex-start', padding: '0 0 190px 120px', perspective: 1100}}>
			<div
				style={{
					display: 'flex',
					alignItems: 'stretch',
					transformOrigin: 'left center',
					transform: `rotateY(${(1 - s) * -75 + fuera * 80}deg) rotateX(${(1 - s) * 18}deg) translateZ(${(1 - s) * -200}px) scale(${1 - fuera * 0.2})`,
					opacity: 1 - fuera,
					filter: `drop-shadow(0 22px 30px rgba(0,0,0,0.6))`,
				}}
			>
				<div style={{width: 16, background: C.negro, borderRight: `3px solid ${C.hueso}`}} />
				<div
					style={{
						position: 'relative',
						overflow: 'hidden',
						background: `linear-gradient(180deg, #ffc23a 0%, ${C.ambar} 55%, #e09600 100%)`,
						color: C.negro,
						fontFamily: F.impacto,
						fontSize: 88,
						lineHeight: 1,
						padding: '16px 32px 12px',
						letterSpacing: 2,
						textTransform: 'uppercase',
					}}
				>
					{c.texto}
					<div
						style={{
							position: 'absolute',
							inset: 0,
							background: `linear-gradient(105deg, transparent ${reflejo * 100 - 15}%, rgba(255,255,255,0.75) ${reflejo * 100}%, transparent ${reflejo * 100 + 15}%)`,
						}}
					/>
					<div style={{position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.06) 0 2px, transparent 2px 5px)'}} />
				</div>
			</div>
		</AbsoluteFill>
	);
};

const Titulo: React.FC<{c: Clave}> = ({c}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const dur = c.hasta - c.frame;
	const s = spring({frame: f, fps, config: {damping: 14, stiffness: 90}});
	const fuera = iv(f, [dur - 10, dur], [1, 0]);
	const tam = c.texto.length > 12 ? 170 : 230;
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: fuera, perspective: 1400}}>
			<AbsoluteFill
				style={{
					background: 'linear-gradient(180deg, rgba(5,6,7,0) 22%, rgba(5,6,7,0.9) 40%, rgba(5,6,7,0.9) 60%, rgba(5,6,7,0) 78%)',
					opacity: iv(f, [0, 8], [0, 1]),
				}}
			/>
			<div style={{transform: `translateZ(${(1 - s) * -900}px) scale(${1.04 - iv(f, [0, dur], [0, 0.04])})`, transformStyle: 'preserve-3d'}}>
				<Texto3D texto={c.texto} tam={tam} rotX={14 * (1 - s) + 6} rotY={-30 * (1 - s) + iv(f, [0, dur], [-6, 6])} brilloX={iv(f, [10, 34], [-0.3, 1.3])} />
			</div>
		</AbsoluteFill>
	);
};

const Glitch: React.FC<{c: Clave}> = ({c}) => {
	const f = useCurrentFrame();
	const dur = c.hasta - c.frame;
	const fuerza = Math.max(iv(f, [0, 10], [1, 0.08]), iv(f, [dur - 8, dur], [0.08, 1]));
	const op = iv(f, [dur - 3, dur], [1, 0]);
	return (
		<AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 200, opacity: op}}>
			<div style={{background: 'rgba(5,6,7,0.75)', padding: '18px 40px 10px', border: `2px solid ${C.cian}`, boxShadow: `0 0 30px ${C.cian}55`}}>
				<TextoGlitch texto={c.texto} tam={110} fuerza={fuerza} />
			</div>
		</AbsoluteFill>
	);
};
