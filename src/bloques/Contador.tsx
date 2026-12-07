import React from 'react';
import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Camara} from '../comun/Escena';
import {GRIS} from '../comun/Estudio';
import {aparece25} from '../comun/Losa';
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

const Ventanita: React.FC = () => (
	// aviso emergente de Windows XP: barra azul, triángulo amarillo, líneas de texto y botón OK
	<svg viewBox="0 0 60 46" width={74} height={57}>
		<defs>
			<linearGradient id="xpBarra" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stopColor="#3d8cf5" />
				<stop offset="1" stopColor="#0a4fc4" />
			</linearGradient>
		</defs>
		<rect x={1} y={1} width={58} height={44} rx={3} fill="#ece9d8" stroke="#0a3fa8" strokeWidth={2} />
		<rect x={1} y={1} width={58} height={10} rx={3} fill="url(#xpBarra)" />
		<rect x={48} y={3} width={8} height={6} rx={1.2} fill="#e0533d" stroke="#fff" strokeWidth={0.8} />
		<path d="M13 16 L22 32 L4 32 Z" fill="#ffd21f" stroke="#8a6a00" strokeWidth={1.2} strokeLinejoin="round" />
		<rect x={12.2} y={20} width={1.6} height={7} fill="#222" />
		<rect x={12.2} y={28.5} width={1.6} height={1.6} fill="#222" />
		<rect x={26} y={17} width={28} height={2.4} fill="#6b6b6b" />
		<rect x={26} y={22} width={24} height={2.4} fill="#6b6b6b" />
		<rect x={26} y={27} width={18} height={2.4} fill="#6b6b6b" />
		<rect x={21} y={35} width={18} height={7} rx={1.5} fill="#f6f6f2" stroke="#003c74" strokeWidth={1} />
	</svg>
);

/** Odómetro: cada dígito es una cinta que rueda (con desenfoque de movimiento) hasta su número. */
const Odometro: React.FC<{valor: number; final: number; golpe: number; velocidad: number}> = ({valor, final, golpe, velocidad}) => {
	const texto = miles(final);
	const digitos = texto.replace(/\./g, '').length;
	// Como un odómetro real: cada dígito queda en un número entero y solo gira cuando el de su
	// derecha pasa de 9 a 0 (antes usaba valor/pot y el 37 se quedaba en «3,7» = medio 4).
	const cifras: number[] = [];
	for (let k = 0; k < digitos; k++) {
		const pot = 10 ** (digitos - 1 - k);
		const base = Math.floor(valor / pot);
		const giro = pot === 1 ? valor - Math.floor(valor) : Math.min(1, Math.max(0, (valor % pot) - (pot - 1)));
		cifras.push(base + giro);
	}
	let d = 0;
	const ALTO = 300;
	return (
		<div style={{display: 'flex', transform: `scale(${1 + golpe}) perspective(900px) rotateX(8deg)`}}>
			{Array.from(texto).map((ch, i) => {
				if (ch === '.') {
					return (
						<span key={i} style={{fontFamily: F.titulo, fontSize: 300, color: GRIS.rojo, lineHeight: 1}}>
							.
						</span>
					);
				}
				const v = cifras[d++] % 10;
				const desenfoque = Math.min(10, velocidad * (d === 1 ? 0.3 : 3));
				return (
					<div
						key={i}
						style={{
							position: 'relative',
							width: 160,
							height: ALTO,
							overflow: 'hidden',
							// los bordes se desvanecen en transparencia (sin caja oscura sobre el gris)
							WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, #000 22%, #000 78%, transparent 100%)',
							maskImage: 'linear-gradient(180deg, transparent 0%, #000 22%, #000 78%, transparent 100%)',
						}}
					>
						<div style={{position: 'absolute', left: 0, right: 0, top: -v * ALTO, filter: `blur(${desenfoque}px)`}}>
							{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n, k) => (
								<div
									key={k}
									style={{
										height: ALTO,
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										fontFamily: F.titulo,
										fontSize: 300,
										lineHeight: 1,
										color: GRIS.rojo,
										textShadow: brillo('rgba(255,30,30,0.4)', 30),
									}}
								>
									{n}
								</div>
							))}
						</div>
					</div>
				);
			})}
		</div>
	);
};

/** Cifra que rueda hasta el número final + íconos en cascada (que pueden desaparecer uno a uno). */
export const Contador: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const dur = p.duracion;
	const {numero = 0, etiqueta = '', icono = 'persona', iconos = 10, desaparecer = false, enFrame = 8, prefijo = '', sufijo = ''} = p.params;
	const prog = interpolate(f, [enFrame, enFrame + 34], [0, 1], {...CL, easing: Easing.out(Easing.cubic)});
	const golpe = f >= enFrame + 34 ? Math.exp(-(f - enFrame - 34) / 6) * 0.14 : 0;
	// Zoom de cámara: se acerca mientras rueda y da un golpe cuando llega
	const zoomFinal = 1 + iv(f, [enFrame, enFrame + 34], [0, 0.1]) + golpe * 0.6;
	const inicioFuga = Math.floor(dur * 0.5);
	return (
		// Número y texto son UN SOLO BLOQUE: nada se ve hasta que la voz dice la cifra; entonces el
		// bloque entero se levanta en 2.5D (ESTILO.md: el número no aparece antes de tiempo)
		<AbsoluteFill style={{perspective: 1200, ...(f < enFrame - 8 ? {opacity: 0} : {})}}>
			<AbsoluteFill style={{...aparece25(f - (enFrame - 8), 18), display: 'block'}}>
			<Camara dur={dur} zoom={[1.02 * zoomFinal, 1.08 * zoomFinal]} rot={[-1, 1]}>
				<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
					<div style={{display: 'flex', alignItems: 'center'}}>
						{prefijo && <span style={{fontFamily: F.titulo, fontSize: 220, color: C.hueso, marginRight: 14}}>{prefijo}</span>}
						<Odometro valor={numero * prog} final={numero} golpe={golpe} velocidad={f >= enFrame && f < enFrame + 34 ? (1 - prog) * 4 : 0} />
						{sufijo && (
							<span style={{fontFamily: F.titulo, fontSize: 220, color: C.hueso, marginLeft: 14, opacity: iv(f, [enFrame + 20, enFrame + 34], [0, 1])}}>
								{sufijo}
							</span>
						)}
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
										{icono === 'barril' ? <Barril color="#a8743a" /> : icono === 'ventana' ? <Ventanita /> : <Persona color={C.hueso} />}
									</div>
									{fuga > 0 && icono !== 'barril' && (
										<div style={{position: 'absolute', inset: 0, opacity: fuga}}>
											<Persona color={GRIS.rojo} hueca />
										</div>
									)}
								</div>
							);
						})}
					</div>
				</AbsoluteFill>
			</Camara>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};
