import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import {type Accion, cuadroAgente, Sprite, useAgente} from '../comun/Agente';
import {CL, rec} from '../comun/util';
import type {BloqueProps} from '../tipos';

/**
 * PERSONAJE: el personaje ORIGINAL animado (sprites de Microsoft Agent, p. ej. Bonzi) grande en el
 * estudio gris, con sombra y flotando. Como en la referencia:
 *  - silueta: empieza como silueta blanca y se REVELA a color cuando la voz dice «revelarEn».
 *  - rotulo: palabra enorme detrás del personaje (p. ej. «BONZIBUDDY»), desenfocada y en 3D.
 *  - desintegrarEn: el personaje se rompe en pedazos que salen volando (momento «no era tu amigo»).
 * params: {agente, acciones: [{anim, en?, repetir?}], escala?, x?, y?, silueta?, revelarEn?, rotulo?, desintegrarEn?}
 */
const frena = Easing.bezier(0.16, 1, 0.3, 1);
const COLS = 12;
const FILAS = 10;

export const Personaje: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const r = rec(ep, p.params.agente);
	const datos = useAgente(r?.agente);
	const acciones: Accion[] = p.params.acciones ?? [{anim: 'Show'}];
	const esc: number = p.params.escala ?? 4.2;
	const revelar: number | undefined = p.params.revelarFrame;
	const romper: number | undefined = p.params.desintegrarFrame;
	if (!r?.agente || !datos) return null;
	const [w, h] = datos.framesize;
	const W = w * esc;
	const H = h * esc;
	// si se desintegra, el personaje se congela en ese cuadro
	const fc = romper !== undefined ? Math.min(f, romper) : f;
	const capas = cuadroAgente(datos, acciones, fc, fps);
	const flotaY = Math.sin(f / 22) * 10;
	const giro = Math.sin(f / 37) * 4;
	const x0 = 960 - W / 2 + (p.params.x ?? 0);
	const y0 = 560 - H / 2 + (p.params.y ?? 0) + flotaY;
	const color = p.params.silueta ? (revelar === undefined ? 0 : interpolate(f, [revelar, revelar + 8], [0, 1], CL)) : 1;
	const destello = p.params.silueta && revelar !== undefined ? interpolate(f, [revelar - 1, revelar + 2, revelar + 14], [0, 1, 0], CL) : 0;
	const rotulo: string | undefined = p.params.rotulo;
	const entraRotulo = interpolate(f, [4, 30], [0, 1], {...CL, easing: frena});
	const roto = romper !== undefined && f >= romper;

	const cuerpo = (silueta: boolean, op: number) => (
		<Sprite
			ruta={r.agente!}
			datos={datos}
			capas={capas}
			escala={esc}
			style={{
				position: 'absolute',
				left: x0,
				top: y0,
				opacity: op,
				filter: silueta
					? 'brightness(0) invert(1) drop-shadow(0 0 18px rgba(255,255,255,0.55))'
					: 'drop-shadow(0 0 2px rgba(255,255,255,0.45)) drop-shadow(0 0 24px rgba(170,120,255,0.25)) drop-shadow(20px 40px 30px rgba(0,0,0,0.55))',
				transform: `perspective(1400px) rotateY(${giro}deg)`,
			}}
		/>
	);

	return (
		<AbsoluteFill style={{overflow: 'hidden'}}>
			{rotulo && (
				<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', perspective: 1200}}>
					<div
						style={{
							fontFamily: 'Arial Black, Arial, sans-serif',
							fontWeight: 900,
							fontSize: 300,
							letterSpacing: -6,
							color: '#e9e9ee',
							whiteSpace: 'nowrap',
							textShadow: '0 0 30px rgba(255,255,255,0.25), 0 18px 0 #6c6c74, 0 30px 40px rgba(0,0,0,0.6)',
							opacity: entraRotulo * 0.9,
							filter: `blur(${2 + (1 - entraRotulo) * 14}px)`,
							transform: `translateY(${60 - f * 0.3}px) rotateX(18deg) rotateY(${-14 + f * 0.08}deg) scale(${1.15 - entraRotulo * 0.1 + f * 0.0012})`,
						}}
					>
						{rotulo}
					</div>
				</AbsoluteFill>
			)}
			{/* sombra en el piso */}
			<div
				style={{
					position: 'absolute',
					left: x0 + W * 0.18,
					top: 560 + (p.params.y ?? 0) + H * 0.43,
					width: W * 0.64,
					height: H * 0.09,
					borderRadius: '50%',
					background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 70%)',
					opacity: roto ? interpolate(f, [romper!, romper! + 20], [1, 0], CL) : 1,
				}}
			/>
			{!roto && color < 1 && cuerpo(true, 1 - color)}
			{!roto && color > 0 && cuerpo(false, color)}
			{roto &&
				// DESINTEGRACIÓN: pedazos del último cuadro salen volando hacia arriba a la derecha
				new Array(COLS * FILAS).fill(0).map((_, k) => {
					const cx = k % COLS;
					const cy = Math.floor(k / COLS);
					const tw = w / COLS;
					const th = h / FILAS;
					const retraso = (COLS - 1 - cx) * 1.4 + random(`d${k}`) * 6;
					const d = Math.max(0, f - romper! - retraso);
					const u = interpolate(d, [0, 26], [0, 1], {...CL, easing: Easing.in(Easing.quad)});
					const vx = 300 + random(`x${k}`) * 900;
					const vy = -250 - random(`y${k}`) * 700;
					return (
						<div
							key={k}
							style={{
								position: 'absolute',
								left: x0 + cx * tw * esc,
								top: y0 + cy * th * esc,
								width: tw * esc + 1,
								height: th * esc + 1,
								overflow: 'hidden',
								opacity: 1 - u,
								filter: u > 0.02 ? `blur(${u * 6}px)` : undefined,
								transform: `translate(${u * vx}px, ${u * vy}px) rotate(${u * (random(`r${k}`) - 0.5) * 540}deg) scale(${1 - u * 0.5})`,
							}}
						>
							<Sprite
								ruta={r.agente!}
								datos={datos}
								capas={capas}
								escala={esc}
								soloBase
								style={{position: 'absolute', left: -cx * tw * esc, top: -cy * th * esc}}
							/>
						</div>
					);
				})}
			{destello > 0 && <AbsoluteFill style={{background: `radial-gradient(circle at 50% 50%, rgba(190,150,255,${destello * 0.35}) 0%, rgba(0,0,0,0) 55%)`}} />}
		</AbsoluteFill>
	);
};
