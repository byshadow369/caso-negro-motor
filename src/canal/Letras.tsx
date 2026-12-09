import React from 'react';
import {PAPEL, ROJO, ROJO_LUZ, azar} from './Oscuro';

/** Letras propias de Cuarto Oscuro: trazos finos y angulosos (como rayados con una punta), cortados en
 *  franjas que se corren de lado (glitch), con un fantasma rojo desplazado, rayas que se escapan y tinta gastada. */

type P = [number, number];
// Cada letra en una caja de 160 de alto; w es su ancho.
const GLIFOS: Record<string, {w: number; t: P[][]}> = {
	C: {w: 92, t: [[[92, 0], [24, 0], [0, 30], [0, 130], [24, 160], [92, 160]]]},
	A: {w: 100, t: [[[0, 160], [50, 0], [100, 160]], [[20, 104], [80, 104]]]},
	S: {w: 92, t: [[[92, 0], [20, 0], [0, 20], [0, 64], [18, 80], [74, 80], [92, 96], [92, 140], [72, 160], [0, 160]]]},
	O: {w: 100, t: [[[24, 0], [76, 0], [100, 30], [100, 130], [76, 160], [24, 160], [0, 130], [0, 30], [24, 0]]]},
	N: {w: 96, t: [[[0, 160], [0, 0], [96, 160], [96, 0]]]},
	E: {w: 90, t: [[[90, 0], [0, 0], [0, 160], [90, 160]], [[0, 80], [70, 80]]]},
	G: {w: 96, t: [[[92, 0], [24, 0], [0, 30], [0, 130], [24, 160], [96, 160], [96, 86], [50, 86]]]},
	U: {w: 100, t: [[[0, 0], [0, 130], [24, 160], [76, 160], [100, 130], [100, 0]]]},
	T: {w: 96, t: [[[0, 0], [96, 0]], [[48, 0], [48, 160]]]},
	R: {w: 96, t: [[[0, 160], [0, 0], [78, 0], [96, 20], [96, 58], [78, 78], [0, 78]], [[40, 78], [96, 160]]]},
};
const ESPACIO = 70;

export {azar};

export const anchoTexto = (texto: string, alto: number, espaciado: number) => {
	const k = alto / 160;
	return [...texto].reduce((w, ch, i) => w + (GLIFOS[ch]?.w ?? ESPACIO) * k + (i < texto.length - 1 ? espaciado : 0), 0);
};

export const Titulo: React.FC<{
	id: string;
	texto: string;
	cx: number;
	y: number;
	alto: number;
	espaciado: number;
	grosor: number;
	semilla: number;
	cortes?: number;
	rayas?: number;
	brillo?: number;
	fantasma?: number;
	/** id de un filtro de tinta gastada (FiltroTinta) para la letra blanca */
	tinta?: string;
}> = ({id, texto, cx, y, alto, espaciado, grosor, semilla, cortes = 9, rayas = 6, brillo = 1, fantasma = 1, tinta}) => {
	const k = alto / 160;
	const ancho = anchoTexto(texto, alto, espaciado);
	const x0 = cx - ancho / 2;
	const d: string[] = [];
	let x = x0;
	for (const ch of texto) {
		const g = GLIFOS[ch];
		if (g) {
			for (const linea of g.t) d.push('M' + linea.map(([a, b]) => `${(x + a * k).toFixed(1)} ${(y + b * k).toFixed(1)}`).join(' L'));
			x += g.w * k + espaciado;
		} else x += ESPACIO * k + espaciado;
	}
	const rnd = azar(semilla);
	// Franjas horizontales: unas quietas, otras corridas y con una ranura fina entre ellas
	const arriba = y - grosor * 2;
	const abajo = y + alto + grosor * 2;
	const bordes = [arriba, ...Array.from({length: cortes - 1}, () => arriba + (abajo - arriba) * rnd()).sort((a, b) => a - b), abajo];
	const franjas = bordes.slice(0, -1).map((a, i) => ({
		a,
		b: bordes[i + 1] - (rnd() < 0.45 ? Math.max(1.5, grosor * 0.18) : 0),
		dx: rnd() < 0.38 ? (rnd() - 0.5) * alto * 0.22 : 0,
	}));
	// Rayas que salen de las letras hacia los costados
	const lineas = Array.from({length: rayas}, () => {
		const yy = y + alto * (0.05 + 0.9 * rnd());
		const izq = rnd() < 0.5;
		const largo = alto * (0.5 + 2.2 * rnd());
		const xa = izq ? x0 + ancho * 0.35 * rnd() - largo : x0 + ancho * (0.65 + 0.35 * rnd());
		return {x: xa, y: yy, w: largo, h: Math.max(1.5, grosor * (0.2 + 0.35 * rnd())), izq};
	});
	const capa = (color: string, dx = 0, op = 1) => (
		<g style={{color}} opacity={op} transform={`translate(${dx} 0)`}>
			{franjas.map((f, i) => (
				<g key={i} clipPath={`url(#${id}-c${i})`}>
					<use href={`#${id}-p`} transform={`translate(${f.dx} 0)`} />
				</g>
			))}
		</g>
	);
	return (
		<g>
			<defs>
				<path id={`${id}-p`} d={d.join(' ')} fill="none" stroke="currentColor" strokeWidth={grosor} strokeLinecap="square" strokeLinejoin="miter" strokeMiterlimit={2.2} />
				{franjas.map((f, i) => (
					<clipPath key={i} id={`${id}-c${i}`}>
						<rect x={x0 - alto * 3} y={f.a} width={ancho + alto * 6} height={Math.max(0, f.b - f.a)} />
					</clipPath>
				))}
				<filter id={`${id}-b1`} x="-50%" y="-100%" width="200%" height="300%">
					<feGaussianBlur stdDeviation={alto * 0.05} />
				</filter>
				<filter id={`${id}-b2`} x="-50%" y="-100%" width="200%" height="300%">
					<feGaussianBlur stdDeviation={alto * 0.16} />
				</filter>
				<linearGradient id={`${id}-gi`} x1="0" x2="1">
					<stop offset="0" stopColor={PAPEL} stopOpacity="0" />
					<stop offset="1" stopColor={PAPEL} stopOpacity="0.85" />
				</linearGradient>
				<linearGradient id={`${id}-gd`} x1="0" x2="1">
					<stop offset="0" stopColor={PAPEL} stopOpacity="0.85" />
					<stop offset="1" stopColor={PAPEL} stopOpacity="0" />
				</linearGradient>
			</defs>
			{/* Resplandor rojo */}
			<g filter={`url(#${id}-b2)`} opacity={0.8 * brillo}>{capa(ROJO_LUZ)}</g>
			<g filter={`url(#${id}-b1)`} opacity={0.75 * brillo}>{capa(ROJO_LUZ)}</g>
			{/* Fantasma rojo corrido (aberración) */}
			{fantasma > 0 && capa('#ff2a14', -alto * 0.035 * fantasma, 0.65)}
			{fantasma > 0 && capa(ROJO, alto * 0.02 * fantasma, 0.55)}
			{/* Letra */}
			<g filter={tinta ? `url(#${tinta})` : undefined}>{capa('#f4ede2')}</g>
			{lineas.map((l, i) => (
				<rect key={i} x={l.x} y={l.y} width={l.w} height={l.h} fill={`url(#${id}-${l.izq ? 'gi' : 'gd'})`} />
			))}
		</g>
	);
};
