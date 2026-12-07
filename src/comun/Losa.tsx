import React from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {CL} from './util';

/**
 * Piezas comunes del estilo «estudio» (lo aprendido en el clon de estudio, ver ESTILO.md):
 * - Losa: tarjeta 3D con borde blanco APAGADO y el canto (la profundidad) asomando arriba y a la
 *   izquierda. Nada de resplandor fuerte.
 * - flota: todo lo que se ve se mueve un poco siempre (desliza e inclina despacio).
 * - aparece25: aparición 2.5D de texto (cada palabra se levanta desde atrás, girada en X).
 */

export const FORMATOS: Record<string, number> = {'16:9': 16 / 9, '4:3': 4 / 3, '3:2': 3 / 2, '1:1': 1, '3:4': 3 / 4, '9:16': 9 / 16};

/** Ancho y alto de una tarjeta de formato dado que cabe en (maxW, maxH). */
export const medida = (formato: string | undefined, maxW: number, maxH: number) => {
	const r = FORMATOS[formato ?? '16:9'] ?? 16 / 9;
	const w = Math.min(maxW, maxH * r);
	return {w: Math.round(w), h: Math.round(w / r)};
};

export const Losa: React.FC<{
	w: number;
	h: number;
	x?: number;
	y?: number;
	z?: number;
	rx?: number;
	ry?: number;
	rz?: number;
	radio?: number;
	borde?: number;
	fondo?: string;
	children?: React.ReactNode;
}> = ({w, h, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, radio = 34, borde = 9, fondo = '#000', children}) => (
	<div
		style={{
			position: 'absolute',
			left: '50%',
			top: '50%',
			width: w,
			height: h,
			marginLeft: -w / 2,
			marginTop: -h / 2,
			transformStyle: 'preserve-3d',
			transform: `translate3d(${x}px, ${y}px, ${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`,
		}}
	>
		<div style={{position: 'absolute', inset: 0, borderRadius: radio, transform: 'translate3d(-8px, -8px, -24px)', boxShadow: '10px 40px 90px rgba(0,0,0,0.62)'}} />
		{[1, 2, 3, 4, 5, 6].map((i) => (
			<div
				key={i}
				style={{
					position: 'absolute',
					inset: 0,
					borderRadius: radio,
					background: `rgb(${196 - i * 16},${197 - i * 16},${202 - i * 16})`,
					transform: `translate3d(${-i * 1.5}px, ${-i * 1.5}px, ${-i * 3}px)`,
				}}
			/>
		))}
		<div
			style={{
				position: 'absolute',
				inset: 0,
				borderRadius: radio,
				overflow: 'hidden',
				background: fondo,
				borderStyle: 'solid',
				borderWidth: borde,
				borderColor: '#e4e5ea #b4b5bb #a6a7ad #dcdde2',
				boxSizing: 'border-box',
				boxShadow: '0 0 0 1px rgba(255,255,255,0.22), 0 0 18px 2px rgba(255,255,255,0.07)',
			}}
		>
			<div style={{position: 'absolute', inset: 0, borderRadius: radio - borde, overflow: 'hidden'}}>
				{children}
				<div
					style={{
						position: 'absolute',
						inset: 0,
						background: 'linear-gradient(125deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.02) 30%, rgba(255,255,255,0) 55%)',
						pointerEvents: 'none',
					}}
				/>
			</div>
		</div>
	</div>
);

/** Movimiento leve y continuo (px y grados) para que nada quede quieto. */
export const useFlota = (semilla: number, fuerza = 1) => {
	const f = useCurrentFrame();
	return {
		x: Math.sin(f / 38 + semilla) * 12 * fuerza,
		y: Math.cos(f / 47 + semilla) * 9 * fuerza,
		rx: Math.sin(f / 53 + semilla * 1.3) * 2.2 * fuerza,
		ry: Math.cos(f / 44 + semilla * 0.8) * 3 * fuerza,
	};
};

const frena = Easing.bezier(0.16, 1, 0.3, 1);

/** Aparición 2.5D: la pieza se levanta desde atrás, girada en X sobre su base, con desenfoque,
 *  y se asienta despacio (por defecto 16 cuadros). `d` = cuadros desde que aparece. */
export const aparece25 = (d: number, dur = 16): React.CSSProperties => {
	const k = interpolate(d, [0, dur], [0, 1], {...CL, easing: frena});
	return {
		display: 'inline-block',
		opacity: interpolate(k, [0, 0.45], [0, 1], CL),
		filter: k < 0.99 ? `blur(${(1 - k) * 9}px)` : undefined,
		transformOrigin: '50% 100%',
		transform: `translate3d(0, ${(1 - k) * 26}px, ${-(1 - k) * 160}px) rotateX(${(1 - k) * 78}deg) rotateY(${(1 - k) * -14}deg)`,
	};
};
