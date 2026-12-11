import React, {useId} from 'react';
import {AbsoluteFill, Easing, Img, interpolate, random} from 'remotion';
import type {TransitionPresentation, TransitionPresentationComponentProps} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {CL} from './comun/util';

/*
 * Transiciones copiadas de Detrás del Enigma (medidas cuadro a cuadro en 6 videos, ver
 * analisis_detrasdelenigma/4_TRANSICIONES_Y_SONIDO.md):
 * - 57-93 % de los cambios son CORTES secos (sin transición), casi siempre con un golpe de sonido.
 * - Las transiciones con movimiento duran 4-6 cuadros (mediana 5) y llevan desenfoque de movimiento
 *   en la dirección del movimiento; luego la imagen nueva FRENA despacio (curva de salida larga).
 * - Desde el 9-dic-2026 el dueño pidió TODO el catálogo de la referencia, también destello, iris,
 *   cubo y glitch (antes prohibidos). Cuándo usar cada una: ESTILO.md §11.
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
		<filter id={id} x="-60%" y="-60%" width="220%" height="220%">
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

/** LUZ = QUEMADO DE PELÍCULA CÁLIDO (14 cuadros; re-análisis cuadro a cuadro de Kryptos 8,3 s · 21,2 s y
 *  Jonathan James 11,6 s · 32,7 s). No es un velo quieto: unas BANDAS VERTICALES ámbar y crema entran por la
 *  izquierda con el canto oscuro de la película, todo queda ámbar 2-3 cuadros, cambia la imagen y queda un
 *  RESTO DE LUZ en el borde derecho que se apaga. La imagen nueva llega un poco quemada y se asienta. */
const bandas = (o: number, a: number) =>
	`linear-gradient(90deg, rgba(0,0,0,0) ${o - 44}%, rgba(70,18,0,${0.55 * a}) ${o - 36}%, rgba(255,140,30,${0.9 * a}) ${o - 26}%, rgba(255,236,190,${a}) ${o - 15}%, rgba(255,186,80,${0.95 * a}) ${o - 7}%, rgba(120,40,0,${0.35 * a}) ${o - 2}%, rgba(255,214,140,${0.85 * a}) ${o + 6}%, rgba(255,120,20,${0.5 * a}) ${o + 14}%, rgba(0,0,0,0) ${o + 26}%)`;
const Luz: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const sale = presentationDirection === 'exiting';
	if (sale) {
		return <AbsoluteFill style={{opacity: p < 0.5 ? 1 : 0, filter: `brightness(${1 + interpolate(p, [0, 0.5], [0, 0.9], CL)}) sepia(${interpolate(p, [0.1, 0.5], [0, 0.5], CL)})`}}>{children}</AbsoluteFill>;
	}
	const o = interpolate(p, [0, 0.5, 1], [-10, 62, 128], CL);
	const banda = interpolate(p, [0, 0.12, 0.85, 1], [0, 1, 0.7, 0], CL);
	const lavado = interpolate(p, [0, 0.3, 0.42, 0.58, 0.72, 1], [0, 0.3, 0.92, 0.92, 0.25, 0], CL);
	const quema = interpolate(p, [0.5, 1], [1, 0], {...CL, easing: Easing.out(Easing.quad)});
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{opacity: p >= 0.5 ? 1 : 0, filter: quema > 0.01 ? `brightness(${1 + quema * 0.7}) sepia(${quema * 0.35})` : undefined, transform: `scale(${1.04 - 0.04 * (1 - quema)})`}}>
				{children}
			</AbsoluteFill>
			<AbsoluteFill style={{background: 'linear-gradient(90deg, #e08a26 0%, #ffcf78 35%, #fff0cf 62%, #ffbe58 100%)', opacity: lavado, mixBlendMode: 'screen'}} />
			<AbsoluteFill style={{background: bandas(o, 1), opacity: banda, mixBlendMode: 'screen'}} />
		</AbsoluteFill>
	);
};

/** QUEMADO FRÍO (8 cuadros; Silk Road 1,47 s): sobre negro entra una banda crema con BORDES ROJO Y CIAN,
 *  1-2 cuadros todo crema, la banda se corre y la escena nueva aparece dentro de un óvalo con viñeta. */
const Quemado: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	if (presentationDirection === 'exiting') {
		return <AbsoluteFill style={{opacity: p < 0.55 ? 1 : 0, filter: `brightness(${1 - interpolate(p, [0.4, 0.55], [0, 0.6], CL)})`}}>{children}</AbsoluteFill>;
	}
	const [b0, b1] = p < 0.3 ? [interpolate(p, [0, 0.3], [-30, 8], CL), interpolate(p, [0, 0.3], [-5, 46], CL)] : [interpolate(p, [0.45, 0.75], [10, 32], CL), interpolate(p, [0.45, 0.75], [44, 58], CL)];
	const llena = p >= 0.3 && p < 0.45;
	const bandaOp = p < 0.75 ? 1 : interpolate(p, [0.75, 0.85], [1, 0], CL);
	const ovalo = interpolate(p, [0.7, 1], [0, 1], {...CL, easing: Easing.out(Easing.quad)});
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{opacity: p >= 0.55 ? 1 : 0, filter: `brightness(${interpolate(p, [0.55, 1], [1.5, 1], CL)})`}}>
				{children}
				<AbsoluteFill style={{background: `radial-gradient(ellipse ${45 + ovalo * 60}% ${40 + ovalo * 60}% at 50% 62%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.96) 100%)`, opacity: 1 - interpolate(p, [0.9, 1], [0, 1], CL) * 0.6}} />
			</AbsoluteFill>
			{llena ? (
				<AbsoluteFill style={{background: 'linear-gradient(90deg, #efe9de, #f8f4ec 40%, #e6ddd0)'}} />
			) : (
				<AbsoluteFill
					style={{
						opacity: bandaOp,
						background: `linear-gradient(90deg, rgba(0,0,0,0) ${b0 - 4}%, rgba(255,60,40,0.85) ${b0}%, rgba(246,226,206,1) ${b0 + 2}%, rgba(250,240,228,1) ${b1 - 3}%, rgba(60,210,255,0.85) ${b1}%, rgba(0,0,0,0) ${b1 + 3}%)`,
					}}
				/>
			)}
		</AbsoluteFill>
	);
};

/** GIRA (12 cuadros; Kryptos 9,3 s, después de la luz): la imagen nueva llega grande (×1,6), girada 40° y
 *  desenfocada, y frena derecha. La anterior se quema y se va en los primeros cuadros. */
const Gira: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	if (presentationDirection === 'exiting') {
		return <AbsoluteFill style={{opacity: interpolate(p, [0, 0.3], [1, 0], CL), filter: `blur(${p * 20}px) brightness(${1 + p * 1.5})`}}>{children}</AbsoluteFill>;
	}
	const k = interpolate(p, [0.12, 1], [0, 1], {...CL, easing: frena});
	return (
		<AbsoluteFill style={{opacity: interpolate(p, [0.12, 0.25], [0, 1], CL), transform: `scale(${1.6 - 0.6 * k}) rotate(${40 * (1 - k)}deg)`, filter: k < 0.99 ? `blur(${(1 - k) * 16}px)` : undefined}}>
			{children}
		</AbsoluteFill>
	);
};

