import React, {useEffect, useLayoutEffect, useMemo, useState} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {AbsoluteFill, cancelRender, continueRender, delayRender, Easing, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Polvo, Vineta} from '../comun/Escena';
import {Icono} from '../comun/Iconos';
import {Marcas, type Marca, type Proyecta} from '../comun/Marcas';
import {rec, useTextura} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps, PlanoData, Recurso} from '../tipos';

/**
 * ESCENA 2.5D EN CAPAS (la técnica del canal de referencia): un FONDO sin personas y, encima,
 * personas y objetos RECORTADOS, cada uno a su distancia de la cámara. Todo vive en una sola
 * escena 3D con una cámara de verdad, así que lo cercano se mueve más que lo lejano (paralaje).
 *
 * - Camera mapping: si el fondo tiene mapa de profundidad ("profundidad": true en el recurso),
 *   la foto se proyecta sobre una malla en relieve y la cámara puede entrar y girar dentro de ella.
 * - Push-in / pull-out, paneos, subidas y órbita: camara.mov.
 * - Speed ramp: camara.rampa cambia la velocidad del movimiento (golpe rápido y luego lento, etc.).
 * - Camera shake / wiggle: camara.temblor (cámara en mano, siempre un poco) y camara.sacudones
 *   (un golpe que se apaga, en la palabra que se diga).
 * - Rack focus: cada capa se desenfoca según lo lejos que esté del foco; camara.foco cambia el
 *   foco de una capa a otra en la palabra dicha.
 * - Puppet pin: las personas respiran, se balancean y mueven la cabeza un poco (capa.pin), como
 *   los alfileres de After Effects: la deformación crece desde los pies hacia arriba.
 * - Paper cut-out: capa.papel = true la convierte en un recorte de papel con borde rasgado y sombra.
 * - Motion graphics y composición: polvo en el aire, viñeta, luz de pantalla que parpadea.
 *
 * params:
 *   fondo: clave del recurso (foto o plano de Flow SIN personas)
 *   capas: [{img, x?, y?, alto?, z?, en?, pin?, fuerza?, espejo?, papel?, giro?, sombra?, brillo?, foco?}]
 *     x, y, alto en px de pantalla (1920x1080, desde el centro) tal como se ven en el primer cuadro;
 *     z = cercanía a la cámara (0 = pegado al fondo, 6 = casi en la cara). pin: "persona" | "respira"
 *     | "balanceo" | "cabeza" (o una lista). foco: true = la capa nítida al empezar.
 *   camara: {mov?: "pushin" | "pullout" | "paneo-izq" | "paneo-der" | "sube" | "baja" | "orbita" | "fijo",
 *            fuerza?, rampa?: "suave" | "lineal" | "rapida-lenta" | "lenta-rapida" | "golpe",
 *            temblor? (0-1, por defecto 0.3), apertura? (cuánto desenfoca, 1 por defecto),
 *            foco?: [{en, capa: número | "fondo"}], sacudones?: [{en}]}
 *   luz?: {x, y, color?, radio?, parpadeo?}   brillo de una pantalla o lámpara encima
 *   polvo?: false   brillo?: 1 (oscurece o aclara toda la escena)
 *
 * Capas que no son fotos (viven en la escena 3D: tienen paralaje y se desenfocan con el rack focus):
 *   {texto, x?, y?, z?, tam?, color?: "blanco"|"rojo", fuente?: "impacto"|"texto"|"cursiva"|"mano", en?}
 *     texto 3D dentro de la escena: el nombre gigante DETRÁS del personaje (z menor que la persona) o
 *     «tres hombres encapuchados» DELANTE, desenfocado (z mayor).
 *   {icono, x?, y?, alto?, z?, color?, en?}  un ícono de línea metido en la escena (la carpeta amarilla
 *     en las manos del hacker). Nombres en src/comun/Iconos.tsx.
 * Siluetas: capa.silueta = "blanca" | "roja" | "negra" convierte a la persona en una silueta (la blanca
 *   y la roja brillan), para recrear sin caras dentro de fotos reales (Ricky McCormick, Zodiaco).
 * Marcas: params.marcas (ver src/comun/Marcas.tsx) con "z" = la capa sobre la que van; siguen a la cámara.
 *
 * Pedido del 10-dic-2026:
 *   capa.pixelar: true (las caras marcadas del recurso) o [[x, y, w, h], …] (0-1 sobre la foto): mosaico
 *     de píxeles grandes en la cara; va pegado a la textura, así que sigue a la cara con el puppet pin y
 *     la cámara.
 *   capa.sombra: "proyectada" = sombra proyectada sobre la pared del fondo: está a otra distancia, así
 *     que cambia de lugar con el movimiento de la cámara (paralaje de verdad). params.luzSombra =
 *     {x?: 0.45, y?: -0.2, mueve?: false}: hacia dónde cae (por unidad de distancia); "mueve" hace que
 *     la luz se balancee (lámpara colgada) y las sombras se muevan solas.
 *   capa.reflejo: true | {en, cada?: 4}: un brillo de luz cruza en diagonal SOLO esa capa (el vidrio del
 *     cuadro, la foto, la lupa, el metal), respetando su silueta.
 */

