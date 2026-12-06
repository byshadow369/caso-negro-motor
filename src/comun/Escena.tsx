import React from 'react';
import {AbsoluteFill, Img, random, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Episodio} from '../tipos';
import {iv, tex} from './util';

/** Cámara siempre viva: acercamiento, paneo, giro leve y un temblor mínimo de cámara en mano. */
export const Camara: React.FC<{
	dur: number;
	zoom?: [number, number];
	x?: [number, number];
	y?: [number, number];
	rot?: [number, number];
	temblor?: number;
	children: React.ReactNode;
}> = ({dur, zoom = [1, 1.08], x = [0, 0], y = [0, 0], rot = [0, 0], temblor = 1, children}) => {
	const f = useCurrentFrame();
	const z = iv(f, [0, dur], zoom);
	const tx = iv(f, [0, dur], x) + Math.sin(f * 0.07) * 2.2 * temblor;
	const ty = iv(f, [0, dur], y) + Math.cos(f * 0.053) * 1.6 * temblor;
	const r = iv(f, [0, dur], rot);
	return (
		<AbsoluteFill style={{transform: `translate(${tx}px, ${ty}px) scale(${z}) rotate(${r}deg)`}}>{children}</AbsoluteFill>
	);
};

export type TipoFondo = 'niebla' | 'gris' | 'papel' | 'corcho' | 'mesa' | 'noche';

/** Fondos vivos: nunca una imagen quieta. */
export const Fondo: React.FC<{ep: Episodio; tipo: TipoFondo; dur: number; polvo?: boolean}> = ({ep, tipo, dur, polvo}) => {
	const f = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const capa = (nombre: string) => tex(ep, nombre);
	let base: React.ReactNode = null;
	if (tipo === 'niebla' || tipo === 'noche') {
		const niebla = capa('niebla.png');
		base = (
			<AbsoluteFill
				style={{
					background:
						tipo === 'niebla'
							? 'linear-gradient(180deg,#0a1016 0%,#1b252d 58%,#0c1216 100%)'
							: 'linear-gradient(180deg,#05070c 0%,#0d1622 60%,#05070a 100%)',
				}}
			>
				{niebla &&
					[0.34, 0.22, 0.16].map((op, i) => (
						<Img
							key={i}
							src={niebla}
							style={{
								position: 'absolute',
								width: 2600 * (1 + i * 0.25),
								top: -120 + i * 160,
								left: iv(f, [0, dur], [0, -(400 + i * 220)]) - i * 300,
								opacity: op,
								transform: i === 1 ? 'scaleX(-1)' : undefined,
							}}
						/>
					))}
			</AbsoluteFill>
		);
	} else if (tipo === 'gris') {
		base = (
			<AbsoluteFill
				style={{background: 'radial-gradient(circle at 50% 45%, #34373c 0%, #1b1d21 55%, #08090a 100%)'}}
			/>
		);
	} else {
		const img = capa(`${tipo}.png`);
		const color = {papel: '#e3d8be', corcho: '#6f4f31', mesa: '#1e1814'}[tipo];
		base = (
			<AbsoluteFill style={{backgroundColor: color}}>
				{img && <Img src={img} style={{width: '100%', height: '100%', objectFit: 'cover'}} />}
				{tipo === 'mesa' && (
					<AbsoluteFill
						style={{background: 'radial-gradient(ellipse at 50% 40%, rgba(255,220,170,0.16) 0%, rgba(0,0,0,0) 55%)'}}
					/>
				)}
			</AbsoluteFill>
		);
	}
	return (
		<AbsoluteFill>
			{base}
			{polvo && <Polvo ancho={width} alto={height} />}
		</AbsoluteFill>
	);
};

/** Partículas de polvo que flotan con la luz. */
export const Polvo: React.FC<{ancho: number; alto: number; n?: number}> = ({ancho, alto, n = 45}) => {
	const f = useCurrentFrame();
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			{new Array(n).fill(0).map((_, i) => {
				const vx = (random(`vx${i}`) - 0.5) * 0.8;
				const vy = -0.15 - random(`vy${i}`) * 0.35;
				const x = (random(`x${i}`) * ancho + f * vx + ancho) % ancho;
				const y = (random(`y${i}`) * alto + f * vy + alto * 10) % alto;
				const s = 1.5 + random(`s${i}`) * 3.5;
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: x,
							top: y,
							width: s,
							height: s,
							borderRadius: '50%',
							background: '#fff',
							opacity: 0.12 + 0.2 * random(`o${i}`) * (0.6 + 0.4 * Math.sin(f * 0.05 + i)),
							filter: s > 3.5 ? 'blur(1.5px)' : undefined,
						}}
					/>
				);
			})}
		</AbsoluteFill>
	);
};

export const Vineta: React.FC<{fuerza?: number}> = ({fuerza = 0.7}) => (
	<AbsoluteFill
		style={{
			background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 50%, rgba(0,0,0,${fuerza}) 100%)`,
			pointerEvents: 'none',
		}}
	/>
);

/** Grano de película: 4 cuadros de ruido que se alternan. */
export const Grano: React.FC<{ep: Episodio; opacidad?: number}> = ({ep, opacidad = 0.08}) => {
	const f = useCurrentFrame();
	const src = tex(ep, `grano_${Math.floor(f / 2) % 4}.png`);
	if (!src) return null;
	return (
		<AbsoluteFill style={{mixBlendMode: 'overlay', opacity: opacidad, pointerEvents: 'none'}}>
			<Img src={src} style={{width: '100%', height: '100%'}} />
		</AbsoluteFill>
	);
};