/** TAPA (18 cuadros; Kryptos 12,8 s y Satoshi 4,4 s · 7,8 s): la nueva SUBE desde abajo, grande y con
 *  desenfoque vertical, y frena en el centro; la anterior se queda atrás, se achica y se oscurece. */
const Tapa: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const id = useIdLimpio();
	if (presentationDirection === 'exiting') {
		const k = interpolate(p, [0, 1], [0, 1], {...CL, easing: frena});
		return <AbsoluteFill style={{transform: `scale(${1 - k * 0.1}) translateY(${-k * 40}px)`, filter: `blur(${k * 8}px) brightness(${1 - k * 0.5})`}}>{children}</AbsoluteFill>;
	}
	const k = interpolate(p, [0, 1], [0, 1], {...CL, easing: frena});
	const vel = interpolate(p, [0, 0.2, 0.7], [1, 0.9, 0], CL);
	return (
		<AbsoluteFill style={{perspective: 1600}}>
			<AbsoluteFill style={{transform: `translateY(${(1 - k) * 1080}px) rotateX(${(1 - k) * 22}deg) scale(${1.18 - 0.18 * k})`, filter: vel > 0.02 ? `url(#${id})` : undefined, opacity: interpolate(p, [0, 0.08], [0, 1], CL)}}>
				<Desenfoque id={id} x={0} y={vel * 30} />
				{children}
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

/** CRUZA (16 cuadros; Habitación 1046, 21,2-22 s): la cámara atraviesa la escena. La vieja crece
 *  (×2,4) y se va a la derecha con un borde de colores (rojo/cian); por la izquierda aparece la nueva,
 *  oscura, que se asienta desde un poco más grande. */
const Cruza: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	// la vieja: crece desde el 30 % y se va a la derecha; su borde izquierdo queda en x = 1994·k
	const k = interpolate(p, [0, 1], [0, 1], {...CL, easing: Easing.in(Easing.quad)});
	if (presentationDirection === 'exiting') {
		return (
			<AbsoluteFill style={{transform: `translateX(${k * 2800}px) scale(${1 + k * 1.4})`, transformOrigin: '30% 50%', filter: k > 0.02 ? `blur(${k * 6}px)` : undefined}}>
				{children}
			</AbsoluteFill>
		);
	}
	// la nueva va encima: solo se ve a la izquierda del borde, con la franja roja y cian del borde
	const borde = 1994 * k;
	const kn = interpolate(p, [0, 1], [0, 1], {...CL, easing: frena});
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{clipPath: `inset(0 ${Math.max(0, 1920 - borde)}px 0 0)`}}>
				<AbsoluteFill style={{transform: `scale(${1.12 - 0.12 * kn})`, filter: `brightness(${0.6 + 0.4 * kn})`}}>{children}</AbsoluteFill>
			</AbsoluteFill>
			{p > 0.02 && p < 0.98 && (
				<>
					<div style={{position: 'absolute', top: 0, bottom: 0, left: borde - 10, width: 10, background: 'rgba(40,220,255,0.55)', filter: 'blur(3px)'}} />
					<div style={{position: 'absolute', top: 0, bottom: 0, left: borde, width: 12, background: 'rgba(255,40,40,0.55)', filter: 'blur(3px)'}} />
				</>
			)}
		</AbsoluteFill>
	);
};

/** PERSIANA (18 cuadros; Kryptos 7,5-8,5 s): la imagen nueva baja desde arriba como una persiana de garaje,
 *  con listones que se ven mientras baja y frena con un golpe seco. */
const Persiana: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	if (presentationDirection === 'exiting') return <AbsoluteFill style={{filter: `brightness(${1 - p * 0.35})`}}>{children}</AbsoluteFill>;
	const k = interpolate(p, [0, 0.85], [0, 1], {...CL, easing: Easing.bezier(0.33, 0, 0.25, 1)});
	const golpe = p > 0.85 ? Math.sin(interpolate(p, [0.85, 1], [0, Math.PI], CL)) * 8 : 0;
	const listones = interpolate(p, [0.6, 1], [1, 0], CL);
	return (
		<AbsoluteFill style={{clipPath: `inset(0 0 ${(1 - k) * 100}% 0)`, transform: `translateY(${golpe}px)`}}>
			{children}
			<AbsoluteFill style={{opacity: listones, background: 'repeating-linear-gradient(180deg, rgba(0,0,0,0.32) 0px, rgba(0,0,0,0) 8px, rgba(255,255,255,0.14) 17px, rgba(0,0,0,0.06) 21px, rgba(0,0,0,0.32) 26px)', mixBlendMode: 'multiply'}} />
			<div style={{position: 'absolute', left: 0, right: 0, top: `calc(${k * 100}% - 16px)`, height: 16, background: 'linear-gradient(180deg, #8a8d91, #3b3e42)', boxShadow: '0 6px 14px rgba(0,0,0,0.6)'}} />
		</AbsoluteFill>
	);
};

/**
 * PANEO (regla del estilo, ver ESTILO.md). Es la transición por defecto entre tarjetas del estudio:
 * - Lo que sale NO se desvanece ni se corta: acelera (curva cuadrática) con desenfoque en su
 *   dirección hasta quedar ENTERO fuera de cuadro (15 de los 36 cuadros).
 * - Lo que entra llega desde fuera de cuadro por el lado contrario a la MISMA velocidad con que
 *   terminó la salida y frena (curva cúbica, 22,5 cuadros). Empieza 1,5 cuadros antes de que
 *   termine la salida: para entonces la anterior ya no se ve, así que NUNCA se tocan.
 * - Se lee como un solo movimiento de cámara, igual en las cuatro direcciones.
 */
export const PANEO_CUADROS = 36;
const SALE_C = 15;
const ENTRA_C = 22.5;
const LEJOS = {v: 1350, h: 2250};
type DirPaneo = 'sube' | 'baja' | 'izquierda' | 'derecha';
const VEC: Record<DirPaneo, [number, number]> = {sube: [0, -1], baja: [0, 1], izquierda: [-1, 0], derecha: [1, 0]};

const Paneo: React.FC<Props & {dir: DirPaneo}> = ({children, presentationDirection, presentationProgress: p, dir}) => {
	const id = useIdLimpio();
	const [vx, vy] = VEC[dir];
	const dist = vx !== 0 ? LEJOS.h : LEJOS.v;
	const fr = p * PANEO_CUADROS;
	let d: number;
	let b: number;
	let visible = true;
	if (presentationDirection === 'exiting') {
		const u = Math.min(1, fr / SALE_C);
		d = Easing.in(Easing.quad)(u) * dist;
		b = 30 * u;
		visible = u < 1;
	} else {
		const u = Math.max(0, Math.min(1, (fr - (PANEO_CUADROS - ENTRA_C)) / ENTRA_C));
		d = -(1 - Easing.out(Easing.cubic)(u)) * dist;
		b = 30 * (1 - u) ** 2;
		visible = fr >= PANEO_CUADROS - ENTRA_C;
	}
	const bx = Math.abs(vx) * b + Math.abs(vy) * b * 0.1;
	const by = Math.abs(vy) * b + Math.abs(vx) * b * 0.1;
	return (
		<AbsoluteFill
			style={{
				opacity: visible ? 1 : 0,
				transform: `translate(${vx * d}px, ${vy * d}px)`,
				filter: b > 0.3 ? `url(#${id})` : undefined,
			}}
		>
			<Desenfoque id={id} x={bx} y={by} />
			{children}
		</AbsoluteFill>
	);
};

