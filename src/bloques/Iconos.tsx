import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, useCurrentFrame} from 'remotion';
import {Polvo, Vineta} from '../comun/Escena';
import {GRIS} from '../comun/Estudio';
import {Icono} from '../comun/Iconos';
import {elipseMano} from '../comun/Marcas';
import {CL} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

/**
 * ICONOS: motion graphics 2D de íconos de línea blancos sobre negro, con brillo (Mustafa, Satoshi,
 * BonziBuddy, Silk Road). Cada pieza aparece cuando la voz dice su palabra ("en").
 *
 * params.modo:
 *  "diagrama"   nodos [{icono, x, y, tam?, texto?, en?, rojo?}] y enlaces [{de, a, en?, flecha?, rojo?}]
 *               (x, y desde el centro). Lo más libre: hacker → flechas a sus objetivos, etc.
 *  "transforma" pasos [{icono, n?, texto?, en?}]: cada paso se convierte en el siguiente (un sobre que se
 *               abre en 9 páginas…). n = cuántas copias.
 *  "fila"       icono + n (o iconos: [...]) en fila; rojo: {indice, en} → ese se pone rojo y lo rodea un
 *               círculo hecho a mano.
 *  "multiplica" icono + n: uno solo que se multiplica en una grilla, cada vez más rápido.
 *  "red"        una silueta en el centro con líneas a n usuarios y contador {de, a, en, sufijo?} abajo.
 *  "circulos"   iconos [{icono, texto?, en?}] cada uno dentro de un círculo rojo.
 *  "choque"     a {icono, texto?}, b {icono, texto?} y en: se acercan y chocan (⚔).
 * params.color: "rojo" = todo monocromo rojo (el «mundo oscuro»).
 * params.texto: frase que acompaña abajo (opcional, también puede ir como clave).
 */

type Nodo = {icono: string; x?: number; y?: number; tam?: number; texto?: string; enFrame?: number; rojo?: boolean | {enFrame?: number}};
const ROJO = GRIS.rojo;
const frena = Easing.bezier(0.16, 1, 0.3, 1);

const Pieza: React.FC<{n: Nodo; f: number; color: string; flota?: number}> = ({n, f, color, flota = 0}) => {
	const d = f - (n.enFrame ?? 0);
	if (d < 0) return null;
	const k = interpolate(d, [0, 14], [0, 1], {...CL, easing: frena});
	const rojoEn = typeof n.rojo === 'object' ? n.rojo.enFrame ?? 0 : n.rojo ? 0 : null;
	const kr = rojoEn === null ? 0 : interpolate(f, [rojoEn, rojoEn + 8], [0, 1], CL);
	const tam = n.tam ?? 150;
	const col = kr > 0.5 ? ROJO : color;
	return (
		<div
			style={{
				position: 'absolute',
				left: 960 + (n.x ?? 0),
				top: 540 + (n.y ?? 0) + Math.sin(f / 40 + flota) * 5,
				transform: `translate(-50%, -50%) scale(${(0.55 + 0.45 * k) * (1 + kr * 0.08 * Math.max(0, 1 - (f - (rojoEn ?? 0)) / 20))})`,
				opacity: k,
				filter: k < 0.99 ? `blur(${(1 - k) * 8}px)` : undefined,
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				gap: 14,
			}}
		>
			<Icono nombre={n.icono} tam={tam} color={col} />
			{n.texto && (
				<div style={{fontFamily: F.texto, fontWeight: 800, fontSize: Math.max(22, tam * 0.2), letterSpacing: 3, color: col, textTransform: 'uppercase', whiteSpace: 'nowrap', textShadow: `0 0 12px ${col}88`}}>
					{n.texto}
				</div>
			)}
		</div>
	);
};

