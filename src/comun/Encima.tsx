import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, random, staticFile, useCurrentFrame} from 'remotion';
import type {Episodio} from '../tipos';
import {F} from '../marca';
import {Icono} from './Iconos';
import {CL, rec} from './util';

/**
 * ENCIMA: fotos, capturas o íconos que APARECEN SOBRE el plano mientras lo de atrás sigue (re-análisis
 * cuadro a cuadro del 10-dic-2026, analisis_detrasdelenigma/mision20/notas_reanalisis.md). Se piden en
 * params.encima = [{img | icono, x?, y?, w?, h?, aparece?, marco?, giro?, desplaza?, atras?, en?}].
 * x, y = centro en px desde el centro de la pantalla; w, h = tamaño en px.
 *
 * aparece:
 *  linea     una línea blanca crece desde el centro (3 cuadros) y se abre en alto hasta el marco (8 cuadros,
 *            con un rebote leve). Jonathan James 14,5 s y 34,8 s: la foto del Pentágono sobre el satélite.
 *  sube      entra desde abajo, grande, desenfocada y con perspectiva, y frena en su lugar (19 cuadros).
 *            Kryptos 12,8 s: el documento que tapa a la tarjeta anterior.
 *  gira      llega grande (×1,6), girada ~40° y desenfocada, y frena inclinada (10 cuadros). Kryptos 9,3 s.
 *  persiana  baja desde arriba como una persiana de garaje, con listones (20 cuadros). Kryptos 7,5 s.
 *  rueda     entra rodando desde un costado (una moneda, un sello: algo redondo). Silk Road 18 s.
 *  vuela     entra volando de lado con desenfoque de movimiento (miniaturas en fila). Silk Road 23 s.
 *  brota     crece desde su base hacia arriba con un rebote (los árboles del paisaje de siluetas de Ricky
 *            McCormick 13 s, que brotan de una línea uno por uno).
 *  sello     golpe: llega grande (×2,2) en 5 cuadros y se asienta con un temblor (la mano roja, Ricky 39 s).
 *  cae       cae desde arriba y rebota un poco al llegar (el banco rojo de Satoshi, 32,5 s).
 *  funde     aparece encima en 10 cuadros con un leve acercamiento (Cicada: «el elemento que aparece»).
 * marco: "mano" (borde blanco irregular con brillo) | "blanco" | "redondo" (círculo con aro blanco)
 *        | "perfil" (tarjeta de perfil anónimo: caja oscura de borde fino, ícono de usuario y punto verde,
 *          con la foto adentro, como 4chan 13 s) | "vidrio" (baldosa de vidrio esmerilado con un ícono,
 *          inclinada, en las esquinas: BonziBuddy 36 s) | "ninguno"
 * silueta: "blanca" | "negra" | "roja" = el recorte (PNG sin fondo) se ve como silueta (la blanca brilla).
 *   Las siluetas pueden repetirse en un episodio (regla del usuario).
 * pie: nombre debajo, en mayúsculas blancas con sombra (los retratos de Zodiaco «BETTY LOU JENSEN», Pirámides
 *   «NAPOLEÓN BONAPARTE»); dato: texto grande al costado («16 años»), que entra después.
 * recorre: px que se mueve de costado mientras está (el auto azul que cruza el paisaje); negativo = a la izquierda.
 * giro: inclinación final en grados. desplaza: px que la captura se desliza hacia arriba adentro del marco
 * (se lee mientras la voz la cuenta). atras: "desenfoca" | "oscurece" = lo que ya estaba se aparta.
 */

export type ElEncima = {
	img?: string;
	icono?: string;
	color?: string;
	x?: number;
	y?: number;
	w?: number;
	h?: number;
	aparece?: string;
	marco?: string;
	giro?: number;
	desplaza?: number;
	atras?: string;
	enFrame?: number;
	lado?: 'izquierda' | 'derecha';
	silueta?: string;
	pie?: string;
	dato?: string;
	recorre?: number;
};

const frena = Easing.bezier(0.16, 1, 0.3, 1);
const rebota = Easing.bezier(0.3, 1.35, 0.5, 1);

