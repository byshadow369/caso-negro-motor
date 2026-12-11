import React, {useId} from 'react';
import {AbsoluteFill, Easing, interpolate, random, useCurrentFrame} from 'remotion';
import {F} from '../marca';
import {GRIS} from './Estudio';
import {CL} from './util';

/**
 * MARCAS sobre la imagen (lo que la referencia dibuja encima del material para contar la historia):
 *
 *  recuadro  {x, y, w, h, texto?}        recuadro rojo que se dibuja (capturas: «esto es lo importante»)
 *  circulo   {x, y, r, rx?, ry?}          círculo rojo hecho a mano alrededor de algo
 *  anillo    {x, y, r, texto?}            anillo rojo punteado que gira (con una palabra en cursiva adentro)
 *  etiqueta  {x, y, tx, ty, texto, color?} punto + línea roja curva hasta una etiqueta negra
 *                                         ("color": "amarilla" = etiqueta de resaltador; "blanca" = pegatina)
 *  mide      {x1, y1, x2, y2, texto?}     línea roja que mide, con topes y la medida en el medio
 *  contorno  {puntos: [[x, y], …], cerrado?, color?, solido?, tam?} línea blanca punteada que dibuja un contorno
 *                                         («aquí»); con "cerrado": false es una ruta, y "solido": true la hace gruesa y
 *                                         con brillo (el río rojo de Chernóbil, la ruta del ejército en Pirámides)
 *  hilo      {desde: [x, y], hasta: [x, y]} hilo rojo con chinchetas (pruebas conectadas)
 *  flecha    {x1, y1, x2, y2, curva?}     flecha roja que se dibuja (curva = px de arco, como la de BonziBuddy)
 *  contador  {x, y, de, a, sufijo?, tam?} número rojo digital que sube dentro de un objeto
 *  foco      {x, y, r}                    reflector: todo se oscurece menos un círculo de luz
 *  cinta     {texto?, dura?}               dos cintas de «escena del crimen» cruzadas EN PRIMER PLANO, con la escena
 *                                         desenfocada atrás; a los "dura" segundos (1,3) las cintas se desenfocan y
 *                                         se van y la escena queda nítida: un rack focus (Ricky McCormick 31,6 s).
 *  lapso     {y?, fechas, texto, x1?, x2?} regla de tiempo (Habitación 1046, 19,8 s): una línea blanca cruza la
 *                                         pantalla, la etiqueta roja («TRES DÍAS DESPUÉS») crece, salen dos topes y las
 *                                         dos fechas encima («2 DE ENERO», «4 DE ENERO»).
 *  resalta   {x, y, w, h, color?, mezcla?} resaltador que pasa de izquierda a derecha sobre una frase de la
 *                                         imagen: "rojo" (Satoshi: la frase clave de Wikipedia o del titular),
 *                                         "amarillo" (cartas del Zodiaco) o "azul". En fondo oscuro el rojo queda
 *                                         DETRÁS de la letra clara; en papel, el amarillo tiñe el papel y no la tinta.
 *
 *
 * Pedido del 10-dic-2026:
 *  censura   {x, y, w, h, texto?, barras?: [[x, y, w, h], …]}  barras negras de documento clasificado
 *                                         (redact bars) que se pasan de izquierda a derecha una tras otra, con
 *                                         borde áspero; "texto" pone un sello rojo chico («CLASIFICADO»).
 *  subraya   {x, y, w, color?, grosor?}   subrayado de rotulador hecho a mano: la línea ondula, tiene borde
 *                                         áspero (roughen edges) y se dibuja con la velocidad de una mano.
 *  En cualquier marca: "organico": true le pone borde áspero (el resaltador queda como tinta de verdad) y
 *  "hierve": true hace la «boiling line» de animación a mano: el trazo tiembla y cambia 10 veces por segundo.
 *
 * Coordenadas en px de pantalla desde el CENTRO (1920×1080), como las capas de Escena25D. Cada marca
 * puede llevar "en" (palabra de la voz en que aparece). En Escena25D además lleva "z" (la distancia de
 * la capa sobre la que está) y sigue a la cámara.
 */

