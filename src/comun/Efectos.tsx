import React, {useId} from 'react';
import {AbsoluteFill, Freeze, interpolate, random, useCurrentFrame} from 'remotion';
import {CL} from './util';

/**
 * EFECTOS DE PLANO (cualquier bloque), del catálogo de la referencia (6_MISION20.md §3.7):
 *
 *  params.color      "rojo"   monocromo rojo (el «mundo oscuro» de Silk Road; Redoine: la imagen se tiñe)
 *                    "verde"  visión nocturna (vigilancia, 4chan)
 *                    "sepia"  época (crimen antiguo)       "bn"  blanco y negro de archivo
 *                    "frio"   verde azulado de hacker      "calido"  ámbar
 *                    "vhs"    cinta VHS/CRT: líneas, colores corridos y temblor
 *  params.colorEn    palabra en que el color entra (antes se ve natural): «la imagen se tiñe de rojo»
 *  params.aberracion px de colores corridos en los bordes (Habitación 1046)
 *  params.congelar   {en | t, dura: 4.5, cada: 6}: la imagen se traba (se repite cada 6 cuadros)
 *  params.parpadeo   {en | t, dura: 2, cada: 10}: parpadeo a pantalla completa (máx. 3 por segundo)
 */

type Colorear = {k: number; filtro: string; capas: React.ReactNode};

const colorear = (modo: string | undefined, k: number, f: number): Colorear => {
	if (!modo || k <= 0) return {k: 0, filtro: '', capas: null};
	switch (modo) {
		case 'rojo':
			return {
				k,
				filtro: `grayscale(${k}) contrast(${1 + 0.25 * k}) brightness(${1 + 0.1 * k})`,
				capas: (
					<>
						<AbsoluteFill style={{background: '#ff2020', mixBlendMode: 'multiply', opacity: k}} />
						<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(255,60,40,0.22), rgba(0,0,0,0.5))', mixBlendMode: 'screen', opacity: k * 0.6}} />
					</>
				),
			};
		case 'verde':
			return {
				k,
				filtro: `grayscale(${k}) brightness(${1 + 0.35 * k}) contrast(${1 + 0.2 * k})`,
				capas: (
					<>
						<AbsoluteFill style={{background: '#4dff63', mixBlendMode: 'multiply', opacity: k}} />
						<AbsoluteFill style={{backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 1px, rgba(0,0,0,0) 3px)', opacity: k * 0.7}} />
						<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.85) 100%)', opacity: k}} />
					</>
				),
			};
		case 'sepia':
			return {
				k,
				filtro: `sepia(${0.85 * k}) contrast(${1 + 0.12 * k}) brightness(${1 - 0.05 * k})`,
				capas: <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 40%, rgba(40,22,5,0.7) 100%)', opacity: k}} />,
			};
		case 'bn':
			return {k, filtro: `grayscale(${k}) contrast(${1 + 0.18 * k})`, capas: null};
		case 'frio':
			return {k, filtro: `saturate(${1 - 0.35 * k})`, capas: <AbsoluteFill style={{background: '#167a7a', mixBlendMode: 'soft-light', opacity: 0.75 * k}} />};
		case 'calido':
			return {k, filtro: `saturate(${1 + 0.1 * k})`, capas: <AbsoluteFill style={{background: '#ff9a3c', mixBlendMode: 'soft-light', opacity: 0.55 * k}} />};
		case 'vhs': {
			const banda = (f * 7) % 1300 - 100;
			return {
				k,
				filtro: `saturate(${1 + 0.35 * k}) contrast(${1 + 0.1 * k})`,
				capas: (
					<>
						<AbsoluteFill style={{backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.25) 0px, rgba(0,0,0,0.25) 2px, rgba(0,0,0,0) 4px)', opacity: k * 0.8}} />
						<div style={{position: 'absolute', left: 0, right: 0, top: banda, height: 26, background: 'rgba(255,255,255,0.10)', filter: 'blur(4px)', opacity: k}} />
						<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.65) 100%)', opacity: k}} />
					</>
				),
			};
		}
		default:
			return {k: 0, filtro: '', capas: null};
	}
};

/** Filtro SVG de aberración cromática: rojo a un lado, cian al otro (sin copiar la escena). */
/** ONDEA (Redoine 13 s: la bandera de Francia flameando): la imagen se ondula como una tela, con ondas
 *  que viajan de izquierda a derecha y bandas de luz y sombra. fuerza 1 = bandera; 0,4 = cortina suave. */
