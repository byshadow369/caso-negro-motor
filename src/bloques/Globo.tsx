import React, {useMemo} from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {geoDistance, geoGraticule10, geoInterpolate, geoOrthographic, geoPath} from 'd3-geo';
import {feature} from 'topojson-client';
import type {Feature, FeatureCollection} from 'geojson';
import mundo from 'world-atlas/countries-110m.json';
import {Polvo, Vineta} from '../comun/Escena';
import {CL} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

/**
 * GLOBO (EP004, Cicada 3301): la Tierra vista como una esfera (mapa proyectado, 2.5D, nada modelado)
 * que gira sola hacia cada ciudad cuando la voz la nombra. Cada ciudad se enciende con un pulso rojo y su
 * nombre, y una línea roja la une con la anterior. Arriba a la izquierda, el contador de puntos.
 *
 * params: ciudades [{nombre, lon, lat, en?}], contador? (texto, p. ej. "coordenadas"), total? (el número al que
 *         llega el contador, si no se nombran todas)
 */
type Ciudad = {nombre: string; lon: number; lat: number; enFrame?: number};
const frena = Easing.bezier(0.16, 1, 0.3, 1);
const ROJO = '#ff2a2a';

export const Globo: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const ciudades: Ciudad[] = (p.params.ciudades ?? []).map((c: Ciudad, i: number) => ({...c, enFrame: c.enFrame ?? 10 + i * 12}));
	const paises = useMemo(() => (feature(mundo as never, (mundo as never as {objects: {countries: never}}).objects.countries) as unknown as FeatureCollection).features as Feature[], []);
	const reticula = useMemo(() => geoGraticule10(), []);
	// hacia dónde mira: interpola de una ciudad a la siguiente (frena al llegar)
	let lon = ciudades[0]?.lon ?? 0;
	let lat = ciudades[0]?.lat ?? 20;
	lon -= 40; // empieza un poco antes y gira hasta la primera
	for (const c of ciudades) {
		const k = interpolate(f, [c.enFrame! - 14, c.enFrame! + 8], [0, 1], {...CL, easing: Easing.inOut(Easing.cubic)});
		const dl = ((((c.lon - lon) % 360) + 540) % 360) - 180; // por el camino corto
		lon = lon + dl * k;
		lat = lat + (c.lat * 0.6 - lat) * k;
	}
	lon += f * 0.04;
	const radio = interpolate(f, [0, p.duracion], [430, 470], CL);
	const proy = geoOrthographic().scale(radio).translate([960, 560]).rotate([-lon, -lat]).clipAngle(90);
	const camino = geoPath(proy);
	const centro: [number, number] = [lon, lat];
	const encendidas = ciudades.filter((c) => f >= c.enFrame!);
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse 60% 60% at 50% 52%, #121519 0%, #040506 100%)'}}>
			<Polvo ancho={1920} alto={1080} n={40} />
			<svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
				<defs>
					<radialGradient id="globoLuz" cx="38%" cy="32%" r="75%">
						<stop offset="0%" stopColor="#1f252c" />
						<stop offset="100%" stopColor="#07090b" />
					</radialGradient>
				</defs>
				{/* halo del borde */}
				<circle cx={960} cy={560} r={radio + 6} fill="none" stroke="rgba(190,210,230,0.18)" strokeWidth={14} style={{filter: 'blur(8px)'}} />
				<circle cx={960} cy={560} r={radio} fill="url(#globoLuz)" stroke="rgba(200,215,230,0.45)" strokeWidth={1.5} />
				<path d={camino(reticula) ?? ''} fill="none" stroke="rgba(200,215,230,0.08)" strokeWidth={1} />
				{paises.map((pa, i) => (
					<path key={i} d={camino(pa) ?? ''} fill="#2a3038" stroke="#4d5660" strokeWidth={0.8} />
				))}
				{/* líneas entre ciudades */}
				{encendidas.slice(1).map((c, i) => {
					const de = encendidas[i];
					const k = interpolate(f, [c.enFrame!, c.enFrame! + 16], [0, 1], {...CL, easing: frena});
					const ip = geoInterpolate([de.lon, de.lat], [c.lon, c.lat]);
					const pts = new Array(24).fill(0).map((_, j) => ip((j / 23) * k));
					return <path key={i} d={camino({type: 'LineString', coordinates: pts}) ?? ''} fill="none" stroke={ROJO} strokeWidth={2.5} strokeDasharray="8 6" style={{filter: 'drop-shadow(0 0 6px rgba(255,30,30,0.8))'}} />;
				})}
				{encendidas.map((c, i) => {
					if (geoDistance([c.lon, c.lat], centro) > Math.PI / 2 - 0.05) return null;
					const xy = proy([c.lon, c.lat]);
					if (!xy) return null;
					const d = f - c.enFrame!;
					const k = interpolate(d, [0, 8], [0, 1], {...CL, easing: frena});
					const pulso = (d % 30) / 30;
					return (
						<g key={i}>
							<circle cx={xy[0]} cy={xy[1]} r={8 + pulso * 34} fill="none" stroke={ROJO} strokeWidth={2} opacity={(1 - pulso) * 0.8} />
							<circle cx={xy[0]} cy={xy[1]} r={7 * k} fill={ROJO} style={{filter: 'drop-shadow(0 0 8px rgba(255,30,30,0.9))'}} />
						</g>
					);
				})}
			</svg>
			{/* nombres */}
			{encendidas.map((c, i) => {
				if (geoDistance([c.lon, c.lat], centro) > Math.PI / 2 - 0.05) return null;
				const xy = proy([c.lon, c.lat]);
				if (!xy) return null;
				const k = interpolate(f - c.enFrame!, [2, 12], [0, 1], {...CL, easing: frena});
				return (
					<div key={i} style={{position: 'absolute', left: xy[0] + 18, top: xy[1] - 16, opacity: k, transform: `translateX(${(1 - k) * -14}px)`, filter: k < 0.98 ? `blur(${(1 - k) * 6}px)` : undefined, fontFamily: F.redonda, fontWeight: 700, fontSize: 30, color: '#fff', textTransform: 'uppercase', letterSpacing: 2, textShadow: '0 2px 10px rgba(0,0,0,0.9)'}}>
						{c.nombre}
					</div>
				);
			})}
			{p.params.contador && ciudades.length > 0 && f >= ciudades[0].enFrame! && (
				<div style={{position: 'absolute', left: 110, top: 150, fontFamily: F.redonda, color: '#fff', textShadow: '0 2px 12px rgba(0,0,0,0.8)'}}>
					<div style={{fontSize: 110, fontWeight: 800, lineHeight: 1, color: ROJO, textShadow: '0 0 24px rgba(255,30,30,0.6)'}}>{String(p.params.total && ciudades.length ? Math.round(interpolate(f, [ciudades[0].enFrame!, ciudades[ciudades.length - 1].enFrame! + 10], [1, p.params.total], CL)) * (f >= ciudades[0].enFrame! ? 1 : 0) : encendidas.length).padStart(2, '0')}</div>
					<div style={{fontSize: 30, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase'}}>{p.params.contador}</div>
				</div>
			)}
			<Vineta fuerza={0.7} />
		</AbsoluteFill>
	);
};