/* =====================================================================================================
 * CATÁLOGO COMPLETO (misión 20, analisis_detrasdelenigma/6_MISION20.md §3.1). Duraciones a 30 fps en
 * pipeline/comun.py (TRANSICIONES). Todas dibujan cada imagen UNA sola vez (nada de copias de la
 * escena: los bloques 3D no se duplican).
 * ===================================================================================================== */

/** DESENFOQUE (11 cuadros, la «suave» del canal): la saliente se desenfoca empujando hacia adentro y
 *  la entrante llega desenfocada y se enfoca mientras frena. */
const DesenfoqueT: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	if (presentationDirection === 'exiting') {
		const k = interpolate(p, [0, 0.6], [0, 1], {...CL, easing: acelera});
		return <AbsoluteFill style={{transform: `scale(${1 + k * 0.12})`, filter: `blur(${k * 24}px)`}}>{children}</AbsoluteFill>;
	}
	const k = interpolate(p, [0.3, 1], [0, 1], {...CL, easing: frena});
	return (
		<AbsoluteFill style={{opacity: interpolate(p, [0.3, 0.6], [0, 1], CL), transform: `scale(${1.1 - 0.1 * k})`, filter: k < 1 ? `blur(${(1 - k) * 24}px)` : undefined}}>
			{children}
		</AbsoluteFill>
	);
};

/** ADENTRO (8 cuadros, empuje hacia adentro): la cámara entra en la imagen acelerando y corta en el
 *  punto más cercano; la nueva aparece apenas acercada y se asienta. */
const Adentro: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	if (presentationDirection === 'exiting') {
		const k = interpolate(p, [0, 0.55], [0, 1], {...CL, easing: acelera});
		return <AbsoluteFill style={{opacity: p < 0.55 ? 1 : 0, transform: `scale(${1 + k * 0.55})`, filter: `blur(${k * 10}px)`}}>{children}</AbsoluteFill>;
	}
	const k = interpolate(p, [0.55, 1], [0, 1], {...CL, easing: frena});
	return <AbsoluteFill style={{opacity: p >= 0.55 ? 1 : 0, transform: `scale(${1.14 - 0.14 * k})`, filter: k < 1 ? `blur(${(1 - k) * 6}px)` : undefined}}>{children}</AbsoluteFill>;
};

/** NEGRO (8 cuadros, «por negro»): baja a negro y sube la siguiente. Va antes de fechas y de frases
 *  sobre negro. La entrante (que se dibuja encima) pone el negro. */
const Negro: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	if (presentationDirection === 'exiting') return <AbsoluteFill>{children}</AbsoluteFill>;
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{background: '#000', opacity: interpolate(p, [0, 0.5], [0, 1], {...CL, easing: Easing.in(Easing.quad)})}} />
			<AbsoluteFill style={{opacity: interpolate(p, [0.5, 1], [0, 1], {...CL, easing: Easing.out(Easing.quad)})}}>{children}</AbsoluteFill>
		</AbsoluteFill>
	);
};

/** VOLTEO EN Y (8 cuadros): la tarjeta gira de canto con desenfoque horizontal y del otro lado está
 *  la siguiente. (YouAreAnIdiot 0:42.1) */
const Volteo: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const id = useIdLimpio();
	const sale = presentationDirection === 'exiting';
	const k = sale ? interpolate(p, [0, 0.5], [0, 1], {...CL, easing: acelera}) : interpolate(p, [0.5, 1], [1, 0], {...CL, easing: frena});
	const visible = sale ? p < 0.5 : p >= 0.5;
	return (
		<AbsoluteFill style={{perspective: 2200, opacity: visible ? 1 : 0}}>
			<AbsoluteFill style={{transform: `rotateY(${(sale ? 1 : -1) * k * 90}deg) scale(${1 - k * 0.12})`, filter: k > 0.02 ? `url(#${id}) brightness(${1 - k * 0.45})` : undefined}}>
				<Desenfoque id={id} x={k * 30} y={0} />
				{children}
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

/** HUMO (20 cuadros, transición «de material»): un humo gris oscuro entra de costado, tapa la escena
 *  unos pocos cuadros y al disiparse deja la nueva. Bordes muy suaves (ruido fractal grande y
 *  desenfocado), nunca una pantalla blanca. */
const Humo: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const id = useIdLimpio();
	if (presentationDirection === 'exiting') {
		return <AbsoluteFill style={{opacity: p < 0.5 ? 1 : 0, filter: `blur(${interpolate(p, [0, 0.5], [0, 6], CL)}px)`}}>{children}</AbsoluteFill>;
	}
	// umbral: alto = sin humo, bajo = todo tapado (solo alrededor de la mitad)
	const t = p < 0.5 ? interpolate(p, [0, 0.5], [1.6, -0.2], {...CL, easing: Easing.inOut(Easing.sin)}) : interpolate(p, [0.5, 1], [-0.2, 1.6], {...CL, easing: Easing.inOut(Easing.sin)});
	const s = 2.4; // pendiente baja = bordes de humo difusos
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{opacity: p >= 0.5 ? 1 : 0, filter: p < 0.8 ? `blur(${interpolate(p, [0.5, 0.8], [6, 0], CL)}px)` : undefined}}>{children}</AbsoluteFill>
			<svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
				<filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
					<feTurbulence type="fractalNoise" baseFrequency="0.0022 0.0034" numOctaves={5} seed={7} />
					<feColorMatrix type="matrix" values={`0 0 0 0 0.30  0 0 0 0 0.31  0 0 0 0 0.33  ${s} 0 0 0 ${-s * t * 0.62}`} />
					<feGaussianBlur stdDeviation={18} />
				</filter>
				<rect x={-700 + p * 620} y={-160 - p * 90} width={3300} height={1500} filter={`url(#${id})`} />
			</svg>
		</AbsoluteFill>
	);
};

/** Contorno de una mancha (polar, con armónicos al azar) para la tinta. */
const mancha = (cx: number, cy: number, r: number, sem: number) => {
	const n = 72;
	const arm = [2, 3, 5, 7, 11].map((h, j) => [h, (random(`m${sem}a${j}`) - 0.5) * 0.38 / (j + 1) ** 0.4, random(`m${sem}f${j}`) * 6.28]);
	let d = '';
	for (let i = 0; i <= n; i++) {
		const a = (i / n) * Math.PI * 2;
		let k = 1;
		for (const [h, amp, fase] of arm) k += amp * Math.sin(h * a + fase);
		const x = cx + Math.cos(a) * r * k;
		const y = cy + Math.sin(a) * r * k;
		d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
	}
	return `${d}Z`;
};

/** TINTA (18 cuadros): una mancha de tinta crece desde un punto y deja ver la imagen siguiente, con
 *  gotas alrededor y un borde oscuro de tinta. (Mustafa Al Bassam) */
