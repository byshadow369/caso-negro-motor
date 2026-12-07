import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {Escenario, Tarjeta, TextoEstudio} from '../comun/Estudio';
import {CL, Foto, rec} from '../comun/util';
import type {BloqueProps} from '../tipos';

/** Separación entre tarjetas en la «pared» (px) y tamaño de cada tarjeta. */
const PASO = 1500;
const TW = 1240;
const TH = 760;
/** Cuadros que dura el viaje de la cámara de una tarjeta a la siguiente. */
const VIAJE = 16;

/**
 * Fotos como tarjetas en una pared 3D del estudio; la cámara se desliza de una a otra
 * (Detrás del Enigma, YouAreAnIdiot 1:39 y Voynich): sin cubos ni volteos ni destellos.
 * El viaje dura ~16 cuadros con aceleración y frenado suaves, y un poco de desenfoque solo
 * mientras se mueve. Cada foto tiene su pie de foto que aparece palabra por palabra.
 */
export const Galeria: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const dur = p.duracion + p.trans;
	const imgs: string[] = p.params.imgs ?? [];
	const pies: string[] = p.params.pies ?? [];
	const cortes: number[] = p.params.cortes ?? [];
	// posición de la cámara (en «tarjetas»): avanza de a una en cada corte
	let pos = 0;
	let vel = 0;
	cortes.forEach((c) => {
		const a = c - VIAJE / 2;
		pos += interpolate(f, [a, a + VIAJE], [0, 1], {...CL, easing: Easing.inOut(Easing.cubic)});
		const k = (f - a) / VIAJE;
		if (k > 0 && k < 1) vel = Math.sin(Math.PI * k);
	});
	// la pared gira un poco hacia el lado al que vamos y la cámara se aleja durante el viaje
	const giro = -14 + Math.sin(f / 80) * 3;
	const alejar = vel * 220;
	const actual = Math.round(pos);
	const inicioActual = actual === 0 ? 0 : cortes[actual - 1] ?? 0;
	return (
		<AbsoluteFill>
			<svg width={0} height={0} style={{position: 'absolute'}}>
				<filter id={`gal-${p.id}`} x="-10%" y="-10%" width="120%" height="120%">
					<feGaussianBlur stdDeviation={`${(vel * 16).toFixed(2)} 0`} />
				</filter>
			</svg>
			<Escenario perspectiva={1700}>
				<AbsoluteFill
					style={{
						transformStyle: 'preserve-3d',
						transform: `translateZ(${-alejar}px) rotateY(${giro}deg) translateX(${-pos * PASO}px)`,
						filter: vel > 0.05 ? `url(#gal-${p.id})` : undefined,
					}}
				>
					{imgs.map((k, i) => {
						const lejos = Math.abs(i - pos);
						// cada tarjeta respira a su ritmo; la que está en foco se acerca un poco
						const z = (1 - Math.min(1, lejos)) * 60;
						return (
							<Tarjeta
								key={k}
								ancho={TW}
								alto={TH}
								x={i * PASO}
								z={z}
								rotY={Math.sin(f / 70 + i) * 2.5}
								rotX={Math.cos(f / 90 + i) * 1.8}
								y={-40 + Math.sin(f / 60 + i * 2) * 6}
								style={{opacity: 1 - Math.min(0.6, lejos * 0.45)}}
							>
								<AbsoluteFill style={{transform: `scale(${1.04 + 0.05 * Math.min(1, Math.max(0, (f - (i === 0 ? 0 : cortes[i - 1] ?? 0)) / (dur / imgs.length)))})`}}>
									<Foto r={rec(ep, k)} nombre={k} />
								</AbsoluteFill>
							</Tarjeta>
						);
					})}
				</AbsoluteFill>
			</Escenario>
			{pies[actual] && vel < 0.3 && (
				<AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 70}}>
					<TextoEstudio
						key={actual}
						palabras={pies[actual].split(' ').map((t, j) => ({t, f: inicioActual + VIAJE / 2 + 2 + j * 3}))}
						tam={44}
					/>
				</AbsoluteFill>
			)}
		</AbsoluteFill>
	);
};