export type Marca = {
	tipo: string;
	enFrame?: number;
	x?: number;
	y?: number;
	z?: number;
	w?: number;
	h?: number;
	r?: number;
	rx?: number;
	ry?: number;
	tx?: number;
	ty?: number;
	x1?: number;
	y1?: number;
	x2?: number;
	y2?: number;
	texto?: string;
	color?: string;
	puntos?: number[][];
	cerrado?: boolean;
	desde?: number[];
	hasta?: number[];
	de?: number;
	a?: number;
	sufijo?: string;
	tam?: number;
	mezcla?: string;
	dura?: number;
	curva?: number;
	solido?: boolean;
	fechas?: string[];
	barras?: number[][];
	grosor?: number;
	organico?: boolean;
	hierve?: boolean;
};

/** De coordenadas de la marca (desde el centro, en su capa z) a px de pantalla. */
export type Proyecta = (x: number, y: number, z?: number) => [number, number];
export const SIN_PROYECCION: Proyecta = (x, y) => [960 + x, 540 + y];

const ROJO = GRIS.rojo;
const halo = `drop-shadow(0 0 6px rgba(255,30,30,0.85)) drop-shadow(0 0 16px rgba(255,0,0,0.45))`;
const frena = Easing.bezier(0.16, 1, 0.3, 1);
const miles = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Trazo que se dibuja: largo total y cuánto mostrar. */
const trazo = (k: number, largo = 4000): React.SVGProps<SVGPathElement> => ({strokeDasharray: largo, strokeDashoffset: largo * (1 - k)});

export const elipseMano = (cx: number, cy: number, rx: number, ry: number, sem: string) => {
	// una vuelta y un poco más, con el pulso de una mano (radio que varía y no cierra exacto)
	let d = '';
	const n = 60;
	for (let i = 0; i <= n; i++) {
		const t = (i / n) * Math.PI * 2.18 - 0.6;
		const j = 1 + (random(`${sem}${Math.floor(i / 6)}`) - 0.5) * 0.07 + 0.04 * Math.sin(t * 1.5);
		d += `${i ? 'L' : 'M'}${(cx + Math.cos(t) * rx * j).toFixed(1)} ${(cy + Math.sin(t) * ry * j * (1 + i / n / 14)).toFixed(1)}`;
	}
	return d;
};