const Tinta: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	if (presentationDirection === 'exiting') return <AbsoluteFill>{children}</AbsoluteFill>;
	const k = interpolate(p, [0, 1], [0, 1], {...CL, easing: Easing.bezier(0.55, 0, 0.35, 1)});
	const r = k * 1250;
	const gotas = [0, 1, 2, 3, 4, 5].map((j) => {
		const a = random(`g${j}`) * 6.28;
		const dist = 300 + random(`gd${j}`) * 420;
		const rg = Math.max(0, interpolate(k, [0.05 + j * 0.04, 0.5 + j * 0.05], [0, 60 + random(`gr${j}`) * 110], CL));
		return rg > 1 ? mancha(1000 + Math.cos(a) * dist, 520 + Math.sin(a) * dist, rg, 20 + j) : '';
	});
	const forma = (extra: number) => `path('${[mancha(1000, 520, r + extra, 1), ...gotas].filter(Boolean).join(' ')}')`;
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{background: '#0b0a09', clipPath: forma(26)}} />
			<AbsoluteFill style={{clipPath: forma(0)}}>{children}</AbsoluteFill>
		</AbsoluteFill>
	);
};

/** TÚNEL ROJO (16 cuadros): la cámara se mete en la imagen y atraviesa anillos rojos que pasan; del
 *  otro lado está la escena nueva. (Red Triangle) */
const Tunel: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	if (presentationDirection === 'exiting') {
		const k = interpolate(p, [0, 0.5], [0, 1], {...CL, easing: acelera});
		return <AbsoluteFill style={{opacity: p < 0.5 ? 1 : 0, transform: `scale(${1 + k * 1.6})`, filter: `blur(${k * 8}px) saturate(${1 - k * 0.6})`}}>{children}</AbsoluteFill>;
	}
	const k = interpolate(p, [0.5, 1], [0, 1], {...CL, easing: frena});
	const velo = Math.sin(Math.PI * Math.min(1, p * 1.05));
	const desfase = (p * 900) % 140;
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{opacity: p >= 0.5 ? 1 : 0, transform: `scale(${0.7 + 0.3 * k})`, filter: k < 1 ? `blur(${(1 - k) * 8}px)` : undefined}}>{children}</AbsoluteFill>
			<AbsoluteFill
				style={{
					opacity: velo * 0.95,
					background: `radial-gradient(circle at 50% 50%, rgba(0,0,0,0.95) 0px, rgba(0,0,0,0) ${120 + p * 500}px), repeating-radial-gradient(circle at 50% 50%, rgba(255,20,20,0) ${desfase}px, rgba(255,25,25,0.85) ${desfase + 10}px, rgba(120,0,0,0.25) ${desfase + 30}px, rgba(255,20,20,0) ${desfase + 70}px, rgba(255,20,20,0) ${desfase + 140}px)`,
					mixBlendMode: 'screen',
				}}
			/>
		</AbsoluteFill>
	);
};

/** BARRIDO (12 cuadros, cortina): un borde suave cruza la pantalla y deja la imagen nueva, con
 *  desenfoque de movimiento en ambas. */
const Barrido: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const id = useIdLimpio();
	const k = interpolate(p, [0, 1], [0, 1], {...CL, easing: Easing.bezier(0.65, 0, 0.35, 1)});
	const vel = Math.sin(Math.PI * k);
	if (presentationDirection === 'exiting') {
		return (
			<AbsoluteFill style={{transform: `translateX(${-k * 160}px)`, filter: vel > 0.05 ? `url(#${id})` : undefined}}>
				<Desenfoque id={id} x={vel * 16} y={0} />
				{children}
			</AbsoluteFill>
		);
	}
	const borde = -20 + k * 140; // % de la pantalla
	const mascara = `linear-gradient(to left, #000 ${Math.max(0, borde - 18)}%, transparent ${borde}%)`;
	return (
		<AbsoluteFill style={{WebkitMaskImage: mascara, maskImage: mascara, transform: `translateX(${(1 - k) * 160}px)`, filter: vel > 0.05 ? `url(#${id})` : undefined}}>
			<Desenfoque id={id} x={vel * 16} y={0} />
			{children}
		</AbsoluteFill>
	);
};

/** LÁTIGO (10 cuadros, whip pan): un paneo muy rápido con un desenfoque fuerte que une las dos. */
const Latigo: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const id = useIdLimpio();
	const sale = presentationDirection === 'exiting';
	const k = sale ? interpolate(p, [0, 0.5], [0, 1], {...CL, easing: Easing.in(Easing.cubic)}) : interpolate(p, [0.5, 1], [1, 0], {...CL, easing: Easing.out(Easing.cubic)});
	return (
		<AbsoluteFill style={{opacity: sale ? (p < 0.5 ? 1 : 0) : p >= 0.5 ? 1 : 0, transform: `translateX(${(sale ? -1 : 1) * k * 1500}px)`, filter: k > 0.02 ? `url(#${id})` : undefined}}>
			<Desenfoque id={id} x={k * 90} y={k * 3} />
			{children}
		</AbsoluteFill>
	);
};

/** DESTELLO (6 cuadros): la imagen se sobreexpone hasta el blanco en 3 cuadros y la nueva entra
 *  quemada y se asienta. (Cicada: 1 cuadro sobreexpuesto) */
const Destello: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	if (presentationDirection === 'exiting') {
		const k = interpolate(p, [0, 0.5], [0, 1], {...CL, easing: Easing.in(Easing.quad)});
		return <AbsoluteFill style={{opacity: p < 0.5 ? 1 : 0, filter: `brightness(${1 + k * 5}) contrast(${1 - k * 0.4})`}}>{children}</AbsoluteFill>;
	}
	const k = interpolate(p, [0.5, 1], [1, 0], {...CL, easing: Easing.out(Easing.quad)});
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{opacity: p >= 0.5 ? 1 : 0, filter: `brightness(${1 + k * 4}) contrast(${1 - k * 0.3})`, transform: `scale(${1 + k * 0.03})`}}>{children}</AbsoluteFill>
			<AbsoluteFill style={{background: '#fff', opacity: Math.max(0, 1 - Math.abs(p - 0.5) * 4)}} />
		</AbsoluteFill>
	);
};

/** IRIS (14 cuadros): un círculo se abre desde el centro y muestra la imagen nueva. (4chan) */
const Iris: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	if (presentationDirection === 'exiting') return <AbsoluteFill style={{filter: `brightness(${1 - p * 0.4})`}}>{children}</AbsoluteFill>;
	const r = interpolate(p, [0, 1], [0, 1110], {...CL, easing: Easing.bezier(0.6, 0, 0.3, 1)});
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{clipPath: `circle(${r + 6}px at 50% 50%)`, background: 'rgba(255,255,255,0.85)'}} />
			<AbsoluteFill style={{clipPath: `circle(${r}px at 50% 50%)`, transform: `scale(${1.08 - 0.08 * p})`}}>{children}</AbsoluteFill>
		</AbsoluteFill>
	);
};

/** LENTE (14 cuadros; Pirate Bay 8,5 s y Marcus Hutchins 26,3 s): un círculo chico de borde suave aparece a
 *  un costado con la escena nueva adentro (un poco acercada, como una lupa), viaja al centro mientras crece
 *  y llena la pantalla. Distinto del iris, que se abre quieto desde el centro. */
