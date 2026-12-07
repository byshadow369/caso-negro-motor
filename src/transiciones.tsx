import React, {useId} from 'react';
import {AbsoluteFill, Easing, interpolate} from 'remotion';
import type {TransitionPresentation, TransitionPresentationComponentProps} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {CL} from './comun/util';

/*
 * Transiciones copiadas de Detrás del Enigma (medidas cuadro a cuadro en 6 videos, ver
 * analisis_detrasdelenigma/4_TRANSICIONES_Y_SONIDO.md):
 * - 57-93 % de los cambios son CORTES secos (sin transición), casi siempre con un golpe de sonido.
 * - Las transiciones con movimiento duran 4-6 cuadros (mediana 5) y llevan desenfoque de movimiento
 *   en la dirección del movimiento; luego la imagen nueva FRENA despacio (curva de salida larga).
 * - Nada de cubos, iris, glitch de colores ni destellos blancos: el «destello» de ellos es una luz
 *   cálida de película o un zoom radial con aberración cromática.
 */

type Sin = Record<string, never>;
type Props = TransitionPresentationComponentProps<Sin>;

/** Curva de frenado largo (entra rápido, se asienta suave). */
const frena = Easing.bezier(0.16, 1, 0.3, 1);
/** Curva de aceleración para lo que sale. */
const acelera = Easing.bezier(0.7, 0, 0.84, 0);

/** Filtro SVG de desenfoque direccional (CSS blur no tiene dirección). */
const Desenfoque: React.FC<{id: string; x: number; y: number}> = ({id, x, y}) => (
	<svg width={0} height={0} style={{position: 'absolute'}}>
		<filter id={id} x="-20%" y="-20%" width="140%" height="140%">
			<feGaussianBlur stdDeviation={`${x.toFixed(2)} ${y.toFixed(2)}`} />
		</filter>
	</svg>
);

const useIdLimpio = () => useId().replace(/[^a-zA-Z0-9]/g, '');

/** EMPUJE: lo que sale sube y se va con desenfoque vertical; lo nuevo llega desde abajo y frena.
 *  (Detrás del Enigma, YouAreAnIdiot 0:03.8) */
const Empuje: React.FC<Props & {dir: 'arriba' | 'izquierda'}> = ({children, presentationDirection, presentationProgress: p, dir}) => {
	const id = useIdLimpio();
	const sale = presentationDirection === 'exiting';
	const vertical = dir === 'arriba';
	const H = vertical ? 1080 : 1920;
	let d: number;
	let vel: number;
	if (sale) {
		const k = interpolate(p, [0, 0.55], [0, 1], {...CL, easing: acelera});
		d = -k * H * 0.75;
		vel = interpolate(p, [0, 0.3, 0.55], [0, 1, 0.6], CL);
	} else {
		const k = interpolate(p, [0.2, 1], [0, 1], {...CL, easing: frena});
		d = (1 - k) * H * 0.85;
		vel = interpolate(p, [0.2, 0.35, 0.8], [1, 0.8, 0], CL);
	}
	const borr = vel * 38;
	const op = sale ? interpolate(p, [0.3, 0.6], [1, 0], CL) : interpolate(p, [0.18, 0.32], [0, 1], CL);
	return (
		<AbsoluteFill
			style={{
				transform: vertical ? `translateY(${d}px) scale(${1 - vel * 0.04})` : `translateX(${d}px) scale(${1 - vel * 0.04})`,
				filter: borr > 0.3 ? `url(#${id})` : undefined,
				opacity: op,
			}}
		>
			<Desenfoque id={id} x={vertical ? 0 : borr} y={vertical ? borr : 0} />
			{children}
		</AbsoluteFill>
	);
};

/** DESLIZA: la imagen nueva entra de lado, inclinada, y se monta ENCIMA de la anterior
 *  (la anterior se queda quieta y se oscurece). (YouAreAnIdiot 0:08.4, Cicada 0:33.5) */
const Desliza: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const id = useIdLimpio();
	if (presentationDirection === 'exiting') {
		return <AbsoluteFill style={{filter: `brightness(${interpolate(p, [0.3, 1], [1, 0.55], CL)})`}}>{children}</AbsoluteFill>;
	}
	const k = interpolate(p, [0, 1], [0, 1], {...CL, easing: frena});
	const vel = interpolate(p, [0, 0.15, 0.7], [1, 1, 0], CL);
	return (
		<AbsoluteFill style={{perspective: 1800}}>
			<AbsoluteFill
				style={{
					transform: `translateX(${(1 - k) * 1500}px) rotateY(${(1 - k) * -28}deg) rotateZ(${(1 - k) * 4}deg)`,
					filter: vel > 0.02 ? `url(#${id})` : undefined,
					opacity: interpolate(p, [0, 0.12], [0, 1], CL),
				}}
			>
				<Desenfoque id={id} x={vel * 40} y={0} />
				{children}
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

/** GOLPE: la imagen nueva aparece grande y desenfocada y se asienta en 5 cuadros (golpe de zoom).
 *  (YouAreAnIdiot 0:37.7, pantalla azul) */
const Golpe: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	if (presentationDirection === 'exiting') {
		return <AbsoluteFill style={{opacity: p < 0.15 ? 1 : 0}}>{children}</AbsoluteFill>;
	}
	const k = interpolate(p, [0.15, 1], [0, 1], {...CL, easing: frena});
	return (
		<AbsoluteFill
			style={{
				opacity: p >= 0.15 ? 1 : 0,
				transform: `scale(${1.32 - 0.32 * k})`,
				filter: `blur(${(1 - k) * 14}px) brightness(${1 + (1 - k) * 0.35})`,
			}}
		>
			{children}
		</AbsoluteFill>
	);
};