const Ondea: React.FC<{id: string; f: number; fuerza: number}> = ({id, f, fuerza}) => (
	<svg width={0} height={0} style={{position: 'absolute'}}>
		<filter id={id} x="-2%" y="-4%" width="104%" height="108%" colorInterpolationFilters="sRGB">
			<feTurbulence type="fractalNoise" baseFrequency="0.0032 0.0009" numOctaves={2} seed={11} result="n0" />
			<feOffset in="n0" dx={-f * 5} dy={0} result="n" />
			<feDisplacementMap in="SourceGraphic" in2="n" scale={46 * fuerza} xChannelSelector="R" yChannelSelector="G" result="d" />
			<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.6 0 0 0 -0.35" result="luz" />
			<feComponentTransfer in="n" result="sombra">
				<feFuncR type="linear" slope={0.9 * fuerza} intercept={1 - 0.45 * fuerza} />
				<feFuncG type="linear" slope={0.9 * fuerza} intercept={1 - 0.45 * fuerza} />
				<feFuncB type="linear" slope={0.9 * fuerza} intercept={1 - 0.45 * fuerza} />
			</feComponentTransfer>
			<feBlend in="d" in2="sombra" mode="multiply" result="s" />
			<feComposite in="s" in2="d" operator="in" />
		</filter>
	</svg>
);

const Aberracion: React.FC<{id: string; px: number}> = ({id, px}) => (
	<svg width={0} height={0} style={{position: 'absolute'}}>
		<filter id={id} x="-2%" y="0" width="104%" height="100%" colorInterpolationFilters="sRGB">
			<feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
			<feOffset in="r" dx={px} result="r2" />
			<feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="gb" />
			<feOffset in="gb" dx={-px} result="gb2" />
			<feComposite in="r2" in2="gb2" operator="arithmetic" k1={0} k2={1} k3={1} k4={0} />
		</filter>
	</svg>
);

type Ev = {enFrame?: number; dura?: number; cada?: number};

/** Envuelve un plano con su color, aberración, congelado y parpadeo. */
export const EfectosPlano: React.FC<{params: Record<string, unknown>; children: React.ReactNode}> = ({params, children}) => {
	const f = useCurrentFrame();
	const id = useId().replace(/[^a-zA-Z0-9]/g, '');
	const modo = params.color as string | undefined;
	const desde = (params.colorEnFrame as number | undefined) ?? null;
	const k = desde === null ? 1 : interpolate(f, [desde, desde + 12], [0, 1], CL);
	const c = colorear(modo, k, f);
	const ab = ((params.aberracion as number | undefined) ?? 0) + (modo === 'vhs' ? 3 : 0);
	const cong = params.congelar as Ev | undefined;
	const parp = params.parpadeo as Ev | undefined;
	const ondea = params.ondea === true ? 1 : typeof params.ondea === 'number' ? (params.ondea as number) : 0;
	const idOnda = `${id}o`;
	let contenido = <>{children}</>;
	if (cong) {
		// siempre el mismo árbol (Freeze con active): así la escena no se vuelve a montar al trabarse
		const a = cong.enFrame ?? 0;
		const b = a + Math.round((cong.dura ?? 4.5) * 30);
		const cada = cong.cada ?? 6;
		const dentro = f >= a && f < b;
		contenido = (
			<Freeze frame={dentro ? a + Math.floor((f - a) / cada) * cada : f} active={dentro}>
				{children}
			</Freeze>
		);
	}
	const filtro = [ondea > 0 ? `url(#${idOnda})` : '', c.filtro, ab > 0 ? `url(#${id})` : ''].filter(Boolean).join(' ');
	let brillo = 0;
	if (parp) {
		const a = parp.enFrame ?? 0;
		const b = a + Math.round((parp.dura ?? 2) * 30);
		const cada = Math.max(10, parp.cada ?? 10); // nunca más de 3 por segundo
		if (f >= a && f < b) brillo = (f - a) % cada < 2 ? 0.55 + random(`p${f}`) * 0.3 : 0;
	}
	// "cine": true = franjas negras de cine (2,39:1) sobre el material de época (Pirámides 4 s)
	const cine = params.cine === true;
	const franja = cine ? 138 : 0;
	if (!modo && !ab && !cong && !parp && !cine && !ondea) return <>{children}</>;
	return (
		<AbsoluteFill>
			{ab > 0 && <Aberracion id={id} px={ab} />}
			{ondea > 0 && <Ondea id={idOnda} f={f} fuerza={ondea} />}
			<AbsoluteFill style={{filter: filtro || undefined}}>{contenido}</AbsoluteFill>
			{c.capas}
			{brillo > 0 && <AbsoluteFill style={{background: '#fff', opacity: brillo, mixBlendMode: 'screen'}} />}
			{cine && (
				<>
					<div style={{position: 'absolute', left: 0, right: 0, top: 0, height: franja, background: '#000'}} />
					<div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: franja, background: '#000'}} />
				</>
			)}
		</AbsoluteFill>
	);
};

/** Paleta común de TODO el episodio (storyboard "paleta"): un tinte suave y una viñeta, para que
 *  material de fuentes distintas parezca uno solo. */
export const Paleta: React.FC<{paleta?: {tinte?: string; fuerza?: number; vineta?: number}}> = ({paleta}) => {
	if (!paleta) return null;
	return (
		<>
			{paleta.tinte && <AbsoluteFill style={{background: paleta.tinte, mixBlendMode: 'soft-light', opacity: paleta.fuerza ?? 0.35, pointerEvents: 'none'}} />}
			{(paleta.vineta ?? 0) > 0 && (
				<AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 50%, rgba(0,0,0,${paleta.vineta}) 100%)`, pointerEvents: 'none'}} />
			)}
		</>
	);
};
