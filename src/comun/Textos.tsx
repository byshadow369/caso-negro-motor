import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, useCurrentFrame} from 'remotion';
import {F} from '../marca';
import type {Clave} from '../tipos';
import {GRIS} from './Estudio';
import {CL, iv} from './util';

/**
 * ESTILOS DE TEXTO del catálogo de la referencia (misión 20, 6_MISION20.md §3.3). Se piden en el
 * storyboard como claves: {"texto": "…", "en": "palabra", "estilo": "<estilo>", …}. Ver ESTILO.md §11.
 *
 *  descifra   letras al azar que se ordenan de izquierda a derecha (Mustafa: «Londres 4 de julio 2011»)
 *  teclea     máquina de escribir con cursor que parpadea (fechas tipeadas, «NADA TE SIGUE»)
 *  fecha      negrita cursiva enorme letra por letra; lo que va entre *asteriscos* sale en cursiva fina
 *             («30 DE *Junio* DE 1999»)
 *  pila       triple negación o lista: líneas separadas con « / » que se apilan cuando la voz dice la
 *             primera palabra de cada una; las anteriores suben («NO SIGUE NORMAS / NO EXIGE REGISTRO»)
 *  pegatina   etiqueta blanca de papel con letra a mano que se escribe sola (Redoine)
 *  resaltador tira de papel con texto a máquina y un resaltador amarillo (o "color": "azul") que pasa
 *  lugar      rótulo de noticiero arriba a la izquierda («NUEVA YORK, 2008»)
 *  cita       cita de una carta en serif cursiva fina, palabra por palabra, sobre un velo oscuro
 *  traduce    el texto original ("de") se va convirtiendo en la traducción letra por letra mientras
 *             la voz lo lee (Cicada)
 *  marcador   (re-análisis 10-dic-2026, Kryptos y Marcus Hutchins) líneas separadas con « / »: cada palabra
 *             sube con desenfoque cuando la voz la dice; las líneas sin barra van en amarillo con brillo
 *             ("color": "blanco" para blanco) y las que tienen barra ("barras": ["", "azul"], una por línea:
 *             "amarilla" | "azul" | "roja") llevan un RESALTADOR que crece detrás, de izquierda a derecha.
 *             "fuente": "serif" = letra serif negra sobre la tira amarilla (la fecha de Marcus).
 *             "entra": "derecha" = todo entra de la derecha, grande y con desenfoque de movimiento, y se
 *             achica en su lugar («Inaugurada en 1990»).
 *  rasgado    (Mustafa 8-10 s) tiras de papel rasgado con letra de marcador, una por línea (« / »): cada
 *             tira nueva entra desde abajo a la izquierda, grande y desenfocada, y la anterior se achica y
 *             sube a la derecha («Pero no hay violencia / No hay resistencia»).
 *  caligrafia frase corta en caligrafía elegante y enorme que aparece con desenfoque y se asienta
 *             («Es viernes.», sobre el cielo).
 */

type P = {c: Clave};
const ROJO = GRIS.rojo;
const brilloBlanco = '0 0 10px rgba(255,255,255,0.45), 0 0 28px rgba(255,255,255,0.18), 0 3px 4px rgba(0,0,0,0.7)';
const brilloRojo = '0 0 12px rgba(255,30,30,0.85), 0 0 34px rgba(255,0,0,0.55), 0 3px 4px rgba(0,0,0,0.6)';
const frena = Easing.bezier(0.16, 1, 0.3, 1);

const POS: Record<string, React.CSSProperties> = {
	abajo: {justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 130},
	centro: {justifyContent: 'center', alignItems: 'center'},
	arriba: {justifyContent: 'flex-start', alignItems: 'center', paddingTop: 120},
	izquierda: {justifyContent: 'center', alignItems: 'flex-start', paddingLeft: 140},
	derecha: {justifyContent: 'center', alignItems: 'flex-end', paddingRight: 140},
	arribaizq: {justifyContent: 'flex-start', alignItems: 'flex-start', padding: '90px 0 0 110px'},
	abajoizq: {justifyContent: 'flex-end', alignItems: 'flex-start', padding: '0 0 130px 130px'},
};

