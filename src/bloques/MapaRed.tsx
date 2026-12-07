import React, {useMemo} from 'react';
import {AbsoluteFill, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {geoGraticule10, geoInterpolate, geoNaturalEarth1, geoPath} from 'd3-geo';
import {feature} from 'topojson-client';
import type {FeatureCollection} from 'geojson';
import mundo from 'world-atlas/countries-110m.json';
import {Vineta} from '../comun/Escena';
import {iv} from '../comun/util';
import {brillo, C, F} from '../marca';
import type {BloqueProps} from '../tipos';

type LonLat = [number, number];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const tierra = feature(mundo as any, (mundo as any).objects.countries) as unknown as FeatureCollection;

const CIUDADES: LonLat[] = [
	[-74, 40.7], [-118.2, 34], [-99.1, 19.4], [-58.4, -34.6], [-46.6, -23.5], [-77, -12], [-74.1, 4.7], [-70.6, -33.4],
	[-0.1, 51.5], [2.35, 48.85], [-3.7, 40.4], [13.4, 52.5], [12.5, 41.9], [37.6, 55.75], [28.9, 41], [31.2, 30],
	[3.4, 6.5], [36.8, -1.3], [18.4, -33.9], [55.3, 25.2], [72.8, 19], [77.2, 28.6], [100.5, 13.75], [106.8, -6.2],
	[103.8, 1.35], [121.5, 31.2], [116.4, 39.9], [127, 37.55], [139.7, 35.7], [151.2, -33.9], [174.8, -36.85], [-123.1, 49.3],
	[-87.6, 41.9], [-80.2, 25.8], [-43.2, -22.9], [44.4, 33.3],
];

/** Mundo inclinado en 3D: los enlaces saltan de ciudad en ciudad como un contagio, cada llegada
 *  hace un ping; la cámara empieza encima de un punto y se aleja hasta ver todo el planeta. */
export const MapaRed: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const {width: W, height: H, fps} = useVideoConfig();
	const dur = p.duracion + p.trans;
	const etiquetas: {t: string; enFrame: number}[] = p.params.etiquetas ?? [];

	const {proy, paises, reticula, enlaces} = useMemo(() => {
		const proy = geoNaturalEarth1().fitExtent(
			[
				[40, 40],
				[W - 40, H - 40],
			],
			{type: 'Sphere'},
		);
		const camino = geoPath(proy);
		// contagio: cada ciudad nueva recibe el enlace de una ciudad que ya lo tenía
		const orden = [8, 0, 10, 28, 4, 2, 13, 11, 25, 20, 1, 30, 9, 3, 26, 12, 17, 23, 5, 29, 14, 21, 6, 33, 19, 27, 16, 7, 24, 15, 18, 31, 22, 34, 32, 35];
		const enlaces = orden.slice(1).map((destino, k) => {
			const origen = orden[Math.floor(random(`o${k}`) * (k + 1))];
			const fn = geoInterpolate(CIUDADES[origen], CIUDADES[destino]);
			const pts = new Array(41).fill(0).map((_, i) => proy(fn(i / 40) as LonLat) as [number, number]);
			// se levanta en arco (curva sobre el mapa)
			const alto = Math.min(160, Math.hypot(pts[40][0] - pts[0][0], pts[40][1] - pts[0][1]) * 0.3);
			return {origen, destino, pts: pts.map(([x, y], i) => [x, y - Math.sin((i / 40) * Math.PI) * alto] as [number, number])};
		});
		return {proy, paises: camino(tierra) ?? '', reticula: camino(geoGraticule10()) ?? '', enlaces};
	}, [W, H]);

	// cada enlace sale un poco antes que el anterior (crecimiento exponencial)
	const salida = (k: number) => 6 + (dur - 40) * (1 - Math.exp(-k / 9)) * 0.95;
	const viaje = 16;
	const [ix, iy] = proy(CIUDADES[8]) as [number, number];
	const zoom = iv(f, [0, dur * 0.55, dur], [2.6, 1.15, 1.02]);
	const cx = iv(f, [0, dur * 0.55], [ix, W / 2]);
	const cy = iv(f, [0, dur * 0.55], [iy, H / 2]);
	const inclina = iv(f, [0, dur], [48, 30]);
	const giro = iv(f, [0, dur], [-8, 6]);
	const inv = 1 / zoom;
	const activas = new Set<number>([8]);
	enlaces.forEach((e, k) => {
		if (f >= salida(k) + viaje) activas.add(e.destino);
	});
	return (
		<AbsoluteFill style={{background: 'radial-gradient(circle at 50% 40%, #0e1d2b 0%, #04070b 80%)', perspective: 1600}}>
			<AbsoluteFill style={{transform: `rotateX(${inclina}deg) rotateZ(${giro}deg)`, transformOrigin: '50% 55%'}}>
			<AbsoluteFill style={{transform: `translate(${W / 2}px,${H / 2}px) scale(${zoom}) translate(${-cx}px,${-cy}px)`, transformOrigin: '0 0'}}>
				<svg width={W} height={H} style={{overflow: 'visible'}}>
					<path d={reticula} fill="none" stroke="rgba(63,193,201,0.12)" strokeWidth={inv} />
					<path d={paises} fill="#122130" stroke="rgba(63,193,201,0.55)" strokeWidth={1.1 * inv} />
					{enlaces.map((e, k) => {
						const t0 = salida(k);
						if (f < t0) return null;
						const prog = Math.min(1, (f - t0) / viaje);
						const n = Math.max(2, Math.floor(prog * 40) + 1);
						const d = e.pts.slice(0, n).map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)},${q[1].toFixed(1)}`).join('');
						const cabeza = e.pts[n - 1];
						const desvanece = iv(f, [t0 + viaje, t0 + viaje + 40], [1, 0.35]);
						return (
							<g key={k}>
								<path d={d} fill="none" stroke={C.ambar} strokeOpacity={0.85 * desvanece} strokeWidth={2.4 * inv} strokeLinecap="round" />
								{prog < 1 && <circle cx={cabeza[0]} cy={cabeza[1]} r={6 * inv} fill="#fff" style={{filter: 'drop-shadow(0 0 6px #ffb000)'}} />}
								{prog >= 1 &&
									(() => {
										const c = (f - t0 - viaje) / 24;
										return c < 1 ? (
											<circle cx={e.pts[40][0]} cy={e.pts[40][1]} r={(6 + c * 40) * inv} fill="none" stroke={C.ambar} strokeWidth={2.5 * inv} opacity={1 - c} />
										) : null;
									})()}
							</g>
						);
					})}
					{Array.from(activas).map((ci) => {
						const [x, y] = proy(CIUDADES[ci]) as [number, number];
						return <circle key={ci} cx={x} cy={y} r={4.5 * inv} fill={C.ambar} style={{filter: 'drop-shadow(0 0 8px #ffb000)'}} />;
					})}
				</svg>
			</AbsoluteFill>
			</AbsoluteFill>
			{/* rótulos de los canales por donde viajaba */}
			<AbsoluteFill style={{flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', gap: 30, paddingTop: 70}}>
				{etiquetas.map((e, i) => {
					const s = spring({frame: f - e.enFrame, fps, config: {damping: 12}});
					return (
						<div
							key={i}
							style={{
								fontFamily: F.impacto,
								fontSize: 64,
								letterSpacing: 3,
								padding: '10px 30px 4px',
								color: C.negro,
								background: C.ambar,
								transform: `translateY(${(1 - s) * -80}px) rotateX(${(1 - s) * 90}deg)`,
								opacity: f >= e.enFrame ? 1 : 0,
								boxShadow: brillo('rgba(255,176,0,0.35)', 20),
							}}
						>
							{e.t}
						</div>
					);
				})}
			</AbsoluteFill>
			<AbsoluteFill style={{backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.025) 0 1px, transparent 1px 4px)'}} />
			<Vineta fuerza={0.8} />
		</AbsoluteFill>
	);
};