/** Línea (con flecha opcional) que se dibuja entre dos puntos, sin tapar los íconos. */
const Enlace: React.FC<{a: [number, number]; b: [number, number]; k: number; color: string; flecha?: boolean; margen?: number}> = ({a, b, k, color, flecha, margen = 105}) => {
	const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
	if (L < margen * 2 || k <= 0) return null;
	const ux = (b[0] - a[0]) / L;
	const uy = (b[1] - a[1]) / L;
	const x0 = a[0] + ux * margen;
	const y0 = a[1] + uy * margen;
	const x1 = x0 + ux * (L - margen * 2) * k;
	const y1 = y0 + uy * (L - margen * 2) * k;
	const ang = Math.atan2(uy, ux);
	return (
		<g style={{filter: `drop-shadow(0 0 6px ${color})`}}>
			<line x1={960 + x0} y1={540 + y0} x2={960 + x1} y2={540 + y1} stroke={color} strokeWidth={4} strokeLinecap="round" />
			{flecha && k > 0.95 && (
				<path
					d={`M${960 + x1 + Math.cos(ang + 2.55) * 24} ${540 + y1 + Math.sin(ang + 2.55) * 24} L${960 + x1} ${540 + y1} L${960 + x1 + Math.cos(ang - 2.55) * 24} ${540 + y1 + Math.sin(ang - 2.55) * 24}`}
					fill="none"
					stroke={color}
					strokeWidth={4}
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
			)}
		</g>
	);
};

const rejilla = (n: number, ancho = 1500, alto = 760) => {
	const cols = Math.ceil(Math.sqrt((n * ancho) / alto));
	const filas = Math.ceil(n / cols);
	const paso = Math.min(ancho / cols, alto / filas);
	return Array.from({length: n}, (_, i) => {
		const c = i % cols;
		const r = Math.floor(i / cols);
		const enFila = r === filas - 1 ? n - r * cols : cols;
		return {x: (c - (enFila - 1) / 2) * paso, y: (r - (filas - 1) / 2) * paso, tam: Math.min(150, paso * 0.62)};
	});
};

