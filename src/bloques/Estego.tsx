import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, staticFile, useCurrentFrame} from 'remotion';
import {Vineta} from '../comun/Escena';
import {CL, rec} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

/**
 * ESTEGO (EP004, Cicada 3301): esteganografía, un mensaje escondido DENTRO de una imagen.
 * La imagen está a pantalla completa y se acerca; en la palabra "en" se parte en una grilla de píxeles
 * que se levantan hacia la cámara (2.5D) y se dan vuelta: por detrás son ceros y unos. Los píxeles se
 * van y en el medio queda el texto escondido, que se descifra letra por letra.
 *
 * params: img (la imagen) o mensaje (líneas de texto blanco sobre negro, como la imagen de Cicada), texto (lo
 *         escondido; "/" separa líneas), en? (cuándo se parte), cols? (32)
 */
const frena = Easing.bezier(0.16, 1, 0.3, 1);
const SIGNOS = '01#%&$@*+=?/<>';

export const Estego: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const r = rec(ep, p.params.img);
	const cols = p.params.cols ?? 32;
	const filas = Math.round((cols * 9) / 16);
	const tw = 1920 / cols;
	const th = 1080 / filas;
	const a = p.params.enFrame ?? Math.round(p.duracion * 0.3);
	const lineas: string[] = String(p.params.texto ?? '').split('/').map((x: string) => x.trim());
	const acerca = interpolate(f, [0, a], [1.12, 1.0], {...CL, easing: Easing.out(Easing.quad)});
	// sin foto: la «imagen» es el mensaje (texto blanco sobre negro), dibujado como SVG
	const mensaje: string[] | undefined = p.params.mensaje;
	const svg = mensaje
		? `data:image/svg+xml;utf8,${encodeURIComponent(
				`<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080"><rect width="1920" height="1080" fill="#000"/>${mensaje
					.map((l, i) => `<text x="330" y="${250 + i * 78}" font-family="Arial, Helvetica, sans-serif" font-size="50" fill="#f2f2f2">${l.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`)
					.join('')}</svg>`,
			)}`
		: undefined;
	const src = r?.src ? staticFile(r.src) : svg;
	// la foto real se ve entera (encajada) sobre negro, sin estirarse
	const esc = r?.src && r.w && r.h ? Math.min(1920 / r.w, 1080 / r.h) * (p.params.zoom ?? 0.92) : 1;
	const bw = r?.src && r.w ? r.w * esc : 1920;
	const bh = r?.src && r.h ? r.h * esc : 1080;
	const ox = (1920 - bw) / 2;
	const oy = (1080 - bh) / 2;
	const total = lineas.join('').length;
	return (
		<AbsoluteFill style={{background: '#020303', perspective: 1300, overflow: 'hidden'}}>
			{/* el texto escondido, detrás de todo */}
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 18}}>
				{lineas.map((l, i) => {
					const ini = a + 26 + i * 10;
					const k = interpolate(f, [ini, ini + 8 + l.length * 1.2], [0, 1], CL);
					const fijas = Math.floor(k * l.length);
					const txt = l
						.split('')
						.map((c, j) => (j < fijas || c === ' ' ? c : f >= ini ? SIGNOS[Math.floor(random(`es${i}${j}${Math.floor(f / 2)}`) * SIGNOS.length)] : ' '))
						.join('');
					return (
						<div key={i} style={{fontFamily: F.mono, fontWeight: 600, fontSize: total > 60 ? 44 : 60, color: '#e9fff1', letterSpacing: 4, textShadow: '0 0 14px rgba(80,255,150,0.55), 0 0 40px rgba(80,255,150,0.25)', opacity: f >= ini ? 1 : 0}}>
							{txt}
						</div>
					);
				})}
			</AbsoluteFill>
			{/* la imagen, en píxeles */}
			<AbsoluteFill style={{transformStyle: 'preserve-3d', transform: `scale(${acerca})`}}>
				{new Array(cols * filas).fill(0).map((_, i) => {
					const cx = i % cols;
					const cy = Math.floor(i / cols);
					const dist = Math.hypot(cx - cols / 2, (cy - filas / 2) * 1.6) / (cols / 2);
					const ini = a + dist * 14 + random(`et${i}`) * 6;
					const k = interpolate(f, [ini, ini + 16], [0, 1], {...CL, easing: frena});
					const va = interpolate(f, [ini + 14, ini + 34], [0, 1], {...CL, easing: Easing.in(Easing.quad)});
					if (va >= 1) return null;
					const z = k * (120 + random(`ez${i}`) * 260) + va * 900;
					const gx = (cx - cols / 2) * va * 40;
					const gy = (cy - filas / 2) * va * 40;
					const bit = random(`eb${i}`) > 0.5 ? '1' : '0';
					return (
						<div
							key={i}
							style={{
								position: 'absolute',
								left: cx * tw,
								top: cy * th,
								width: tw + 0.5,
								height: th + 0.5,
								transformStyle: 'preserve-3d',
								transform: `translate3d(${gx}px, ${gy}px, ${z}px) rotateY(${k * 180}deg)`,
								opacity: 1 - va,
							}}
						>
							<div
								style={{
									position: 'absolute',
									inset: 0,
									backfaceVisibility: 'hidden',
									backgroundImage: src ? `url("${src}")` : undefined,
									backgroundSize: `${bw}px ${bh}px`,
									backgroundPosition: `${ox - cx * tw}px ${oy - cy * th}px`,
									backgroundRepeat: 'no-repeat',
									backgroundColor: '#000',
									opacity: k < 0.5 ? 1 : 0,
									outline: k > 0.02 ? '1px solid rgba(0,0,0,0.6)' : undefined,
								}}
							/>
							<div
								style={{
									position: 'absolute',
									inset: 0,
									backfaceVisibility: 'hidden',
									transform: 'rotateY(180deg)',
									opacity: k < 0.5 ? 0 : 1,
									background: '#06140c',
									border: '1px solid rgba(90,255,160,0.35)',
									color: '#7dffb0',
									fontFamily: F.mono,
									fontSize: th * 0.6,
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									textShadow: '0 0 8px rgba(90,255,160,0.8)',
								}}
							>
								{bit}
							</div>
						</div>
					);
				})}
			</AbsoluteFill>
			<Vineta fuerza={0.6} />
		</AbsoluteFill>
	);
};