/** Salida común: se desvanece con desenfoque en los últimos 6 cuadros. */
const useSalida = (c: Clave) => {
	const f = useCurrentFrame();
	const dur = c.hasta - c.frame;
	const k = iv(f, [dur - 6, dur], [1, 0]);
	return {f, dur, k, estilo: {opacity: k, filter: k < 1 ? `blur(${(1 - k) * 6}px)` : undefined} as React.CSSProperties};
};

const esRojo = (c: Clave) => c.color === 'rojo';
const GLIFOS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&@*+=<>/\\';

// ---------------------------------------------------------------------------------------------------
export const Descifra: React.FC<P> = ({c}) => {
	const {f, estilo} = useSalida(c);
	const txt = c.texto;
	const ritmo = 1.3; // cuadros por letra
	return (
		<AbsoluteFill style={{...POS[c.pos ?? 'centro'], ...estilo}}>
			<div style={{fontFamily: F.mono, fontWeight: 600, fontSize: c.tam ?? 78, letterSpacing: 4, color: esRojo(c) ? ROJO : '#fff', textShadow: esRojo(c) ? brilloRojo : brilloBlanco, whiteSpace: 'pre'}}>
				{[...txt].map((ch, i) => {
					const listo = f >= 6 + i * ritmo;
					const visible = f >= i * 0.5;
					if (ch === ' ') return ' ';
					const g = GLIFOS[Math.floor(random(`d${i}-${Math.floor(f / 2)}`) * GLIFOS.length)];
					return (
						<span key={i} style={{opacity: visible ? (listo ? 1 : 0.55) : 0, color: listo ? undefined : esRojo(c) ? '#ff8080' : '#9fb3a8'}}>
							{listo ? ch : g}
						</span>
					);
				})}
			</div>
		</AbsoluteFill>
	);
};

// ---------------------------------------------------------------------------------------------------
export const Teclea: React.FC<P> = ({c}) => {
	const {f, estilo} = useSalida(c);
	const porCuadro = c.velocidad ?? 0.75; // letras por cuadro (~22 por segundo)
	const n = Math.min(c.texto.length, Math.floor(f * porCuadro));
	const cursor = Math.floor(f / 8) % 2 === 0 || n < c.texto.length;
	const col = esRojo(c) ? ROJO : '#fff';
	return (
		<AbsoluteFill style={{...POS[c.pos ?? 'centro'], ...estilo}}>
			<div style={{fontFamily: c.fuente === 'pixel' ? F.pixel : F.mono, fontWeight: 600, fontSize: c.tam ?? (c.fuente === 'pixel' ? 110 : 70), color: col, textShadow: esRojo(c) ? brilloRojo : brilloBlanco, whiteSpace: 'pre-wrap', maxWidth: 1500, textAlign: 'center'}}>
				{c.texto.slice(0, n)}
				<span style={{opacity: cursor ? 1 : 0, background: col, display: 'inline-block', width: '0.55em', height: '0.95em', verticalAlign: '-0.12em', marginLeft: 4, boxShadow: esRojo(c) ? brilloRojo : brilloBlanco}} />
			</div>
		</AbsoluteFill>
	);
};

// ---------------------------------------------------------------------------------------------------
/** «30 DE *Junio* DE 1999»: trozos normales en negrita cursiva y trozos *finos* en serif cursiva. */
export const Fecha: React.FC<P> = ({c}) => {
	const {f, estilo} = useSalida(c);
	const trozos = c.texto.split('*');
	let k = 0;
	const tam = c.tam ?? 150;
	return (
		<AbsoluteFill style={{...POS[c.pos ?? 'centro'], ...estilo}}>
			<div style={{whiteSpace: 'nowrap', perspective: 900}}>
				{trozos.map((tz, j) =>
					[...tz].map((ch) => {
						const d = f - k++ * 1.6;
						const e = interpolate(d, [0, 12], [0, 1], {...CL, easing: frena});
						const fino = j % 2 === 1;
						return (
							<span
								key={k}
								style={{
									display: 'inline-block',
									whiteSpace: 'pre',
									fontFamily: fino ? F.cita : F.texto,
									fontWeight: fino ? 400 : 800,
									fontStyle: 'italic',
									fontSize: fino ? tam * 1.05 : tam,
									color: esRojo(c) ? ROJO : '#fff',
									textShadow: esRojo(c) ? brilloRojo : brilloBlanco,
									opacity: e,
									filter: e < 0.99 ? `blur(${(1 - e) * 10}px)` : undefined,
									transform: `translateY(${(1 - e) * 30}px) scale(${1.25 - 0.25 * e})`,
								}}
							>
								{ch}
							</span>
						);
					}),
				)}
			</div>
		</AbsoluteFill>
	);
};

