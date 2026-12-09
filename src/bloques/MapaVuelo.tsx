import React, {useMemo} from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {geoGraticule10, geoInterpolate, geoMercator, geoPath} from 'd3-geo';
import {feature} from 'topojson-client';
import type {Feature, FeatureCollection} from 'geojson';
import mundo from 'world-atlas/countries-50m.json';
import {Polvo, Vineta} from '../comun/Escena';
import {CL} from '../comun/util';
import {C, F} from '../marca';
import type {BloqueProps} from '../tipos';

/**
 * MAPA CON VUELO DE CÁMARA (map flythrough): el mundo de noche, inclinado en 3D, y una cámara que
 * vuela de un lugar a otro (se aleja en los viajes largos y vuelve a bajar), dibujando la ruta.
 * Cada parada tiene un cartel que se levanta del mapa y un pulso. Opcional: países resaltados y
 * un «contagio» de arcos que salen de un punto hacia muchos.
 *
 * params:
 *   paradas: [{c: [lon, lat], nivel?: 1-8, t?: "MANILA", en?}]   nivel 1 = el mundo, 7 = una ciudad
 *   resaltar?: ["Philippines", ...]   (nombres en inglés de world-atlas)
 *   ruta?: true    dibuja la línea entre paradas mientras viaja
 *   contagio?: {desde: [lon, lat], hacia: [[lon, lat], ...], en?}
 *   inclinacion?: 50
 */

type LonLat = [number, number];
type Parada = {c: LonLat; nivel?: number; t?: string; enFrame?: number};

const MW = 6000;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const tierra = feature(mundo as any, (mundo as any).objects.countries) as unknown as FeatureCollection;
const proy = geoMercator().scale(MW / (2 * Math.PI)).translate([MW / 2, MW / 2]);
const P = (c: LonLat) => proy(c) as [number, number];
const BASE = (1920 * 1.1) / MW;