const Lente: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	if (presentationDirection === 'exiting') return <AbsoluteFill style={{filter: `brightness(${1 - p * 0.25})`}}>{children}</AbsoluteFill>;
	const k = interpolate(p, [0, 1], [0, 1], {...CL, easing: Easing.bezier(0.55, 0.05, 0.3, 1)});
	const cx = interpolate(k, [0, 1], [63, 50]);
	const cy = interpolate(k, [0, 1], [44, 50]);
	const r = interpolate(k, [0, 1], [46, 1250]);
	const borde = 10 + k * 40;
	const mascara = `radial-gradient(circle ${r}px at ${cx}% ${cy}%, #000 ${Math.max(0, r - borde)}px, transparent ${r}px)`;
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{background: `radial-gradient(circle ${r + 14}px at ${cx}% ${cy}%, rgba(0,0,0,0) ${r - 6}px, rgba(0,0,0,${0.45 * (1 - k)}) ${r + 4}px, rgba(0,0,0,0) ${r + 14}px)`}} />
			<AbsoluteFill style={{WebkitMaskImage: mascara, maskImage: mascara}}>
				<AbsoluteFill style={{transformOrigin: `${cx}% ${cy}%`, transform: `scale(${1.3 - 0.3 * k})`}}>{children}</AbsoluteFill>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

/** PARED (24 cuadros; Mustafa 16,3 s): la cámara pasa de costado por detrás de una pared de piedra que cruza
 *  en primer plano de derecha a izquierda; a su izquierda sigue la escena vieja y a su derecha ya está la nueva.
 *  Es una cortina «de material»: la tapa un objeto de la escena, no un efecto. */
const Pared: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const k = interpolate(p, [0, 1], [0, 1], {...CL, easing: Easing.bezier(0.45, 0, 0.55, 1)});
	const ancho = 620;
	const x = interpolate(k, [0, 1], [1920 + 40, -ancho - 40]); // borde izquierdo de la pared
	if (presentationDirection === 'exiting') {
		return <AbsoluteFill style={{clipPath: `inset(0 ${Math.max(0, 1920 - x - 30)}px 0 0)`, transform: `translateX(${-k * 120}px)`}}>{children}</AbsoluteFill>;
	}
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{clipPath: `inset(0 0 0 ${Math.max(0, x + ancho - 30)}px)`, transform: `translateX(${(1 - k) * 120}px)`}}>{children}</AbsoluteFill>
			<div
				style={{
					position: 'absolute',
					top: -20,
					bottom: -20,
					left: x,
					width: ancho,
					background:
						'repeating-linear-gradient(180deg, rgba(0,0,0,0.55) 0 5px, rgba(0,0,0,0) 5px 62px), repeating-linear-gradient(90deg, rgba(0,0,0,0.4) 0 4px, rgba(0,0,0,0) 4px 150px), linear-gradient(90deg, #2c2c2e, #59595c 30%, #4a4a4d 70%, #232325)',
					boxShadow: '-30px 0 60px rgba(0,0,0,0.65), 30px 0 60px rgba(0,0,0,0.65)',
					filter: 'blur(1.5px)',
				}}
			/>
		</AbsoluteFill>
	);
};

/** CUBO (16 cuadros): las dos imágenes son caras de un cubo que gira. */
const Cubo: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const k = interpolate(p, [0, 1], [0, 1], {...CL, easing: Easing.bezier(0.65, 0, 0.35, 1)});
	const sale = presentationDirection === 'exiting';
	const ang = sale ? -90 * k : 90 * (1 - k);
	const sombra = sale ? k : 1 - k;
	return (
		<AbsoluteFill style={{perspective: 2600}}>
			<AbsoluteFill style={{transform: `translateZ(-960px) rotateY(${ang}deg) translateZ(960px) scale(${1 - Math.sin(Math.PI * k) * 0.08})`, backfaceVisibility: 'hidden', filter: `brightness(${1 - sombra * 0.55})`}}>
				{children}
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

/** GLITCH (10 cuadros): la imagen se rompe en franjas horizontales que se corren y los colores se
 *  separan (rojo a un lado, cian al otro); en la mitad cambia a la nueva. (4chan, Habitación 1046) */
const Glitch: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const id = useIdLimpio();
	const sale = presentationDirection === 'exiting';
	const visible = sale ? p < 0.5 : p >= 0.5;
	const fuerza = Math.sin(Math.PI * p);
	const cuadro = Math.floor(p * 30);
	const amp = fuerza * (60 + random(`gl${cuadro}`) * 120);
	const ab = fuerza * 18;
	return (
		<AbsoluteFill style={{opacity: visible ? 1 : 0, filter: `url(#${id})`, transform: `translateX(${(random(`gx${cuadro}`) - 0.5) * fuerza * 30}px)`}}>
			<svg width={0} height={0} style={{position: 'absolute'}}>
				<filter id={id} x="-5%" y="0" width="110%" height="100%" colorInterpolationFilters="sRGB">
					<feTurbulence type="fractalNoise" baseFrequency="0.00001 0.09" numOctaves={1} seed={cuadro} result="n" />
					<feColorMatrix in="n" type="matrix" values="1 0 0 0 0  0 0 0 0 0.5  0 0 0 0 0  0 0 0 0 1" result="m" />
					<feDisplacementMap in="SourceGraphic" in2="m" scale={amp} xChannelSelector="R" yChannelSelector="G" result="d" />
					<feColorMatrix in="d" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
					<feOffset in="r" dx={ab} result="r2" />
					<feColorMatrix in="d" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="gb" />
					<feOffset in="gb" dx={-ab} result="gb2" />
					<feComposite in="r2" in2="gb2" operator="arithmetic" k1={0} k2={1} k3={1} k4={0} />
				</filter>
			</svg>
			{children}
		</AbsoluteFill>
	);
};

/** ZOOM / ATRAVIESA (12 cuadros): la cámara atraviesa la imagen (se agranda acelerando, desenfocada)
 *  y del otro lado se acerca la siguiente. */
const Zoom: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	if (presentationDirection === 'exiting') {
		const k = interpolate(p, [0, 0.6], [0, 1], {...CL, easing: acelera});
		return <AbsoluteFill style={{opacity: interpolate(p, [0.4, 0.6], [1, 0], CL), transform: `scale(${1 + k * 3})`, filter: `blur(${k * 16}px)`}}>{children}</AbsoluteFill>;
	}
	const k = interpolate(p, [0.35, 1], [0, 1], {...CL, easing: frena});
	return <AbsoluteFill style={{opacity: interpolate(p, [0.35, 0.55], [0, 1], CL), transform: `scale(${0.72 + 0.28 * k})`, filter: k < 1 ? `blur(${(1 - k) * 10}px)` : undefined}}>{children}</AbsoluteFill>;
};

/** CAE (14 cuadros): la tarjeta nueva cae desde arriba con desenfoque y se apila sobre la anterior,
 *  que se queda quieta y se oscurece. (Cicada: el collage se arma de a una tarjeta) */