// ---------------------------------------------------------------------------------------------------
/** Líneas apiladas. Cada línea entra (2.5D, con desenfoque) cuando la voz dice su primera palabra y
 *  las de arriba suben para hacerle lugar, con frenado (las «listas que suben» de la referencia). */
export const Pila: React.FC<P> = ({c}) => {
	const {f, estilo} = useSalida(c);
	const ws = c.palabras ?? [];
	const lineas: {t: string; f: number}[] = [];
	let actual: {t: string[]; f: number} | null = null;
	for (const w of ws) {
		if (w.t === '/') {
			if (actual) lineas.push({t: actual.t.join(' '), f: actual.f});
			actual = null;
			continue;
		}
		if (!actual) actual = {t: [], f: w.f - c.frame};
		actual.t.push(w.t);
	}
	if (actual) lineas.push({t: actual.t.join(' '), f: actual.f});
	if (!ws.length) c.texto.split('/').forEach((t, i) => lineas.push({t: t.trim(), f: i * 14}));
	const tam = c.tam ?? 84;
	const alto = tam * 1.18;
	// cuántas líneas hay (con frenado) → la pila se centra y sube al llegar cada una
	let n = 0;
	for (const l of lineas) n += interpolate(f - l.f, [0, 14], [0, 1], {...CL, easing: frena});
	const blanco = c.color === 'blanco';
	return (
		<AbsoluteFill style={{...POS[c.pos ?? 'centro'], ...estilo}}>
			<div style={{position: 'relative', height: alto * lineas.length, width: 1700, transform: `translateY(${(lineas.length - n) * alto * 0.5}px)`}}>
				{lineas.map((l, i) => {
					const d = f - l.f;
					if (d < 0) return null;
					const e = interpolate(d, [0, 14], [0, 1], {...CL, easing: frena});
					return (
						<div
							key={i}
							style={{
								position: 'absolute',
								left: 0,
								right: 0,
								top: i * alto,
								textAlign: 'center',
								fontFamily: c.fuente === 'pixel' ? F.pixel : F.impacto,
								fontSize: c.fuente === 'pixel' ? tam * 1.25 : tam,
								letterSpacing: 2,
								color: blanco ? '#fff' : ROJO,
								textShadow: blanco ? brilloBlanco : brilloRojo,
								opacity: e,
								filter: e < 0.99 ? `blur(${(1 - e) * 9}px)` : undefined,
								transform: `perspective(900px) translateY(${(1 - e) * 40}px) rotateX(${(1 - e) * 60}deg) scale(${1.1 - 0.1 * e})`,
							}}
						>
							{l.t}
						</div>
					);
				})}
			</div>
		</AbsoluteFill>
	);
};

// ---------------------------------------------------------------------------------------------------
export const Pegatina: React.FC<P> = ({c}) => {
	const {f, estilo} = useSalida(c);
	const e = interpolate(f, [0, 12], [0, 1], {...CL, easing: frena});
	const n = Math.floor(Math.max(0, f - 8) * 0.9);
	const giro = c.giro ?? -3;
	return (
		<AbsoluteFill style={{...POS[c.pos ?? 'abajoizq'], ...estilo}}>
			<div
				style={{
					background: 'linear-gradient(180deg,#fbfaf6,#ecebe4)',
					padding: '18px 34px 14px',
					borderRadius: 4,
					boxShadow: '0 10px 24px rgba(0,0,0,0.55), 0 2px 3px rgba(0,0,0,0.4)',
					transform: `rotate(${giro}deg) scale(${1.15 - 0.15 * e}) translateY(${(1 - e) * -30}px)`,
					opacity: e,
					fontFamily: F.mano,
					fontWeight: 700,
					fontSize: c.tam ?? 64,
					color: '#1d1d22',
					whiteSpace: 'pre',
					minWidth: 120,
				}}
			>
				{c.texto.slice(0, n)}
				<span style={{opacity: 0}}>{c.texto.slice(n)}</span>
			</div>
		</AbsoluteFill>
	);
};