// el lienzo se dibuja a la resolución de la pantalla en cada cuadro (nítido a cualquier zoom)
// el lienzo está inclinado: hacia arriba se aleja (puede ser alto), hacia abajo se acerca a la
// cámara y no puede pasar la perspectiva (1500 px) o Chrome deja de dibujarlo
const LW = 4400;
const LC = LW / 2;
const LH = 3700;
const CY = 3000;
const arco = (a: LonLat, b: LonLat, n = 64) => {
	const fn = geoInterpolate(a, b);
	return new Array(n + 1).fill(0).map((_, i) => fn(i / n) as LonLat);
};
const trazo = (pts: [number, number][], k: number) => {
	const n = Math.max(1, Math.round(k * (pts.length - 1)));
	return pts
		.slice(0, n + 1)
		.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)},${q[1].toFixed(1)}`)
		.join('');
};

export const MapaVuelo: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const dur = p.duracion + p.trans;
	const paradas: Parada[] = p.params.paradas ?? [];
	const tilt: number = p.params.inclinacion ?? 50;
	const resaltar: string[] = p.params.resaltar ?? [];
	const contagio = p.params.contagio as {desde: LonLat; hacia: LonLat[]; enFrame?: number} | undefined;

	const {marcadosF, rutas} = useMemo(
		() => ({
			marcadosF: tierra.features.filter((x: Feature) => resaltar.includes(String(x.properties?.name))),
			rutas: paradas.slice(1).map((q, i) => arco(paradas[i].c, q.c)),
		}),
		[resaltar, paradas],
	);

	// cuándo llega a cada parada
	const llegadas: number[] = [];
	paradas.forEach((q, i) => {
		const base = q.enFrame ?? Math.round((dur * (i + 0.4)) / Math.max(1, paradas.length));
		// Si una palabra ancla cae antes que la parada anterior, se empuja para que el viaje siempre avance.
		llegadas.push(i === 0 ? base : Math.max(base, llegadas[i - 1] + 12));
	});
	let i = 0;
	while (i + 1 < paradas.length && f >= llegadas[i + 1] - Math.min(48, (llegadas[i + 1] - llegadas[i]) * 0.75)) i++;
	const a = paradas[Math.max(0, i - 1)] ?? paradas[0];
	const b = paradas[i] ?? {c: [0, 20] as LonLat};
	const viaje = i === 0 ? 1 : Math.min(48, (llegadas[i] - llegadas[i - 1]) * 0.75);
	const t = i === 0 ? 1 : Easing.bezier(0.6, 0, 0.25, 1)(interpolate(f, [llegadas[i] - viaje, llegadas[i]], [0, 1], CL));
	const [ax, ay] = P(a.c);
	const [bx, by] = P(b.c);
	const x = ax + (bx - ax) * t;
	const y = ay + (by - ay) * t;
	// como un vuelo: en los viajes largos la cámara sube y vuelve a bajar
	const la = a.nivel ?? 4;
	const lb = b.nivel ?? 4;
	const salto = Math.min(3, Math.log2(1 + Math.hypot(bx - ax, by - ay) / 120));
	const nivel = la + (lb - la) * t - salto * Math.sin(Math.PI * t) + interpolate(f, [0, dur], [0, 0.25], CL);
	const s = BASE * 2 ** (nivel - 1);
	const giro = interpolate(f, [0, dur], [-6, 6], CL) + Math.sin(f * 0.05) * 0.6;
	// proyección de este cuadro: el punto (x, y) del mapa base cae en el centro del lienzo
	const pr = geoMercator()
		.scale((MW / (2 * Math.PI)) * s)
		.translate([(MW / 2 - x) * s + LC, (MW / 2 - y) * s + CY])
		.clipExtent([[-50, -50], [LW + 50, LH + 50]]);
	const dib = geoPath(pr);
	const Q = (c: LonLat) => pr(c) as [number, number];
	const paises = dib(tierra) ?? '';
	const marcados = marcadosF.map((m) => dib(m) ?? '');
	const reticula = dib(geoGraticule10()) ?? '';
	const inv = 1;

	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #0f1d28 0%, #05080c 80%)', perspective: 1500, overflow: 'hidden'}}>
			<div
				style={{
					position: 'absolute',
					left: 0,
					top: 0,
					width: LW,
					height: LH,
					transformOrigin: '0 0',
					transformStyle: 'preserve-3d',
					transform: `translate(960px, 600px) rotateX(${tilt}deg) rotateZ(${giro}deg) translate(${-LC}px, ${-CY}px)`,
				}}
			>
				<svg width={LW} height={LH} style={{position: 'absolute', overflow: 'visible'}}>
					<path d={reticula} fill="none" stroke="rgba(120,170,210,0.07)" strokeWidth={inv} />
					<path d={paises} fill="#1f2c39" stroke="#4f6274" strokeWidth={1.1 * inv} />
					{marcados.map((d, k) => (
						<path key={k} d={d} fill="rgba(220,30,40,0.5)" stroke="#ff3b3b" strokeWidth={2 * inv} opacity={interpolate(f, [6, 24], [0, 1], CL)} />
					))}
					{p.params.ruta !== false &&
						rutas.map((pts, k) => {
							const kk = k + 1 < i ? 1 : k + 1 === i ? t : 0;
							if (kk <= 0) return null;
							const d = trazo(pts.map(Q), kk);
							return (
								<g key={k}>
									<path d={d} fill="none" stroke={C.ambar} strokeOpacity={0.25} strokeWidth={14 * inv} strokeLinecap="round" />
									<path d={d} fill="none" stroke={C.ambar} strokeWidth={4 * inv} strokeLinecap="round" />
								</g>
							);
						})}
					{contagio &&
						contagio.hacia.map((h, k) => {
							const f0 = (contagio.enFrame ?? 10) + k * 4;
							const kk = interpolate(f, [f0, f0 + 26], [0, 1], {...CL, easing: Easing.out(Easing.cubic)});
							if (kk <= 0) return null;
							const pts = arco(contagio.desde, h, 40).map(Q);
							const [hx, hy] = Q(h);
							return (
								<g key={`c${k}`}>
									<path d={trazo(pts, kk)} fill="none" stroke="#ff3b3b" strokeOpacity={0.85} strokeWidth={2.4 * inv} />
									{kk >= 1 && <circle cx={hx} cy={hy} r={(5 + 3 * Math.sin((f - f0) * 0.3)) * inv} fill="#ff3b3b" />}
								</g>
							);
						})}
					{paradas.map((q, k) => {
						if (f < llegadas[k] - 6 && k > 0) return null;
						const [qx, qy] = Q(q.c);
						return [0, 1, 2].map((j) => {
							const ciclo = (((f - llegadas[k] + j * 14) % 42) + 42) % 42 / 42;
							return <circle key={`${k}-${j}`} cx={qx} cy={qy} r={(8 + ciclo * 60) * inv} fill="none" stroke={C.ambar} strokeWidth={2.5 * inv} opacity={1 - ciclo} />;
						});
					})}
				</svg>
				{paradas.map((q, k) => {
					if (!q.t) return null;
					const ap = interpolate(f, [llegadas[k] - 4, llegadas[k] + 12], [0, 1], {...CL, easing: Easing.bezier(0.16, 1, 0.3, 1)});
					if (ap <= 0) return null;
					const [qx, qy] = Q(q.c);
					return (
						<div
							key={k}
							style={{
								position: 'absolute',
								left: qx,
								top: qy,
								transformOrigin: '0 0',
								transformStyle: 'preserve-3d',
								transform: `rotateX(${-tilt}deg) translate(-50%, -100%) translateY(${(1 - ap) * 40}px)`,
								opacity: ap,
								display: 'flex',
								flexDirection: 'column',
								alignItems: 'center',
							}}
						>
							<div style={{background: C.ambar, color: C.negro, fontFamily: F.titulo, fontSize: 58, padding: '6px 20px 0', whiteSpace: 'nowrap', boxShadow: '0 10px 40px rgba(0,0,0,0.6)'}}>{q.t}</div>
							<div style={{width: 3, height: 70, background: C.ambar}} />
							<div style={{width: 14, height: 14, borderRadius: '50%', background: C.ambar, marginTop: -4}} />
						</div>
					);
				})}
			</div>
			<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(5,8,12,0.85) 0%, rgba(5,8,12,0) 28%)', pointerEvents: 'none'}} />
			<AbsoluteFill style={{backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.02) 0 1px, transparent 1px 4px)', pointerEvents: 'none'}} />
			<Polvo ancho={1920} alto={1080} n={20} />
			<Vineta fuerza={0.8} />
		</AbsoluteFill>
	);
};
