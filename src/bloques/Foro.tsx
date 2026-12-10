import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, random, staticFile, useCurrentFrame} from 'remotion';
import {Polvo, Vineta} from '../comun/Escena';
import {CL, rec} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

/**
 * FORO (EP004, Cicada 3301): un hilo de un foro anónimo, con diseño propio (sin marcas de ningún sitio),
 * inclinado en perspectiva (2.5D) sobre negro. La cámara baja despacio por los mensajes y se acerca al
 * mensaje importante, cuya imagen (texto blanco sobre negro) se escribe sola, letra por letra.
 *
 * params:
 *  posts   [{autor?, fecha?, texto, en?}]  mensajes de relleno (aparecen en su palabra o de a uno)
 *  clave   {autor?, fecha?, lineas: [..], firma?, img?, en?}  el mensaje: con img, la imagen REAL del caso
 *          (aparece en la palabra); sin img, el texto se escribe solo
 *  inclina grados de inclinación (por defecto 16)
 */
type Post = {autor?: string; fecha?: string; texto: string; enFrame?: number};
type Clave = {autor?: string; fecha?: string; lineas?: string[]; firma?: string; img?: string; enFrame?: number};

const frena = Easing.bezier(0.16, 1, 0.3, 1);

const Cabecera: React.FC<{autor?: string; fecha?: string; n: number}> = ({autor = 'Anónimo', fecha = '', n}) => (
	<div style={{display: 'flex', gap: 18, alignItems: 'baseline', fontFamily: F.texto, fontSize: 22, color: '#8f98a3'}}>
		<span style={{color: '#7fb3d5', fontWeight: 800}}>{autor}</span>
		<span>{fecha}</span>
		<span style={{fontFamily: F.mono, fontSize: 19}}>N.º {n}</span>
	</div>
);

export const Foro: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const posts: Post[] = p.params.posts ?? [];
	const clave: Clave | undefined = p.params.clave;
	const inc = p.params.inclina ?? 16;
	const dur = p.duracion;
	const fc = clave?.enFrame ?? Math.round(dur * 0.35);
	// la cámara baja por el hilo y frena en el mensaje clave
	const baja = interpolate(f, [0, fc + 10], [0, 1], {...CL, easing: Easing.inOut(Easing.cubic)});
	const acerca = interpolate(f, [fc, dur], [0, 1], {...CL, easing: Easing.inOut(Easing.sin)});
	const altoPost = 150;
	const yClave = posts.length * (altoPost + 26);
	const texto = clave?.lineas ? clave.lineas.join('\n') : '';
	const real = clave?.img ? rec(ep, clave.img) : undefined;
	const kr = interpolate(f, [fc, fc + 14], [0, 1], {...CL, easing: frena});
	const letras = clave ? Math.floor(interpolate(f, [fc + 12, fc + 12 + Math.max(1, texto.length * 0.9)], [0, texto.length], CL)) : 0;
	const cursor = Math.floor(f / 8) % 2 === 0;
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse 70% 70% at 50% 40%, #1b1d21 0%, #08090a 100%)', perspective: 1500, overflow: 'hidden'}}>
			<div
				style={{
					position: 'absolute',
					left: 960 - 560,
					top: 140,
					width: 1120,
					transformStyle: 'preserve-3d',
					transform: `translateY(${-baja * yClave * 0.85}px) rotateX(${inc}deg) rotateY(${-8 + acerca * 4}deg) rotateZ(-3deg) scale(${1 + acerca * 0.22})`,
					transformOrigin: `50% ${yClave + 200}px`,
				}}
			>
				{posts.map((ps, i) => {
					const d = f - (ps.enFrame ?? i * 6);
					const k = interpolate(d, [0, 12], [0, 1], {...CL, easing: frena});
					return (
						<div
							key={i}
							style={{
								position: 'absolute',
								top: i * (altoPost + 26),
								left: (random(`foro${i}`) - 0.5) * 30,
								width: 1060,
								height: altoPost,
								background: '#16191d',
								border: '1px solid #2b3036',
								borderRadius: 10,
								padding: '16px 24px',
								boxSizing: 'border-box',
								opacity: k * 0.85,
								transform: `translateY(${(1 - k) * 40}px)`,
								filter: 'blur(0.6px)',
							}}
						>
							<Cabecera autor={ps.autor} fecha={ps.fecha} n={4729160 + i * 37} />
							<div style={{marginTop: 12, fontFamily: F.texto, fontSize: 24, color: '#c9ced4', lineHeight: 1.35}}>{ps.texto}</div>
						</div>
					);
				})}
				{clave && (
					<div
						style={{
							position: 'absolute',
							top: yClave,
							width: 1080,
							background: '#1a1d22',
							border: '2px solid #3a4048',
							borderRadius: 12,
							padding: '18px 26px 28px',
							boxSizing: 'border-box',
							boxShadow: '0 30px 80px rgba(0,0,0,0.7), 0 0 40px rgba(255,255,255,0.05)',
						}}
					>
						<Cabecera autor={clave.autor} fecha={clave.fecha} n={4729999} />
						{real?.src ? (
							<div style={{marginTop: 16, width: 620, opacity: kr, transform: `scale(${0.94 + 0.06 * kr})`, transformOrigin: '0 0', boxShadow: '0 0 30px rgba(255,255,255,0.08)'}}>
								<Img src={staticFile(real.src)} style={{width: '100%', display: 'block'}} />
							</div>
						) : (
						<div
							style={{
								marginTop: 16,
								width: 760,
								minHeight: 420,
								background: '#000',
								borderRadius: 4,
								padding: '34px 40px',
								boxSizing: 'border-box',
								fontFamily: F.texto,
								fontSize: 30,
								lineHeight: 1.45,
								color: '#f2f2f2',
								whiteSpace: 'pre-wrap',
								textShadow: '0 0 8px rgba(255,255,255,0.35)',
							}}
						>
							{texto.slice(0, letras)}
							{letras < texto.length && f >= fc + 12 && <span style={{opacity: cursor ? 1 : 0}}>▌</span>}
							{letras >= texto.length && clave.firma && (
								<div style={{marginTop: 22, fontWeight: 800, opacity: interpolate(f, [fc + 14 + texto.length * 0.9, fc + 26 + texto.length * 0.9], [0, 1], CL)}}>{clave.firma}</div>
							)}
						</div>
						)}
					</div>
				)}
			</div>
			<Polvo ancho={1920} alto={1080} n={30} />
			<div style={{position: 'absolute', right: 60, top: 50, fontFamily: F.texto, fontWeight: 800, fontSize: 20, letterSpacing: 4, color: 'rgba(255,255,255,0.55)', border: '1px solid rgba(255,255,255,0.35)', padding: '6px 14px'}}>RECREACIÓN</div>
			<Vineta fuerza={0.75} />
		</AbsoluteFill>
	);
};
