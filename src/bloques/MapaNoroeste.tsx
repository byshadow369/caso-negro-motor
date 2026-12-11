import React, {useMemo} from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {geoConicConformal, geoInterpolate, geoPath} from 'd3-geo';
import {feature} from 'topojson-client';
import type {FeatureCollection} from 'geojson';
import estados from 'us-atlas/states-10m.json';
import {CL} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

/**
 * MAPA DE ESTADOS CON RUTA DE VUELO (estreno EP005): los estados de EE. UU. (us-atlas, dominio
 * público del Census) en gris oscuro sobre un mar de puntos, con los estados del caso resaltados.
 * Cada tramo es una línea que se dibuja con brillo rojo cuando la voz lo dice y un avión que la
 * recorre; los tramos «plan» van punteados y en gris (la ruta que pidió y nunca completó). Las
 * ciudades son pines que caen con un pulso, y una zona puede marcarse con un círculo que late.
 *
 * params:
 *   caja?: [[lonO, latS], [lonE, latN]]   lo que entra en pantalla (por defecto el noroeste)
 *   resaltar?: ["Washington", "Oregon"]
 *   ciudades: [{t: "SEATTLE", c: [lon, lat], en?}]
 *   tramos: [{de: [lon, lat], a: [lon, lat], en?, dura?: 2.5 (s), plan?: true, t?: "MÉXICO"}]
 *   zona?: {c: [lon, lat], t: "ZONA DEL SALTO", en?}
 */
type LonLat = [number, number];
type Ciudad = {t: string; c: LonLat; enFrame?: number};
type Tramo = {de: LonLat; a: LonLat; enFrame?: number; dura?: number; plan?: boolean; t?: string};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const usa = feature(estados as any, (estados as any).objects.states) as unknown as FeatureCollection;
const frena = Easing.bezier(0.16, 1, 0.3, 1);