const FOV = 38;
const K = 2 * Math.tan(((FOV / 2) * Math.PI) / 180); // alto visible = K · distancia
type V3 = [number, number, number];
const NEUTRO: V3 = [0, 0, 9.2];
// Análisis 2 (10-dic-2026): en la referencia la cámara casi no se mueve (zoom mediano 0,7 % por plano,
// 7 % en el 10 % más movido). Lo que da vida son los elementos que entran y la deriva lenta, no un
// zoom grande: antes pushin iba de 9,6 a 7,1 (26 %) y se veía barato.
const MOVS: Record<string, [V3, V3]> = {
	pushin: [[0, 0, 9.4], [0, 0.03, 8.85]],
	pullout: [[0, 0.03, 8.85], [0, 0, 9.4]],
	'paneo-izq': [[0.38, 0, 9.0], [-0.38, 0, 9.0]],
	'paneo-der': [[-0.38, 0, 9.0], [0.38, 0, 9.0]],
	sube: [[0, -0.26, 9.0], [0, 0.26, 9.0]],
	baja: [[0, 0.26, 9.0], [0, -0.26, 9.0]],
	orbita: [[-0.55, 0.08, 9.15], [0.55, -0.03, 8.95]],
	fijo: [[-0.08, 0, 9.22], [0.08, 0, 9.12]],
};
const RAMPAS: Record<string, (t: number) => number> = {
	suave: Easing.bezier(0.45, 0, 0.55, 1),
	lineal: (t) => t,
	'rapida-lenta': Easing.bezier(0.05, 0.75, 0.25, 1),
	'lenta-rapida': Easing.bezier(0.75, 0, 0.95, 0.25),
	golpe: Easing.bezier(0, 0.92, 0.08, 1),
};

type Capa = {
	img: string;
	x?: number;
	y?: number;
	alto?: number;
	z?: number;
	enFrame?: number;
	pin?: string | string[];
	fuerza?: number;
	espejo?: boolean;
	papel?: boolean;
	giro?: number;
	sombra?: boolean | 'proyectada';
	brillo?: number;
	foco?: boolean;
	texto?: string;
	tam?: number;
	color?: string;
	fuente?: string;
	icono?: string;
	silueta?: string;
	/** EP005: la capa se va en la palabra dicha. "cae" = se desploma girando hacia abajo y se apaga
	 *  (la silueta que salta del avión); "borra" = parpadea, se desenfoca y desaparece (el que se esfuma). */
	sale?: {modo?: 'cae' | 'borra'; enFrame?: number};
	pixelar?: boolean | number[][];
	reflejo?: boolean | {enFrame?: number; cada?: number};
};
type Camara = {
	mov?: string;
	fuerza?: number;
	rampa?: string;
	temblor?: number;
	apertura?: number;
	foco?: {enFrame?: number; capa: number | 'fondo'}[];
	sacudones?: {enFrame?: number}[];
};

const mezcla = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const escalar = (p: V3, k: number): V3 => [NEUTRO[0] + (p[0] - NEUTRO[0]) * k, NEUTRO[1] + (p[1] - NEUTRO[1]) * k, NEUTRO[2] + (p[2] - NEUTRO[2]) * k];

// ---------- shaders: deformación de títere (vértices) y desenfoque por distancia al foco (mipmaps) ----------
const VERT = /* glsl */ `
uniform float uT, uResp, uBal, uCab, uW, uH, uDisp;
uniform sampler2D uProf;
uniform bool uConProf;
varying vec2 vUv;
void main() {
	vUv = uv;
	vec3 p = position;
	float h = uv.y;
	// respiración: el pecho sube y se ensancha apenas
	float r = sin(uT * 1.7);
	p.y += r * uResp * 0.006 * uH * smoothstep(0.15, 0.7, h);
	p.x *= 1.0 + r * uResp * 0.007 * smoothstep(0.3, 0.6, h) * (1.0 - smoothstep(0.62, 0.9, h));
	// balanceo con el alfiler en los pies: se mueve más arriba que abajo
	p.x += sin(uT * 0.9) * uBal * 0.012 * uH * h * h;
	// cabeza: el 20 % de arriba se ladea un poco
	float k = smoothstep(0.76, 0.95, h);
	p.x += sin(uT * 0.65 + 1.3) * uCab * 0.012 * uH * k;
	p.y += cos(uT * 0.65) * uCab * 0.004 * uH * k;
	// camera mapping: la foto del fondo se levanta según su mapa de profundidad
	if (uConProf) p.z += (texture2D(uProf, uv).r - 0.5) * uDisp;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const FRAG = /* glsl */ `