/** DISUELVE: la tarjeta se apaga en el gris del estudio y aparece la siguiente (Voynich, Cicada). */
const Disuelve: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const sale = presentationDirection === 'exiting';
	const op = sale ? interpolate(p, [0, 0.6], [1, 0], {...CL, easing: Easing.inOut(Easing.quad)}) : interpolate(p, [0.45, 1], [0, 1], {...CL, easing: Easing.inOut(Easing.quad)});
	const esc = sale ? 1 - p * 0.03 : 1.03 - 0.03 * p;
	return <AbsoluteFill style={{opacity: op, transform: `scale(${esc})`}}>{children}</AbsoluteFill>;
};

/** ZOOM RADIAL: se mete en la imagen con desenfoque y colores corridos y sale a la siguiente
 *  ya acercada, que se asienta. (Jonathan James 0:40) */
const ZoomRadial: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const sale = presentationDirection === 'exiting';
	const fuerza = sale ? interpolate(p, [0, 0.5], [0, 1], {...CL, easing: acelera}) : interpolate(p, [0.5, 1], [1, 0], {...CL, easing: frena});
	const esc = sale ? 1 + fuerza * 0.9 : 1 + fuerza * 0.5;
	const ab = fuerza * 14;
	const visible = sale ? p < 0.5 : p >= 0.5;
	return (
		<AbsoluteFill style={{opacity: visible ? 1 : 0}}>
			{/* tres copias desplazadas = aberración cromática */}
			{[
				['#ff0000', -ab],
				['#00ffff', ab],
			].map(([color, dx]) => (
				<AbsoluteFill
					key={color as string}
					style={{
						transform: `scale(${esc}) translateX(${dx}px)`,
						filter: `blur(${fuerza * 10}px)`,
						opacity: fuerza * 0.5,
						mixBlendMode: 'screen',
					}}
				>
					{children}
					<AbsoluteFill style={{background: color as string, mixBlendMode: 'multiply'}} />
				</AbsoluteFill>
			))}
			<AbsoluteFill style={{transform: `scale(${esc})`, filter: `blur(${fuerza * 12}px)`, opacity: 1 - fuerza * 0.35}}>{children}</AbsoluteFill>
		</AbsoluteFill>
	);
};

/** LUZ: velo de luz cálida de película que tapa y destapa (Mona Lisa 0:19). Reemplaza al destello blanco. */
const Luz: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const sale = presentationDirection === 'exiting';
	if (sale) {
		return <AbsoluteFill style={{opacity: p < 0.5 ? 1 : 0, filter: `brightness(${1 + p * 0.8})`}}>{children}</AbsoluteFill>;
	}
	const velo = p < 0.5 ? interpolate(p, [0.05, 0.5], [0, 0.92], CL) : interpolate(p, [0.5, 1], [0.92, 0], {...CL, easing: Easing.out(Easing.quad)});
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{opacity: p >= 0.5 ? 1 : 0, transform: `scale(${1.06 - 0.06 * interpolate(p, [0.5, 1], [0, 1], CL)})`}}>{children}</AbsoluteFill>
			<AbsoluteFill
				style={{
					opacity: velo,
					background:
						'radial-gradient(ellipse 70% 90% at 70% 40%, rgba(255,236,200,1) 0%, rgba(255,176,80,0.95) 35%, rgba(220,110,30,0.75) 65%, rgba(120,40,10,0.4) 100%)',
					mixBlendMode: 'screen',
				}}
			/>
		</AbsoluteFill>
	);
};

// Componentes estables (definidos una vez): si se crearan en cada cuadro, React volvería a montar
// la escena entera en cada cuadro (y los lienzos 3D se reiniciarían).
const EmpujeArriba: React.FC<Props> = (props) => <Empuje {...props} dir="arriba" />;
const EmpujeLado: React.FC<Props> = (props) => <Empuje {...props} dir="izquierda" />;
const TABLA: Record<string, React.FC<Props>> = {
	empuje: EmpujeArriba,
	empujelado: EmpujeLado,
	desliza: Desliza,
	golpe: Golpe,
	disuelve: Disuelve,
	zoomradial: ZoomRadial,
	luz: Luz,
};
const PRESENTACIONES: Record<string, TransitionPresentation<Sin>> = Object.fromEntries(
	Object.entries(TABLA).map(([k, component]) => [k, {component, props: {}}]),
);
const FUNDIDO = fade();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const presentacion = (nombre: string, _ancho: number, _alto: number): TransitionPresentation<any> =>
	PRESENTACIONES[nombre] ?? FUNDIDO;