export const Iconos: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const prm = p.params;
	const modo: string = prm.modo ?? 'diagrama';
	const color = prm.color === 'rojo' ? ROJO : '#ffffff';
	let piezas: React.ReactNode = null;

	if (modo === 'diagrama') {
		const nodos: Nodo[] = prm.nodos ?? [];
		const enlaces: {de: number; a: number; enFrame?: number; flecha?: boolean; rojo?: boolean}[] = prm.enlaces ?? [];
		piezas = (
			<>
				<svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
					{enlaces.map((e, i) => {
						const A = nodos[e.de];
						const B = nodos[e.a];
						if (!A || !B) return null;
						const desde = Math.max(e.enFrame ?? 0, A.enFrame ?? 0, B.enFrame ?? 0);
						const k = interpolate(f, [desde, desde + 14], [0, 1], {...CL, easing: Easing.inOut(Easing.quad)});
						return <Enlace key={i} a={[A.x ?? 0, A.y ?? 0]} b={[B.x ?? 0, B.y ?? 0]} k={k} color={e.rojo ? ROJO : color} flecha={e.flecha} />;
					})}
				</svg>
				{nodos.map((n, i) => (
					<Pieza key={i} n={n} f={f} color={color} flota={i} />
				))}
			</>
		);
	} else if (modo === 'transforma') {
		const pasos: {icono: string; n?: number; texto?: string; enFrame?: number}[] = prm.pasos ?? [];
		piezas = pasos.map((ps, j) => {
			const a = ps.enFrame ?? (j === 0 ? 0 : (pasos[j - 1].enFrame ?? 0) + 30);
			const sig = pasos[j + 1]?.enFrame ?? (j + 1 < pasos.length ? a + 30 : 1e9);
			if (f < a || f > sig + 12) return null;
			const sale = interpolate(f, [sig, sig + 10], [1, 0], {...CL, easing: Easing.in(Easing.quad)});
			const n = ps.n ?? 1;
			const pos = n === 1 ? [{x: 0, y: -30, tam: 260}] : rejilla(n, 1200, 600);
			return (
				<AbsoluteFill key={j} style={{opacity: sale, transform: `scale(${1 + (1 - sale) * 0.25})`, filter: sale < 0.99 ? `blur(${(1 - sale) * 10}px)` : undefined}}>
					{pos.map((q, i) => (
						<Pieza key={i} n={{icono: ps.icono, x: q.x, y: q.y, tam: q.tam, enFrame: a + i * 2}} f={f} color={color} flota={i} />
					))}
					{ps.texto && (
						<div style={{position: 'absolute', left: 0, right: 0, top: 880, textAlign: 'center', fontFamily: F.impacto, fontSize: 64, letterSpacing: 3, color, textShadow: `0 0 16px ${color}88`, opacity: interpolate(f, [a + 6, a + 16], [0, 1], CL)}}>
							{ps.texto}
						</div>
					)}
				</AbsoluteFill>
			);
		});
	} else if (modo === 'fila' || modo === 'circulos') {
		const lista: Nodo[] =
			modo === 'circulos'
				? prm.iconos ?? []
				: prm.iconos?.map((ic: string | Nodo) => (typeof ic === 'string' ? {icono: ic} : ic)) ??
					Array.from({length: prm.n ?? 5}, () => ({icono: prm.icono ?? 'usuario'}));
		const n = lista.length;
		const paso = Math.min(modo === 'circulos' ? 420 : 300, 1600 / Math.max(1, n));
		const rojo: {indice?: number; enFrame?: number} | undefined = prm.rojo;
		piezas = (
			<>
				{lista.map((it, i) => {
					const x = (i - (n - 1) / 2) * paso;
					const en = it.enFrame ?? (prm.enFrame ?? 0) + i * 4;
					const esRojo = rojo && rojo.indice === i;
					const apagado = rojo && !esRojo ? interpolate(f, [rojo.enFrame ?? 0, (rojo.enFrame ?? 0) + 12], [1, 0.35], CL) : 1;
					return (
						<div key={i} style={{opacity: apagado}}>
							{modo === 'circulos' && (
								<svg width={1920} height={1080} style={{position: 'absolute', inset: 0, filter: `drop-shadow(0 0 8px ${ROJO})`}}>
									<circle
										cx={960 + x}
										cy={540}
										r={Math.min(170, paso * 0.42)}
										fill="none"
										stroke={ROJO}
										strokeWidth={6}
										strokeDasharray={1100}
										strokeDashoffset={1100 * (1 - interpolate(f, [en, en + 16], [0, 1], {...CL, easing: Easing.inOut(Easing.quad)}))}
									/>
								</svg>
							)}
							<Pieza n={{...it, x, y: 0, tam: it.tam ?? Math.min(170, paso * 0.6), enFrame: en, rojo: esRojo ? {enFrame: rojo?.enFrame} : undefined}} f={f} color={color} flota={i} />
						</div>
					);
				})}
				{rojo && rojo.indice !== undefined && (
					<svg width={1920} height={1080} style={{position: 'absolute', inset: 0, filter: `drop-shadow(0 0 8px ${ROJO})`}}>
						<path
							d={elipseMano(960 + (rojo.indice - (n - 1) / 2) * paso, 540, paso * 0.48, 150, 'fila')}
							fill="none"
							stroke={ROJO}
							strokeWidth={7}
							strokeLinecap="round"
							strokeDasharray={2600}
							strokeDashoffset={2600 * (1 - interpolate(f, [(rojo.enFrame ?? 0) + 6, (rojo.enFrame ?? 0) + 24], [0, 1], {...CL, easing: Easing.inOut(Easing.quad)}))}
						/>
					</svg>
				)}
			</>
		);
	} else if (modo === 'multiplica') {
		const n = prm.n ?? 24;
		const a = prm.enFrame ?? 10;
		const pos = rejilla(n);
		piezas = pos.map((q, i) => {
			// el primero está desde el principio en el centro; los demás salen cada vez más rápido
			const en = i === 0 ? 0 : a + Math.round(40 * (1 - Math.pow(0.93, i)) * 1.4);
			const kx = i === 0 ? interpolate(f, [a - 4, a + 10], [0, 1], {...CL, easing: frena}) : 1;
			return <Pieza key={i} n={{icono: prm.icono ?? 'usuario', x: q.x * kx, y: q.y * kx, tam: i === 0 ? q.tam + (1 - kx) * 120 : q.tam, enFrame: en}} f={f} color={color} flota={i} />;
		});
	} else if (modo === 'red') {
		const n = prm.n ?? 18;
		const a = prm.enFrame ?? 0;
		const col = prm.color === 'blanco' ? '#fff' : ROJO;
		const nodos = Array.from({length: n}, (_, i) => {
			const anillo = i % 2;
			const ang = (i / n) * Math.PI * 2 + random(`r${i}`) * 0.25;
			const r = 300 + anillo * 150;
			return {x: Math.cos(ang) * r * 1.5, y: Math.sin(ang) * r * 0.66 - 50, en: a + 8 + i * 2};
		});
		const cont: {de?: number; a?: number; enFrame?: number; sufijo?: string} | undefined = prm.contador;
		const tc = cont ? interpolate(f, [cont.enFrame ?? a, (cont.enFrame ?? a) + 75], [0, 1], {...CL, easing: Easing.out(Easing.cubic)}) : 0;
		piezas = (
			<>
				<svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
					{nodos.map((q, i) => (
						<Enlace key={i} a={[0, -50]} b={[q.x, q.y]} k={interpolate(f, [q.en, q.en + 12], [0, 1], CL)} color={col} margen={70} />
					))}
				</svg>
				{nodos.map((q, i) => (
					<Pieza key={i} n={{icono: 'usuario', x: q.x, y: q.y, tam: 70, enFrame: q.en}} f={f} color={col} flota={i} />
				))}
				<Pieza n={{icono: prm.icono ?? 'hacker', x: 0, y: -50, tam: 190, enFrame: 0}} f={f} color="#ffffff" />
				{cont && (
					<div style={{position: 'absolute', left: 0, right: 0, top: 875, textAlign: 'center', fontFamily: F.impacto, fontSize: 96, letterSpacing: 4, color: col === ROJO ? '#ff4a4a' : col, textShadow: `0 0 18px ${col}, 0 0 4px rgba(0,0,0,0.9)`, opacity: f >= (cont.enFrame ?? a) ? 1 : 0}}>
						{String(Math.round((cont.de ?? 0) + ((cont.a ?? 1000) - (cont.de ?? 0)) * tc)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
						{cont.sufijo ?? ''}
					</div>
				)}
			</>
		);
	} else if (modo === 'choque') {
		const a: Nodo = prm.a ?? {icono: 'hacker'};
		const b: Nodo = prm.b ?? {icono: 'escudo'};
		const en = prm.enFrame ?? 20;
		const k = interpolate(f, [0, en], [0, 1], {...CL, easing: Easing.in(Easing.cubic)});
		const rebote = f > en ? Math.exp(-(f - en) / 6) * Math.sin((f - en) * 1.8) * 30 : 0;
		const dx = 620 - k * 400 + rebote;
		piezas = (
			<div style={{transform: f > en && f < en + 8 ? `translate(${(random(`s${f}`) - 0.5) * 24}px, ${(random(`t${f}`) - 0.5) * 16}px)` : undefined, position: 'absolute', inset: 0}}>
				<Pieza n={{...a, x: -dx, y: 0, tam: 210, enFrame: 0}} f={f} color={color} />
				<Pieza n={{...b, x: dx, y: 0, tam: 210, enFrame: 0}} f={f} color={color} />
				{f >= en && <Pieza n={{icono: 'espadas', x: 0, y: -10, tam: 150, enFrame: en, rojo: true}} f={f} color={ROJO} />}
			</div>
		);
	}

	return (
		<AbsoluteFill style={{background: prm.fondo === 'estudio' ? undefined : 'radial-gradient(ellipse at 50% 45%, #121316 0%, #050506 75%)'}}>
			{piezas}
			{prm.texto && (
				<div style={{position: 'absolute', left: 0, right: 0, bottom: 90, textAlign: 'center', fontFamily: F.texto, fontWeight: 800, fontSize: 52, color: '#fff', textShadow: '0 0 14px rgba(255,255,255,0.4)'}}>{prm.texto}</div>
			)}
			<Polvo ancho={1920} alto={1080} n={18} />
			<Vineta fuerza={0.6} />
		</AbsoluteFill>
	);
};
