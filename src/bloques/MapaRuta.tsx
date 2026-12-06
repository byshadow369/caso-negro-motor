import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {geoGraticule10, geoInterpolate, geoMercator, geoPath} from 'd3-geo';
import {feature} from 'topojson-client';
import type {FeatureCollection} from 'geojson';
import mundo from 'world-atlas/countries-110m.json';
import {Vineta} from '../comun/Escena';
import {iv} from '../comun/util';
import {C, F} from '../marca';
import type {BloqueProps} from '../tipos';

type LonLat = [number, number];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const tierra = feature(mundo as any, (mundo as any).objects.countries) as unknown as FeatureCollection;

const muestras = (a: LonLat, b: LonLat, n: number) => {
	const fn = geoInterpolate(a, b);
	return new Array(n + 1).fill(0).map((_, i) => fn(i / n) as LonLat);
};

/** Mapa del Atlántico: la ruta se dibuja, el barco avanza y la cámara cae sobre el punto clave. */
export const MapaRuta: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const {width: W, height: H} = useVideoConfig();
	const dur = p.duracion;
	const {desde, punto, hasta, etiquetaPunto = 'AQUÍ', lugares = []} = p.params as {
		desde: LonLat;
		punto: LonLat;
		hasta: LonLat;
		etiquetaPunto?: string;
		lugares?: {t: string; c: LonLat}[];
	};

	const {proy, camino, paises, reticula, tramo1, tramo2} = useMemo(() => {
		const proy = geoMercator().fitExtent(
			[
				[60, 60],
				[W - 60, H - 60],
			],
			{type: 'MultiPoint', coordinates: [[-82, 26], [18, 56]]},
		);
		const camino = geoPath(proy);
		const aXY = (pts: LonLat[]) => pts.map((q) => proy(q) as [number, number]);
		return {
			proy,
			camino,
			paises: camino(tierra) ?? '',
			reticula: camino(geoGraticule10()) ?? '',
			tramo1: aXY(muestras(desde, punto, 80)),
			tramo2: aXY(muestras(punto, hasta, 50)),
		};
	}, [W, H, desde, punto, hasta]);

	const [px, py] = proy(punto) as [number, number];
	const linea = (pts: [number, number][], k: number) =>
		pts
			.slice(0, Math.max(1, Math.floor(k)))
			.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)},${q[1].toFixed(1)}`)
			.join('');

	const p1 = iv(f, [dur * 0.08, dur * 0.5], [0, 1]);
	const p2 = iv(f, [dur * 0.5, dur * 0.7], [0, 1]);
	const llega = f >= dur * 0.5;
	const k1 = p1 * (tramo1.length - 1) + 1;
	const cabeza = tramo1[Math.min(tramo1.length - 1, Math.floor(k1) - 1)];

	// Cámara: de plano general a acercamiento sobre el punto
	const zoom = iv(f, [dur * 0.35, dur], [1, 2.1]);
	const cx = iv(f, [dur * 0.35, dur], [W / 2, px]);
	const cy = iv(f, [dur * 0.35, dur], [H / 2, py]);
	const inv = 1 / zoom;

	return (
		<AbsoluteFill style={{background: 'radial-gradient(circle at 45% 50%, #10202c 0%, #070b10 85%)'}}>
			<AbsoluteFill style={{transform: `translate(${W / 2}px,${H / 2}px) scale(${zoom}) translate(${-cx}px,${-cy}px)`, transformOrigin: '0 0'}}>
				<svg width={W} height={H} style={{overflow: 'visible'}}>
					<path d={reticula} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={inv} />
					<path d={paises} fill="#1b232b" stroke="#3b4753" strokeWidth={1.2 * inv} />
					<path d={linea(tramo2, p2 * (tramo2.length - 1) + 1)} fill="none" stroke={C.hueso} strokeOpacity={0.45} strokeWidth={3 * inv} strokeDasharray={`${10 * inv} ${10 * inv}`} />
					<path d={linea(tramo1, k1)} fill="none" stroke={C.ambar} strokeWidth={4 * inv} strokeLinecap="round" />
					{!llega && cabeza && <circle cx={cabeza[0]} cy={cabeza[1]} r={9 * inv} fill={C.ambar} />}
					{lugares.map((l, i) => {
						const [x, y] = proy(l.c) as [number, number];
						const a = iv(f, [8 + i * 6, 20 + i * 6], [0, 0.85]);
						return (
							<g key={i} opacity={a}>
								<circle cx={x} cy={y} r={5 * inv} fill={C.hueso} />
								<text x={x + 12 * inv} y={y - 10 * inv} fill={C.hueso} fontFamily={F.texto} fontWeight={600} fontSize={24 * inv}>
									{l.t}
								</text>
							</g>
						);
					})}
					{llega &&
						[0, 1, 2].map((k) => {
							const ciclo = ((f - dur * 0.5 + k * 12) % 36) / 36;
							return <circle key={k} cx={px} cy={py} r={(10 + ciclo * 70) * inv} fill="none" stroke={C.ambar} strokeWidth={3 * inv} opacity={1 - ciclo} />;
						})}
					{llega && <circle cx={px} cy={py} r={10 * inv} fill={C.ambar} />}
				</svg>
				{llega && (
					<div
						style={{
							position: 'absolute',
							left: px + 26 * inv,
							top: py - 70 * inv,
							transform: `scale(${inv})`,
							transformOrigin: '0 0',
							background: C.ambar,
							color: C.negro,
							fontFamily: F.titulo,
							fontSize: 54,
							padding: '8px 18px 2px',
							opacity: iv(f, [dur * 0.5, dur * 0.5 + 8], [0, 1]),
							whiteSpace: 'nowrap',
						}}
					>
						{etiquetaPunto}
					</div>
				)}
			</AbsoluteFill>
			<AbsoluteFill
				style={{
					backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.025) 0 1px, transparent 1px 4px)',
					pointerEvents: 'none',
				}}
			/>
			<Vineta fuerza={0.75} />
		</AbsoluteFill>
	);
};
