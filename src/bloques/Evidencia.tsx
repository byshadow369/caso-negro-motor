import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {CL, rec} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

/**
 * EVIDENCIA SOBRE LA MESA (estreno EP005): una foto REAL del caso apoyada sobre una mesa oscura,
 * inclinada en 3D como un papel de verdad, con dos modos:
 *  - "linterna": todo está a oscuras y un haz de linterna cálido recorre la foto por los puntos
 *    pedidos (el haz tiembla un poco, como en la mano), revelando lo que hay.
 *  - "lupa": la foto está iluminada y en cada punto aparece una lupa que la amplía ×2,3 con un aro
 *    grueso y una etiqueta de sello («✓ COINCIDE»).
 *
 * params:
 *   img: clave del recurso (foto real)
 *   modo: "linterna" | "lupa"
 *   puntos: [{x: 0-1, y: 0-1 (sobre la foto), en?, t?: "✓ COINCIDE"}]
 *   rotulo?: "BILLETE DEL VUELO 305"   etiqueta de evidencia atada con hilo (arriba a la izquierda)
 */
type Punto = {x: number; y: number; enFrame?: number; t?: string};
const frena = Easing.bezier(0.16, 1, 0.3, 1);

export const Evidencia: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const r = rec(ep, p.params.img);
	const modo = p.params.modo ?? 'lupa';
	const puntos: Punto[] = p.params.puntos ?? [];
	const dur = p.duracion + p.trans;
	const asp = r?.w && r?.h ? r.w / r.h : 1.5;
	const W = asp > 1.4 ? 1300 : 1100;
	const H = W / asp;
	const k = interpolate(f, [0, dur], [0, 1], CL);
	const entra = frena(interpolate(f, [0, 18], [0, 1], CL));
	// posición del haz: va de punto en punto
	let hx = 0.15;
	let hy = 0.5;
	puntos.forEach((q, i) => {
		const f0 = q.enFrame ?? 10 + i * 30;
		const ant = i === 0 ? {x: 0.05, y: 0.45} : puntos[i - 1];
		const t = Easing.bezier(0.45, 0, 0.55, 1)(interpolate(f, [f0 - 14, f0 + 6], [0, 1], CL));
		if (f >= f0 - 14) {
			hx = ant.x + (q.x - ant.x) * t;
			hy = ant.y + (q.y - ant.y) * t;
		}
	});
	hx += Math.sin(f / 7) * 0.006;
	hy += Math.cos(f / 9) * 0.006;
	const foto = r?.src ? <Img src={staticFile(r.src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} /> : <div style={{width: '100%', height: '100%', background: '#444'}} />;
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, #2a2622 0%, #121010 55%, #050404 100%)', overflow: 'hidden'}}>
			<AbsoluteFill style={{opacity: 0.25, backgroundImage: 'repeating-linear-gradient(94deg, rgba(0,0,0,0) 0 30px, rgba(0,0,0,0.4) 31px 33px, rgba(0,0,0,0) 34px 80px)'}} />
			<AbsoluteFill style={{perspective: 1800}}>
				<div
					style={{
						position: 'absolute',
						left: 960 - W / 2,
						top: 540 - H / 2,
						width: W,
						height: H,
						transform: `translateY(${(1 - entra) * 80}px) rotateX(${22 - k * 6}deg) rotateZ(${-3 + k * 2}deg) scale(${0.97 + k * 0.05})`,
						opacity: entra,
						boxShadow: '0 40px 70px rgba(0,0,0,0.8), 0 0 0 10px #ece6d8',
						background: '#ece6d8',
					}}
				>
					<div style={{position: 'absolute', inset: 0, filter: modo === 'linterna' ? 'contrast(1.1) saturate(0.85)' : 'contrast(1.06) saturate(0.9)'}}>{foto}</div>
					{modo === 'linterna' && (
						<div
							style={{
								position: 'absolute',
								inset: -2,
								background: `radial-gradient(circle at ${hx * 100}% ${hy * 100}%, rgba(0,0,0,0) 0px, rgba(0,0,0,0) ${H * 0.22}px, rgba(0,0,0,0.88) ${H * 0.5}px, rgba(0,0,0,0.96) 100%)`,
							}}
						/>
					)}
					{modo === 'lupa' &&
						puntos.map((q, i) => {
							const d = f - (q.enFrame ?? 10 + i * 30);
							if (d < 0) return null;
							const kk = frena(interpolate(d, [0, 14], [0, 1], CL));
							const R = 150;
							const Z = 2.3;
							return (
								<div key={i} style={{position: 'absolute', left: q.x * W - R, top: q.y * H - R, width: R * 2, height: R * 2, transform: `scale(${kk}) translateZ(30px)`, opacity: kk}}>
									<div style={{position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', boxShadow: '0 0 0 12px #1b1b1d, 0 0 0 15px #6a6a70, 0 30px 40px rgba(0,0,0,0.7)'}}>
										<div style={{position: 'absolute', width: W * Z, height: H * Z, left: R - q.x * W * Z, top: R - q.y * H * Z}}>{foto}</div>
										<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(circle at 35% 30%, rgba(255,255,255,0.25), rgba(255,255,255,0) 45%)'}} />
									</div>
									{q.t && (
										<div
											style={{
												position: 'absolute',
												left: R * 1.6,
												top: -20,
												padding: '8px 20px',
												border: '5px solid #2ecc71',
												color: '#2ecc71',
												fontFamily: F.impacto,
												fontSize: 44,
												letterSpacing: 4,
												whiteSpace: 'nowrap',
												transform: `rotate(-8deg) scale(${1 + (1 - interpolate(d, [10, 18], [0, 1], CL)) * 0.8})`,
												opacity: interpolate(d, [10, 14], [0, 1], CL),
												background: 'rgba(10,20,12,0.55)',
												textShadow: '0 0 12px rgba(46,204,113,0.7)',
											}}
										>
											{q.t}
										</div>
									)}
								</div>
							);
						})}
				</div>
			</AbsoluteFill>
			{p.params.rotulo && (
				<div
					style={{
						position: 'absolute',
						left: 130,
						top: 90,
						padding: '14px 30px 14px 56px',
						background: '#efe3b8',
						color: '#2b2118',
						fontFamily: F.maquina,
						fontSize: 34,
						clipPath: 'polygon(30px 0, 100% 0, 100% 100%, 30px 100%, 0 50%)',
						transform: `rotate(${-4 + Math.sin(f / 18) * 1.5}deg) translateY(${(1 - entra) * -120}px)`,
						boxShadow: '0 10px 20px rgba(0,0,0,0.6)',
					}}
				>
					<div style={{position: 'absolute', left: 22, top: '50%', width: 14, height: 14, marginTop: -7, borderRadius: '50%', background: '#121010'}} />
					{p.params.rotulo}
				</div>
			)}
			{modo === 'linterna' && <AbsoluteFill style={{background: `radial-gradient(circle at ${(960 - W / 2 + hx * W) / 19.2}% ${(540 - H / 2 + hy * H) / 10.8}%, rgba(255,210,150,0.10), rgba(0,0,0,0) 30%)`, mixBlendMode: 'screen'}} />}
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.75) 100%)'}} />
		</AbsoluteFill>
	);
};
