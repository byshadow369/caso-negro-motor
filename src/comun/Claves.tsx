import React from 'react';
import {AbsoluteFill, Sequence, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {brillo, C, F} from '../marca';
import type {Clave} from '../tipos';
import {iv} from './util';

/** Palabras clave sincronizadas con la voz: «caja» (rótulo ámbar) o «titulo» (letras gigantes). */
export const Claves: React.FC<{claves: Clave[]}> = ({claves}) => (
	<>
		{claves.map((c, i) => (
			<Sequence key={i} from={c.frame} durationInFrames={Math.max(1, c.hasta - c.frame)} layout="none">
				{c.estilo === 'titulo' ? <Titulo c={c} /> : <Caja c={c} />}
			</Sequence>
		))}
	</>
);

const Caja: React.FC<{c: Clave}> = ({c}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const dur = c.hasta - c.frame;
	const s = spring({frame: f, fps, config: {damping: 13, stiffness: 190}});
	const fuera = iv(f, [dur - 8, dur], [1, 0]);
	return (
		<AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'flex-start', padding: '0 0 150px 130px'}}>
			<div
				style={{
					display: 'flex',
					alignItems: 'stretch',
					opacity: fuera,
					transform: `translateY(${(1 - s) * 30}px) scale(${0.85 + 0.15 * s}) rotate(${(1 - s) * -3}deg)`,
					transformOrigin: 'left center',
					boxShadow: '0 18px 40px rgba(0,0,0,0.55)',
				}}
			>
				<div style={{width: 14, background: C.negro}} />
				<div
					style={{
						background: C.ambar,
						color: C.negro,
						fontFamily: F.titulo,
						fontSize: 92,
						lineHeight: 1,
						padding: '14px 30px 6px',
						letterSpacing: 3,
						clipPath: `inset(0 ${(1 - s) * 100}% 0 0)`,
					}}
				>
					{c.texto}
				</div>
			</div>
		</AbsoluteFill>
	);
};

const Titulo: React.FC<{c: Clave}> = ({c}) => {
	const f = useCurrentFrame();
	const dur = c.hasta - c.frame;
	const fuera = iv(f, [dur - 10, dur], [1, 0]);
	const letras = Array.from(c.texto);
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: fuera}}>
			{/* franja oscura detrás: el título se lee sobre cualquier imagen */}
			<AbsoluteFill
				style={{
					background: 'linear-gradient(180deg, rgba(5,6,7,0) 28%, rgba(5,6,7,0.88) 42%, rgba(5,6,7,0.88) 58%, rgba(5,6,7,0) 72%)',
					opacity: iv(f, [0, 8], [0, 1]),
				}}
			/>
			<div
				style={{
					display: 'flex',
					fontFamily: F.titulo,
					fontSize: 210,
					color: C.hueso,
					letterSpacing: 10,
					textShadow: brillo('rgba(255,176,0,0.55)', 30),
					transform: `scale(${iv(f, [0, dur], [1.04, 1])})`,
				}}
			>
				{letras.map((l, i) => {
					const a = iv(f, [i * 2, i * 2 + 10], [0, 1]);
					return (
						<span
							key={i}
							style={{
								opacity: a,
								filter: `blur(${(1 - a) * 12}px)`,
								transform: `translateY(${(1 - a) * 24}px)`,
								whiteSpace: 'pre',
							}}
						>
							{l}
						</span>
					);
				})}
			</div>
		</AbsoluteFill>
	);
};