export const MapaNoroeste: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const fps = 30;
	const caja: [LonLat, LonLat] = p.params.caja ?? [[-126, 36.5], [-114, 49.5]];
	const resaltar: string[] = p.params.resaltar ?? [];
	const ciudades: Ciudad[] = p.params.ciudades ?? [];
	const tramos: Tramo[] = p.params.tramos ?? [];
	const proy = useMemo(
		() =>
			geoConicConformal()
				.rotate([120, 0])
				.parallels([40, 48])
				.fitExtent([[160, 70], [1760, 1010]], {type: 'MultiPoint', coordinates: [caja[0], caja[1], [caja[0][0], caja[1][1]], [caja[1][0], caja[0][1]]]}),
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[JSON.stringify(caja)],
	);
	const camino = useMemo(() => geoPath(proy), [proy]);
	const formas = useMemo(() => usa.features.map((ft) => ({nombre: (ft.properties as {name: string}).name, d: camino(ft) ?? ''})), [camino]);
	const P = (c: LonLat) => proy(c) as [number, number];
	const linea = (t: Tramo) => {
		const g = geoInterpolate(t.de, t.a);
		return Array.from({length: 41}, (_, i) => P(g(i / 40) as LonLat));
	};
	// avión: va por el último tramo que ya empezó
	let avion: {x: number; y: number; ang: number} | null = null;
	let foco: [number, number] = [960, 540];
	tramos.forEach((t) => {
		const f0 = t.enFrame ?? 0;
		if (f < f0) return;
		const k = Easing.bezier(0.4, 0, 0.6, 1)(interpolate(f, [f0, f0 + (t.dura ?? 2.5) * fps], [0, 1], CL));
		const pts = linea(t);
		const i = Math.min(39, Math.floor(k * 40));
		const a = pts[i];
		const b = pts[i + 1];
		if (!t.plan) {
			avion = {x: a[0] + (b[0] - a[0]) * (k * 40 - i), y: a[1] + (b[1] - a[1]) * (k * 40 - i), ang: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI};
			foco = [avion.x, avion.y];
		}
	});
	const dur = p.duracion + p.trans;
	const z = 1.04 + 0.08 * interpolate(f, [0, dur], [0, 1], CL);
	const tx = (960 - foco[0]) * 0.22;
	const ty = (540 - foco[1]) * 0.22;
	const zona = p.params.zona as {c: LonLat; t?: string; enFrame?: number} | undefined;
	return (
		<AbsoluteFill style={{background: '#08090b', overflow: 'hidden'}}>
			<AbsoluteFill style={{opacity: 0.2, backgroundImage: 'radial-gradient(rgba(150,170,200,0.9) 1.2px, transparent 1.5px)', backgroundSize: '18px 18px'}} />
			<AbsoluteFill style={{transform: `translate(${tx}px, ${ty}px) scale(${z})`}}>
				<svg width={1920} height={1080} style={{overflow: 'visible'}}>
					<defs>
						<filter id="mnBrillo" x="-50%" y="-50%" width="200%" height="200%">
							<feGaussianBlur stdDeviation="6" result="b" />
							<feMerge>
								<feMergeNode in="b" />
								<feMergeNode in="SourceGraphic" />
							</feMerge>
						</filter>
					</defs>
					{formas.map((s, i) => {
						const r = resaltar.includes(s.nombre);
						return <path key={i} d={s.d} fill={r ? '#2b2f37' : '#17191d'} stroke={r ? 'rgba(235,238,245,0.75)' : 'rgba(235,238,245,0.28)'} strokeWidth={r ? 2.2 : 1.3} />;
					})}
					{formas
						.filter((s) => resaltar.includes(s.nombre))
						.map((s, i) => {
							const ft = usa.features.find((x) => (x.properties as {name: string}).name === s.nombre)!;
							const [cx, cy] = camino.centroid(ft);
							return (
								<text key={i} x={cx} y={cy} textAnchor="middle" fontFamily={F.redonda} fontWeight={600} fontSize={30} letterSpacing={12} fill="rgba(235,238,245,0.35)">
									{s.nombre.toUpperCase()}
								</text>
							);
						})}
					{tramos.map((t, i) => {
						const f0 = t.enFrame ?? 0;
						const k = Easing.bezier(0.4, 0, 0.6, 1)(interpolate(f, [f0, f0 + (t.dura ?? 2.5) * fps], [0, 1], CL));
						if (k <= 0) return null;
						const pts = linea(t);
						const d = 'M' + pts.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' L');
						const fin = pts[pts.length - 1];
						return (
							<g key={i}>
								{t.plan ? (
									<path d={d} fill="none" stroke="rgba(235,238,245,0.6)" strokeWidth={4} strokeDasharray="4 14" strokeLinecap="round" style={{clipPath: `inset(0 0 ${(1 - k) * 100}% 0)`}} />
								) : (
									<path d={d} fill="none" stroke="#ff2a2a" strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - k} filter="url(#mnBrillo)" />
								)}
								{t.t && (
									<text x={fin[0] + 22} y={fin[1] - 10} fontFamily={F.impacto} fontSize={64} fill={t.plan ? 'rgba(235,238,245,0.85)' : '#fff'} opacity={interpolate(k, [0.7, 1], [0, 1], CL)} letterSpacing={4}>
										{t.t}
									</text>
								)}
							</g>
						);
					})}
					{zona && (() => {
						const [zx, zy] = P(zona.c);
						const d = f - (zona.enFrame ?? 0);
						if (d < 0) return null;
						const k = frena(interpolate(d, [0, 16], [0, 1], CL));
						return (
							<g>
								<circle cx={zx} cy={zy} r={70 * k} fill="rgba(255,30,30,0.14)" stroke="#ff2a2a" strokeWidth={3} strokeDasharray="10 8" transform={`rotate(${f * 1.5} ${zx} ${zy})`} />
								<circle cx={zx} cy={zy} r={70 + ((d * 1.2) % 50)} fill="none" stroke="#ff2a2a" strokeWidth={2} opacity={Math.max(0, 1 - ((d * 1.2) % 50) / 50)} />
								<text x={zx + 90} y={zy + 12} fontFamily={F.redonda} fontWeight={700} fontSize={34} letterSpacing={8} fill="#ff4040" opacity={k}>
									{zona.t}
								</text>
							</g>
						);
					})()}
					{ciudades.map((c, i) => {
						const [x, y] = P(c.c);
						const d = f - (c.enFrame ?? 4 + i * 6);
						if (d < 0) return null;
						const k = frena(interpolate(d, [0, 12], [0, 1], CL));
						return (
							<g key={i} transform={`translate(${x},${y - (1 - k) * 60})`} opacity={k}>
								<circle r={9} fill="#fff" filter="url(#mnBrillo)" />
								<circle r={9 + ((d * 0.9) % 26)} fill="none" stroke="#fff" strokeWidth={2} opacity={Math.max(0, 1 - ((d * 0.9) % 26) / 26) * 0.8} />
								<text x={18} y={-14} fontFamily={F.redonda} fontWeight={700} fontSize={36} letterSpacing={6} fill="#fff" style={{paintOrder: 'stroke'}} stroke="rgba(0,0,0,0.75)" strokeWidth={6}>
									{c.t}
								</text>
							</g>
						);
					})}
					{avion && (
						<g transform={`translate(${(avion as {x: number}).x},${(avion as {y: number}).y}) rotate(${(avion as {ang: number}).ang})`} filter="url(#mnBrillo)">
							<path d="M26,0 L-14,-6 L-20,-26 L-28,-26 L-24,-5 L-34,-4 L-40,-12 L-44,-12 L-42,0 L-44,12 L-40,12 L-34,4 L-24,5 L-28,26 L-20,26 L-14,6 Z" fill="#fff" />
						</g>
					)}
				</svg>
			</AbsoluteFill>
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.8) 100%)'}} />
		</AbsoluteFill>
	);
};