const Cae: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const id = useIdLimpio();
	if (presentationDirection === 'exiting') {
		return <AbsoluteFill style={{filter: `brightness(${interpolate(p, [0.4, 1], [1, 0.5], CL)})`, transform: `scale(${1 - p * 0.03})`}}>{children}</AbsoluteFill>;
	}
	const k = interpolate(p, [0, 0.8], [0, 1], {...CL, easing: Easing.bezier(0.5, 0, 0.75, 0)});
	const rebote = p > 0.8 ? Math.sin(((p - 0.8) / 0.2) * Math.PI) * 14 : 0;
	const vel = p < 0.8 ? k : 0;
	return (
		<AbsoluteFill style={{transform: `translateY(${-(1 - k) * 1250 - rebote}px) rotate(${(1 - k) * -5}deg)`, filter: vel > 0.05 ? `url(#${id})` : undefined, opacity: interpolate(p, [0, 0.1], [0, 1], CL)}}>
			<Desenfoque id={id} x={0} y={vel * 26} />
			{children}
		</AbsoluteFill>
	);
};

/** Texto gigante que la cámara atraviesa (transición «atraviesa», con params.atraviesa = "4 DE ENERO").
 *  Se dibuja encima de las dos imágenes. */
const AtraviesaTexto: React.FC<Props> = ({children, presentationDirection, presentationProgress: p, passedProps}) => {
	// Remotion entrega las props de la presentación en passedProps (no sueltas)
	const texto = String((passedProps as {texto?: string})?.texto ?? '');
	if (presentationDirection === 'exiting') {
		return <AbsoluteFill style={{opacity: p < 0.55 ? 1 : 0, filter: `brightness(${1 - interpolate(p, [0, 0.4], [0, 0.65], CL)})`}}>{children}</AbsoluteFill>;
	}
	const esc = p < 0.4 ? interpolate(p, [0, 0.4], [0.85, 1.25], CL) : interpolate(p, [0.4, 0.8], [1.25, 26], {...CL, easing: Easing.in(Easing.cubic)});
	const k = interpolate(p, [0.55, 1], [0, 1], {...CL, easing: frena});
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{opacity: p >= 0.55 ? 1 : 0, transform: `scale(${0.85 + 0.15 * k})`, filter: k < 1 ? `blur(${(1 - k) * 8}px)` : undefined}}>{children}</AbsoluteFill>
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: interpolate(p, [0, 0.08, 0.7, 0.82], [0, 1, 1, 0], CL)}}>
				<div
					style={{
						fontFamily: 'Arial Black, Arial, sans-serif',
						fontWeight: 900,
						fontStyle: 'italic',
						fontSize: 190,
						color: '#fff',
						whiteSpace: 'nowrap',
						transform: `scale(${esc})`,
						textShadow: '0 0 30px rgba(255,255,255,0.45), 0 8px 18px rgba(0,0,0,0.6)',
						filter: `blur(${Math.max(0, esc - 3) * 0.5}px)`,
					}}
				>
					{texto}
				</div>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

// ---------- Pedido del 10-dic-2026 (lista «Implementa esto al cerebro/motor») ----------

/** Extras que algunas transiciones reciben del plano (params): texto gigante, punto del match cut,
 *  forma del agujero e imagen del objeto que cruza en primer plano. */
type Extra = {texto?: string; punto?: number[]; punto2?: number[]; forma?: string; img?: string};
type PropsX = TransitionPresentationComponentProps<Extra>;

/** PÁGINA (18 cuadros; page turn): la imagen vieja es una hoja que gira sobre su borde izquierdo y se
 *  aleja; se oscurece al doblarse y proyecta una sombra sobre la nueva, que queda debajo. */
const Pagina: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const th = interpolate(p, [0, 1], [0, Math.PI / 2], {...CL, easing: Easing.bezier(0.55, 0, 0.35, 1)});
	const P = 2600;
	const borde = (1920 * Math.cos(th) * P) / (P + 1920 * Math.sin(th));
	if (presentationDirection === 'exiting') {
		return (
			<AbsoluteFill style={{perspective: P, perspectiveOrigin: '0% 50%'}}>
				<AbsoluteFill style={{transformOrigin: '0% 50%', transform: `rotateY(${(-th * 180) / Math.PI}deg)`, opacity: p < 0.98 ? 1 : 0}}>
					{children}
					{/* la hoja se oscurece al doblarse y le pega un brillo en el lomo */}
					<AbsoluteFill style={{background: `linear-gradient(90deg, rgba(255,255,255,${0.12 * Math.sin(th * 2)}) 0%, rgba(0,0,0,${0.15 + 0.55 * (th / (Math.PI / 2))}) 100%)`}} />
				</AbsoluteFill>
			</AbsoluteFill>
		);
	}
	const sombra = Math.sin(th) * (1 - p * 0.6);
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{clipPath: `inset(0 0 0 ${Math.max(0, borde)}px)`}}>
				<AbsoluteFill style={{transform: `scale(${1.03 - 0.03 * p})`, filter: `brightness(${0.75 + 0.25 * p})`}}>{children}</AbsoluteFill>
				<div style={{position: 'absolute', top: 0, bottom: 0, left: borde, width: 260, background: `linear-gradient(90deg, rgba(0,0,0,${0.7 * sombra}), rgba(0,0,0,0))`}} />
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

/** PROYECTOR (12 cuadros; slide projector): la diapositiva vieja salta de lado con desenfoque, la
 *  lámpara queda sola un instante (luz cálida con polvo y el círculo caliente del centro) y la nueva
 *  entra de golpe por el otro lado, tiembla y se enfoca. */
const Proyector: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const id = useIdLimpio();
	if (presentationDirection === 'exiting') {
		const k = interpolate(p, [0, 0.38], [0, 1], {...CL, easing: acelera});
		return (
			<AbsoluteFill style={{background: '#000'}}>
				<AbsoluteFill style={{transform: `translateX(${-k * 2100}px)`, filter: k > 0.02 ? `url(#${id})` : undefined, opacity: p < 0.4 ? 1 : 0}}>
					<Desenfoque id={id} x={k * 70} y={0} />
					{children}
				</AbsoluteFill>
			</AbsoluteFill>
		);
	}
	const k = interpolate(p, [0.55, 0.78], [0, 1], {...CL, easing: frena});
	const lampara = interpolate(p, [0.3, 0.42, 0.6, 0.8], [0, 1, 1, 0], CL);
	const tiembla = p > 0.75 ? Math.sin(p * 120) * interpolate(p, [0.75, 1], [7, 0], CL) : 0;
	const foco = interpolate(p, [0.72, 1], [7, 0], CL);
	return (
		<AbsoluteFill>
			{lampara > 0 && (
				<AbsoluteFill style={{opacity: lampara, background: 'radial-gradient(ellipse 60% 70% at 50% 50%, #fff6df 0%, #f2d9a6 35%, #b98a4e 70%, #3a2812 100%)'}}>
					<AbsoluteFill style={{backgroundImage: 'radial-gradient(circle, rgba(60,40,20,0.35) 1px, rgba(0,0,0,0) 2px)', backgroundSize: '37px 41px', opacity: 0.5}} />
				</AbsoluteFill>
			)}
			<AbsoluteFill style={{opacity: p >= 0.55 ? 1 : 0, transform: `translate(${(1 - k) * 2100}px, ${tiembla}px)`, filter: `blur(${foco + (1 - k) * 10}px) brightness(${1 + lampara * 0.5})`}}>{children}</AbsoluteFill>
		</AbsoluteFill>
	);
};

/** CRT (16 cuadros; CRT turn off): el televisor viejo se apaga: la imagen se aplasta en una línea
 *  blanca, la línea se encoge a un punto y se apaga; después la nueva se enciende al revés. */
