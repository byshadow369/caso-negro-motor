import React from 'react';
import {AbsoluteFill, random, useCurrentFrame} from 'remotion';
import type {TransitionPresentation, TransitionPresentationComponentProps} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {iris} from '@remotion/transitions/iris';
import {pushCut} from '@remotion/transitions/push-cut';
import {slide} from '@remotion/transitions/slide';
import {wipe} from '@remotion/transitions/wipe';
import {C} from './marca';
import {iv} from './comun/util';

type Sin = Record<string, never>;
type Props = TransitionPresentationComponentProps<Sin>;

/** Fundido pasando por negro (tinta). */
const Tinta: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const op = presentationDirection === 'exiting' ? iv(p, [0, 0.5], [1, 0]) : iv(p, [0.5, 1], [0, 1]);
	return <AbsoluteFill style={{opacity: op}}>{children}</AbsoluteFill>;
};

/** Glitch: salto de imagen, colores corridos y barras de interferencia. */
const Glitch: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const f = useCurrentFrame();
	const fuerza = 1 - Math.abs(p - 0.5) * 2;
	const visible = presentationDirection === 'exiting' ? p < 0.5 : p >= 0.5;
	const dx = (random(`gx${f}`) - 0.5) * 90 * fuerza;
	const hue = fuerza * 70 * (random(`gh${f}`) > 0.5 ? 1 : -1);
	return (
		<AbsoluteFill>
			<AbsoluteFill
				style={{
					opacity: visible ? 1 : 0,
					transform: `translateX(${dx}px) scale(${1 + fuerza * 0.03})`,
					filter: `hue-rotate(${hue}deg) saturate(${1 + fuerza * 1.5}) contrast(${1 + fuerza * 0.5})`,
				}}
			>
				{children}
			</AbsoluteFill>
			{presentationDirection === 'entering' &&
				new Array(9).fill(0).map((_, i) => (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: 0,
							right: 0,
							top: `${random(`by${f}-${i}`) * 100}%`,
							height: 4 + random(`bh${f}-${i}`) * 40,
							background: [C.ambar, C.cian, '#ffffff'][i % 3],
							mixBlendMode: 'screen',
							opacity: fuerza * 0.55 * random(`bo${f}-${i}`),
							transform: `translateX(${(random(`bx${f}-${i}`) - 0.5) * 300}px)`,
						}}
					/>
				))}
		</AbsoluteFill>
	);
};

/** Zoom a través: la escena saliente se acerca y se desvanece; la entrante llega desde lejos. */
const Zoom: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const sale = presentationDirection === 'exiting';
	const escala = sale ? iv(p, [0, 1], [1, 1.6]) : iv(p, [0, 1], [0.82, 1]);
	const op = sale ? iv(p, [0, 0.6], [1, 0]) : iv(p, [0.25, 1], [0, 1]);
	const desenfoque = sale ? iv(p, [0, 1], [0, 10]) : iv(p, [0.25, 1], [8, 0]);
	return (
		<AbsoluteFill style={{transform: `scale(${escala})`, opacity: op, filter: `blur(${desenfoque}px)`}}>
			{children}
		</AbsoluteFill>
	);
};

/** Cubo 3D: la escena gira como la cara de un cubo y entra la siguiente. */
const Cubo: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const sale = presentationDirection === 'exiting';
	const ang = sale ? -90 * p : 90 * (1 - p);
	const z = -540 * Math.sin(Math.PI * p);
	return (
		<AbsoluteFill style={{perspective: 1800, overflow: 'hidden', background: '#000'}}>
			<AbsoluteFill
				style={{
					transformOrigin: sale ? '100% 50%' : '0% 50%',
					transform: `translateZ(${z}px) rotateY(${ang}deg)`,
					filter: `brightness(${1 - 0.6 * Math.abs(ang) / 90})`,
					backfaceVisibility: 'hidden',
				}}
			>
				{children}
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

/** Látigo: paneo rapidísimo con desenfoque de movimiento. */
const Latigo: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const sale = presentationDirection === 'exiting';
	const curva = (x: number) => x * x * (3 - 2 * x);
	const x = sale ? -curva(p) * 2200 : (1 - curva(p)) * 2200;
	const borroso = Math.sin(Math.PI * p) * 28;
	return (
		<AbsoluteFill style={{transform: `translateX(${x}px) skewX(${(sale ? -1 : 1) * borroso * 0.3}deg)`, filter: `blur(${borroso}px)`}}>
			{children}
		</AbsoluteFill>
	);
};

/** Destello con zoom: la escena salta hacia la cámara en un fogonazo blanco. */
const Destello: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const sale = presentationDirection === 'exiting';
	if (sale) {
		return <AbsoluteFill style={{transform: `scale(${1 + p * p * 0.5})`}}>{children}</AbsoluteFill>;
	}
	const blanco = p < 0.5 ? iv(p, [0.15, 0.5], [0, 1]) : iv(p, [0.5, 1], [1, 0]);
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{transform: `scale(${1.25 - 0.25 * iv(p, [0.5, 1], [0, 1])})`, opacity: p >= 0.5 ? 1 : 0}}>{children}</AbsoluteFill>
			<AbsoluteFill style={{background: '#fff8e8', opacity: blanco}} />
		</AbsoluteFill>
	);
};

const propia = (component: React.FC<Props>): TransitionPresentation<Sin> => ({component, props: {}});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const presentacion = (nombre: string, ancho: number, alto: number): TransitionPresentation<any> => {
	switch (nombre) {
		case 'barrido':
			return wipe({direction: 'from-left'});
		case 'destello':
			return propia(Destello);
		case 'corteblanco':
			return pushCut({flashColor: '#ffffff', flashOpacity: 0.85});
		case 'cubo':
			return propia(Cubo);
		case 'latigo':
			return propia(Latigo);
		case 'tinta':
			return propia(Tinta);
		case 'glitch':
			return propia(Glitch);
		case 'zoom':
			return propia(Zoom);
		case 'iris':
			return iris({width: ancho, height: alto});
		case 'empuje':
			return slide({direction: 'from-right'});
		default:
			return fade();
	}
};
