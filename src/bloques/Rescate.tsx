import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {CL, rec} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

/**
 * RESCATE (estreno EP005): una cifra de dinero en ODÓMETRO (cada dígito es una columna que gira y
 * frena; los de la derecha dan más vueltas) sobre un fondo de puntos, con un recorte del botín al
 * costado que flota en 2.5D. Después caen N paracaídas dibujados que se balancean como péndulos y
 * se posan en fila con un rebote.
 *
 * params:
 *   cifra: 200000      moneda?: "$"     en?: palabra en que empieza a girar
 *   img?: "o_bolsa"    recorte (PNG sin fondo o sobre gris claro) que entra por la izquierda
 *   paracaidas?: {n: 4, en}   etiqueta?: "4 PARACAÍDAS"
 */
const frena = Easing.bezier(0.16, 1, 0.3, 1);

export const Rescate: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const cifra: number = p.params.cifra ?? 200000;
	const f0 = p.params.enFrame ?? 6;
	const dig = cifra.toLocaleString('es-CL').split('');
	const pc = p.params.paracaidas as {n?: number; enFrame?: number} | undefined;
	const fp = pc?.enFrame ?? f0 + 40;
	const r = rec(ep, p.params.img);
	const kImg = frena(interpolate(f, [0, 18], [0, 1], CL));
	const deriva = interpolate(f, [0, p.duracion + p.trans], [0, 1], CL);
	const conImg = !!r?.src;
	let col = 0;
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 60% 45%, #26282c 0%, #121315 60%, #060607 100%)', overflow: 'hidden'}}>
			{/* semitono */}
			<AbsoluteFill style={{opacity: 0.18, backgroundImage: 'radial-gradient(rgba(255,255,255,0.9) 1.4px, transparent 1.6px)', backgroundSize: '22px 22px', maskImage: 'radial-gradient(ellipse at 60% 50%, black 10%, transparent 70%)', WebkitMaskImage: 'radial-gradient(ellipse at 60% 50%, black 10%, transparent 70%)'}} />
			{conImg && (
				<div
					style={{
						position: 'absolute',
						left: 80 + (1 - kImg) * -500,
						top: 250,
						width: 640,
						height: 640,
						transform: `translateY(${Math.sin(f / 26) * 8}px) rotate(${-4 + deriva * 3}deg) scale(${1 + deriva * 0.05})`,
						filter: 'drop-shadow(0 30px 40px rgba(0,0,0,0.75)) brightness(1.05)',
						opacity: kImg,
					}}
				>
					<Img src={staticFile(r!.src!)} style={{width: '100%', height: '100%', objectFit: 'contain', mixBlendMode: r!.alfa ? 'normal' : 'multiply'}} />
				</div>
			)}
			{/* odómetro */}
			<div style={{position: 'absolute', left: conImg ? 760 : 0, right: 0, top: 300, display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
				<span style={{fontFamily: F.impacto, fontSize: 210, color: '#ff2a2a', textShadow: '0 0 24px rgba(255,30,30,0.8)', marginRight: 14, opacity: interpolate(f, [f0 - 4, f0 + 4], [0, 1], CL)}}>{p.params.moneda ?? '$'}</span>
				{dig.map((d, i) => {
					if (!/[0-9]/.test(d)) {
						return (
							<span key={i} style={{fontFamily: F.impacto, fontSize: 210, color: '#fff', width: 50, textAlign: 'center'}}>
								{d}
							</span>
						);
					}
					const n = Number(d);
					const k = col++;
					// vueltas ENTERAS: si no, el dígito frena en otro número (salía $804.826 en vez de $200.000)
					const vueltas = 1 + Math.round((dig.filter((x) => /[0-9]/.test(x)).length - k) * 0.6);
					const dura = 30 + k * 5;
					const t = frena(interpolate(f, [f0 + k * 2, f0 + k * 2 + dura], [0, 1], CL));
					const pos = (vueltas * 10 + n) * t; // cuántos dígitos avanzó
					const fr = pos % 10;
					const vel = Math.abs(interpolate(f + 1, [f0 + k * 2, f0 + k * 2 + dura], [0, 1], CL) - interpolate(f, [f0 + k * 2, f0 + k * 2 + dura], [0, 1], CL));
					return (
						<div key={i} style={{position: 'relative', width: 122, height: 230, overflow: 'hidden', maskImage: 'linear-gradient(180deg, transparent, black 22%, black 78%, transparent)', WebkitMaskImage: 'linear-gradient(180deg, transparent, black 22%, black 78%, transparent)'}}>
							<div style={{position: 'absolute', left: 0, right: 0, top: -fr * 230, filter: vel > 0.004 ? `blur(${Math.min(8, vel * 900)}px)` : undefined}}>
								{Array.from({length: 11}, (_, j) => (
									<div key={j} style={{height: 230, lineHeight: '230px', textAlign: 'center', fontFamily: F.impacto, fontSize: 210, color: '#fff', textShadow: '0 0 18px rgba(255,255,255,0.35), 0 8px 14px rgba(0,0,0,0.7)'}}>
										{j % 10}
									</div>
								))}
							</div>
						</div>
					);
				})}
			</div>
			{/* paracaídas */}
			{pc && (
				<div style={{position: 'absolute', left: conImg ? 760 : 0, right: 0, top: 600, height: 380, display: 'flex', justifyContent: 'center', gap: 70}}>
					{Array.from({length: pc.n ?? 4}, (_, i) => {
						const fi = fp + i * 6;
						const d = f - fi;
						const baja = frena(interpolate(d, [0, 26], [0, 1], CL));
						const rebote = d > 22 ? Math.exp(-(d - 22) / 6) * Math.sin((d - 22) * 0.9) * 12 : 0;
						const pendulo = Math.sin(d * 0.16 + i) * 14 * Math.exp(-Math.max(0, d) / 40) + Math.sin(f / 22 + i) * 2;
						return (
							<div key={i} style={{width: 150, height: 260, opacity: interpolate(d, [0, 5], [0, 1], CL), transform: `translateY(${(1 - baja) * -560 + rebote}px) rotate(${pendulo}deg)`, transformOrigin: '50% 10%'}}>
								<Paracaidas />
							</div>
						);
					})}
				</div>
			)}
			{p.params.etiqueta && pc && (
				<div
					style={{
						position: 'absolute',
						left: conImg ? 760 : 0,
						right: 0,
						top: 230,
						textAlign: 'center',
						fontFamily: F.redonda,
						fontWeight: 700,
						fontSize: 40,
						letterSpacing: 14,
						color: '#fff',
						opacity: interpolate(f, [fp, fp + 10], [0, 0.9], CL),
					}}
				>
					{p.params.etiqueta}
				</div>
			)}
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.7) 100%)'}} />
		</AbsoluteFill>
	);
};

/** Paracaídas de línea blanca con brillo: casco con gajos, cuerdas y el bulto de la carga. */
const Paracaidas: React.FC = () => (
	<svg width={150} height={260} viewBox="0 0 150 260" style={{overflow: 'visible', filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.55))'}}>
		<g fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
			<path d="M8,80 C8,20 142,20 142,80 C128,70 112,70 98,80 C86,70 64,70 52,80 C40,70 22,70 8,80 Z" fill="rgba(255,255,255,0.08)" />
			<path d="M52,80 C55,50 62,32 75,24 M98,80 C95,50 88,32 75,24" opacity={0.7} />
			<path d="M8,80 L68,190 M52,80 L72,190 M98,80 L78,190 M142,80 L82,190" strokeWidth={2.5} opacity={0.85} />
			<rect x={58} y={190} width={34} height={44} rx={7} fill="rgba(255,255,255,0.12)" />
		</g>
	</svg>
);
