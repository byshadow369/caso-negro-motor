import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Fondo, Vineta} from '../comun/Escena';
import {Foto, iv, rec} from '../comun/util';
import {C, F} from '../marca';
import type {BloqueProps} from '../tipos';

const MEDIA = 9; // medio largo (cuadros) de cada transición 3D entre fotos
const EFECTOS = ['cubo', 'volteo', 'profundidad'] as const;

/** Transformación de una foto que sale (sale = true) o entra, con progreso 0..1. */
const paso3D = (efecto: string, k: number, sale: boolean): React.CSSProperties => {
	switch (efecto) {
		case 'cubo':
			return sale
				? {transformOrigin: '100% 50%', transform: `translateX(${-k * 100}%) rotateY(${-90 * k}deg)`, filter: `brightness(${1 - 0.6 * k})`}
				: {transformOrigin: '0% 50%', transform: `translateX(${(1 - k) * 100}%) rotateY(${90 * (1 - k)}deg)`, filter: `brightness(${0.4 + 0.6 * k})`};
		case 'volteo':
			return sale
				? {transform: `rotateX(${k * 90}deg)`, opacity: k < 0.5 ? 1 : 0}
				: {transform: `rotateX(${-(1 - k) * 90}deg)`, opacity: k >= 0.5 ? 1 : 0};
		default:
			return sale
				? {transform: `translateZ(${-900 * k}px) rotateY(${30 * k}deg)`, opacity: 1 - k * 0.9}
				: {transform: `translateX(${(1 - k) * 120}%) rotateY(${-40 * (1 - k)}deg)`};
	}
};

/** Una foto y luego otra con un paso 3D entre ellas (cubo, volteo, profundidad); cada foto con su
 *  propio movimiento de cámara. */
export const Galeria: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const dur = p.duracion + p.trans;
	const imgs: string[] = p.params.imgs ?? [];
	const pies: string[] = p.params.pies ?? [];
	const cortes: number[] = p.params.cortes ?? [];
	const limites = [0, ...cortes, dur];
	return (
		<AbsoluteFill>
			<Fondo ep={ep} tipo="gris" dur={dur} polvo />
			<AbsoluteFill style={{perspective: 2200}}>
				{imgs.map((clave, i) => {
					const a = limites[i];
					const b = limites[i + 1];
					if (f < a - MEDIA || f > b + MEDIA) return null;
					let estilo: React.CSSProperties = {};
					if (i > 0 && f < a + MEDIA) estilo = paso3D(EFECTOS[(i - 1) % EFECTOS.length], iv(f, [a - MEDIA, a + MEDIA], [0, 1]), false);
					else if (i < imgs.length - 1 && f > b - MEDIA) estilo = paso3D(EFECTOS[i % EFECTOS.length], iv(f, [b - MEDIA, b + MEDIA], [0, 1]), true);
					const local = f - a;
					const largo = b - a;
					const kb = iv(local, [0, largo + MEDIA], [1.05, 1.18]);
					const px = (i % 2 === 0 ? -1 : 1) * iv(local, [0, largo + MEDIA], [-2, 2]);
					return (
						<AbsoluteFill key={clave + i} style={{alignItems: 'center', justifyContent: 'center', transformStyle: 'preserve-3d', ...estilo}}>
							<div
								style={{
									position: 'relative',
									width: 1500,
									height: 900,
									overflow: 'hidden',
									border: `10px solid ${C.hueso}`,
									boxShadow: '0 40px 90px rgba(0,0,0,0.75)',
									background: '#111',
								}}
							>
								<div style={{position: 'absolute', inset: 0, transform: `scale(${kb}) translateX(${px}%)`}}>
									<Foto r={rec(ep, clave)} nombre={clave} style={{filter: 'contrast(1.08) saturate(0.85)'}} />
								</div>
								<div style={{position: 'absolute', inset: 0, background: 'linear-gradient(0deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 30%)'}} />
								{pies[i] && (
									<div style={{position: 'absolute', left: 30, bottom: 24, fontFamily: F.maquina, fontSize: 32, color: C.hueso, letterSpacing: 2}}>
										{pies[i]}
									</div>
								)}
							</div>
						</AbsoluteFill>
					);
				})}
			</AbsoluteFill>
			{cortes.map((c, i) => (
				<AbsoluteFill key={i} style={{background: '#fff', opacity: iv(f, [c - 3, c, c + 5], [0, 0.35, 0]), pointerEvents: 'none'}} />
			))}
			<Vineta fuerza={0.7} />
		</AbsoluteFill>
	);
};
