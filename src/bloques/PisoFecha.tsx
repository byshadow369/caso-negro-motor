import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {CL} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

/**
 * PISO DE CUADRÍCULA CON FECHA EN 3D (estreno EP005; medido en el gancho de Redoine Faïd, 0-3 s):
 * un piso de cuadrícula en perspectiva que avanza hacia la cámara, con niebla en el horizonte, y la
 * fecha en blanco itálica que entra VOLANDO desde el fondo, girada en 3D, y frena delante. El año
 * llega después, más grande, y su última cifra se enciende en rojo. Debajo, un rótulo espaciado.
 *
 * params:
 *   fecha: "24 DE NOVIEMBRE"   (entra al empezar o en "en")
 *   anio: "1971"               anioEn?: {en: "mil"}  (cuándo llega el año)
 *   sub?: "PORTLAND · OREGÓN"  subEn?: {en: "Portland"}
 */
const frena = Easing.bezier(0.12, 0.9, 0.25, 1);

export const PisoFecha: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const {fecha = '', anio = '', sub = ''} = p.params;
	const f0 = p.params.enFrame ?? 2;
	const fa = p.params.anioEn?.enFrame ?? f0 + 22;
	const fs = p.params.subEn?.enFrame ?? fa + 18;
	// el piso avanza siempre (la cámara «vuela» a ras del suelo)
	const avance = (f * 9) % 160;
	const vuelo = (fr: number, largo = 22) => frena(interpolate(f, [fr, fr + largo], [0, 1], CL));
	const k1 = vuelo(f0, 24);
	const k2 = vuelo(fa, 20);
	const k3 = interpolate(f, [fs, fs + 16], [0, 1], CL);
	const deriva = interpolate(f, [0, p.duracion + p.trans], [0, 1], CL);
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 38%, #2a2c31 0%, #121316 55%, #050506 100%)', overflow: 'hidden'}}>
			{/* piso */}
			<AbsoluteFill style={{perspective: 700, perspectiveOrigin: '50% 30%'}}>
				<div
					style={{
						position: 'absolute',
						left: -2400,
						width: 6720,
						top: 520,
						height: 3000,
						transformOrigin: '50% 0%',
						transform: 'rotateX(78deg)',
						backgroundImage:
							'linear-gradient(rgba(220,225,235,0.34) 2px, transparent 2px), linear-gradient(90deg, rgba(220,225,235,0.34) 2px, transparent 2px)',
						backgroundSize: '160px 160px',
						backgroundPosition: `${-deriva * 60}px ${avance}px`,
						maskImage: 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 22%, rgba(0,0,0,1) 100%)',
						WebkitMaskImage: 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 22%, rgba(0,0,0,1) 100%)',
					}}
				/>
			</AbsoluteFill>
			{/* niebla y luz en el horizonte */}
			<AbsoluteFill style={{background: 'radial-gradient(ellipse 70% 18% at 50% 49%, rgba(200,210,230,0.20), rgba(0,0,0,0) 70%)'}} />
			{/* texto en 3D */}
			<AbsoluteFill style={{perspective: 1100, perspectiveOrigin: '50% 45%'}}>
				<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', transformStyle: 'preserve-3d', transform: `rotateY(${-14 + deriva * 5}deg) rotateX(8deg) translateY(-90px)`}}>
					<div
						style={{
							fontFamily: F.impacto,
							fontSize: 150,
							letterSpacing: 6,
							color: '#fff',
							transform: `translateZ(${(1 - k1) * -4200}px) translateX(${(1 - k1) * 900}px) rotateY(${(1 - k1) * 40}deg) skewX(-12deg)`,
							opacity: interpolate(f, [f0, f0 + 6], [0, 1], CL),
							filter: `blur(${(1 - k1) * 10}px)`,
							textShadow: '0 0 18px rgba(255,255,255,0.45), 0 0 50px rgba(255,255,255,0.18), 0 10px 18px rgba(0,0,0,0.7)',
							whiteSpace: 'nowrap',
						}}
					>
						{fecha}
					</div>
					<div
						style={{
							display: 'flex',
							fontFamily: F.impacto,
							fontSize: 290,
							lineHeight: 1,
							marginTop: -10,
							transform: `translateZ(${(1 - k2) * -3000}px) translateX(${(1 - k2) * -700}px) rotateY(${(1 - k2) * -35}deg) skewX(-12deg)`,
							opacity: interpolate(f, [fa, fa + 6], [0, 1], CL),
							filter: `blur(${(1 - k2) * 10}px)`,
						}}
					>
						{Array.from(String(anio)).map((l, i, arr) => {
							const rojo = i === arr.length - 1 && f > fa + 16;
							return (
								<span
									key={i}
									style={{
										color: rojo ? '#ff2a2a' : '#fff',
										textShadow: rojo
											? '0 0 20px rgba(255,30,30,0.9), 0 0 60px rgba(255,0,0,0.5)'
											: '0 0 18px rgba(255,255,255,0.4), 0 0 50px rgba(255,255,255,0.15), 0 10px 18px rgba(0,0,0,0.7)',
									}}
								>
									{l}
								</span>
							);
						})}
					</div>
					{sub && (
						<div
							style={{
								marginTop: 26,
								fontFamily: F.redonda,
								fontWeight: 600,
								fontSize: 34,
								color: '#e8e8ea',
								letterSpacing: 6 + k3 * 18,
								opacity: k3 * 0.9,
								transform: 'translateZ(60px)',
								whiteSpace: 'nowrap',
							}}
						>
							{sub}
						</div>
					)}
				</AbsoluteFill>
			</AbsoluteFill>
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.75) 100%)'}} />
		</AbsoluteFill>
	);
};