const Una: React.FC<{m: Marca; f: number; P: Proyecta; i: number}> = ({m, f, P, i}) => {
	const d = f - (m.enFrame ?? 0);
	if (d < 0) return null;
	const k = interpolate(d, [0, 16], [0, 1], {...CL, easing: Easing.inOut(Easing.quad)});
	const ap = interpolate(d, [0, 10], [0, 1], {...CL, easing: frena});
	const z = m.z ?? 0;
	switch (m.tipo) {
		case 'recuadro': {
			const [x0, y0] = P((m.x ?? 0) - (m.w ?? 200) / 2, (m.y ?? 0) - (m.h ?? 120) / 2, z);
			const [x1, y1] = P((m.x ?? 0) + (m.w ?? 200) / 2, (m.y ?? 0) + (m.h ?? 120) / 2, z);
			const per = 2 * (x1 - x0 + y1 - y0);
			return (
				<>
					<svg width={1920} height={1080} style={{position: 'absolute', inset: 0, filter: halo}}>
						<rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill="rgba(255,20,20,0.06)" stroke={ROJO} strokeWidth={5} strokeDasharray={per} strokeDashoffset={per * (1 - k)} />
					</svg>
					{m.texto && (
						<div style={{position: 'absolute', left: x0, top: y0 - 54, background: ROJO, color: '#fff', fontFamily: F.texto, fontWeight: 800, fontSize: 30, padding: '4px 14px', opacity: ap, transform: `translateY(${(1 - ap) * 12}px)`}}>
							{m.texto}
						</div>
					)}
				</>
			);
		}
		case 'circulo': {
			const [cx, cy] = P(m.x ?? 0, m.y ?? 0, z);
			const [ex] = P((m.x ?? 0) + (m.rx ?? m.r ?? 120), m.y ?? 0, z);
			const rx = ex - cx;
			const ry = rx * ((m.ry ?? m.r ?? m.rx ?? 120) / (m.rx ?? m.r ?? 120));
			return (
				<svg width={1920} height={1080} style={{position: 'absolute', inset: 0, filter: halo}}>
					<path d={elipseMano(cx, cy, rx, ry, `c${i}`)} fill="none" stroke={ROJO} strokeWidth={7} strokeLinecap="round" {...trazo(k, rx * 7.5 + ry * 7.5)} />
				</svg>
			);
		}
		case 'anillo': {
			const [cx, cy] = P(m.x ?? 0, m.y ?? 0, z);
			const [ex] = P((m.x ?? 0) + (m.r ?? 160), m.y ?? 0, z);
			const r = ex - cx;
			return (
				<>
					<svg width={1920} height={1080} style={{position: 'absolute', inset: 0, filter: halo, opacity: ap}}>
						<circle cx={cx} cy={cy} r={r * (1.2 - 0.2 * ap)} fill="none" stroke={ROJO} strokeWidth={5} strokeDasharray="18 14" transform={`rotate(${d * 1.6} ${cx} ${cy})`} />
						<circle cx={cx} cy={cy} r={r * 0.86 * (1.2 - 0.2 * ap)} fill="none" stroke={ROJO} strokeWidth={1.5} opacity={0.6} strokeDasharray="4 10" transform={`rotate(${-d * 1.1} ${cx} ${cy})`} />
					</svg>
					{m.texto && (
						<div style={{position: 'absolute', left: cx - 400, width: 800, top: cy - 40, textAlign: 'center', fontFamily: F.cita, fontStyle: 'italic', fontSize: m.tam ?? 56, color: '#fff', textShadow: '0 0 12px rgba(255,255,255,0.5), 0 3px 6px rgba(0,0,0,0.8)', opacity: ap}}>
							{m.texto}
						</div>
					)}
				</>
			);
		}
		case 'etiqueta': {
			const [px, py] = P(m.x ?? 0, m.y ?? 0, z);
			if (m.color === 'linea') {
				// A858 (17.4 s): línea blanca recta que sale del borde y un número blanco que entra desenfocado
				const [qx, qy] = P(m.tx ?? (m.x ?? 0) + 120, m.ty ?? (m.y ?? 0) - 10, z);
				const kl = interpolate(d, [0, 6], [0, 1], {...CL, easing: frena});
				const kt = interpolate(d, [4, 13], [0, 1], {...CL, easing: frena});
				const ex = px + (qx - px) * kl;
				const ey = py + (qy - py) * kl;
				return (
					<>
						<svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
							<line x1={px} y1={py} x2={ex} y2={ey} stroke="#f2f2f2" strokeWidth={3} strokeLinecap="round" />
						</svg>
						<div
							style={{
								position: 'absolute',
								left: qx + (qx >= px ? 14 : -14),
								top: qy,
								transform: `translate(${qx >= px ? 0 : -100}%, -50%) translateX(${(1 - kt) * (qx >= px ? -18 : 18)}px)`,
								opacity: kt,
								filter: kt < 0.98 ? `blur(${(1 - kt) * 9}px)` : undefined,
								color: '#f4f4f4',
								fontFamily: F.texto,
								fontWeight: 800,
								fontSize: m.tam ?? 44,
								whiteSpace: 'nowrap',
								textShadow: '0 3px 10px rgba(0,0,0,0.8)',
							}}
						>
							{m.texto}
						</div>
					</>
				);
			}
			const [tx, ty] = P(m.tx ?? (m.x ?? 0) + 260, m.ty ?? (m.y ?? 0) - 160, z);
			const cx = (px + tx) / 2 + (ty - py) * 0.18;
			const cy = (py + ty) / 2 - Math.abs(tx - px) * 0.18;
			const kl = interpolate(d, [0, 12], [0, 1], {...CL, easing: Easing.inOut(Easing.quad)});
			const ke = interpolate(d, [10, 20], [0, 1], {...CL, easing: frena});
			const amarilla = m.color === 'amarilla';
			const blanca = m.color === 'blanca';
			return (
				<>
					<svg width={1920} height={1080} style={{position: 'absolute', inset: 0, filter: halo}}>
						<circle cx={px} cy={py} r={9 * ap} fill={ROJO} />
						<path d={`M${px} ${py} Q${cx} ${cy} ${tx} ${ty}`} fill="none" stroke={ROJO} strokeWidth={4} {...trazo(kl, 1600)} />
					</svg>
					<div
						style={{
							position: 'absolute',
							left: tx,
							top: ty,
							transform: `translate(${tx > px ? 0 : -100}%, -50%) scale(${0.85 + 0.15 * ke})`,
							opacity: ke,
							background: amarilla ? 'rgba(255,214,0,0.92)' : blanca ? '#f6f5f0' : '#0b0b0c',
							color: amarilla || blanca ? '#111' : '#fff',
							border: amarilla || blanca ? undefined : '2px solid rgba(255,255,255,0.18)',
							fontFamily: blanca ? F.mano : F.texto,
							fontWeight: 800,
							fontSize: m.tam ?? (blanca ? 46 : 30),
							letterSpacing: blanca ? 0 : 2,
							textTransform: blanca ? undefined : 'uppercase',
							padding: '10px 20px',
							whiteSpace: 'nowrap',
							boxShadow: '0 8px 18px rgba(0,0,0,0.55)',
						}}
					>
						{m.texto}
					</div>
				</>
			);
		}
		case 'mide': {
			const [ax, ay] = P(m.x1 ?? -200, m.y1 ?? 0, z);
			const [bx, by] = P(m.x2 ?? 200, m.y2 ?? 0, z);
			const ang = Math.atan2(by - ay, bx - ax);
			const nx = -Math.sin(ang) * 18;
			const ny = Math.cos(ang) * 18;
			const ex = ax + (bx - ax) * k;
			const ey = ay + (by - ay) * k;
			return (
				<>
					<svg width={1920} height={1080} style={{position: 'absolute', inset: 0, filter: halo}}>
						<line x1={ax - nx} y1={ay - ny} x2={ax + nx} y2={ay + ny} stroke={ROJO} strokeWidth={4} opacity={ap} />
						<line x1={ax} y1={ay} x2={ex} y2={ey} stroke={ROJO} strokeWidth={4} />
						{k > 0.98 && <line x1={bx - nx} y1={by - ny} x2={bx + nx} y2={by + ny} stroke={ROJO} strokeWidth={4} />}
					</svg>
					{m.texto && k > 0.6 && (
						<div style={{position: 'absolute', left: (ax + bx) / 2 + nx * 2.5, top: (ay + by) / 2 + ny * 2.5, transform: 'translate(-50%,-50%)', background: 'rgba(255,214,0,0.92)', color: '#111', fontFamily: F.texto, fontWeight: 800, fontSize: m.tam ?? 30, padding: '6px 16px', opacity: interpolate(k, [0.6, 1], [0, 1], CL)}}>
							{m.texto}
						</div>
					)}
				</>
			);
		}
		case 'contorno': {
			const pts = (m.puntos ?? []).map(([x, y]) => P(x, y, z));
			if (pts.length < 2) return null;
			const dd = pts.map(([x, y], j) => `${j ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('') + (m.cerrado !== false ? 'Z' : '');
			let largo = 0;
			for (let j = 1; j < pts.length; j++) largo += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]);
			if (m.cerrado !== false) largo += Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]);
			const kc = interpolate(d, [0, 30], [0, 1], {...CL, easing: Easing.inOut(Easing.quad)});
			return (
				<svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
					<defs>
						<mask id={`mc${i}`}>
							<path d={dd} fill="none" stroke="#fff" strokeWidth={10} strokeDasharray={largo + 10} strokeDashoffset={(largo + 10) * (1 - kc)} />
						</mask>
					</defs>
					{m.cerrado !== false && <path d={dd} fill={m.color === 'rojo' ? 'rgba(255,20,20,0.12)' : 'rgba(255,255,255,0.05)'} opacity={kc} />}
					{m.solido ? (
						// ruta gruesa que brilla (Chernóbil 27 s: el río en rojo sobre el satélite; Pirámides: la ruta del ejército)
						<path d={dd} fill="none" stroke={m.color === 'rojo' ? ROJO : '#fff'} strokeWidth={m.tam ?? 12} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={largo + 10} strokeDashoffset={(largo + 10) * (1 - kc)} style={{filter: m.color === 'rojo' ? halo : 'drop-shadow(0 0 8px rgba(255,255,255,0.85))'}} />
					) : (
						<path d={dd} fill="none" stroke={m.color === 'rojo' ? ROJO : '#fff'} strokeWidth={4} strokeDasharray="2 12" strokeLinecap="round" mask={`url(#mc${i})`} style={{filter: 'drop-shadow(0 0 6px rgba(255,255,255,0.8))'}} />
					)}
				</svg>
			);
		}
		case 'hilo': {
			const [ax, ay] = P(m.desde?.[0] ?? -300, m.desde?.[1] ?? 0, z);
			const [bx, by] = P(m.hasta?.[0] ?? 300, m.hasta?.[1] ?? 0, z);
			const cx = (ax + bx) / 2;
			const cy = (ay + by) / 2 + Math.hypot(bx - ax, by - ay) * 0.08;
			return (
				<svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
					<path d={`M${ax} ${ay} Q${cx} ${cy} ${bx} ${by}`} fill="none" stroke="#c4161c" strokeWidth={4} style={{filter: 'drop-shadow(0 3px 2px rgba(0,0,0,0.6))'}} {...trazo(k, 3000)} />
					{[
						[ax, ay, 1],
						[bx, by, k > 0.97 ? 1 : 0],
					].map(([x, y, v], j) => (
						<g key={j} opacity={v}>
							<circle cx={x} cy={y + 3} r={11} fill="rgba(0,0,0,0.45)" />
							<circle cx={x} cy={y} r={11} fill="#d81e24" />
							<circle cx={x - 3} cy={y - 3} r={3.5} fill="#ff8a8a" />
						</g>
					))}
				</svg>
			);
		}
		case 'flecha': {
			// "curva": px que se arquea (BonziBuddy 7 s: la flecha roja curva que cae sobre el monitor, con estela)
			const [ax, ay] = P(m.x1 ?? -200, m.y1 ?? 0, z);
			const [bx, by] = P(m.x2 ?? 200, m.y2 ?? 0, z);
			const cv = m.curva ?? 0;
			const largo = Math.hypot(bx - ax, by - ay) || 1;
			const [cx, cy] = [(ax + bx) / 2 - ((by - ay) / largo) * cv, (ay + by) / 2 + ((bx - ax) / largo) * cv];
			const pt = (t: number): [number, number] => [(1 - t) ** 2 * ax + 2 * (1 - t) * t * cx + t * t * bx, (1 - t) ** 2 * ay + 2 * (1 - t) * t * cy + t * t * by];
			const [ex, ey] = pt(k);
			const [px, py] = pt(Math.max(0, k - 0.02));
			const ang = Math.atan2(ey - py, ex - px) || Math.atan2(by - ay, bx - ax);
			const pu = 26;
			const n = 40;
			let dd = '';
			for (let q = 0; q <= n; q++) {
				const [x, y] = pt((q / n) * k);
				dd += `${q ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
			}
			return (
				<svg width={1920} height={1080} style={{position: 'absolute', inset: 0, filter: halo}}>
					<path d={dd} fill="none" stroke={ROJO} strokeWidth={6} strokeLinecap="round" />
					<path
						d={`M${ex + Math.cos(ang + 2.6) * pu} ${ey + Math.sin(ang + 2.6) * pu} L${ex} ${ey} L${ex + Math.cos(ang - 2.6) * pu} ${ey + Math.sin(ang - 2.6) * pu}`}
						fill="none"
						stroke={ROJO}
						strokeWidth={6}
						strokeLinecap="round"
						strokeLinejoin="round"
						opacity={k > 0.1 ? 1 : 0}
					/>
				</svg>
			);
		}
		case 'contador': {
			const [x, y] = P(m.x ?? 0, m.y ?? 0, z);
			const t = interpolate(d, [0, 45], [0, 1], {...CL, easing: Easing.out(Easing.cubic)});
			const v = Math.round((m.de ?? 0) + ((m.a ?? 100) - (m.de ?? 0)) * t);
			return (
				<div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${0.8 + 0.2 * ap})`, opacity: ap, fontFamily: F.pixel, fontSize: m.tam ?? 120, color: ROJO, textShadow: '0 0 12px rgba(255,30,30,0.9), 0 0 36px rgba(255,0,0,0.5)', whiteSpace: 'nowrap'}}>
					{miles(v)}
					{m.sufijo ?? ''}
				</div>
			);
		}
		case 'resalta': {
			const [x0, y0] = P((m.x ?? 0) - (m.w ?? 400) / 2, (m.y ?? 0) - (m.h ?? 50) / 2, z);
			const [x1, y1] = P((m.x ?? 0) + (m.w ?? 400) / 2, (m.y ?? 0) + (m.h ?? 50) / 2, z);
			// pasa en ~14 cuadros, con la velocidad de una mano (arranca y frena)
			const pasa = interpolate(d, [0, 14], [0, 1], {...CL, easing: Easing.inOut(Easing.quad)});
			const col = m.color === 'amarillo' ? 'rgb(255,222,40)' : m.color === 'azul' ? 'rgb(80,160,255)' : 'rgb(226,28,36)';
			const mezcla = (m.mezcla ?? (m.color === 'amarillo' || m.color === 'azul' ? 'multiply' : 'lighten')) as React.CSSProperties['mixBlendMode'];
			return (
				<div
					style={{
						position: 'absolute',
						left: x0 - 4,
						top: y0,
						width: (x1 - x0 + 8) * pasa,
						height: y1 - y0,
						background: col,
						mixBlendMode: mezcla,
						borderRadius: 3,
						transform: `skewX(-4deg)`,
						opacity: 0.92,
					}}
				/>
			);
		}
		case 'lapso': {
			const y = 540 + (m.y ?? 60);
			const xa = 960 + (m.x1 ?? -330);
			const xb = 960 + (m.x2 ?? 330);
			const kl = interpolate(d, [0, 12], [0, 1], {...CL, easing: frena});
			const ke = interpolate(d, [2, 12], [0, 1], {...CL, easing: frena});
			const kt = interpolate(d, [12, 18], [0, 1], {...CL, easing: frena});
			const kf = interpolate(d, [16, 26], [0, 1], {...CL, easing: frena});
			const [fa, fb] = m.fechas ?? ['', ''];
			const fecha = (x: number, t: string) => (
				<div style={{position: 'absolute', left: x, top: y - 70, transform: `translate(-50%, -100%) translateY(${(1 - kf) * 14}px)`, opacity: kf, filter: kf < 0.98 ? `blur(${(1 - kf) * 6}px)` : undefined, color: '#fff', fontFamily: F.redonda, fontWeight: 700, fontSize: m.tam ?? 40, whiteSpace: 'nowrap', textShadow: '0 2px 10px rgba(0,0,0,0.55)'}}>
					{t}
				</div>
			);
			return (
				<>
					<svg width={1920} height={1080} style={{position: 'absolute', inset: 0, filter: 'drop-shadow(0 0 6px rgba(255,255,255,0.6))'}}>
						<line x1={60} y1={y} x2={60 + 1800 * kl} y2={y} stroke="#fff" strokeWidth={4} strokeLinecap="round" />
						<line x1={xa} y1={y} x2={xa} y2={y - 58 * kt} stroke="#fff" strokeWidth={4} />
						<line x1={xb} y1={y} x2={xb} y2={y - 58 * kt} stroke="#fff" strokeWidth={4} />
					</svg>
					<div style={{position: 'absolute', left: xa + 12, top: y - 52, clipPath: `inset(0 ${(1 - ke) * 100}% 0 0)`, background: '#e01818', color: '#fff', fontFamily: F.redonda, fontWeight: 700, fontSize: 26, padding: '6px 14px', whiteSpace: 'nowrap', textTransform: 'uppercase'}}>
						{m.texto}
					</div>
					{fa && fecha(xa, fa)}
					{fb && fecha(xb, fb)}
				</>
			);
		}
		case 'cinta': {
			const fin = Math.round((m.dura ?? 1.3) * 30);
			const sale = interpolate(d, [fin, fin + 12], [0, 1], {...CL, easing: Easing.inOut(Easing.quad)});
			const fondo = interpolate(d, [0, 4], [1, 1], CL) * (1 - sale);
			const txt = (m.texto ?? 'ESCENA DEL CRIMEN · NO PASAR') + '   ';
			const cinta = (giro: number, y: number, dx: number, op: number) => (
				<div
					style={{
						position: 'absolute',
						left: -300,
						width: 2600,
						top: y,
						height: 96,
						background: 'linear-gradient(180deg, #ffd21a, #f6b800 55%, #e7a400)',
						boxShadow: '0 10px 24px rgba(0,0,0,0.45)',
						transform: `rotate(${giro}deg) translateX(${dx + d * (giro > 0 ? 0.6 : -0.6)}px)`,
						display: 'flex',
						alignItems: 'center',
						whiteSpace: 'nowrap',
						overflow: 'hidden',
						fontFamily: F.impacto,
						fontSize: 66,
						letterSpacing: 1,
						color: '#141414',
						opacity: op,
					}}
				>
					{txt.repeat(8)}
				</div>
			);
			return (
				<AbsoluteFill>
					<AbsoluteFill style={{backdropFilter: `blur(${fondo * 10}px)`, WebkitBackdropFilter: `blur(${fondo * 10}px)`}} />
					<AbsoluteFill style={{filter: `blur(${sale * 16}px)`, opacity: 1 - sale, transform: `scale(${1 + sale * 0.15})`}}>
						{cinta(-4, 430, -120, 1)}
						{cinta(3, 560, -40, 0.95)}
					</AbsoluteFill>
				</AbsoluteFill>
			);
		}
		case 'censura': {
			const barras = m.barras?.length ? m.barras : [[m.x ?? 0, m.y ?? 0, m.w ?? 520, m.h ?? 46]];
			const fin = (barras.length - 1) * 5 + 8;
			return (
				<>
					{barras.map(([bx, by, bw, bh], j) => {
						const [x0, y0] = P(bx - bw / 2, by - bh / 2, z);
						const [x1, y1] = P(bx + bw / 2, by + bh / 2, z);
						const kb = interpolate(d, [j * 5, j * 5 + 7], [0, 1], {...CL, easing: Easing.out(Easing.quad)});
						if (kb <= 0) return null;
						return (
							<div
								key={j}
								style={{
									position: 'absolute',
									left: x0 - 6,
									top: y0,
									width: (x1 - x0 + 12) * kb,
									height: y1 - y0,
									background: 'linear-gradient(180deg, #0b0b0b, #020202 55%, #0d0d0d)',
									transform: `rotate(${(random(`cz${i}${j}`) - 0.5) * 1.2}deg)`,
									transformOrigin: '0 50%',
									boxShadow: '0 2px 3px rgba(0,0,0,0.45)',
								}}
							/>
						);
					})}
					{m.texto && (() => {
						const [b0x, b0y, b0w] = barras[0];
						const [x, y] = P(b0x + b0w / 2 - 40, b0y - 60, z);
						const ks = interpolate(d, [fin, fin + 6], [0, 1], CL);
						return (
							<div style={{position: 'absolute', left: x, top: y, transform: `translate(-100%, -50%) rotate(-7deg) scale(${1 + (1 - ks) * 1.6})`, opacity: ks, padding: '4px 16px', border: `4px solid ${ROJO}`, color: ROJO, fontFamily: F.impacto, fontSize: 40, letterSpacing: 5, whiteSpace: 'nowrap', background: 'rgba(0,0,0,0.25)'}}>
								{m.texto}
							</div>
						);
					})()}
				</>
			);
		}
		case 'subraya': {
			const w = m.w ?? 420;
			const [ax, ay] = P((m.x ?? 0) - w / 2, m.y ?? 0, z);
			const [bx, by] = P((m.x ?? 0) + w / 2, m.y ?? 0, z);
			const n = 24;
			let dd = '';
			for (let q = 0; q <= n; q++) {
				const t = q / n;
				const onda = Math.sin(t * Math.PI * 2.3 + random(`sb${i}`) * 6) * 4 + (t - 0.5) * 6;
				dd += `${q ? 'L' : 'M'}${(ax + (bx - ax) * t).toFixed(1)} ${(ay + (by - ay) * t + onda).toFixed(1)}`;
			}
			const pasa = interpolate(d, [0, 12], [0, 1], {...CL, easing: Easing.inOut(Easing.quad)});
			const col = m.color === 'amarillo' ? 'rgb(255,214,40)' : m.color === 'blanco' ? '#f4f1ea' : ROJO;
			return (
				<svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
					<path d={dd} fill="none" stroke={col} strokeWidth={m.grosor ?? 9} strokeLinecap="round" opacity={0.92} {...trazo(pasa, Math.hypot(bx - ax, by - ay) * 1.15 + 20)} />
				</svg>
			);
		}
		case 'foco': {
			const [x, y] = P(m.x ?? 0, m.y ?? 0, z);
			const r = m.r ?? 320;
			return (
				<AbsoluteFill
					style={{
						background: `radial-gradient(ellipse ${r}px ${r * 1.15}px at ${x}px ${y}px, rgba(255,250,235,0.10) 0%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.82) 100%), linear-gradient(180deg, rgba(255,250,230,0.10), rgba(0,0,0,0))`,
						opacity: ap,
					}}
				/>
			);
		}
		default:
			return null;
	}
};