uniform sampler2D uMapa;
uniform float uBias, uBrillo, uOpac, uSilK, uRefl, uReflK;
uniform vec3 uTinte, uSil;
varying vec2 vUv;
void main() {
	vec4 c = texture2D(uMapa, vUv, uBias);
	if (c.a * uOpac < 0.004) discard;
	vec3 rgb = mix(c.rgb * uBrillo, uSil, uSilK);
	// reflejo: banda de luz diagonal que cruza solo esta capa
	float b = vUv.x * 0.8 - vUv.y * 0.6;
	rgb += vec3(1.0, 0.97, 0.9) * uReflK * (smoothstep(0.11, 0.0, abs(b - uRefl)) * 0.55 + smoothstep(0.025, 0.0, abs(b - uRefl - 0.06)) * 0.35);
	gl_FragColor = vec4(rgb * uTinte, c.a * uOpac);
}`;

const material = (mapa: THREE.Texture, prof: THREE.Texture | null, w: number, h: number) =>
	new THREE.ShaderMaterial({
		vertexShader: VERT,
		fragmentShader: FRAG,
		transparent: true,
		depthWrite: false,
		uniforms: {
			uMapa: {value: mapa},
			uProf: {value: prof},
			uConProf: {value: !!prof},
			uDisp: {value: h * 0.16},
			uBias: {value: 0},
			uBrillo: {value: 1},
			uOpac: {value: 1},
			uTinte: {value: new THREE.Color(1, 1, 1)},
			uSil: {value: new THREE.Color(1, 1, 1)},
			uSilK: {value: 0},
			uRefl: {value: -1},
			uReflK: {value: 0},
			uT: {value: 0},
			uResp: {value: 0},
			uBal: {value: 0},
			uCab: {value: 0},
			uW: {value: w},
			uH: {value: h},
		},
	});

/** Prepara la imagen de una capa: tapa caras marcadas y, si es papel, le pone borde rasgado. */
const lienzoCapa = (img: HTMLImageElement, r: Recurso, papel: boolean, semilla: string, pixelar?: boolean | number[][]) => {
	const lado = Math.max(img.width, img.height);
	const esc = Math.min(1, 2048 / lado);
	const iw = Math.round(img.width * esc);
	const ih = Math.round(img.height * esc);
	const m = papel ? Math.round(Math.max(iw, ih) * 0.045) : 0;
	const c = document.createElement('canvas');
	c.width = iw + m * 2;
	c.height = ih + m * 2;
	const g = c.getContext('2d')!;
	if (papel) {
		// borde rasgado: el contorno avanza a saltos cortos y se mete hacia adentro al azar
		const pts: [number, number][] = [];
		const paso = Math.max(6, Math.round(m * 0.35));
		const tira = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number, lado: string) => {
			const largo = Math.hypot(x1 - x0, y1 - y0);
			for (let s = 0; s < largo; s += paso) {
				const t = s / largo;
				const d = random(`${semilla}${lado}${s}`) * m * 0.7;
				pts.push([x0 + (x1 - x0) * t + nx * d, y0 + (y1 - y0) * t + ny * d]);
			}
		};
		const W = c.width;
		const H = c.height;
		tira(0, 0, W, 0, 0, 1, 'a');
		tira(W, 0, W, H, -1, 0, 'b');
		tira(W, H, 0, H, 0, -1, 'c');
		tira(0, H, 0, 0, 1, 0, 'd');
		g.beginPath();
		pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
		g.closePath();
		g.fillStyle = '#e6dec9';
		g.fill();
		g.save();
		g.clip();
		g.filter = 'sepia(0.25) contrast(1.05)';
		g.drawImage(img, m, m, iw, ih);
		g.filter = 'none';
		// papel envejecido: bordes un poco más oscuros
		const vin = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
		vin.addColorStop(0, 'rgba(60,40,10,0)');
		vin.addColorStop(1, 'rgba(60,40,10,0.28)');
		g.fillStyle = vin;
		g.fillRect(0, 0, W, H);
		g.restore();
	} else {
		g.drawImage(img, 0, 0, iw, ih);
	}
	// mosaico de píxeles (pedido del 10-dic-2026): la zona se achica y se vuelve a agrandar sin suavizado
	const zonas = pixelar === true ? r.caras ?? [] : Array.isArray(pixelar) ? pixelar : [];
	for (const k of zonas) {
		const rx = Math.round(m + k[0] * iw);
		const ry = Math.round(m + k[1] * ih);
		const rw = Math.max(1, Math.round(k[2] * iw));
		const rh = Math.max(1, Math.round(k[3] * ih));
		const bloque = Math.max(8, rw / 9);
		const tmp = document.createElement('canvas');
		tmp.width = Math.max(1, Math.round(rw / bloque));
		tmp.height = Math.max(1, Math.round(rh / bloque));
		tmp.getContext('2d')!.drawImage(c, rx, ry, rw, rh, 0, 0, tmp.width, tmp.height);
		g.imageSmoothingEnabled = false;
		g.drawImage(tmp, 0, 0, tmp.width, tmp.height, rx, ry, rw, rh);
		g.imageSmoothingEnabled = true;
	}
	// personas reales: franja negra sobre los ojos (caras marcadas por recursos.py), salvo que se pixelen
	g.fillStyle = '#000';
	if (pixelar !== true) {
		for (const k of r.caras ?? []) {
			g.fillRect(m + k[0] * iw, m + (k[1] + k[3] * 0.28) * ih, k[2] * iw, k[3] * 0.3 * ih);
		}
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.NoColorSpace;
	t.generateMipmaps = true;
	t.minFilter = THREE.LinearMipmapLinearFilter;
	t.anisotropy = 4;
	return {t, w: c.width, h: c.height, hFoto: ih};
};

type Estado = {f: number; fps: number; inicio: V3; zFoco: number; apertura: number; brillo: number; luzS: [number, number]; cam: V3};

const desenfoque = (z: number, e: Estado) => Math.min(4.5, Math.abs(z - e.zFoco) * 0.85 * e.apertura);

const Placa: React.FC<{r: Recurso; e: Estado; ancho: number; alto: number}> = ({r, e, ancho, alto}) => {
	const mapa = useTextura(staticFile(r.src!), false);
	const prof = useTextura(r.prof ? staticFile(r.prof) : null, false);
	const asp = r.w / r.h;
	const h = Math.max(alto, ancho / asp);
	const w = h * asp;
	const geo = useMemo(() => new THREE.PlaneGeometry(w, h, prof ? 256 : 1, prof ? 144 : 1), [w, h, prof]);
	const mat = useMemo(() => (mapa ? material(mapa, prof, w, h) : null), [mapa, prof, w, h]);
	if (!mat) return null;
	mat.uniforms.uBias.value = desenfoque(0, e);
	mat.uniforms.uBrillo.value = e.brillo;
	return <mesh geometry={geo} material={mat} renderOrder={0} />;
};

type Prep = {t: THREE.Texture; w: number; h: number; hFoto: number};

/** Lienzo hecho en el navegador (texto o ícono) convertido en textura, dentro del ThreeCanvas: frena el
 *  render hasta que está listo y fuerza un dibujo (igual que useTextura). */
const useLienzo = (crear: (() => Promise<HTMLCanvasElement>) | null, clave: string) => {
	const {advance} = useThree();
	const [prep, setPrep] = useState<Prep | null>(null);
	const [handle] = useState(() => (crear ? delayRender(`lienzo ${clave}`) : null));
	useEffect(() => {
		if (!crear || handle === null) return;
		crear()
			.then((c) => {
				const t = new THREE.CanvasTexture(c);
				t.colorSpace = THREE.NoColorSpace;
				t.generateMipmaps = true;
				t.minFilter = THREE.LinearMipmapLinearFilter;
				setPrep({t, w: c.width, h: c.height, hFoto: c.height});
			})
			.catch((e) => cancelRender(e));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [clave, handle]);
	useLayoutEffect(() => {
		if (prep) advance(performance.now());
	}, [prep, advance]);
	useEffect(() => {
		if (prep && handle !== null) continueRender(handle);
	}, [prep, handle]);
	return prep;
};

const FUENTES: Record<string, () => [string, string]> = {
	impacto: () => ['400', F.impacto],
	texto: () => ['800', F.texto],
	cursiva: () => ['italic 400', F.cita],
	mano: () => ['700', F.mano],
};
const COLORES: Record<string, string> = {blanco: '#ffffff', rojo: '#ff1a1a', amarillo: '#ffd400', negro: '#0c0c0c'};

/** Texto 3D de la escena: letras grandes con brillo, en un lienzo transparente. */
const lienzoTexto = (c: Capa) => async () => {
	const [peso, familia] = (FUENTES[c.fuente ?? 'impacto'] ?? FUENTES.impacto)();
	const tam = 220;
	const fuente = `${peso} ${tam}px "${familia}"`;
	await document.fonts.load(fuente);
	const lineas = (c.texto ?? '').split('\n');
	const med = document.createElement('canvas').getContext('2d')!;
	med.font = fuente;
	const ancho = Math.max(...lineas.map((l) => med.measureText(l).width));
	const m = 90;
	const cv = document.createElement('canvas');
	cv.width = Math.ceil(ancho + m * 2);
	cv.height = Math.ceil(lineas.length * tam * 1.05 + m * 2);
	const g = cv.getContext('2d')!;
	g.font = fuente;
	g.textBaseline = 'middle';
	g.textAlign = 'center';
	const col = COLORES[c.color ?? 'blanco'] ?? c.color ?? '#fff';
	lineas.forEach((l, i) => {
		const y = m + tam * 1.05 * (i + 0.5);
		g.shadowColor = col === '#0c0c0c' ? 'rgba(0,0,0,0)' : col;
		g.shadowBlur = 50;
		g.fillStyle = col;
		g.fillText(l, cv.width / 2, y);
		g.shadowBlur = 14;
		g.fillText(l, cv.width / 2, y);
	});
	return cv;
};

/** Ícono de línea con brillo, en un lienzo transparente. */
const lienzoIcono = (c: Capa) => async () => {
	const col = COLORES[c.color ?? 'blanco'] ?? c.color ?? '#fff';
	const svg = renderToStaticMarkup(<Icono nombre={c.icono ?? 'pregunta'} tam={512} color={col} grosor={1.6} brillo={false} />).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
	const img = new Image();
	img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
	await img.decode();
	const m = 80;
	const cv = document.createElement('canvas');
	cv.width = 512 + m * 2;
	cv.height = 512 + m * 2;
	const g = cv.getContext('2d')!;
	g.shadowColor = col;
	g.shadowBlur = 40;
	g.drawImage(img, m, m);
	g.shadowBlur = 10;
	g.drawImage(img, m, m);
	return cv;
};

const SILUETAS: Record<string, [number, number, number]> = {blanca: [0.9, 0.9, 0.92], roja: [0.92, 0.1, 0.1], negra: [0.02, 0.02, 0.03]};

/** Una capa ya preparada (foto, texto o ícono) puesta en la escena a su distancia. */
const CapaDibujo: React.FC<{c: Capa; prep: Prep | null; e: Estado; k: number; altoBase: number}> = ({c, prep, e, k, altoBase}) => {
	const z = c.z ?? 1.5 + k * 0.8;
	const d = e.inicio[2] - z;
	const px = (K * d) / 1080; // unidades por px de pantalla a esa distancia
	// alto = el de la foto; el borde de papel (o el margen del brillo) se suma por fuera
	const alto = (c.alto ?? altoBase) * px * (prep ? prep.h / prep.hFoto : 1);
	const ancho = prep ? (alto * prep.w) / prep.h : alto * 0.6;
	const geo = useMemo(() => new THREE.PlaneGeometry(ancho, alto, 24, 48), [ancho, alto]);
	const mat = useMemo(() => (prep ? material(prep.t, null, ancho, alto) : null), [prep, ancho, alto]);
	const sombraMat = useMemo(() => {
		if (!prep) return null;
		const m = material(prep.t, null, ancho, alto);
		m.uniforms.uTinte.value = new THREE.Color(0, 0, 0);
		return m;
	}, [prep, ancho, alto]);
	// halo de la silueta blanca o roja: la misma figura, más grande, muy desenfocada y sumando luz
	const sil = c.silueta ? SILUETAS[c.silueta] : null;
	const haloMat = useMemo(() => {
		if (!prep || !sil || c.silueta === 'negra') return null;
		const m = material(prep.t, null, ancho, alto);
		m.blending = THREE.AdditiveBlending;
		m.uniforms.uSil.value = new THREE.Color(...sil);
		m.uniforms.uSilK.value = 1;
		return m;
	}, [prep, ancho, alto, sil, c.silueta]);
	if (!mat || !sombraMat) return null;
	const d0 = e.f - (c.enFrame ?? 0);
	if (d0 < 0) return null;
	const entra = Easing.bezier(0.16, 1, 0.3, 1)(Math.min(1, d0 / 18));
	const pins = new Set(Array.isArray(c.pin) ? c.pin : c.pin ? [c.pin] : []);
	const todo = pins.has('persona');
	const fu = c.fuerza ?? 1;
	const t = e.f / e.fps + k * 1.7;
	for (const m of [mat, sombraMat, haloMat]) {
		if (!m) continue;
		m.uniforms.uT.value = t;
		m.uniforms.uResp.value = (todo || pins.has('respira') ? 1 : 0) * fu;
		m.uniforms.uBal.value = (todo || pins.has('balanceo') ? 1 : 0) * fu;
		m.uniforms.uCab.value = (todo || pins.has('cabeza') ? 1 : 0) * fu;
	}
	mat.uniforms.uBias.value = desenfoque(z, e) + (1 - entra) * 3;
	mat.uniforms.uBrillo.value = e.brillo * (c.brillo ?? 1);
	mat.uniforms.uOpac.value = entra;
	if (sil) {
		mat.uniforms.uSil.value = new THREE.Color(...sil);
		mat.uniforms.uSilK.value = 1;
	}
	if (haloMat) {
		haloMat.uniforms.uBias.value = 3.5;
		haloMat.uniforms.uOpac.value = entra * 0.28 * (0.9 + 0.1 * Math.sin(e.f * 0.11 + k));
	}
	sombraMat.uniforms.uBias.value = c.sombra === 'proyectada' ? 4 : 3.2;
	sombraMat.uniforms.uOpac.value = entra * (c.sombra === 'proyectada' ? 0.62 : 0.55);
	if (c.reflejo) {
		const rf = c.reflejo === true ? {} : c.reflejo;
		const cada = Math.round((rf.cada ?? 4) * e.fps);
		const dr = rf.enFrame !== undefined ? e.f - rf.enFrame : (e.f + k * 37) % cada - 10;
		mat.uniforms.uRefl.value = dr >= 0 && dr <= 24 ? -0.75 + (dr / 24) * 1.7 : -2;
		mat.uniforms.uReflK.value = 1;
	}
	// salida (EP005): cae girando o se borra parpadeando
	let caeY = 0;
	let caeGiro = 0;
	let caeEsc = 1;
	if (c.sale) {
		const ds = e.f - (c.sale.enFrame ?? 0);
		if (ds > 0) {
			if (c.sale.modo === 'borra') {
				const t = Math.min(1, ds / 26);
				const parpadeo = 0.55 + 0.45 * Math.sin(ds * 1.9) * Math.sin(ds * 0.7 + 1);
				mat.uniforms.uOpac.value *= (1 - t) * (t > 0.05 ? parpadeo : 1);
				mat.uniforms.uBias.value += t * 4;
				if (haloMat) haloMat.uniforms.uOpac.value *= 1 - t;
				sombraMat.uniforms.uOpac.value *= 1 - t;
				caeEsc = 1 + t * 0.06;
			} else {
				const t = ds / e.fps;
				caeY = alto * (0.9 * t * t + 0.15 * t);
				caeGiro = -t * 1.1;
				caeEsc = Math.max(0.3, 1 - t * 0.35);
				const ap = Math.max(0, 1 - Math.max(0, t - 0.9) / 0.5);
				mat.uniforms.uOpac.value *= ap;
				if (haloMat) haloMat.uniforms.uOpac.value *= ap;
				sombraMat.uniforms.uOpac.value *= ap;
			}
		}
	}
	const x = e.inicio[0] + (c.x ?? 0) * px;
	const y = e.inicio[1] - (c.y ?? 0) * px - (1 - entra) * alto * 0.08 - caeY;
	const giro = ((c.giro ?? 0) * Math.PI) / 180 + caeGiro;
	const conSombra = (c.sombra ?? !!c.papel) && c.sombra !== 'proyectada';
	// sombra proyectada: la sombra cae en la pared del fondo (z ≈ 0,05), corrida según la luz y la distancia.
	// Se dibuja justo detrás de la figura, en el lugar donde la cámara ACTUAL ve ese punto de la pared:
	// así se corre distinto que la figura cuando la cámara se mueve (paralaje de verdad).
	const sx = (c.espejo ? -1 : 1) * caeEsc;
	const dz = Math.max(0, z - 0.05);
	const rr = (e.cam[2] - z) / Math.max(0.5, e.cam[2] - 0.05);
	const osx = (e.cam[0] - x) * (1 - rr) + e.luzS[0] * dz * rr;
	const osy = (e.cam[1] - y) * (1 - rr) + e.luzS[1] * dz * rr;
	return (
		<group position={[x, y, z]} rotation={[0, 0, giro]} scale={[sx, caeEsc, 1]}>
			{c.sombra === 'proyectada' && (
				<mesh geometry={geo} material={sombraMat} position={[osx / sx, osy / caeEsc, -0.03]} scale={[1.05, 1.05, 1]} renderOrder={1 + z * 10 - 0.55} />
			)}
			{haloMat && <mesh geometry={geo} material={haloMat} scale={[1.025, 1.012, 1]} position={[0, 0, -0.01]} renderOrder={1 + z * 10 - 0.6} />}
			{conSombra && <mesh geometry={geo} material={sombraMat} position={[alto * 0.025, -alto * 0.035, -0.02]} renderOrder={1 + z * 10 - 0.5} />}
			<mesh geometry={geo} material={mat} renderOrder={1 + z * 10} />
		</group>
	);
};

const CapaMalla: React.FC<{c: Capa; r: Recurso; e: Estado; k: number}> = ({c, r, e, k}) => {
	const base = useTextura(staticFile(r.src!), false);
	const prep = useMemo(() => (base ? lienzoCapa(base.image as HTMLImageElement, r, !!c.papel, `${c.img}${k}`, c.pixelar) : null), [base, r, c.papel, c.img, k, c.pixelar]);
	return <CapaDibujo c={c} prep={prep} e={e} k={k} altoBase={760} />;
};

const CapaTexto: React.FC<{c: Capa; e: Estado; k: number}> = ({c, e, k}) => {
	const prep = useLienzo(lienzoTexto(c), `t${k}${c.texto}${c.fuente}${c.color}`);
	// el tamaño pedido (tam, px de pantalla) es el de la letra; el lienzo (letra de 220 px) suma margen
	const tam = c.tam ?? 180;
	return <CapaDibujo c={{...c, alto: prep ? (tam * prep.h) / 220 : tam}} prep={prep} e={e} k={k} altoBase={tam} />;
};

const CapaIcono: React.FC<{c: Capa; e: Estado; k: number}> = ({c, e, k}) => {
	const prep = useLienzo(lienzoIcono(c), `i${k}${c.icono}${c.color}`);
	return <CapaDibujo c={{...c, alto: (c.alto ?? 220) * (672 / 512)}} prep={prep} e={e} k={k} altoBase={220} />;
};

/** Posición de la cámara en el cuadro f (sin React): la usan la escena 3D y las marcas de encima. */
const camaraEn = (f: number, p: PlanoData) => {
	const dur = Math.max(1, p.duracion + p.trans);
	const cam: Camara = p.params.camara ?? {};
	const [a0, b0] = MOVS[cam.mov ?? 'pushin'] ?? MOVS.pushin;
	const fu = cam.fuerza ?? 1;
	const A = escalar(a0, fu);
	const B = escalar(b0, fu);
	const rampa = RAMPAS[cam.rampa ?? 'suave'] ?? RAMPAS.suave;
	const pos = mezcla(A, B, rampa(Math.min(1, f / dur)));
	// cámara en mano (wiggle) + sacudones que se apagan
	const tb = cam.temblor ?? 0.3;
	let sx = tb * 0.022 * (Math.sin(f * 0.21) + 0.5 * Math.sin(f * 0.53 + 1.3));
	let sy = tb * 0.018 * (Math.cos(f * 0.17 + 0.4) + 0.5 * Math.sin(f * 0.47 + 2.1));
	let roll = tb * 0.0025 * Math.sin(f * 0.13 + 0.7);
	for (const s of cam.sacudones ?? []) {
		const d = f - (s.enFrame ?? 0);
		if (d >= 0 && d < 40) {
			const amp = Math.exp(-d / 7);
			sx += 0.09 * amp * Math.sin(d * 2.1);
			sy += 0.07 * amp * Math.cos(d * 2.7);
			roll += 0.012 * amp * Math.sin(d * 1.7);
		}
	}
	const look: V3 = cam.mov === 'orbita' ? [0, 0, 0] : [pos[0] * 0.25 + sx, pos[1] * 0.25 + sy, 0];
	return {A, B, pos: [pos[0] + sx, pos[1] + sy, pos[2]] as V3, look, roll};
};

/** Proyecta coordenadas de capa (px desde el centro en el primer cuadro, a la distancia z) a la pantalla
 *  en el cuadro f: así las marcas quedan pegadas a lo que señalan aunque la cámara se mueva. */
const proyector = (f: number, p: PlanoData): Proyecta => {
	const c = camaraEn(f, p);
	const cam = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.05, 100);
	cam.position.set(...c.pos);
	cam.lookAt(...c.look);
	cam.rotateZ(c.roll);
	cam.updateMatrixWorld();
	const v = new THREE.Vector3();
	return (x, y, z = 0) => {
		const px = (K * (c.A[2] - z)) / 1080;
		v.set(c.A[0] + x * px, c.A[1] - y * px, z).project(cam);
		return [((v.x + 1) / 2) * 1920, ((1 - v.y) / 2) * 1080];
	};
};

const Mundo: React.FC<{p: BloqueProps['p']; recursos: Record<string, Recurso>}> = ({p, recursos}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const {camera} = useThree();
	const cam: Camara = p.params.camara ?? {};
	const capas: Capa[] = p.params.capas ?? [];
	const {A, B, pos, look, roll} = camaraEn(f, p);
	camera.position.set(...pos);
	camera.lookAt(...look);
	camera.rotateZ(roll);

	// rack focus: el foco va de una capa a otra cuando se dice la palabra
	const zDe = (c: number | 'fondo') => (c === 'fondo' ? 0 : capas[c]?.z ?? 1.5 + c * 0.8);
	const inicial = capas.findIndex((c) => c.foco);
	let zFoco = capas.length === 0 ? 0 : inicial >= 0 ? zDe(inicial) : Math.max(...capas.map((c, k) => c.z ?? 1.5 + k * 0.8));
	for (const ev of cam.foco ?? []) {
		const d = f - (ev.enFrame ?? 0);
		if (d > 0) zFoco += (zDe(ev.capa) - zFoco) * Easing.bezier(0.45, 0, 0.55, 1)(Math.min(1, d / 20));
	}
	const ls = (p.params.luzSombra ?? {}) as {x?: number; y?: number; mueve?: boolean};
	const luzS: [number, number] = [(ls.x ?? 0.45) + (ls.mueve ? Math.sin(f / 70) * 0.25 : 0), (ls.y ?? -0.2) + (ls.mueve ? Math.cos(f / 90) * 0.08 : 0)];
	const e: Estado = {f, fps, inicio: A, zFoco, apertura: capas.length ? cam.apertura ?? 1 : 0, brillo: p.params.brillo ?? 1.1, luzS, cam: pos};
	// el fondo tiene que tapar todo el cuadro en cualquier punto del movimiento
	const dMax = Math.max(A[2], B[2]) + 0.3;
	const alto = K * dMax + 2 * Math.max(Math.abs(A[1]), Math.abs(B[1])) + 0.8;
	const ancho = (K * dMax * 16) / 9 + 2 * Math.max(Math.abs(A[0]), Math.abs(B[0])) + 1.2;
	const rf = recursos[p.params.fondo];
	return (
		<>
			{rf?.src && <Placa r={rf} e={e} ancho={ancho} alto={alto} />}
			{capas.map((c, k) => {
				if (c.texto) return <CapaTexto key={k} c={c} e={e} k={k} />;
				if (c.icono) return <CapaIcono key={k} c={c} e={e} k={k} />;
				const r = recursos[c.img];
				return r?.src ? <CapaMalla key={k} c={c} r={r} e={e} k={k} /> : null;
			})}
		</>
	);
};

export const Escena25D: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const luz = p.params.luz as {x: number; y: number; color?: string; radio?: number; parpadeo?: boolean} | undefined;
	const falta = !rec(ep, p.params.fondo)?.src && !p.params.sinFondo;
	const parp = luz?.parpadeo ? 0.85 + 0.15 * Math.sin(f * 0.9) * Math.sin(f * 0.37 + 1) : 1;
	const marcas: Marca[] = p.params.marcas ?? [];
	return (
		<AbsoluteFill style={{background: p.params.fondoColor ?? '#050608'}}>
			{falta ? (
				<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', color: '#888', fontSize: 34}}>{p.params.fondo ?? 'sin fondo'}</AbsoluteFill>
			) : (
				<ThreeCanvas width={width} height={height} camera={{fov: FOV, near: 0.05, far: 100, position: [0, 0, 9.2]}}>
					<Mundo p={p} recursos={ep.recursos} />
				</ThreeCanvas>
			)}
			{luz && (
				<AbsoluteFill
					style={{
						background: `radial-gradient(circle at ${960 + luz.x}px ${540 + luz.y}px, ${luz.color ?? 'rgba(150,190,255,0.35)'} 0%, rgba(0,0,0,0) ${luz.radio ?? 520}px)`,
						mixBlendMode: 'screen',
						opacity: parp,
						pointerEvents: 'none',
					}}
				/>
			)}
			{p.params.lluvia && <Lluvia ll={p.params.lluvia} f={f} />}
			{/* el polvo 3D de la atmósfera global reemplaza al polvo plano de la escena */}
			{p.params.polvo !== false && !p.params.lluvia && (ep.atmosfera === false || (ep.atmosfera && !ep.atmosfera.polvo)) && <Polvo ancho={1920} alto={1080} n={28} />}
			<Vineta fuerza={0.5} />
			{marcas.length > 0 && <Marcas marcas={marcas} proyecta={proyector(f, p)} />}
		</AbsoluteFill>
	);
};

/**
 * LLUVIA (EP005, la tormenta del salto): tres capas de gotas a distinta distancia (las cercanas más
 * largas, rápidas y desenfocadas: paralaje), un velo azul frío y relámpagos en la palabra dicha.
 * params.lluvia: {fuerza?: 1, angulo?: 14 (grados), relampagos?: [{en}]}
 */
export type LluviaP = {fuerza?: number; angulo?: number; relampagos?: {enFrame?: number}[]};
const CAPAS_LLUVIA = [
	{n: 90, largo: 38, vel: 34, ancho: 1.2, op: 0.22, blur: 0},
	{n: 55, largo: 70, vel: 58, ancho: 2, op: 0.3, blur: 0.6},
	{n: 18, largo: 150, vel: 105, ancho: 4, op: 0.26, blur: 2.2},
];
export const Lluvia: React.FC<{ll: LluviaP; f: number}> = ({ll, f}) => {
	const fu = ll.fuerza ?? 1;
	const ang = ((ll.angulo ?? 14) * Math.PI) / 180;
	const dx = Math.sin(ang);
	const dy = Math.cos(ang);
	let flash = 0;
	for (const r of ll.relampagos ?? []) {
		const d = f - (r.enFrame ?? 0);
		if (d >= 0 && d < 16) flash = Math.max(flash, d < 2 ? 1 : d < 4 ? 0.25 : d < 6 ? 0.8 : Math.exp(-(d - 6) / 3) * 0.6);
	}
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(40,60,90,0.22), rgba(10,20,35,0.10))', mixBlendMode: 'multiply'}} />
			<svg width={1920} height={1080} style={{position: 'absolute'}}>
				{CAPAS_LLUVIA.map((cp, k) => (
					<g key={k} stroke="#dfe8f5" strokeWidth={cp.ancho} strokeLinecap="round" opacity={cp.op * fu} style={{filter: cp.blur ? `blur(${cp.blur}px)` : undefined}}>
						{Array.from({length: Math.round(cp.n * fu)}, (_, i) => {
							const x0 = random(`ll${k}x${i}`) * 2300 - 190;
							const y0 = random(`ll${k}y${i}`) * 1400;
							const v = cp.vel * (0.85 + 0.3 * random(`ll${k}v${i}`));
							const yy = ((y0 + f * v * dy) % 1400) - 160;
							const xx = x0 - (yy + 160) * dx * 0.9;
							return <line key={i} x1={xx} y1={yy} x2={xx - cp.largo * dx} y2={yy - cp.largo * dy} />;
						})}
					</g>
				))}
			</svg>
			{flash > 0 && <AbsoluteFill style={{background: 'rgba(215,228,255,1)', mixBlendMode: 'screen', opacity: flash * 0.75}} />}
		</AbsoluteFill>
	);
};
