import React from 'react';
import {AbsoluteFill, Easing, interpolate, staticFile, Img, useCurrentFrame} from 'remotion';
import {Polvo, Vineta} from '../comun/Escena';
import {GRIS} from '../comun/Estudio';
import {Icono} from '../comun/Iconos';
import {CL, rec} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

/**
 * COMPARAR: lado a lado con etiquetas, como «Apariencia» contra «Comportamiento real» (BonziBuddy).
 * params.izq / params.der = {titulo, img?, items?: [{texto, en?}], en?}. El lado derecho va en rojo
 * (es la verdad incómoda). Cada lado entra cuando se dice su palabra y sus líneas una por una.
 */
type Lado = {titulo?: string; img?: string; items?: {texto: string; enFrame?: number}[]; enFrame?: number};
const frena = Easing.bezier(0.16, 1, 0.3, 1);

const Columna: React.FC<{l: Lado; rojo: boolean; x: number; f: number; ep: BloqueProps['ep']}> = ({l, rojo, x, f, ep}) => {
	const a = l.enFrame ?? (rojo ? 30 : 0);
	const k = interpolate(f - a, [0, 16], [0, 1], {...CL, easing: frena});
	if (f < a) return null;
	const col = rojo ? GRIS.rojo : '#ffffff';
	const r = rec(ep, l.img);
	return (
		<div
			style={{
				position: 'absolute',
				left: 960 + x - 380,
				top: 150,
				width: 760,
				opacity: k,
				filter: k < 0.99 ? `blur(${(1 - k) * 8}px)` : undefined,
				transform: `perspective(1400px) rotateY(${(rojo ? -1 : 1) * (8 + (1 - k) * 25)}deg) translateY(${(1 - k) * 40}px)`,
			}}
		>
			<div style={{fontFamily: F.impacto, fontSize: 70, letterSpacing: 3, color: col, textAlign: 'center', textShadow: `0 0 18px ${col}99`, marginBottom: 26}}>{l.titulo}</div>
			{r?.src && (
				<div style={{height: 330, borderRadius: 14, overflow: 'hidden', border: `5px solid ${rojo ? 'rgba(255,40,40,0.8)' : 'rgba(255,255,255,0.75)'}`, boxShadow: `0 20px 40px rgba(0,0,0,0.6), 0 0 26px ${col}55`, marginBottom: 26}}>
					<Img src={staticFile(r.src)} style={{width: '100%', height: '100%', objectFit: 'cover', filter: rojo ? 'grayscale(0.6) contrast(1.1)' : undefined}} />
				</div>
			)}
			{(l.items ?? []).map((it, i) => {
				const ai = it.enFrame ?? a + 14 + i * 10;
				const ki = interpolate(f - ai, [0, 12], [0, 1], {...CL, easing: frena});
				if (f < ai) return null;
				return (
					<div key={i} style={{display: 'flex', alignItems: 'center', gap: 18, margin: '0 0 16px 30px', opacity: ki, transform: `translateX(${(1 - ki) * (rojo ? 40 : -40)}px)`}}>
						<Icono nombre={rojo ? 'cruz' : 'check'} tam={42} color={col} />
						<div style={{fontFamily: F.texto, fontWeight: 800, fontSize: 40, color: col, textShadow: `0 0 10px ${col}66`}}>{it.texto}</div>
					</div>
				);
			})}
		</div>
	);
};

export const Comparar: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const linea = interpolate(f, [0, 20], [0, 1], {...CL, easing: frena});
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, #15161a 0%, #050506 75%)'}}>
			<div style={{position: 'absolute', left: 958, top: 140 + (1 - linea) * 400, width: 4, height: 800 * linea, background: 'linear-gradient(180deg, rgba(255,255,255,0), rgba(255,255,255,0.55), rgba(255,255,255,0))'}} />
			<Columna l={p.params.izq ?? {}} rojo={false} x={-440} f={f} ep={ep} />
			<Columna l={p.params.der ?? {}} rojo x={440} f={f} ep={ep} />
			<Polvo ancho={1920} alto={1080} n={14} />
			<Vineta fuerza={0.55} />
		</AbsoluteFill>
	);
};
