import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Fondo, Vineta} from '../comun/Escena';
import {Foto, iv, rec} from '../comun/util';
import type {BloqueProps} from '../tipos';

/** Fotos-tarjeta flotando sobre gris; la cámara viaja de una a otra con giro 3D según su posición. */
export const TarjetasFlotantes: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const {width: W, height: H, fps} = useVideoConfig();
	const dur = p.duracion;
	const claves: string[] = p.params.imgs ?? [];
	const ALTO = 540;
	const GAP = 110;
	const anchos = claves.map((k) => {
		const r = rec(ep, k);
		return Math.max(380, Math.min(900, ALTO * (r ? r.w / r.h : 1.4)));
	});
	const total = anchos.reduce((a, b) => a + b, 0) + GAP * (claves.length - 1);
	const desplaz = iv(f, [0, dur], [W * 0.22, Math.min(W * 0.22, W * 0.78 - total)]);
	let x = 0;
	return (
		<AbsoluteFill>
			<Fondo ep={ep} tipo="gris" dur={dur} polvo />
			<AbsoluteFill style={{perspective: 1800, transform: `scale(${iv(f, [0, dur], [1, 1.06])})`}}>
				{claves.map((k, i) => {
					const w = anchos[i];
					const izq = desplaz + x;
					x += w + GAP;
					const centro = izq + w / 2;
					const rel = (centro - W / 2) / W;
					const entra = iv(f, [i * 5, i * 5 + 14], [0, 1]);
					const flota = Math.sin((f / fps) * 1.1 + i * 1.7) * 12;
					return (
						<div
							key={k + i}
							style={{
								position: 'absolute',
								left: izq,
								top: (H - ALTO) / 2 + flota + (1 - entra) * 60,
								width: w,
								height: ALTO,
								borderRadius: 22,
								overflow: 'hidden',
								opacity: entra,
								boxShadow: '0 35px 80px rgba(0,0,0,0.6)',
								border: '1px solid rgba(255,255,255,0.08)',
								transform: `rotateY(${-rel * 28}deg) scale(${1 + (0.5 - Math.min(0.5, Math.abs(rel))) * 0.12})`,
							}}
						>
							<Foto r={rec(ep, k)} nombre={k} style={{filter: 'contrast(1.05) saturate(0.85)'}} />
						</div>
					);
				})}
			</AbsoluteFill>
			<Vineta />
		</AbsoluteFill>
	);
};