/** Contorno rugoso de un rectángulo (el «marco a mano» blanco de la referencia). */
const rectMano = (w: number, h: number, sem: string) => {
	const pts: string[] = [];
	const lado = (x0: number, y0: number, x1: number, y1: number, k: string) => {
		const n = Math.max(4, Math.round(Math.hypot(x1 - x0, y1 - y0) / 14));
		for (let i = 0; i < n; i++) {
			const t = i / n;
			const j = (random(`${sem}${k}${i}`) - 0.5) * 7;
			const nx = y1 - y0 ? 1 : 0;
			const ny = x1 - x0 ? 1 : 0;
			pts.push(`${(x0 + (x1 - x0) * t + nx * j).toFixed(1)},${(y0 + (y1 - y0) * t + ny * j).toFixed(1)}`);
		}
	};
	lado(0, 0, w, 0, 'a');
	lado(w, 0, w, h, 'b');
	lado(w, h, 0, h, 'c');
	lado(0, h, 0, 0, 'd');
	return `M${pts.join(' L')} Z`;
};

const Contenido: React.FC<{el: ElEncima; ep: Episodio; d: number; dur: number}> = ({el, ep, d, dur}) => {
	if (el.icono) {
		return (
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
				<Icono nombre={el.icono} tam={Math.min(el.w ?? 300, el.h ?? 300) * 0.8} color={el.color === 'rojo' ? '#ff2a2a' : el.color === 'amarillo' ? '#ffc62e' : '#f2f4f7'} />
			</AbsoluteFill>
		);
	}
	const r = rec(ep, el.img);
	if (!r?.src) return <AbsoluteFill style={{background: 'repeating-linear-gradient(45deg,#2a2d31 0 18px,#24272b 18px 36px)'}} />;
	if (el.desplaza) {
		// captura larga: ocupa el ancho y se desliza hacia arriba (lectura)
		const t = interpolate(d, [12, Math.max(13, dur)], [0, 1], {...CL, easing: Easing.inOut(Easing.sin)});
		return <Img src={staticFile(r.src)} style={{position: 'absolute', left: 0, top: 0, width: '100%', transform: `translateY(${-t * el.desplaza}px)`}} />;
	}
	const sil = el.silueta;
	const filtroSil =
		sil === 'blanca'
			? 'brightness(0) invert(1) drop-shadow(0 0 10px rgba(255,255,255,0.8)) drop-shadow(0 0 26px rgba(255,255,255,0.35))'
			: sil === 'roja'
				? 'brightness(0) invert(17%) sepia(95%) saturate(7000%) hue-rotate(355deg) drop-shadow(0 0 12px rgba(255,30,30,0.8))'
				: sil === 'negra'
					? 'brightness(0) drop-shadow(0 0 10px rgba(255,40,40,0.5))'
					: undefined;
	return <Img src={staticFile(r.src)} style={{width: '100%', height: '100%', objectFit: r.alfa || sil ? 'contain' : 'cover', filter: filtroSil}} />;
};

