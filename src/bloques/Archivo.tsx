import React from 'react';
import {AbsoluteFill, random, useCurrentFrame} from 'remotion';
import {Camara, Fondo, Vineta} from '../comun/Escena';
import {Foto, iv, rec} from '../comun/util';
import {C, F} from '../marca';
import type {BloqueProps} from '../tipos';

/** Material de archivo: foto impresa con parpadeo de proyector, rayas, motas y temblor. */
export const Archivo: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const dur = p.duracion;
	const r = rec(ep, p.params.img);
	const aspecto = r ? r.w / r.h : 1.3;
	const alto = Math.min(760, 1180 / aspecto);
	const ancho = alto * aspecto;
	const parpadeo = 0.92 + random(`fl${f}`) * 0.1;
	const jx = (random(`jx${f}`) - 0.5) * 2.5;
	const jy = (random(`jy${f}`) - 0.5) * 2.5;
	return (
		<AbsoluteFill>
			<Fondo ep={ep} tipo="gris" dur={dur} polvo />
			<Camara dur={dur} zoom={[1.02, 1.14]} x={[14, -14]}>
				<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
					<div
						style={{
							width: ancho,
							height: alto,
							position: 'relative',
							border: '14px solid #e9e2d0',
							boxShadow: '0 40px 90px rgba(0,0,0,0.65)',
							transform: `rotate(-1.2deg) translate(${jx}px, ${jy}px)`,
							opacity: iv(f, [0, 8], [0, 1]),
							overflow: 'hidden',
						}}
					>
						<Foto r={r} nombre={p.params.img} style={{filter: `sepia(0.55) contrast(1.15) brightness(${parpadeo})`}} />
						{[0, 1, 2].map((k) => {
							const visible = random(`sv${Math.floor(f / 3)}-${k}`) > 0.45;
							return (
								visible && (
									<div
										key={k}
										style={{
											position: 'absolute',
											top: 0,
											bottom: 0,
											left: `${random(`sx${Math.floor(f / 3)}-${k}`) * 100}%`,
											width: 1 + random(`sw${k}`) * 1.5,
											background: 'rgba(255,255,255,0.28)',
										}}
									/>
								)
							);
						})}
						{new Array(6).fill(0).map((_, k) => (
							<div
								key={`m${k}`}
								style={{
									position: 'absolute',
									left: `${random(`mx${f}-${k}`) * 100}%`,
									top: `${random(`my${f}-${k}`) * 100}%`,
									width: 2 + random(`ms${f}-${k}`) * 4,
									height: 2 + random(`mh${f}-${k}`) * 4,
									borderRadius: '50%',
									background: random(`mc${k}`) > 0.5 ? '#000' : '#fff',
									opacity: 0.5,
								}}
							/>
						))}
						<AbsoluteFill style={{boxShadow: 'inset 0 0 120px rgba(0,0,0,0.6)'}} />
					</div>
					{p.params.pie && (
						<div style={{fontFamily: F.maquina, fontSize: 28, color: C.hueso, opacity: 0.7, marginTop: 34}}>{p.params.pie}</div>
					)}
				</AbsoluteFill>
			</Camara>
			<Vineta fuerza={0.8} />
		</AbsoluteFill>
	);
};
