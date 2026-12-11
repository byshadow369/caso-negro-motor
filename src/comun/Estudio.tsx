import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, useCurrentFrame} from 'remotion';
import {CL} from './util';
import {aparece25} from './Losa';
import {F} from '../marca';

/**
 * El «estudio» de Detrás del Enigma, medido cuadro a cuadro en sus videos más vistos:
 * - Fondo gris con un foco radial en el centro (#4b4b4d → #121213) que nunca cambia entre planos.
 * - Todo lo que se muestra va en TARJETAS de esquinas redondeadas con grosor blanco (una losa 3D),
 *   inclinadas en perspectiva y con una deriva lenta.
 * - Texto blanco, negrita, con brillo suave; la palabra importante en ROJO con brillo rojo.
 *   Aparece palabra por palabra, en sincronía con la voz.
 */
// Análisis 2: el estudio de la referencia es más claro en el centro (brillo mediano 56 de 255)
export const GRIS = {centro: '#5d5d61', borde: '#141416', rojo: '#ff1a1a'};

export const FondoEstudio: React.FC<{foco?: [number, number]}> = ({foco = [50, 46]}) => {
	const f = useCurrentFrame();
	// el foco respira muy despacio para que el fondo no se vea congelado
	const x = foco[0] + Math.sin(f / 90) * 2;
	const y = foco[1] + Math.cos(f / 110) * 1.5;
	return (
		<AbsoluteFill
			style={{
				background: `radial-gradient(ellipse 62% 70% at ${x}% ${y}%, ${GRIS.centro} 0%, #353538 50%, ${GRIS.borde} 100%)`,
			}}
		/>
	);
};

const suaveSalida = Easing.bezier(0.16, 1, 0.3, 1);

export type TarjetaProps = {
	ancho: number;
	alto: number;
	x?: number;
	y?: number;
	z?: number;
	rotX?: number;
	rotY?: number;
	rotZ?: number;
	radio?: number;
	grosor?: number;
	borde?: string;
	children?: React.ReactNode;
	style?: React.CSSProperties;
};

/** Losa 3D: cara frontal con el contenido + capas detrás que forman el canto blanco. */
export const Tarjeta: React.FC<TarjetaProps> = ({
	ancho,
	alto,
	x = 0,
	y = 0,
	z = 0,
	rotX = 0,
	rotY = 0,
	rotZ = 0,
	radio = 22,
	grosor = 14,
	borde = '#e9e9ec',
	children,
	style,
}) => {
	const capas = Math.max(2, Math.round(grosor / 2));
	return (
		<div
			style={{
				position: 'absolute',
				left: '50%',
				top: '50%',
				width: ancho,
				height: alto,
				marginLeft: -ancho / 2,
				marginTop: -alto / 2,
				transformStyle: 'preserve-3d',
				transform: `translate3d(${x}px, ${y}px, ${z}px) rotateX(${rotX}deg) rotateY(${rotY}deg) rotateZ(${rotZ}deg)`,
				...style,
			}}
		>
			{/* canto: capas grises que se van oscureciendo hacia atrás */}
			{new Array(capas).fill(0).map((_, i) => {
				const k = i / capas;
				const c = Math.round(232 - k * 90);
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							inset: 0,
							borderRadius: radio,
							background: `rgb(${c},${c},${c + 3})`,
							transform: `translateZ(${-(i + 1) * (grosor / capas)}px)`,
						}}
					/>
				);
			})}
			{/* sombra difusa en el «piso» */}
			<div
				style={{
					position: 'absolute',
					inset: 0,
					borderRadius: radio,
					transform: `translateZ(${-grosor - 2}px)`,
					boxShadow: '0 40px 90px rgba(0,0,0,0.65), 0 0 60px rgba(255,255,255,0.07)',
				}}
			/>
			{/* cara frontal */}
			<div
				style={{
					position: 'absolute',
					inset: 0,
					borderRadius: radio,
					overflow: 'hidden',
					background: '#000',
					border: `3px solid ${borde}`,
					boxSizing: 'border-box',
				}}
			>
				{children}
				{/* reflejo del foco sobre el vidrio */}
				<div
					style={{
						position: 'absolute',
						inset: 0,
						background: 'linear-gradient(125deg, rgba(255,255,255,0.13) 0%, rgba(255,255,255,0.02) 30%, rgba(255,255,255,0) 55%)',
						pointerEvents: 'none',
					}}
				/>
			</div>
		</div>
	);
};

/** Escenario con perspectiva para colocar tarjetas. */
export const Escenario: React.FC<{children: React.ReactNode; perspectiva?: number; style?: React.CSSProperties}> = ({children, perspectiva = 1600, style}) => (
	<AbsoluteFill style={{perspective: perspectiva, perspectiveOrigin: '50% 45%', ...style}}>
		<AbsoluteFill style={{transformStyle: 'preserve-3d'}}>{children}</AbsoluteFill>
	</AbsoluteFill>
);