const Crt: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	if (presentationDirection === 'exiting') {
		const sy = interpolate(p, [0, 0.28], [1, 0.004], {...CL, easing: Easing.in(Easing.cubic)});
		const sx = interpolate(p, [0.28, 0.5], [1, 0.004], {...CL, easing: Easing.in(Easing.cubic)});
		const luz = interpolate(p, [0, 0.28], [1, 6], CL);
		const op = interpolate(p, [0.48, 0.58], [1, 0], CL);
		return (
			<AbsoluteFill style={{background: '#000'}}>
				<AbsoluteFill style={{transform: `scale(${sx}, ${sy})`, filter: `brightness(${luz})`, opacity: op}}>{children}</AbsoluteFill>
				{p > 0.26 && p < 0.6 && <div style={{position: 'absolute', left: 960 - 960 * sx, top: 538, width: 1920 * sx, height: 4, background: '#fff', boxShadow: '0 0 30px 8px rgba(200,230,255,0.8)', opacity: op}} />}
			</AbsoluteFill>
		);
	}
	const sy = interpolate(p, [0.66, 0.9], [0.004, 1], {...CL, easing: frena});
	const luz = interpolate(p, [0.66, 1], [4, 1], CL);
	return (
		<AbsoluteFill style={{opacity: p >= 0.66 ? 1 : 0}}>
			<AbsoluteFill style={{transform: `scaleY(${sy})`, filter: `brightness(${luz})`}}>{children}</AbsoluteFill>
			<AbsoluteFill style={{backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.3) 0px, rgba(0,0,0,0.3) 2px, rgba(0,0,0,0) 4px)', opacity: interpolate(p, [0.66, 1], [0.8, 0], CL)}} />
		</AbsoluteFill>
	);
};

/** FLASH DE CÁMARA ANTIGUA (8 cuadros): un fogonazo blanco frío de golpe (sin rampa, distinto del
 *  destello), la imagen nueva sale sobreexpuesta y queda la mancha de luz del flash en el ojo. */
const Flash: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	if (presentationDirection === 'exiting') return <AbsoluteFill style={{opacity: p < 0.15 ? 1 : 0}}>{children}</AbsoluteFill>;
	const k = interpolate(p, [0.15, 1], [1, 0], {...CL, easing: Easing.out(Easing.cubic)});
	const blanco = p < 0.15 ? 0 : p < 0.35 ? 1 : interpolate(p, [0.35, 0.7], [1, 0], CL);
	return (
		<AbsoluteFill style={{opacity: p >= 0.15 ? 1 : 0}}>
			<AbsoluteFill style={{filter: `brightness(${1 + k * 3}) contrast(${1 - k * 0.35}) saturate(${1 - k * 0.6})`}}>{children}</AbsoluteFill>
			<AbsoluteFill style={{background: '#eef4ff', opacity: blanco}} />
			<AbsoluteFill style={{background: 'radial-gradient(circle at 54% 44%, rgba(255,120,220,0.5) 0%, rgba(120,255,200,0.25) 7%, rgba(0,0,0,0) 16%)', mixBlendMode: 'screen', opacity: k}} />
		</AbsoluteFill>
	);
};

/** LINTERNA (16 cuadros; barrido de luz / bengala): una franja de luz cálida y quemada cruza la
 *  pantalla inclinada, con un destello horizontal; detrás de la luz ya está la escena nueva. */
const LinternaT: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	if (presentationDirection === 'exiting') return <AbsoluteFill style={{filter: `brightness(${1 + p * 0.4})`}}>{children}</AbsoluteFill>;
	const b = interpolate(p, [0, 1], [-420, 2340], {...CL, easing: Easing.bezier(0.45, 0, 0.55, 1)});
	const t = 180; // inclinación (px de diferencia entre arriba y abajo)
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{clipPath: `polygon(0 0, ${b + t}px 0, ${b - t}px 100%, 0 100%)`}}>
				<AbsoluteFill style={{transform: `scale(${1.04 - 0.04 * p})`}}>{children}</AbsoluteFill>
			</AbsoluteFill>
			<div
				style={{
					position: 'absolute',
					top: -200,
					height: 1480,
					left: b - 330,
					width: 660,
					transform: `skewX(${(-Math.atan2(2 * t, 1080) * 180) / Math.PI}deg)`,
					background: 'linear-gradient(90deg, rgba(255,170,80,0) 0%, rgba(255,190,110,0.55) 30%, rgba(255,248,225,0.95) 50%, rgba(255,190,110,0.55) 70%, rgba(255,170,80,0) 100%)',
					mixBlendMode: 'screen',
					filter: 'blur(18px)',
				}}
			/>
			<div style={{position: 'absolute', left: b - 900, width: 1800, top: 520, height: 40, background: 'radial-gradient(ellipse at 50% 50%, rgba(255,240,210,0.9), rgba(255,200,140,0) 70%)', mixBlendMode: 'screen', filter: 'blur(6px)'}} />
		</AbsoluteFill>
	);
};

/** LISTONES (18 cuadros; venetian blinds): la nueva aparece por 12 listones horizontales que giran
 *  y se abren desde su centro, de arriba hacia abajo; cada listón brilla en el borde al girar. */
const Listones: React.FC<Props> = ({children, presentationDirection, presentationProgress: p}) => {
	const n = 12;
	const alto = 1080 / n;
	const abre = (i: number) => interpolate(p, [i * 0.035, i * 0.035 + 0.55], [0, 1], {...CL, easing: Easing.inOut(Easing.quad)});
	if (presentationDirection === 'exiting') {
		return (
			<AbsoluteFill>
				{children}
				{Array.from({length: n}, (_, i) => {
					const k = abre(i);
					return <div key={i} style={{position: 'absolute', left: 0, right: 0, top: i * alto, height: alto, background: `linear-gradient(180deg, rgba(0,0,0,${0.55 * Math.sin(k * Math.PI)}), rgba(255,255,255,${0.12 * Math.sin(k * Math.PI)}) 50%, rgba(0,0,0,${0.55 * Math.sin(k * Math.PI)}))`}} />;
				})}
			</AbsoluteFill>
		);
	}
	// un solo clip-path con todos los listones (sin copiar la escena: los lienzos 3D no se duplican)
	const pts: string[] = [];
	for (let i = 0; i < n; i++) {
		const h = (abre(i) * alto) / 2;
		const c = i * alto + alto / 2;
		pts.push(`0 ${c - h}px`, `1920px ${c - h}px`, `1920px ${c + h}px`, `0 ${c + h}px`);
	}
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{clipPath: `polygon(${pts.join(', ')})`}}>{children}</AbsoluteFill>
			{Array.from({length: n}, (_, i) => {
				const k = abre(i);
				if (k <= 0 || k >= 1) return null;
				const c = i * alto + alto / 2;
				const h = (k * alto) / 2;
				return (
					<React.Fragment key={i}>
						<div style={{position: 'absolute', left: 0, right: 0, top: c - h - 1, height: 2, background: 'rgba(255,255,255,0.55)', boxShadow: '0 0 8px rgba(255,255,255,0.6)'}} />
						<div style={{position: 'absolute', left: 0, right: 0, top: c + h - 1, height: 2, background: 'rgba(0,0,0,0.6)'}} />
					</React.Fragment>
				);
			})}
		</AbsoluteFill>
	);
};