const Uno: React.FC<{el: ElEncima; ep: Episodio; f: number; dur: number; i: number}> = ({el, ep, f, dur, i}) => {
	const d = f - (el.enFrame ?? 0);
	if (d < 0) return null;
	const w = el.w ?? 900;
	const h = el.h ?? 560;
	const cx = 960 + (el.x ?? 0);
	const cy = 540 + (el.y ?? 0);
	const giro = el.giro ?? 0;
	const modo = el.aparece ?? 'funde';
	const marco = el.marco ?? (modo === 'linea' ? 'mano' : modo === 'rueda' ? 'redondo' : el.silueta || el.icono || modo === 'brota' || modo === 'sello' ? 'ninguno' : 'blanco');
	const redondo = marco === 'redondo';
	let t = '';
	let filtro = '';
	let op = 1;
	let clip: string | undefined;
	let abre = 1; // cuánto se ve del alto (modo línea)
	let ancho = 1;
	switch (modo) {
		case 'linea': {
			ancho = interpolate(d, [0, 3], [0, 1], {...CL, easing: Easing.out(Easing.quad)});
			abre = interpolate(d, [3, 11], [0, 1], {...CL, easing: rebota});
			break;
		}
		case 'sube': {
			const k = interpolate(d, [0, 19], [0, 1], {...CL, easing: frena});
			t = `perspective(1600px) translateY(${(1 - k) * 1050}px) rotateX(${(1 - k) * 32}deg) scale(${1.25 - 0.25 * k}) rotate(${giro}deg)`;
			filtro = k < 0.99 ? `blur(${(1 - k) * 16}px)` : '';
			break;
		}
		case 'gira': {
			const k = interpolate(d, [0, 10], [0, 1], {...CL, easing: frena});
			t = `scale(${1.6 - 0.6 * k}) rotate(${40 * (1 - k) + giro * k}deg)`;
			filtro = k < 0.99 ? `blur(${(1 - k) * 14}px)` : '';
			op = interpolate(d, [0, 2], [0, 1], CL);
			break;
		}
		case 'persiana': {
			const k = interpolate(d, [0, 20], [0, 1], {...CL, easing: Easing.bezier(0.33, 0, 0.2, 1)});
			clip = `inset(0 0 ${(1 - k) * 100}% 0)`;
			t = `rotate(${giro}deg)`;
			break;
		}
		case 'rueda': {
			const k = interpolate(d, [0, 18], [0, 1], {...CL, easing: frena});
			const s = el.lado === 'derecha' ? 1 : -1;
			const dist = 1250;
			t = `translateX(${s * (1 - k) * dist}px) rotate(${(-s * (1 - k) * dist) / (Math.PI * w) * 360}deg)`;
			const vel = interpolate(d, [0, 4, 16], [1, 0.8, 0], CL);
			filtro = vel > 0.02 ? `blur(${vel * 6}px)` : '';
			break;
		}
		case 'vuela': {
			const k = interpolate(d, [0, 12], [0, 1], {...CL, easing: frena});
			const s = el.lado === 'izquierda' ? -1 : 1;
			t = `translateX(${s * (1 - k) * 1300}px) scale(${1.15 - 0.15 * k}) rotate(${giro}deg)`;
			filtro = k < 0.97 ? `blur(${(1 - k) * 12}px)` : '';
			break;
		}
		case 'brota': {
			const k = interpolate(d, [0, 14], [0, 1], {...CL, easing: rebota});
			t = `scaleY(${k}) scaleX(${0.85 + 0.15 * Math.min(1, k)}) rotate(${giro}deg)`;
			op = interpolate(d, [0, 3], [0, 1], CL);
			break;
		}
		case 'sello': {
			const k = interpolate(d, [0, 5], [0, 1], {...CL, easing: Easing.in(Easing.quad)});
			const tiembla = d > 5 && d < 13 ? (random(`se${d}`) - 0.5) * 10 * (1 - (d - 5) / 8) : 0;
			t = `translate(${tiembla}px, ${tiembla * 0.6}px) scale(${2.2 - 1.2 * k}) rotate(${giro - (1 - k) * 10}deg)`;
			op = interpolate(d, [0, 3], [0, 1], CL);
			break;
		}
		case 'aterriza': {
			// Cicada 3301 (33.5 s): la página entra enorme y transparente, como doble exposición, y se asienta en 8 cuadros
			const k = interpolate(d, [0, 8], [0, 1], {...CL, easing: frena});
			t = `scale(${3 - 2 * k}) rotate(${giro + (1 - k) * 9}deg)`;
			op = interpolate(d, [0, 8], [0.3, 1], CL);
			filtro = k < 0.97 ? `blur(${(1 - k) * 5}px) brightness(${1 + (1 - k) * 0.5})` : '';
			break;
		}
		case 'cae': {
			const k = interpolate(d, [0, 11], [0, 1], {...CL, easing: Easing.in(Easing.quad)});
			const reb = d > 11 ? Math.sin(interpolate(d, [11, 19], [0, Math.PI], CL)) * 22 * interpolate(d, [11, 19], [1, 0.3], CL) : 0;
			t = `translateY(${-(1 - k) * 1100 - reb}px) rotate(${(1 - k) * -6 + giro}deg)`;
			filtro = k < 0.97 ? `blur(${k * 3}px)` : '';
			break;
		}
		default: {
			const k = interpolate(d, [0, 10], [0, 1], {...CL, easing: frena});
			t = `scale(${1.06 - 0.06 * k}) rotate(${giro}deg)`;
			op = k;
		}
	}
	// deriva viva mientras está (nada queda quieto)
	const deriva = Math.sin((f + i * 40) / 70) * 6;
	const viaje = el.recorre ? interpolate(d, [0, Math.max(1, dur)], [0, el.recorre], CL) : 0;
	const caja: React.CSSProperties = {
		position: 'absolute',
		left: cx - w / 2 + viaje,
		top: cy - h / 2 + (modo === 'brota' ? 0 : deriva),
		transformOrigin: modo === 'brota' ? '50% 100%' : undefined,
		width: w,
		height: h,
		transform: t || undefined,
		filter: filtro || undefined,
		opacity: op,
		clipPath: clip,
	};
	const sombra = '0 18px 40px rgba(0,0,0,0.6), 0 4px 10px rgba(0,0,0,0.5)';
	const kp = interpolate(d, [8, 18], [0, 1], {...CL, easing: frena});
	const pieYDato =
		el.pie || el.dato ? (
			<>
				{el.pie && (
					<div style={{position: 'absolute', left: -200, right: -200, top: h + 14, textAlign: 'center', fontFamily: F.redonda, fontWeight: 700, fontSize: Math.max(26, Math.min(44, w * 0.09)), letterSpacing: 1, textTransform: 'uppercase', color: '#fff', textShadow: '0 2px 8px rgba(0,0,0,0.9)', opacity: kp, transform: `translateY(${(1 - kp) * 10}px)`}}>
						{el.pie}
					</div>
				)}
				{el.dato && (
					<div style={{position: 'absolute', left: w + 40, top: h * 0.32, fontFamily: F.redonda, fontWeight: 500, fontSize: Math.max(60, h * 0.28), color: '#fff', whiteSpace: 'nowrap', textShadow: '0 0 14px rgba(255,255,255,0.35)', opacity: interpolate(d, [14, 24], [0, 1], CL), filter: d < 24 ? `blur(${interpolate(d, [14, 24], [8, 0], CL)}px)` : undefined}}>
						{el.dato}
					</div>
				)}
			</>
		) : null;
	if (modo === 'linea') {
		const hv = Math.max(6, h * abre);
		const wv = w * ancho;
		const camino = rectMano(wv, hv, `m${i}`);
		return (
			<div style={{...caja, left: cx - wv / 2, top: cy - hv / 2 + deriva, width: wv, height: hv, transform: giro ? `rotate(${giro}deg)` : undefined}}>
				<div style={{position: 'absolute', inset: 0, overflow: 'hidden', boxShadow: sombra}}>
					<div style={{position: 'absolute', left: 0, width: w, top: (hv - h) / 2, height: h, marginLeft: (wv - w) / 2}}>
						<Contenido el={el} ep={ep} d={d} dur={dur} />
					</div>
				</div>
				<svg width={wv + 40} height={hv + 40} style={{position: 'absolute', left: -20, top: -20, overflow: 'visible', filter: 'drop-shadow(0 0 6px rgba(255,255,255,0.75)) drop-shadow(0 0 16px rgba(255,255,255,0.35))'}}>
					<path d={camino} transform="translate(20 20)" fill="none" stroke="#fff" strokeWidth={9} strokeLinejoin="round" />
					<path d={rectMano(wv, hv, `n${i}`)} transform="translate(20 20)" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth={4} />
				</svg>
				{abre > 0.98 && <div style={{position: 'absolute', left: 0, top: 0, width: w, height: h}}>{pieYDato}</div>}
			</div>
		);
	}
	if (marco === 'vidrio') {
		return (
			<div style={{...caja, transform: `${t || ''} perspective(900px) rotateY(${el.x && el.x < 0 ? 18 : -18}deg)`}}>
				<div style={{position: 'absolute', inset: 0, borderRadius: 18, background: 'linear-gradient(135deg, rgba(255,255,255,0.32), rgba(255,255,255,0.08))', border: '2px solid rgba(255,255,255,0.45)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', boxShadow: '0 16px 40px rgba(0,0,0,0.45)'}} />
				<Contenido el={el} ep={ep} d={d} dur={dur} />
			</div>
		);
	}
	if (marco === 'perfil') {
		const pad = Math.round(h * 0.12);
		return (
			<div style={{...caja, background: '#0b0c0e', border: '2px solid rgba(220,225,232,0.55)', borderRadius: Math.round(h * 0.1), boxShadow: '0 0 26px rgba(255,255,255,0.08)'}}>
				<div style={{position: 'absolute', left: pad, top: pad}}>
					<Icono nombre="usuario" tam={Math.round(h * 0.26)} color="#c9cdd3" />
					<div style={{position: 'absolute', left: -6, top: -6, width: 12, height: 12, borderRadius: 6, background: '#38e06a', boxShadow: '0 0 8px #38e06a'}} />
				</div>
				<div style={{position: 'absolute', left: pad * 2 + h * 0.26, right: pad, top: pad, bottom: pad, overflow: 'hidden', borderRadius: 6}}>
					<Contenido el={el} ep={ep} d={d} dur={dur} />
				</div>
			</div>
		);
	}
	return (
		<div style={caja}>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					overflow: 'hidden',
					borderRadius: redondo ? '50%' : marco === 'blanco' ? 6 : 0,
					border: redondo ? '8px solid #f4f5f7' : marco === 'blanco' ? '10px solid #f4f5f7' : undefined,
					boxShadow: marco === 'ninguno' ? undefined : redondo ? `${sombra}, 0 0 18px rgba(255,255,255,0.35)` : sombra,
				}}
			>
				<Contenido el={el} ep={ep} d={d} dur={dur} />
				{modo === 'persiana' && (
					// listones de la persiana de garaje: sombra arriba y brillo abajo de cada tablilla
					<AbsoluteFill style={{background: 'repeating-linear-gradient(180deg, rgba(0,0,0,0.28) 0px, rgba(0,0,0,0) 7px, rgba(255,255,255,0.16) 15px, rgba(0,0,0,0.05) 18px, rgba(0,0,0,0.28) 22px)', mixBlendMode: 'multiply'}} />
				)}
				{marco === 'mano' && (
					<svg width={w} height={h} style={{position: 'absolute', inset: 0, filter: 'drop-shadow(0 0 6px rgba(255,255,255,0.75))'}}>
						<path d={rectMano(w, h, `m${i}`)} fill="none" stroke="#fff" strokeWidth={14} />
					</svg>
				)}
			</div>
			{pieYDato}
		</div>
	);
};