/** Movimiento de entrada de una tarjeta: llega desde abajo/lado con desenfoque y se asienta con
 *  frenado largo (curva 0.16,1,0.3,1, ~14 cuadros), como en la referencia. */
export const entrada = (f: number, desde: number, dur = 14) => {
	const k = interpolate(f, [desde, desde + dur], [0, 1], {...CL, easing: suaveSalida});
	const vel = Math.max(0, 1 - k) ** 2;
	return {k, vel};
};

export type PalabraT = {t: string; f: number; rojo?: boolean; gris?: boolean};

/** Texto del estudio: blanco con brillo, palabra por palabra, palabra clave en rojo. */
export const TextoEstudio: React.FC<{
	palabras: PalabraT[];
	tam?: number;
	fuente?: string;
	style?: React.CSSProperties;
	alinear?: 'center' | 'left';
	mayus?: boolean;
}> = ({palabras, tam = 46, fuente = F.texto, style, alinear = 'center', mayus = false}) => {
	const f = useCurrentFrame();
	return (
		<div
			style={{
				fontFamily: fuente,
				fontWeight: 800,
				fontSize: tam,
				letterSpacing: tam * 0.01,
				lineHeight: 1.15,
				textAlign: alinear,
				textTransform: mayus ? 'uppercase' : undefined,
				perspective: 900,
				transformStyle: 'preserve-3d',
				...style,
			}}
		>
			{palabras.map((w, i) => {
				const d = f - w.f;
				if (d < 0) return null;
				const g = w.gris ? interpolate(d, [6, 22], [0, 1], CL) : 1;
				const col = w.rojo ? GRIS.rojo : w.gris ? `rgb(${Math.round(120 + 135 * g)},${Math.round(120 + 135 * g)},${Math.round(124 + 131 * g)})` : '#ffffff';
				const brillo = w.rojo
					? `0 0 12px rgba(255,30,30,0.85), 0 0 34px rgba(255,0,0,0.55), 0 3px 4px rgba(0,0,0,0.6)`
					: `0 0 10px rgba(255,255,255,0.45), 0 0 28px rgba(255,255,255,0.18), 0 3px 4px rgba(0,0,0,0.7)`;
				return (
					<span
						key={i}
						style={{
							display: 'inline-block',
							marginRight: tam * 0.26,
							color: col,
							textShadow: brillo,
							// aparición 2.5D: cada palabra se levanta desde atrás (estilo aprobado por el usuario)
							...aparece25(d, 14),
						}}
					>
						{w.t}
					</span>
				);
			})}
		</div>
	);
};

/** Texto grande con relieve blanco (como «Infinito» en la referencia). */
export const TituloEstudio: React.FC<{texto: string; tam?: number; desde?: number; rojo?: boolean; style?: React.CSSProperties}> = ({
	texto,
	tam = 120,
	desde = 0,
	rojo,
	style,
}) => {
	const f = useCurrentFrame();
	const {k} = entrada(f, desde, 16);
	const col = rojo ? GRIS.rojo : '#f4f4f6';
	const capas = 10;
	return (
		<div
			style={{
				position: 'relative',
				fontFamily: F.texto,
				fontWeight: 800,
				fontSize: tam,
				letterSpacing: -tam * 0.01,
				opacity: k,
				filter: `blur(${(1 - k) * 10}px)`,
				transform: `perspective(1200px) rotateX(${(1 - k) * 25 + 8}deg) rotateY(${-10 + Math.sin(f / 60) * 3}deg) scale(${0.9 + 0.1 * k})`,
				transformStyle: 'preserve-3d',
				...style,
			}}
		>
			{new Array(capas).fill(0).map((_, i) => (
				<div
					key={i}
					style={{
						position: i === 0 ? 'relative' : 'absolute',
						inset: 0,
						color: i === 0 ? col : `rgb(${150 - i * 9},${150 - i * 9},${155 - i * 9})`,
						transform: `translateZ(${-i * 2.2}px)`,
						textShadow: i === 0 ? (rojo ? '0 0 30px rgba(255,0,0,0.6)' : '0 0 26px rgba(255,255,255,0.35)') : undefined,
						zIndex: capas - i,
					}}
				>
					{texto}
				</div>
			))}
		</div>
	);
};

/** Pequeño temblor/«respiración» para una tarjeta en reposo. */
export const deriva = (f: number, sem: number) => ({
	rx: Math.sin(f / 70 + sem) * 2.2,
	ry: Math.cos(f / 85 + sem * 1.7) * 3,
	dy: Math.sin(f / 55 + sem * 0.6) * 6,
});

export const ruidoSem = (s: string) => random(s);