/** Contorno de una cerradura centrada en (cx, cy) de tamaño s (para clip-path: path()). */
const cerradura = (cx: number, cy: number, s: number) => {
	const r = s;
	const y0 = cy - s * 0.45;
	return `M ${cx - r} ${y0} A ${r} ${r} 0 1 1 ${cx + r} ${y0} A ${r} ${r} 0 1 1 ${cx - r} ${y0} Z M ${cx - s * 0.42} ${cy} L ${cx - s * 0.78} ${cy + s * 1.7} L ${cx + s * 0.78} ${cy + s * 1.7} L ${cx + s * 0.42} ${cy} Z`;
};

/** PUPILA / MATCH CUT (16 cuadros): la cámara se mete en un punto de la imagen (la pupila, la lente,
 *  el ojo de la cerradura: params.punto = [x, y] de 0 a 1), todo se vuelve negro y la escena nueva
 *  sale de ese mismo agujero (redondo o "forma": "cerradura") desde params.punto2 (o el centro). */
const Pupila: React.FC<PropsX> = ({children, presentationDirection, presentationProgress: p, passedProps}) => {
	const {punto, punto2, forma} = (passedProps ?? {}) as Extra;
	const [px, py] = punto ?? [0.5, 0.5];
	if (presentationDirection === 'exiting') {
		const k = interpolate(p, [0, 0.5], [0, 1], {...CL, easing: Easing.in(Easing.cubic)});
		return (
			<AbsoluteFill style={{background: '#000'}}>
				<AbsoluteFill style={{transformOrigin: `${px * 100}% ${py * 100}%`, transform: `scale(${1 + k * 16})`, filter: `blur(${k * 6}px) brightness(${1 - k * 0.85})`, opacity: p < 0.5 ? 1 : 0}}>{children}</AbsoluteFill>
			</AbsoluteFill>
		);
	}
	const [qx, qy] = punto2 ?? [0.5, 0.5];
	const k = interpolate(p, [0.5, 1], [0, 1], {...CL, easing: frena});
	const cx = qx * 1920;
	const cy = qy * 1080;
	const radio = 8 + k * 2300;
	const clip = forma === 'cerradura' ? `path('${cerradura(cx, cy, radio * 0.55)}')` : `circle(${radio}px at ${cx}px ${cy}px)`;
	return (
		<AbsoluteFill style={{opacity: p >= 0.5 ? 1 : 0, clipPath: clip}}>
			<AbsoluteFill style={{transformOrigin: `${qx * 100}% ${qy * 100}%`, transform: `scale(${1 + (1 - k) * 2.5})`, filter: `blur(${(1 - k) * 5}px)`}}>{children}</AbsoluteFill>
		</AbsoluteFill>
	);
};

/** CORTINA (16 cuadros; parallax wipe): un objeto oscuro y desenfocado en PRIMER PLANO (una columna,
 *  un marco de puerta o params.cortina = un recorte del episodio) cruza rápido de derecha a izquierda;
 *  a su izquierda sigue la vieja y a su derecha ya está la nueva, cada una con su paralaje. */
const Cortina: React.FC<PropsX> = ({children, presentationDirection, presentationProgress: p, passedProps}) => {
	const {img} = (passedProps ?? {}) as Extra;
	const c = interpolate(p, [0, 1], [2500, -600], {...CL, easing: Easing.bezier(0.5, 0, 0.5, 1)});
	if (presentationDirection === 'exiting') return <AbsoluteFill style={{transform: `translateX(${-p * 140}px)`}}>{children}</AbsoluteFill>;
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{clipPath: `inset(0 0 0 ${Math.max(0, c)}px)`}}>
				<AbsoluteFill style={{transform: `translateX(${(1 - p) * 220}px) scale(1.04)`}}>{children}</AbsoluteFill>
			</AbsoluteFill>
			{img ? (
				<Img src={img} style={{position: 'absolute', height: 1500, top: -210, left: c - 450, filter: 'brightness(0.08) blur(14px)'}} />
			) : (
				<div style={{position: 'absolute', top: -60, bottom: -60, left: c - 380, width: 760, background: 'linear-gradient(90deg, rgba(0,0,0,0) 0%, #050505 22%, #121212 48%, #050505 78%, rgba(0,0,0,0) 100%)', filter: 'blur(10px)'}} />
			)}
		</AbsoluteFill>
	);
};

// Componentes estables (definidos una vez): si se crearan en cada cuadro, React volvería a montar
// la escena entera en cada cuadro (y los lienzos 3D se reiniciarían).
const EmpujeArriba: React.FC<Props> = (props) => <Empuje {...props} dir="arriba" />;
const EmpujeLado: React.FC<Props> = (props) => <Empuje {...props} dir="izquierda" />;
const PaneoSube: React.FC<Props> = (props) => <Paneo {...props} dir="sube" />;
const PaneoBaja: React.FC<Props> = (props) => <Paneo {...props} dir="baja" />;
const PaneoIzquierda: React.FC<Props> = (props) => <Paneo {...props} dir="izquierda" />;
const PaneoDerecha: React.FC<Props> = (props) => <Paneo {...props} dir="derecha" />;
const TABLA: Record<string, React.FC<Props>> = {
	sube: PaneoSube,
	baja: PaneoBaja,
	izquierda: PaneoIzquierda,
	derecha: PaneoDerecha,
	empuje: EmpujeArriba,
	empujelado: EmpujeLado,
	desliza: Desliza,
	golpe: Golpe,
	disuelve: Disuelve,
	zoomradial: ZoomRadial,
	luz: Luz,
	quemado: Quemado,
	gira: Gira,
	tapa: Tapa,
	persiana: Persiana,
	lente: Lente,
	pared: Pared,
	cruza: Cruza,
	desenfoque: DesenfoqueT,
	adentro: Adentro,
	negro: Negro,
	volteo: Volteo,
	humo: Humo,
	tinta: Tinta,
	tunel: Tunel,
	barrido: Barrido,
	latigo: Latigo,
	destello: Destello,
	iris: Iris,
	cubo: Cubo,
	glitch: Glitch,
	zoom: Zoom,
	cae: Cae,
	pagina: Pagina,
	proyector: Proyector,
	crt: Crt,
	flash: Flash,
	linterna: LinternaT,
	listones: Listones,
};
const PRESENTACIONES: Record<string, TransitionPresentation<Sin>> = Object.fromEntries(
	Object.entries(TABLA).map(([k, component]) => [k, {component, props: {}}]),
);
const FUNDIDO = fade();
const ATRAVIESA = AtraviesaTexto as unknown as React.FC<TransitionPresentationComponentProps<{texto: string}>>;

/** Transiciones que necesitan datos del plano (texto, punto, imagen). */
const CON_EXTRA: Record<string, React.FC<PropsX>> = {atraviesa: ATRAVIESA as unknown as React.FC<PropsX>, pupila: Pupila, cortina: Cortina};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const presentacion = (nombre: string, _ancho: number, _alto: number, extra: Extra = {}): TransitionPresentation<any> =>
	CON_EXTRA[nombre] ? {component: CON_EXTRA[nombre], props: extra} : PRESENTACIONES[nombre] ?? FUNDIDO;
