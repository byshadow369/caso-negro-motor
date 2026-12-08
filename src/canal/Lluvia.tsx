import React from 'react';
import {C, F} from '../marca';
import {azar} from './Letras';

/** Lluvia de código en ámbar (como un monitor de fósforo viejo), en capas de profundidad:
 *  lejos chica y nítida, cerca grande y desenfocada. */
export type Capa = {tam: number; paso: number; densidad: number; opacidad: number; desenfoque: number; soloLados?: number};

const SIGNOS = '0123456789ABCDEF0101#%<>/:;=+0X7E';

export const Lluvia: React.FC<{id: string; ancho: number; alto: number; semilla: number; capas: Capa[]; hueco?: {cx: number; cy: number; rx: number; ry: number}}> = ({
	id,
	ancho,
	alto,
	semilla,
	capas,
	hueco,
}) => {
	const rnd = azar(semilla);
	return (
		<g mask={hueco ? `url(#${id}-m)` : undefined}>
			<defs>
				{capas.map((c, i) => (
					<filter key={i} id={`${id}-f${i}`} x="-20%" y="-20%" width="140%" height="140%">
						<feGaussianBlur stdDeviation={c.desenfoque} />
					</filter>
				))}
				{hueco && (
					<>
						<radialGradient id={`${id}-r`} cx={hueco.cx} cy={hueco.cy} r={1} gradientUnits="userSpaceOnUse" gradientTransform={`translate(${hueco.cx} ${hueco.cy}) scale(${hueco.rx} ${hueco.ry}) translate(${-hueco.cx} ${-hueco.cy})`}>
							<stop offset="0" stopColor="#1a1a1a" />
							<stop offset="0.35" stopColor="#333" />
							<stop offset="1" stopColor="#fff" />
						</radialGradient>
						<mask id={`${id}-m`} maskUnits="userSpaceOnUse" x={0} y={0} width={ancho} height={alto}>
							<rect width={ancho} height={alto} fill={`url(#${id}-r)`} />
						</mask>
					</>
				)}
			</defs>
			{capas.map((c, i) => {
				const letras: React.ReactNode[] = [];
				for (let x = rnd() * c.paso; x < ancho; x += c.paso * (0.6 + 0.8 * rnd())) {
					if (rnd() > c.densidad) continue;
					if (c.soloLados && x > ancho * c.soloLados && x < ancho * (1 - c.soloLados)) continue;
					const largo = 6 + Math.floor(rnd() * 26);
					const cabeza = rnd() * (alto + largo * c.tam);
					for (let j = 0; j < largo; j++) {
						const yy = cabeza - j * c.tam * 1.08;
						const signo = SIGNOS[Math.floor(rnd() * SIGNOS.length)];
						if (yy < -c.tam || yy > alto + c.tam || rnd() < 0.08) continue;
						const op = j === 0 ? Math.min(1, c.opacidad * 1.9) : c.opacidad * Math.pow(1 - j / largo, 1.6);
						letras.push(
							<text key={`${x}-${j}`} x={x} y={yy} fontFamily={F.mono} fontSize={c.tam} fill={j === 0 ? '#ffe7ad' : C.ambar} fillOpacity={op} textAnchor="middle">
								{signo}
							</text>,
						);
					}
				}
				return (
					<g key={i} filter={c.desenfoque > 0 ? `url(#${id}-f${i})` : undefined}>
						{letras}
					</g>
				);
			})}
		</g>
	);
};

/** Grano y líneas de barrido, encima de todo. */
export const Grano: React.FC<{id: string; ancho: number; alto: number; fuerza?: number}> = ({id, ancho, alto, fuerza = 1}) => (
	<g>
		<defs>
			<filter id={`${id}-g`}>
				<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={7} />
				<feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.1 -0.35" />
			</filter>
			<pattern id={`${id}-l`} width={4} height={4} patternUnits="userSpaceOnUse">
				<rect width={4} height={2} fill="#000" opacity={0.28} />
			</pattern>
		</defs>
		<rect width={ancho} height={alto} filter={`url(#${id}-g)`} opacity={0.07 * fuerza} />
		<rect width={ancho} height={alto} fill={`url(#${id}-l)`} opacity={fuerza} />
	</g>
);
