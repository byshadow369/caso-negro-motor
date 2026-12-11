import React, {useId} from 'react';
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
 *
 * Lupa (pedido del 10-dic-2026): el vidrio deforma como una lente de verdad (bulge: el centro se
 * agranda más que los bordes), tiene aro de metal pulido con mango y un brillo que cruza el vidrio.
 */
const mapas: Record<number, string> = {};
/** Mapa de desplazamiento del bulge: cada punto toma la imagen de más cerca del centro. */
const mapaBulge = () => {
	if (mapas[0]) return mapas[0];
	const n = 256;
	const c = document.createElement('canvas');
	c.width = c.height = n;
	const g = c.getContext('2d')!;
	const im = g.createImageData(n, n);
	for (let y = 0; y < n; y++) {
		for (let x = 0; x < n; x++) {
			const u = (x / (n - 1)) * 2 - 1;
			const v = (y / (n - 1)) * 2 - 1;
			const k = Math.max(0, 1 - (u * u + v * v));
			const i = (y * n + x) * 4;
			im.data[i] = 128 - 127 * u * k;
			im.data[i + 1] = 128 - 127 * v * k;
			im.data[i + 2] = 128;
			im.data[i + 3] = 255;
		}
	}
	g.putImageData(im, 0, 0);
	mapas[0] = c.toDataURL('image/png');
	return mapas[0];
};
type Punto = {x: number; y: number; enFrame?: number; t?: string};
const frena = Easing.bezier(0.16, 1, 0.3, 1);

export const Evidencia: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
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
									<svg width={0} height={0} style={{position: 'absolute'}}>
										<filter id={`${uid}b${i}`} filterUnits="userSpaceOnUse" x={0} y={0} width={R * 2} height={R * 2} colorInterpolationFilters="sRGB">
											<feImage href={mapaBulge()} x={0} y={0} width={R * 2} height={R * 2} preserveAspectRatio="none" result="m" />
											<feDisplacementMap in="SourceGraphic" in2="m" scale={R * 0.9} xChannelSelector="R" yChannelSelector="G" />
										</filter>
									</svg>
									{/* mango: sale abajo a la derecha, con su anillo de metal */}
									<div style={{position: 'absolute', left: R * 1.62, top: R * 1.62, width: R * 0.36, height: R * 1.25, borderRadius: R * 0.08, transformOrigin: '50% 0', transform: 'rotate(-45deg)', background: 'linear-gradient(90deg, #120d0a, #3a2a20 45%, #0d0907)', boxShadow: '0 20px 30px rgba(0,0,0,0.7)'}}>
										<div style={{position: 'absolute', left: -4, right: -4, top: 0, height: R * 0.22, borderRadius: 6, background: 'linear-gradient(90deg, #6d6f76, #f4f5f8 40%, #8a8c93 60%, #3e4046)'}} />
									</div>
									<div style={{position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', boxShadow: '0 30px 40px rgba(0,0,0,0.7)'}}>
										<div style={{position: 'absolute', inset: 0, filter: `url(#${uid}b${i})`}}>
											<div style={{position: 'absolute', width: W * Z, height: H * Z, left: R - q.x * W * Z, top: R - q.y * H * Z}}>{foto}</div>
										</div>
										{/* borde del vidrio más oscuro y un poco de color corrido, como una lente barata */}
										<div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: 'radial-gradient(circle, rgba(0,0,0,0) 68%, rgba(40,20,0,0.25) 88%, rgba(0,0,0,0.55) 100%)', boxShadow: 'inset 3px 0 6px rgba(255,40,40,0.25), inset -3px 0 6px rgba(40,220,255,0.25)'}} />
										<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(circle at 33% 28%, rgba(255,255,255,0.32), rgba(255,255,255,0) 32%)'}} />
										{/* brillo que cruza el vidrio al aparecer y después cada 3 s */}
										{(() => {
											const dr = (d % 90) - 4;
											if (dr < 0 || dr > 18) return null;
											const x = -50 + (dr / 18) * 200;
											return <div style={{position: 'absolute', inset: 0, mixBlendMode: 'screen', background: `linear-gradient(120deg, rgba(255,255,255,0) ${x - 14}%, rgba(255,255,255,0.5) ${x}%, rgba(255,255,255,0) ${x + 14}%)`}} />;
										})()}
									</div>
									{/* aro de metal pulido (conic-gradient recortado en anillo) */}
									<div style={{position: 'absolute', inset: -15, borderRadius: '50%', background: `conic-gradient(from ${f * 0.6}deg, #f2f3f6, #7b7e86 12%, #e6e8ec 25%, #4c4f56 38%, #c9ccd2 52%, #63666d 66%, #fafbfc 80%, #8e9198 92%, #f2f3f6)`, WebkitMaskImage: 'radial-gradient(farthest-side, rgba(0,0,0,0) calc(100% - 16px), #000 calc(100% - 15px))', maskImage: 'radial-gradient(farthest-side, rgba(0,0,0,0) calc(100% - 16px), #000 calc(100% - 15px))', boxShadow: '0 0 0 1px rgba(0,0,0,0.6)'}} />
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
