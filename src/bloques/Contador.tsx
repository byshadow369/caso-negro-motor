import React from 'react';
import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Camara, Fondo, Vineta} from '../comun/Escena';
import {CL, iv} from '../comun/util';
import {brillo, C, F} from '../marca';
import type {BloqueProps} from '../tipos';

const miles = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

const Barril: React.FC<{color: string}> = ({color}) => (
	<svg viewBox="0 0 40 50" width={46} height={58}>
		<rect x={4} y={2} width={32} height={46} rx={11} fill={color} />
		<rect x={3} y={12} width={34} height={4} fill="#00000055" />
		<rect x={3} y={34} width={34} height={4} fill="#00000055" />
		<rect x={10} y={4} width={4} height={42} rx={2} fill="#ffffff22" />
	</svg>
);

const Persona: React.FC<{color: string; hueca?: boolean}> = ({color, hueca}) => (
	<svg viewBox="0 0 40 60" width={70} height={105}>
		<circle cx={20} cy={11} r={9} fill={hueca ? 'none' : color} stroke={color} strokeWidth={hueca ? 1.5 : 0} strokeDasharray={hueca ? '3 3' : undefined} />
		<path
			d="M5 58 V34 Q5 23 20 23 Q35 23 35 34 V58 Z"
			fill={hueca ? 'none' : color}
			stroke={color}
			strokeWidth={hueca ? 1.5 : 0}
			strokeDasharray={hueca ? '3 3' : undefined}
		/>
	</svg>
);

/** Cifra que rueda hasta el número final + íconos en cascada (que pueden desaparecer uno a uno). */
export const Contador: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const dur = p.duracion;
	const {numero = 0, etiqueta = '', icono = 'persona', iconos = 10, desaparecer = false, enFrame = 8} = p.params;
	const prog = interpolate(f, [enFrame, enFrame + 34], [0, 1], {...CL, easing: Easing.out(Easing.cubic)});
	const golpe = f >= enFrame + 34 ? Math.exp(-(f - enFrame - 34) / 6) * 0.12 : 0;
	const inicioFuga = Math.floor(dur * 0.5);
	return (
		<AbsoluteFill>
			<Fondo ep={ep} tipo="niebla" dur={dur} />
			<Camara dur={dur} zoom={[1.0, 1.06]}>
				<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
					<div
						style={{
							fontFamily: F.titulo,
							fontSize: 300,
							lineHeight: 0.9,
							color: C.ambar,
							textShadow: brillo('rgba(255,176,0,0.4)', 36),
							transform: `scale(${1 + golpe})`,
						}}
					>
						{miles(Math.round(numero * prog))}
					</div>
					<div
						style={{
							fontFamily: F.titulo,
							fontSize: 66,
							letterSpacing: 12,
							color: C.hueso,
							opacity: iv(f, [enFrame + 10, enFrame + 24], [0, 1]),
							marginBottom: 50,
						}}
					>
						{etiqueta}
					</div>
					<div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14, width: 1300}}>
						{new Array(iconos).fill(0).map((_, i) => {
							const s = spring({frame: f - enFrame - i * 2, fps, config: {damping: 12}});
							const fuga = desaparecer ? iv(f, [inicioFuga + i * 4, inicioFuga + i * 4 + 10], [0, 1]) : 0;
							return (
								<div key={i} style={{transform: `scale(${s})`, position: 'relative'}}>
									<div style={{opacity: 1 - fuga * 0.9}}>
										{icono === 'barril' ? <Barril color="#a8743a" /> : <Persona color={C.hueso} />}
									</div>
									{fuga > 0 && icono !== 'barril' && (
										<div style={{position: 'absolute', inset: 0, opacity: fuga}}>
											<Persona color={C.ambar} hueca />
										</div>
									)}
								</div>
							);
						})}
					</div>
				</AbsoluteFill>
			</Camara>
			<Vineta />
		</AbsoluteFill>
	);
};
