import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, random, staticFile, useCurrentFrame} from 'remotion';
import {CL, rec} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

/**
 * FOTOS COLGADAS DE HILOS + SELLO (estreno EP005; medido en Kryptos 41-44 s y en el logo que cuelga
 * de un hilo): sobre un fondo propio desenfocado y oscuro (una foto de Flow sin personas), las fotos
 * reales bajan una tras otra colgando de un hilo, se balancean como péndulos que se frenan y llevan
 * un rótulo a mano. Arriba, un contador de años corre de un año a otro. Al final, un sello rojo
 * enorme cae de golpe, sacude todo y deja una nube de polvo de tinta.
 *
 * params:
 *   fondo?: clave del recurso (lugar sin personas; se ve desenfocado y oscuro)
 *   fotos: [{img, t?: "RETRATO A", en?}]
 *   anios?: {de: 1971, a: 2016, en?, dura?: 2.5}
 *   sello?: {t: "SIN RESOLVER", en?}
 */
type Foto = {img: string; t?: string; enFrame?: number};
const frena = Easing.bezier(0.16, 1, 0.3, 1);

export const Colgados: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const fotos: Foto[] = p.params.fotos ?? [];
	const fondo = rec(ep, p.params.fondo);
	const anios = p.params.anios as {de: number; a: number; enFrame?: number; dura?: number} | undefined;
	const sello = p.params.sello as {t: string; enFrame?: number} | undefined;
	const fs = sello?.enFrame ?? 9999;
	const ds = f - fs;
	// sacudida del golpe del sello
	const golpe = ds >= 0 && ds < 20 ? Math.exp(-ds / 4) : 0;
	const sx = golpe * 14 * Math.sin(ds * 2.3);
	const sy = golpe * 10 * Math.cos(ds * 3.1);
	const dur = p.duracion + p.trans;
	const n = fotos.length;
	const ancho = Math.min(420, 1500 / Math.max(1, n));
	return (
		<AbsoluteFill style={{background: '#0a0a0b', overflow: 'hidden'}}>
			{fondo?.src && (
				<AbsoluteFill style={{transform: `scale(${1.12 + interpolate(f, [0, dur], [0, 0.04], CL)})`, filter: 'blur(14px) brightness(0.42) saturate(0.7)'}}>
					<Img src={staticFile(fondo.src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
				</AbsoluteFill>
			)}
			<AbsoluteFill style={{transform: `translate(${sx}px, ${sy}px)`}}>
				{fotos.map((q, i) => {
					const r = rec(ep, q.img);
					const d = f - (q.enFrame ?? 4 + i * 10);
					if (d < 0) return null;
					const baja = frena(interpolate(d, [0, 22], [0, 1], CL));
					const amp = (8 + random(`col${i}`) * 6) * Math.exp(-d / 34) + 1.2;
					const ang = Math.sin(d * 0.14 + i * 1.3) * amp;
					const x = 960 + (i - (n - 1) / 2) * (ancho + 70);
					const hilo = 150 + (i % 2) * 70;
					const asp = r?.w && r?.h ? r.w / r.h : 0.7;
					const w = ancho;
					const h = Math.min(560, w / asp);
					return (
						<div key={i} style={{position: 'absolute', left: x, top: 0, width: 0, height: 0, transformOrigin: '0 0', transform: `translateY(${(1 - baja) * -900}px) rotate(${ang}deg)`}}>
							{/* hilo */}
							<div style={{position: 'absolute', left: -1, top: 0, width: 2, height: hilo, background: 'rgba(235,230,220,0.75)'}} />
							{/* pinza */}
							<div style={{position: 'absolute', left: -14, top: hilo - 12, width: 28, height: 34, borderRadius: 4, background: '#7a6a52', boxShadow: '0 4px 6px rgba(0,0,0,0.5)', zIndex: 2}} />
							{/* foto con marco blanco */}
							<div style={{position: 'absolute', left: -w / 2 - 14, top: hilo, width: w + 28, padding: '14px 14px 70px', background: '#efeadf', boxShadow: '0 30px 50px rgba(0,0,0,0.75)'}}>
								<div style={{width: w, height: h, overflow: 'hidden', background: '#222'}}>
									{r?.src && <Img src={staticFile(r.src)} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.08)'}} />}
								</div>
								{q.t && <div style={{position: 'absolute', left: 0, right: 0, bottom: 12, textAlign: 'center', fontFamily: F.mano, fontWeight: 700, fontSize: 40, color: '#1d2a5a'}}>{q.t}</div>}
							</div>
						</div>
					);
				})}
				{anios && (() => {
					const f0 = anios.enFrame ?? 0;
					const k = Easing.bezier(0.3, 0, 0.2, 1)(interpolate(f, [f0, f0 + (anios.dura ?? 2.5) * 30], [0, 1], CL));
					const a = Math.round(anios.de + (anios.a - anios.de) * k);
					return (
						<div style={{position: 'absolute', left: 0, right: 0, bottom: 80, textAlign: 'center', opacity: interpolate(f, [f0, f0 + 8], [0, 1], CL)}}>
							<span style={{fontFamily: F.impacto, fontSize: 120, color: '#fff', letterSpacing: 6, textShadow: '0 0 20px rgba(255,255,255,0.35), 0 8px 18px rgba(0,0,0,0.8)'}}>
								{anios.de} <span style={{color: 'rgba(255,255,255,0.5)'}}>→</span> <span style={{color: k >= 1 ? '#ff2a2a' : '#fff'}}>{a}</span>
							</span>
						</div>
					);
				})()}
			</AbsoluteFill>
			{sello && ds >= 0 && (() => {
				const k = Easing.bezier(0.7, 0, 0.9, 0.4)(interpolate(ds, [0, 7], [0, 1], CL));
				const esc = 3.2 - 2.2 * k;
				return (
					<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
						{/* polvo de tinta */}
						{ds >= 7 &&
							Array.from({length: 26}, (_, i) => {
								const a = random(`sp${i}`) * Math.PI * 2;
								const v = 200 + random(`sv${i}`) * 420;
								const t = Math.min(1, (ds - 7) / 20);
								return (
									<div
										key={i}
										style={{
											position: 'absolute',
											width: 10 + random(`sr${i}`) * 18,
											height: 10 + random(`sr${i}`) * 18,
											borderRadius: '50%',
											background: 'rgba(210,20,20,0.6)',
											filter: 'blur(4px)',
											transform: `translate(${Math.cos(a) * v * Easing.out(Easing.cubic)(t)}px, ${Math.sin(a) * v * 0.6 * Easing.out(Easing.cubic)(t)}px)`,
											opacity: 1 - t,
										}}
									/>
								);
							})}
						<div
							style={{
								padding: '18px 60px',
								border: '14px solid #e01b1b',
								borderRadius: 18,
								color: '#ff2020',
								fontFamily: F.impacto,
								fontSize: 150,
								letterSpacing: 10,
								transform: `rotate(-9deg) scale(${esc})`,
								opacity: interpolate(ds, [0, 3], [0, 0.95], CL),
								background: 'rgba(12,2,2,0.55)',
								textShadow: '0 0 30px rgba(255,20,20,0.5)',
								boxShadow: '0 0 40px rgba(255,20,20,0.35), inset 0 0 30px rgba(255,20,20,0.25)',
								maskImage: 'repeating-radial-gradient(circle at 30% 40%, black 0 3px, rgba(0,0,0,0.75) 4px 6px)',
								WebkitMaskImage: 'repeating-radial-gradient(circle at 30% 40%, black 0 3px, rgba(0,0,0,0.75) 4px 6px)',
								whiteSpace: 'nowrap',
							}}
						>
							{sello.t}
						</div>
					</AbsoluteFill>
				);
			})()}
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.75) 100%)'}} />
		</AbsoluteFill>
	);
};