/** Lo que ya estaba se aparta (desenfoque u oscuridad) a medida que entra lo de encima. */
const Atras: React.FC<{el: ElEncima; f: number}> = ({el, f}) => {
	const d = f - (el.enFrame ?? 0);
	if (!el.atras || d < 0) return null;
	const k = interpolate(d, [0, 14], [0, 1], {...CL, easing: frena});
	return (
		<AbsoluteFill
			style={{
				backdropFilter: el.atras === 'desenfoca' ? `blur(${k * 9}px) brightness(${1 - k * 0.25})` : `brightness(${1 - k * 0.45})`,
				WebkitBackdropFilter: el.atras === 'desenfoca' ? `blur(${k * 9}px) brightness(${1 - k * 0.25})` : `brightness(${1 - k * 0.45})`,
			}}
		/>
	);
};

export const Encima: React.FC<{lista: ElEncima[]; ep: Episodio; dur: number}> = ({lista, ep, dur}) => {
	const f = useCurrentFrame();
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			{lista.map((el, i) => (
				<React.Fragment key={i}>
					<Atras el={el} f={f} />
					<Uno el={el} ep={ep} f={f} dur={dur - (el.enFrame ?? 0)} i={i} />
				</React.Fragment>
			))}
		</AbsoluteFill>
	);
};