/** Dibuja todas las marcas de un plano. P proyecta las coordenadas (en Escena25D sigue a la cámara). */
export const Marcas: React.FC<{marcas: Marca[]; proyecta?: Proyecta}> = ({marcas, proyecta = SIN_PROYECCION}) => {
	const f = useCurrentFrame();
	const id = useId().replace(/[^a-zA-Z0-9]/g, '');
	const aspero = marcas.some((m) => m.organico || m.tipo === 'censura' || m.tipo === 'subraya');
	const hierve = marcas.some((m) => m.hierve);
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			{(aspero || hierve) && (
				<svg width={0} height={0} style={{position: 'absolute'}}>
					{/* roughen edges: el borde se come un poco, como tinta sobre papel */}
					<filter id={`${id}r`} x="-5%" y="-20%" width="110%" height="140%">
						<feTurbulence type="fractalNoise" baseFrequency={0.06} numOctaves={3} seed={3} />
						<feDisplacementMap in="SourceGraphic" scale={5} xChannelSelector="R" yChannelSelector="G" />
					</filter>
					{/* boiling line (turbulent displace): el ruido cambia cada 3 cuadros, como dibujado a mano cuadro a cuadro */}
					<filter id={`${id}h`} x="-5%" y="-20%" width="110%" height="140%">
						<feTurbulence type="fractalNoise" baseFrequency={0.035} numOctaves={2} seed={1 + (Math.floor(f / 3) % 6)} />
						<feDisplacementMap in="SourceGraphic" scale={4.5} xChannelSelector="R" yChannelSelector="G" />
					</filter>
				</svg>
			)}
			{marcas.map((m, i) => {
				const filtros = [m.organico || m.tipo === 'censura' || m.tipo === 'subraya' ? `url(#${id}r)` : '', m.hierve ? `url(#${id}h)` : ''].filter(Boolean).join(' ');
				const una = <Una key={i} m={m} f={f} P={proyecta} i={i} />;
				return filtros ? (
					<AbsoluteFill key={i} style={{filter: filtros}}>
						{una}
					</AbsoluteFill>
				) : (
					una
				);
			})}
		</AbsoluteFill>
	);
};
