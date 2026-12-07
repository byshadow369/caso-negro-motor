import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Losa} from '../comun/Losa';
import {CL, Foto, rec} from '../comun/util';
import type {BloqueProps} from '../tipos';

/**
 * RECORTE (2.5D): personas u objetos en PNG SIN FONDO que flotan en el estudio gris, sin tarjeta
 * ni pantalla completa. Cada uno se levanta en 2.5D cuando la voz dice su palabra («en»), con
 * sombra en el piso y un borde de luz suave. Las capas con más «z» se mueven más (paralaje).
 *
 * params:
 *   items: [{img, x?, y?, alto?, z?, giro?, espejo?, en?, tinte?}]   x, y en px desde el centro
 *   tinte: "morado" | "rojo" | "azul" | "verde" | "ambar" tiñe el recorte (p. ej. un personaje de color)
 *   fondo?: {img, formato?, x?, y?}   foto opcional DETRÁS (en tarjeta), para componer en capas
 * Recursos: "recorte": true en el storyboard quita el fondo en la nube (rembg); un PNG de Commons
 * que ya viene sin fondo se usa tal cual. Si la persona es real y tiene caras marcadas, se tapan.
 */
const frena = Easing.bezier(0.16, 1, 0.3, 1);

/** Tinte de color para un recorte (sepia da color a lo gris; hue-rotate lo lleva al tono). */
const TINTES: Record<string, string> = {
	morado: 'sepia(1) saturate(2.6) hue-rotate(225deg) brightness(1.05)',
	rojo: 'sepia(1) saturate(3) hue-rotate(-30deg)',
	azul: 'sepia(1) saturate(2.4) hue-rotate(170deg)',
	verde: 'sepia(1) saturate(2.2) hue-rotate(60deg)',
	ambar: 'sepia(1) saturate(2.2)',
};

export const Recorte: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const items: {img: string; x?: number; y?: number; alto?: number; z?: number; giro?: number; espejo?: boolean; enFrame?: number; tinte?: string}[] = p.params.items ?? [];
	const fondo = p.params.fondo as {img: string; formato?: string; x?: number; y?: number} | undefined;
	const rf = fondo ? rec(ep, fondo.img) : undefined;
	return (
		<AbsoluteFill style={{perspective: 1500, perspectiveOrigin: '50% 45%'}}>
			<AbsoluteFill style={{transformStyle: 'preserve-3d'}}>
				{fondo && (
					<Losa w={1180} h={fondo.formato === '4:3' ? 885 : 664} x={(fondo.x ?? 0) + Math.sin(f / 60) * 6} y={(fondo.y ?? -40) + Math.cos(f / 70) * 4} z={-220} rx={4} ry={-8}>
						<Foto r={rf} nombre={fondo.img} style={{filter: 'brightness(0.72) saturate(0.85)', transform: `scale(${1.04 + f * 0.0004})`}} />
					</Losa>
				)}
				{items.map((it, k) => {
					const d = f - (it.enFrame ?? 0);
					if (d < 0) return null;
					const r = rec(ep, it.img);
					const alto = it.alto ?? 720;
					const ancho = r ? (alto * r.w) / r.h : alto * 0.6;
					const z = it.z ?? k * 40;
					const k2 = interpolate(d, [0, 22], [0, 1], {...CL, easing: frena});
					// flota: más movimiento cuanto más cerca (paralaje)
					const par = 1 + z / 300;
					const fx = Math.sin(f / 41 + k * 2.1) * 10 * par;
					const fy = Math.cos(f / 53 + k * 1.3) * 7 * par;
					const gy = (it.giro ?? (k % 2 === 0 ? 6 : -6)) + Math.sin(f / 47 + k) * 3;
					const x = (it.x ?? (k - (items.length - 1) / 2) * 420) + fx;
					const y = (it.y ?? 40) + fy;
					return (
						<div
							key={k}
							style={{
								position: 'absolute',
								left: 960 + x - ancho / 2,
								top: 540 + y - alto / 2,
								width: ancho,
								height: alto,
								transformStyle: 'preserve-3d',
								transformOrigin: '50% 100%',
								transform: `translate3d(0, ${(1 - k2) * 90}px, ${z - (1 - k2) * 260}px) rotateX(${(1 - k2) * 35}deg) rotateY(${gy + (1 - k2) * 50}deg)`,
								opacity: interpolate(k2, [0, 0.35], [0, 1], CL),
								filter: k2 < 0.99 ? `blur(${(1 - k2) * 10}px)` : undefined,
							}}
						>
							{/* sombra en el piso */}
							<div
								style={{
									position: 'absolute',
									left: '8%',
									right: '8%',
									bottom: -alto * 0.04,
									height: alto * 0.08,
									borderRadius: '50%',
									background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 70%)',
									transform: 'translateZ(-2px)',
								}}
							/>
							{r?.src ? (
								<div style={{position: 'absolute', inset: 0, transform: it.espejo ? 'scaleX(-1)' : undefined}}>
									<Img
										src={staticFile(r.src)}
										style={{
											width: '100%',
											height: '100%',
											objectFit: 'contain',
											filter: `${it.tinte ? TINTES[it.tinte] ?? '' : ''} drop-shadow(0 0 1.5px rgba(255,255,255,0.55)) drop-shadow(0 0 14px rgba(255,255,255,0.12)) drop-shadow(18px 34px 30px rgba(0,0,0,0.55))`,
										}}
									/>
									{(r.caras ?? []).map((c, j) => (
										<div key={j} style={{position: 'absolute', left: `${c[0] * 100}%`, top: `${(c[1] + c[3] * 0.28) * 100}%`, width: `${c[2] * 100}%`, height: `${c[3] * 0.3 * 100}%`, background: '#000'}} />
									))}
								</div>
							) : (
								<Foto nombre={it.img} />
							)}
						</div>
					);
				})}
			</AbsoluteFill>
		</AbsoluteFill>
	);
};