// ---------------------------------------------------------------------------------------------------
export const Resaltador: React.FC<P> = ({c}) => {
	const {f, estilo} = useSalida(c);
	const e = interpolate(f, [0, 12], [0, 1], {...CL, easing: frena});
	const pasa = interpolate(f, [10, 28], [0, 1], {...CL, easing: Easing.inOut(Easing.quad)});
	const color = c.color === 'azul' ? 'rgba(90,170,255,0.62)' : 'rgba(255,224,40,0.72)';
	return (
		<AbsoluteFill style={{...POS[c.pos ?? 'centro'], ...estilo}}>
			<div
				style={{
					background: 'linear-gradient(180deg,#f2ecdc,#e6dfcb)',
					padding: '26px 44px',
					boxShadow: '0 14px 30px rgba(0,0,0,0.55)',
					transform: `perspective(1200px) rotateX(${8 + (1 - e) * 30}deg) rotateZ(${c.giro ?? -1.5}deg)`,
					opacity: e,
					maxWidth: 1400,
				}}
			>
				<span
					style={{
						fontFamily: F.maquina,
						fontSize: c.tam ?? 58,
						color: '#1e1a14',
						lineHeight: 1.35,
						backgroundImage: `linear-gradient(${color}, ${color})`,
						backgroundRepeat: 'no-repeat',
						backgroundSize: `${pasa * 100}% 78%`,
						backgroundPosition: '0 60%',
						boxDecorationBreak: 'clone',
						WebkitBoxDecorationBreak: 'clone',
						padding: '0 6px',
					}}
				>
					{c.texto}
				</span>
			</div>
		</AbsoluteFill>
	);
};

// ---------------------------------------------------------------------------------------------------
export const Lugar: React.FC<P> = ({c}) => {
	const {f, estilo} = useSalida(c);
	const barra = interpolate(f, [0, 10], [0, 1], {...CL, easing: frena});
	const n = Math.floor(Math.max(0, f - 6) * 1.1);
	return (
		<AbsoluteFill style={{...POS[c.pos ?? 'arribaizq'], ...estilo}}>
			<div style={{display: 'flex', alignItems: 'center', gap: 18, padding: '10px 26px 10px 0', background: `linear-gradient(90deg, rgba(0,0,0,0.6), rgba(0,0,0,0))`}}>
				<div style={{width: 8, height: (c.tam ?? 44) * 1.1, background: ROJO, boxShadow: brilloRojo, transform: `scaleY(${barra})`}} />
				<div style={{fontFamily: F.texto, fontWeight: 800, fontSize: c.tam ?? 44, letterSpacing: 4, color: '#fff', textShadow: '0 2px 6px rgba(0,0,0,0.8)', whiteSpace: 'pre', textTransform: 'uppercase'}}>
					{c.texto.slice(0, n)}
				</div>
			</div>
		</AbsoluteFill>
	);
};

