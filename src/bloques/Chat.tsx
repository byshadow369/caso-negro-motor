import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {Vineta} from '../comun/Escena';
import {GRIS} from '../comun/Estudio';
import {Icono} from '../comun/Iconos';
import {CL} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

/**
 * CHAT: comentarios reales de usuarios como burbujas que se apilan y suben (BonziBuddy: «¡Es un
 * virus!», «No puedo desinstalar»). Al final pueden desenfocarse bajo una palabra roja enorme.
 * params.mensajes = [{texto, autor?, en?}]   params.final = {texto: "Indignación", en?}
 */
type Msj = {texto: string; autor?: string; enFrame?: number};
const frena = Easing.bezier(0.16, 1, 0.3, 1);
const ALTO = 150;

export const Chat: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const ms: Msj[] = p.params.mensajes ?? [];
	const fin: {texto?: string; enFrame?: number} | undefined = p.params.final;
	const tiempos = ms.map((m, i) => m.enFrame ?? 8 + i * 22);
	// la pila sube con frenado cada vez que entra un mensaje
	let n = 0;
	for (const t of tiempos) n += interpolate(f - t, [0, 14], [0, 1], {...CL, easing: frena});
	const kf = fin ? interpolate(f - (fin.enFrame ?? 1e9), [0, 14], [0, 1], {...CL, easing: frena}) : 0;
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, #1a1b20 0%, #060607 75%)'}}>
			<AbsoluteFill style={{filter: kf > 0 ? `blur(${kf * 10}px) brightness(${1 - kf * 0.55})` : undefined}}>
				{ms.map((m, i) => {
					const d = f - tiempos[i];
					if (d < 0) return null;
					const k = interpolate(d, [0, 14], [0, 1], {...CL, easing: frena});
					const izq = i % 2 === 0;
					const y = 900 - (n - i) * ALTO;
					return (
						<div
							key={i}
							style={{
								position: 'absolute',
								top: y,
								left: izq ? 260 : undefined,
								right: izq ? undefined : 260,
								display: 'flex',
								flexDirection: izq ? 'row' : 'row-reverse',
								alignItems: 'flex-end',
								gap: 18,
								opacity: k,
								transform: `scale(${0.8 + 0.2 * k}) rotate(${(izq ? -1 : 1) * 1.2}deg)`,
								transformOrigin: izq ? '0 100%' : '100% 100%',
							}}
						>
							<div style={{width: 76, height: 76, borderRadius: 38, background: '#2a2c33', border: '2px solid rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
								<Icono nombre="usuario" tam={46} color="#cfd3da" brillo={false} />
							</div>
							<div style={{maxWidth: 900, background: izq ? '#f4f4f6' : '#dfe9ff', color: '#14161a', borderRadius: 26, borderBottomLeftRadius: izq ? 6 : 26, borderBottomRightRadius: izq ? 26 : 6, padding: '18px 30px', boxShadow: '0 12px 26px rgba(0,0,0,0.55)'}}>
								{m.autor && <div style={{fontFamily: F.texto, fontWeight: 800, fontSize: 24, color: '#5a606b', marginBottom: 4}}>{m.autor}</div>}
								<div style={{fontFamily: F.texto, fontWeight: 600, fontSize: 40, lineHeight: 1.2}}>{m.texto}</div>
							</div>
						</div>
					);
				})}
			</AbsoluteFill>
			{fin && kf > 0 && (
				<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
					<div style={{fontFamily: F.impacto, fontSize: 190, letterSpacing: 4, color: GRIS.rojo, textShadow: '0 0 20px rgba(255,30,30,0.9), 0 0 60px rgba(255,0,0,0.55)', opacity: kf, transform: `scale(${1.2 - 0.2 * kf})`, filter: kf < 0.99 ? `blur(${(1 - kf) * 10}px)` : undefined}}>
						{fin.texto}
					</div>
				</AbsoluteFill>
			)}
			<Vineta fuerza={0.55} />
		</AbsoluteFill>
	);
};
