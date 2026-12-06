import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Camara, Fondo, Polvo, Vineta} from '../comun/Escena';
import {iv} from '../comun/util';
import {brillo, C, F} from '../marca';
import type {BloqueProps} from '../tipos';

/** Fecha gigante: el día entra, el año aparece letra por letra y un círculo ámbar se dibuja alrededor. */
export const FechaGrande: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const dur = p.duracion;
	const {dia = '', anio = '', sub = ''} = p.params;
	const aDia = iv(f, [4, 16], [0, 1]);
	const circulo = iv(f, [26, 48], [0, 1]);
	return (
		<AbsoluteFill>
			<Fondo ep={ep} tipo="niebla" dur={dur} />
			<Camara dur={dur} zoom={[1.0, 1.09]} y={[10, -10]}>
				<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
					<div
						style={{
							position: 'absolute',
							fontFamily: F.titulo,
							fontSize: 900,
							color: C.hueso,
							opacity: 0.05,
							filter: 'blur(6px)',
							transform: `translateX(${iv(f, [0, dur], [80, -80])}px)`,
						}}
					>
						{anio}
					</div>
					<div
						style={{
							fontFamily: F.titulo,
							fontSize: 150,
							letterSpacing: 18,
							color: C.hueso,
							opacity: aDia,
							transform: `translateY(${(1 - aDia) * 40}px)`,
							marginBottom: -40,
						}}
					>
						{dia}
					</div>
					<div style={{position: 'relative', display: 'flex'}}>
						{Array.from(anio as string).map((l, i) => {
							const a = iv(f, [10 + i * 3, 20 + i * 3], [0, 1]);
							return (
								<span
									key={i}
									style={{
										fontFamily: F.titulo,
										fontSize: 340,
										lineHeight: 1,
										color: C.ambar,
										textShadow: brillo('rgba(255,176,0,0.45)', 30),
										opacity: a,
										filter: `blur(${(1 - a) * 14}px)`,
										transform: `scale(${1.25 - 0.25 * a})`,
									}}
								>
									{l}
								</span>
							);
						})}
						<svg
							width={760}
							height={420}
							viewBox="0 0 760 420"
							style={{position: 'absolute', left: -110, top: -50, transform: 'rotate(-5deg)'}}
						>
							<ellipse
								cx={380}
								cy={210}
								rx={350}
								ry={175}
								fill="none"
								stroke={C.ambar}
								strokeWidth={7}
								strokeLinecap="round"
								pathLength={1}
								strokeDasharray={1}
								strokeDashoffset={1 - circulo}
								opacity={0.9}
							/>
						</svg>
					</div>
					<div
						style={{
							fontFamily: F.texto,
							fontWeight: 600,
							fontSize: 34,
							letterSpacing: 16,
							color: C.hueso,
							opacity: iv(f, [36, 50], [0, 0.75]),
							marginTop: 30,
						}}
					>
						{sub}
					</div>
				</AbsoluteFill>
			</Camara>
			<Polvo ancho={1920} alto={1080} n={30} />
			<Vineta />
		</AbsoluteFill>
	);
};