// ---------------------------------------------------------------------------------------------------
export const Cita: React.FC<P> = ({c}) => {
	const {f, estilo} = useSalida(c);
	const ws = (c.palabras ?? c.texto.split(/\s+/).map((t, k) => ({t, f: c.frame + k * 5, rojo: false}))).map((w) => ({...w, f: w.f - c.frame}));
	return (
		<AbsoluteFill style={{...estilo}}>
			<AbsoluteFill style={{background: 'radial-gradient(ellipse 75% 70% at 50% 50%, rgba(0,0,0,0.72), rgba(0,0,0,0.45))', opacity: iv(f, [0, 10], [0, 1])}} />
			<AbsoluteFill style={{...POS[c.pos ?? 'centro'], padding: '0 220px'}}>
				<div style={{fontFamily: F.cita, fontStyle: 'italic', fontWeight: 400, fontSize: c.tam ?? 62, lineHeight: 1.3, color: '#f3efe6', textAlign: 'center', textShadow: '0 2px 8px rgba(0,0,0,0.8)'}}>
					{ws.map((w, i) => {
						const e = interpolate(f - w.f, [0, 10], [0, 1], {...CL, easing: frena});
						return (
							<span key={i} style={{opacity: e, filter: e < 0.99 ? `blur(${(1 - e) * 5}px)` : undefined, color: w.rojo ? ROJO : undefined, marginRight: '0.28em', display: 'inline-block'}}>
								{i === 0 ? '«' : ''}
								{w.t}
								{i === ws.length - 1 ? '»' : ''}
							</span>
						);
					})}
				</div>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

// ---------------------------------------------------------------------------------------------------
/** El texto original (c.de) se va convirtiendo en la traducción (c.texto) letra por letra, al ritmo
 *  en que la voz lo lee (de la primera a la última palabra marcada). */
export const Traduce: React.FC<P> = ({c}) => {
	const {f, dur, estilo} = useSalida(c);
	const ws = c.palabras ?? [];
	const a = ws.length ? ws[0].f - c.frame : 0;
	const b = ws.length ? Math.max(a + 10, ws[ws.length - 1].f - c.frame + 10) : dur * 0.7;
	const destino = c.texto;
	const origen = (c.de ?? '').padEnd(destino.length, ' ');
	const progreso = interpolate(f, [a, b], [0, destino.length], CL);
	const largo = Math.max(origen.length, destino.length);
	return (
		<AbsoluteFill style={{...POS[c.pos ?? 'centro'], ...estilo}}>
			<div style={{fontFamily: F.mono, fontWeight: 600, fontSize: c.tam ?? 56, lineHeight: 1.4, maxWidth: 1600, textAlign: 'center', whiteSpace: 'pre-wrap'}}>
				{Array.from({length: largo}, (_, i) => {
					const hecho = i < progreso;
					const ch = hecho ? destino[i] ?? '' : origen[i] ?? '';
					const recien = hecho && i > progreso - 3;
					return (
						<span key={i} style={{color: hecho ? (recien ? '#ffd2d2' : '#fff') : '#7f8a86', textShadow: hecho ? brilloBlanco : undefined}}>
							{ch}
						</span>
					);
				})}
			</div>
		</AbsoluteFill>
	);
};

// ---------------------------------------------------------------------------------------------------
type Linea = {ws: {t: string; f: number}[]};
const lineasDe = (c: Clave): Linea[] => {
	const ws = (c.palabras ?? c.texto.split(/\s+/).map((t, k) => ({t, f: c.frame + k * 5}))).map((w) => ({t: w.t, f: w.f - c.frame}));
	const out: Linea[] = [{ws: []}];
	for (const w of ws) {
		if (w.t === '/') out.push({ws: []});
		else out[out.length - 1].ws.push(w);
	}
	return out.filter((l) => l.ws.length);
};
const BARRA: Record<string, string> = {amarilla: '#ffd21f', azul: '#2f6bff', roja: '#e3161d'};

export const Marcador: React.FC<P> = ({c}) => {
	const {f, estilo} = useSalida(c);
	const lineas = lineasDe(c);
	const tam = c.tam ?? 64;
	const barras = c.barras ?? [];
	const serif = c.fuente === 'serif';
	const entra = c.entra === 'derecha' ? interpolate(f, [0, 14], [0, 1], {...CL, easing: frena}) : 1;
	const brilloAmarillo = '0 0 12px rgba(255,214,40,0.85), 0 0 30px rgba(255,190,0,0.5), 0 3px 4px rgba(0,0,0,0.6)';
	return (
		<AbsoluteFill style={{...POS[c.pos ?? 'centro'], ...estilo}}>
			<div
				style={{
					display: 'flex',
					flexDirection: 'column',
					alignItems: c.pos === 'izquierda' || c.pos === 'abajoizq' || c.pos === 'arribaizq' ? 'flex-start' : 'center',
					gap: tam * 0.12,
					transform: entra < 1 ? `translateX(${(1 - entra) * 900}px) scale(${1.5 - 0.5 * entra})` : undefined,
					filter: entra < 0.97 ? `blur(${(1 - entra) * 10}px)` : undefined,
				}}
			>
				{lineas.map((l, j) => {
					const barra = BARRA[barras[j] ?? ''];
					const f0 = l.ws[0].f;
					const pasa = interpolate(f - f0, [0, 10], [0, 1], {...CL, easing: Easing.inOut(Easing.quad)});
					const colTxt = barra ? (barras[j] === 'amarilla' ? '#141414' : '#fff') : c.color === 'blanco' ? '#fff' : c.color === 'rojo' ? ROJO : '#ffd21f';
					const sombra = barra ? (barras[j] === 'amarilla' ? 'none' : '0 1px 2px rgba(0,0,0,0.5)') : c.color === 'blanco' ? brilloBlanco : c.color === 'rojo' ? brilloRojo : brilloAmarillo;
					if (f < f0) return null;
					return (
						<div
							key={j}
							style={{
								whiteSpace: 'nowrap',
								padding: barra ? `${tam * 0.04}px ${tam * 0.22}px` : 0,
								backgroundImage: barra ? `linear-gradient(${barra}, ${barra})` : undefined,
								backgroundRepeat: 'no-repeat',
								backgroundSize: `${pasa * 100}% 100%`,
								boxShadow: barra && pasa > 0.98 ? `0 0 18px ${barra}88` : undefined,
								fontFamily: serif ? F.serif : F.redonda,
								fontWeight: serif ? 700 : 700,
								fontSize: tam,
								lineHeight: 1.1,
								letterSpacing: serif ? 1 : 0,
								textTransform: serif ? 'uppercase' : undefined,
							}}
						>
							{l.ws.map((w, k) => {
								const e = interpolate(f - w.f, [0, 8], [0, 1], {...CL, easing: frena});
								return (
									<span key={k} style={{display: 'inline-block', marginRight: '0.26em', color: colTxt, textShadow: sombra, opacity: e, filter: e < 0.99 ? `blur(${(1 - e) * 8}px)` : undefined, transform: `translateY(${(1 - e) * 18}px)`}}>
										{w.t}
									</span>
								);
							})}
						</div>
					);
				})}
			</div>
		</AbsoluteFill>
	);
};

export const Caligrafia: React.FC<P> = ({c}) => {
	const {f, estilo} = useSalida(c);
	const e = interpolate(f, [0, 16], [0, 1], {...CL, easing: frena});
	return (
		<AbsoluteFill style={{...POS[c.pos ?? 'arriba'], ...estilo}}>
			<div
				style={{
					fontFamily: F.caligrafia,
					fontSize: c.tam ?? 170,
					color: c.color === 'rojo' ? ROJO : '#fff',
					textShadow: c.color === 'rojo' ? brilloRojo : '0 0 14px rgba(255,255,255,0.4), 0 4px 10px rgba(0,0,0,0.35)',
					whiteSpace: 'nowrap',
					opacity: e,
					filter: e < 0.99 ? `blur(${(1 - e) * 12}px)` : undefined,
					transform: `scale(${1.18 - 0.18 * e}) translateY(${(1 - e) * -20}px)`,
				}}
			>
				{c.texto}
			</div>
		</AbsoluteFill>
	);
};

/** Borde de papel rasgado (polígono con dientes al azar, arriba y abajo). */
const rasgadura = (sem: string) => {
	const pts: string[] = [];
	for (let i = 0; i <= 40; i++) pts.push(`${(i / 40) * 100}% ${(random(`${sem}a${i}`) * 9).toFixed(1)}%`);
	for (let i = 40; i >= 0; i--) pts.push(`${(i / 40) * 100}% ${(100 - random(`${sem}b${i}`) * 9).toFixed(1)}%`);
	return `polygon(${pts.join(',')})`;
};

export const Rasgado: React.FC<P> = ({c}) => {
	const {f, estilo} = useSalida(c);
	const lineas = lineasDe(c);
	const tam = c.tam ?? 78;
	// cuántas tiras llegaron (con frenado): cada una empuja a las anteriores
	const llegadas = lineas.map((l) => interpolate(f - l.ws[0].f, [0, 14], [0, 1], {...CL, easing: frena}));
	return (
		<AbsoluteFill style={{...estilo}}>
			{lineas.map((l, j) => {
				const e = llegadas[j];
				if (f < l.ws[0].f) return null;
				// cuántas llegaron después de esta (la empujan arriba y la achican)
				const despues = llegadas.slice(j + 1).reduce((a, b) => a + b, 0);
				const x = -260 + despues * 260 - (1 - e) * 500;
				const y = 140 - despues * 190 + (1 - e) * 380;
				const esc = (1 - despues * 0.25) * (1.5 - 0.5 * e);
				return (
					<div
						key={j}
						style={{
							position: 'absolute',
							left: 960 + x,
							top: 540 + y,
							transform: `translate(-50%, -50%) scale(${esc}) rotate(${(random(`rg${j}`) - 0.5) * 3}deg)`,
							filter: `${e < 0.98 ? `blur(${(1 - e) * 10}px) ` : ''}drop-shadow(0 10px 18px rgba(0,0,0,0.55))`,
							opacity: interpolate(e, [0, 0.2], [0, 1], CL),
						}}
					>
						<div style={{background: 'linear-gradient(180deg,#f4f3ef,#e4e2dc)', clipPath: rasgadura(`r${j}`), padding: `${tam * 0.32}px ${tam * 0.55}px`, fontFamily: F.mano, fontWeight: 700, fontSize: tam, color: '#141414', whiteSpace: 'nowrap'}}>
							{l.ws.map((w) => w.t).join(' ')}
						</div>
					</div>
				);
			})}
		</AbsoluteFill>
	);
};

/** ESPACIADA (estreno EP005; Habitación 1046, «ROLAND T. OWEN»): mayúsculas finas que entran juntas y
 *  desenfocadas y se separan despacio (tracking que se abre), con una línea fina que crece debajo.
 *  Una segunda línea chica opcional después de « / ». Va bien sobre una escena a pantalla completa. */
export const Espaciada: React.FC<P> = ({c}) => {
	const {f, dur, estilo} = useSalida(c);
	const k = frena(interpolate(f, [0, 22], [0, 1], CL));
	const abre = interpolate(f, [0, dur], [0, 1], CL);
	const [linea1, linea2] = c.texto.split(' / ');
	return (
		<AbsoluteFill style={{...POS[c.pos ?? 'centro'], ...estilo}}>
			{/* velo oscuro detrás, para que se lea sobre una foto clara */}
			<AbsoluteFill style={{background: 'radial-gradient(ellipse 60% 32% at 50% 50%, rgba(0,0,0,0.55), rgba(0,0,0,0) 100%)', opacity: k}} />
			<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
				<div
					style={{
						fontFamily: F.redonda,
						fontWeight: 500,
						fontSize: c.tam ?? 84,
						color: '#fff',
						letterSpacing: 4 + k * 18 + abre * 10,
						opacity: k,
						filter: `blur(${(1 - k) * 8}px)`,
						textShadow: brilloBlanco,
						whiteSpace: 'nowrap',
					}}
				>
					{linea1}
				</div>
				<div style={{height: 2, marginTop: 14, width: `${k * 100}%`, background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.85), rgba(255,255,255,0))'}} />
				{linea2 && (
					<div style={{marginTop: 14, fontFamily: F.redonda, fontWeight: 600, fontSize: (c.tam ?? 84) * 0.36, letterSpacing: 10 + abre * 6, color: esRojo(c) ? ROJO : 'rgba(235,235,240,0.85)', opacity: interpolate(f, [10, 24], [0, 1], CL)}}>
						{linea2}
					</div>
				)}
			</div>
		</AbsoluteFill>
	);
};

export const ESTILOS_TEXTO: Record<string, React.FC<P>> = {
	descifra: Descifra,
	teclea: Teclea,
	fecha: Fecha,
	pila: Pila,
	pegatina: Pegatina,
	resaltador: Resaltador,
	lugar: Lugar,
	cita: Cita,
	traduce: Traduce,
	marcador: Marcador,
	caligrafia: Caligrafia,
	rasgado: Rasgado,
	espaciada: Espaciada,
};
