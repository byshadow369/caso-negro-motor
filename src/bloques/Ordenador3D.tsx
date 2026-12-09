import React, {useEffect, useMemo} from 'react';
import {AbsoluteFill, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useFrame, useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {RectAreaLightUniformsLib} from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {BokehPass} from 'three/examples/jsm/postprocessing/BokehPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {Vineta} from '../comun/Escena';
import {iv, rec, useTexturaLibre} from '../comun/util';
import {
	dibujarAzul,
	dibujarCodigo,
	dibujarCRT,
	dibujarCursor,
	dibujarEscritorio,
	dibujarEspera,
	dibujarIdiota,
	dibujarVentana,
	invertido,
	posVentanas,
} from '../comun/pantalla';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

/*
 * Ordenador de 2002 en 3D, calidad «producto»:
 * - piezas con bisel (RoundedBox, Extrude con bisel), carcasa del tubo que se estrecha hacia atrás
 * - plástico físico con microtextura, vidrio con reflejo, escritorio de madera, teclas con letras
 * - luz principal suave con sombras, contraluz frío, la pantalla ilumina la escena (luz de área)
 * - posproceso: antialias 4x, profundidad de campo enfocada en la pantalla y resplandor (bloom)
 * - cámara en curvas suaves, sin sacudidas al azar
 */

// La pantalla se dibuja en un lienzo 2x (2048x1536) usando coordenadas de 1024x768.
const SW = 1024;
const SH = 768;
const ESC = 2;

const BEIGE = '#d9d0b9';
const BEIGE_OSC = '#b9b09a';

type Ev = {cursor: number; clic: number; ventanas: number[]; lag: number; azul: number};

// ---------- contenido de la pantalla ----------
const VENT = {x: 110, y: 50, w: 800, h: 600};
const tbP = Math.max(14, VENT.h * 0.075);
const bsP = tbP * 0.78;
const XCERRAR = {x: VENT.x + VENT.w - bsP - 4 + bsP / 2, y: VENT.y + (tbP - bsP) / 2 + bsP / 2};

const pintar = (lienzo: HTMLCanvasElement, modo: string, f: number, fps: number, dur: number, ev?: Ev, apagar?: number) => {
	const g = lienzo.getContext('2d')!;
	g.setTransform(ESC, 0, 0, ESC, 0, 0);
	let brillo = 0.6;
	let color = '#dfe8ff';
	let cursor: [number, number] = [820, 640];
	if (modo === 'gancho' && ev) {
		// durante el «lag» el sistema se traba: el tiempo de la pantalla avanza a tirones
		const te = f >= ev.lag && f < ev.azul ? ev.lag + Math.floor((f - ev.lag) / 6) * 1.2 : f;
		const t = te / fps;
		if (f >= ev.azul) {
			dibujarAzul(g, SW, SH);
			brillo = 0.8;
			color = '#2a3cff';
		} else {
			dibujarEscritorio(g, SW, SH);
			dibujarVentana(g, VENT.x, VENT.y, VENT.w, VENT.h, {t, url: 'http://www.youareanidiot.org/', activa: f < ev.clic});
			const vw = 300;
			const vh = 230;
			const lista = posVentanas(ev.ventanas, te, SW, SH - 42, vw, vh);
			// desenfoque de movimiento: copias tenues en las posiciones de los últimos 2/3 de cuadro
			const lag = f >= ev.lag;
			const fant = lag ? [6, 4, 2] : [0.66, 0.33];
			for (const k of fant) {
				g.globalAlpha = lag ? 0.22 : 0.3;
				for (const v of posVentanas(ev.ventanas, te - k, SW, SH - 42, vw, vh)) {
					dibujarVentana(g, v.x, v.y, vw, vh, {t: t + v.i * 0.13, activa: false});
				}
			}
			g.globalAlpha = 1;
			lista.forEach((v, k) => dibujarVentana(g, v.x, v.y, vw, vh, {t: t + v.i * 0.13, activa: k === lista.length - 1}));
			// cursor: va a la X con una curva natural, hace clic y luego se mueve desesperado
			const ida = iv(f, [ev.cursor, ev.clic - 3], [0, 1]);
			cursor = [820 + (XCERRAR.x - 820) * ida, 640 + (XCERRAR.y - 640) * ida - Math.sin(ida * Math.PI) * 60];
			if (f > ev.clic + 4) {
				const k = (Math.min(f, ev.lag) - ev.clic) / fps;
				const m = Math.min(1, k);
				cursor = [XCERRAR.x + Math.sin(k * 5) * 140 * m, XCERRAR.y + 180 * m + Math.cos(k * 3.7) * 90 * m];
			}
			const inv = invertido(t);
			brillo = inv ? 0.4 : 1.0;
			color = inv ? '#8aa0ff' : '#f4f7ff';
			if (lag) brillo *= 0.75 + 0.25 * Math.sin(f * 0.9);
		}
		if (f < ev.azul) {
			if (f >= ev.lag) dibujarEspera(g, cursor[0], cursor[1], 1.6, f / fps);
			else dibujarCursor(g, cursor[0], cursor[1], 1.6, f >= ev.clic - 6 && f < ev.clic + 4);
		}
	} else if (modo === 'codigo') {
		const chars = Math.max(0, (f - 6) * 2.4);
		dibujarCodigo(g, SW, SH, chars, f / fps, f > dur * 0.62 ? [4, 9] : f > dur * 0.35 ? [4] : []);
		brillo = 0.55;
		color = '#c9d3ff';
	} else {
		dibujarEscritorio(g, SW, SH);
		dibujarVentana(g, 0, 0, SW, SH - 42, {t: f / fps, url: 'http://www.youareanidiot.org/'});
		dibujarIdiota(g, 3, 70, SW - 6, SH - 120, f / fps);
		const inv = invertido(f / fps);
		brillo = inv ? 0.4 : 1;
		color = inv ? '#8aa0ff' : '#f4f7ff';
	}
	dibujarCRT(g, SW, SH, f / fps);
	// apagado del tubo: la imagen se aplasta en una línea y luego en un punto
	if (apagar !== undefined && f >= apagar) {
		const k = (f - apagar) / 10;
		g.setTransform(1, 0, 0, 1, 0, 0);
		const RW = lienzo.width;
		const RH = lienzo.height;
		const img = g.getImageData(0, 0, RW, RH);
		g.fillStyle = '#000';
		g.fillRect(0, 0, RW, RH);
		if (k < 1) {
			// se aplasta en una línea que se va apagando (sin el punto blanco final: nada de destellos)
			const alto = Math.max(6, RH * (1 - k) ** 3);
			const tmp = document.createElement('canvas');
			tmp.width = RW;
			tmp.height = RH;
			tmp.getContext('2d')!.putImageData(img, 0, 0);
			g.globalAlpha = 1 - k * 0.6;
			g.drawImage(tmp, 0, (RH - alto) / 2, RW, alto);
			g.globalAlpha = 1;
		}
		brillo *= Math.max(0, 1 - k);
	}
	return {brillo, color, cursor};
};

// ---------- texturas hechas en código ----------
const lienzo = (w: number, h: number) => {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	return {c, g: c.getContext('2d')!};
};

const aTextura = (c: HTMLCanvasElement, color = true, rep = 1) => {
	const t = new THREE.CanvasTexture(c);
	if (color) t.colorSpace = THREE.SRGBColorSpace;
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.repeat.set(rep, rep);
	t.anisotropy = 8;
	return t;
};

/** Microtextura de plástico (granulado fino + manchas suaves) para relieve. */
const texPlastico = () => {
	const {c, g} = lienzo(256, 256);
	const img = g.createImageData(256, 256);
	for (let i = 0; i < 256 * 256; i++) {
		const v = 128 + (random(`pl${i}`) - 0.5) * 60;
		img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
		img.data[i * 4 + 3] = 255;
	}
	g.putImageData(img, 0, 0);
	return aTextura(c, false, 6);
};

/** Madera del escritorio: vetas sinuosas. Devuelve color y rugosidad. */
const texMadera = () => {
	const {c, g} = lienzo(2048, 1024);
	const base = g.createLinearGradient(0, 0, 0, 1024);
	base.addColorStop(0, '#5b3c27');
	base.addColorStop(0.5, '#4d321f');
	base.addColorStop(1, '#5e3f29');
	g.fillStyle = base;
	g.fillRect(0, 0, 2048, 1024);
	for (let i = 0; i < 420; i++) {
		const y0 = random(`my${i}`) * 1024;
		const a = 4 + random(`ma${i}`) * 14;
		const fr = 0.002 + random(`mf${i}`) * 0.004;
		const ph = random(`mp${i}`) * 10;
		g.strokeStyle = random(`mc${i}`) > 0.5 ? `rgba(30,16,8,${0.08 + random(`mo${i}`) * 0.18})` : `rgba(140,96,60,${0.05 + random(`mo${i}`) * 0.12})`;
		g.lineWidth = 0.6 + random(`mw${i}`) * 2.6;
		g.beginPath();
		for (let x = 0; x <= 2048; x += 16) {
			const y = y0 + Math.sin(x * fr + ph) * a + Math.sin(x * fr * 3.1 + ph * 2) * a * 0.3;
			if (x === 0) g.moveTo(x, y);
			else g.lineTo(x, y);
		}
		g.stroke();
	}
	// nudos
	for (let i = 0; i < 5; i++) {
		const x = random(`nx${i}`) * 2048;
		const y = random(`ny${i}`) * 1024;
		for (let r = 4; r < 40; r += 5) {
			g.strokeStyle = `rgba(35,18,8,${0.25 - r / 220})`;
			g.lineWidth = 2;
			g.beginPath();
			g.ellipse(x, y, r * 2.4, r * 0.8, 0, 0, Math.PI * 2);
			g.stroke();
		}
	}
	const mapa = aTextura(c, true);
	mapa.repeat.set(1, 1);
	// rugosidad: zonas gastadas un poco más brillantes
	const r = lienzo(512, 256);
	r.g.fillStyle = '#9a9a9a';
	r.g.fillRect(0, 0, 512, 256);
	for (let i = 0; i < 40; i++) {
		const gr = r.g.createRadialGradient(random(`rx${i}`) * 512, random(`ry${i}`) * 256, 0, random(`rx${i}`) * 512, random(`ry${i}`) * 256, 40 + random(`rr${i}`) * 60);
		gr.addColorStop(0, 'rgba(70,70,70,0.5)');
		gr.addColorStop(1, 'rgba(70,70,70,0)');
		r.g.fillStyle = gr;
		r.g.fillRect(0, 0, 512, 256);
	}
	const rug = aTextura(r.c, false);
	return {mapa, rug};
};

/** Frente de la torre: bahías, lectora de CD, disquetera, rejilla, botones. */
const texTorre = () => {
	const {c, g} = lienzo(512, 1400);
	g.fillStyle = '#dbd2bb';
	g.fillRect(0, 0, 512, 1400);
	const linea = (x: number, y: number, w: number, h: number, osc = 0.35) => {
		g.fillStyle = `rgba(60,50,35,${osc})`;
		g.fillRect(x, y, w, 3);
		g.fillRect(x, y, 3, h);
		g.fillStyle = 'rgba(255,255,255,0.5)';
		g.fillRect(x, y + h - 2, w, 2);
		g.fillRect(x + w - 2, y, 2, h);
	};
	// lectora de CD
	linea(40, 90, 432, 120);
	g.fillStyle = 'rgba(40,35,28,0.5)';
	g.fillRect(70, 160, 300, 6);
	g.fillStyle = '#c9c0a8';
	g.fillRect(390, 170, 50, 18);
	linea(390, 170, 50, 18, 0.4);
	g.fillStyle = '#3c6';
	g.fillRect(70, 178, 12, 6);
	// segunda bahía vacía
	linea(40, 230, 432, 120);
	// disquetera
	linea(120, 400, 272, 90);
	g.fillStyle = '#1a1814';
	g.fillRect(150, 440, 212, 10);
	g.fillStyle = '#c9c0a8';
	g.fillRect(320, 462, 34, 14);
	// rejilla de ventilación
	for (let y = 620; y < 1000; y += 22) {
		g.fillStyle = 'rgba(40,32,22,0.55)';
		g.fillRect(90, y, 332, 8);
		g.fillStyle = 'rgba(255,255,255,0.35)';
		g.fillRect(90, y + 8, 332, 2);
	}
	// botón de encendido y reinicio
	g.fillStyle = '#cfc6ae';
	g.beginPath();
	g.arc(256, 1140, 46, 0, Math.PI * 2);
	g.fill();
	g.strokeStyle = 'rgba(50,40,25,0.5)';
	g.lineWidth = 5;
	g.stroke();
	g.strokeStyle = 'rgba(50,40,25,0.55)';
	g.lineWidth = 6;
	g.beginPath();
	g.arc(256, 1140, 20, -Math.PI * 0.3, Math.PI * 1.3);
	g.moveTo(256, 1110);
	g.lineTo(256, 1135);
	g.stroke();
	linea(236, 1230, 40, 22, 0.4);
	// etiqueta genérica
	g.fillStyle = 'rgba(70,60,45,0.55)';
	g.font = `600 30px ${F.texto}`;
	g.fillText('PENTIUM-CLASS', 136, 1330);
	return aTextura(c, true);
};

/** Letras de las teclas (distribución en español). */
const FILAS = [
	['º', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', "'", '¡', '←', 'Ins'],
	['Tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '`', '+', '↵', 'Supr'],
	['Bloq', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ñ', '´', 'Ç', '', 'Fin'],
	['⇧', '<', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '-', '⇧', '↑', 'AvP'],
];
const KX = (col: number) => -1.96 + col * 0.28;
const KZ = (fila: number) => -0.55 + fila * 0.26;
const TECLAS_FILA5: {x: number; w: number; t: string}[] = [
	{x: KX(0), w: 0.235, t: 'Ctrl'},
	{x: KX(1), w: 0.235, t: '◆'},
	{x: KX(2), w: 0.235, t: 'Alt'},
	{x: KX(7), w: 1.95, t: ''},
	{x: KX(12), w: 0.235, t: 'AltGr'},
	{x: KX(13), w: 0.235, t: '↓'},
	{x: KX(14), w: 0.235, t: 'Ctrl'},
];

const texLeyendas = () => {
	const PX = 300;
	const {c, g} = lienzo(4.3 * PX, 1.5 * PX);
	g.clearRect(0, 0, c.width, c.height);
	g.fillStyle = 'rgba(55,50,42,0.85)';
	g.textAlign = 'left';
	const poner = (t: string, x: number, z: number) => {
		if (!t) return;
		g.font = `600 ${t.length > 2 ? 22 : 34}px ${F.texto}`;
		g.fillText(t, (x + 2.15) * PX - 30, (z + 0.75) * PX - 6);
	};
	FILAS.forEach((fila, r) => fila.forEach((t, k) => poner(t, KX(k), KZ(r))));
	TECLAS_FILA5.forEach((k) => poner(k.t, k.x, KZ(4)));
	return aTextura(c, true);
};

/** Rejilla de altavoz: puntos. */
const texRejilla = () => {
	const {c, g} = lienzo(256, 512);
	g.fillStyle = '#d6cdb5';
	g.fillRect(0, 0, 256, 512);
	g.fillStyle = '#2a251c';
	for (let y = 40; y < 380; y += 16) for (let x = 30; x < 230; x += 16) {
		const dx = x - 128;
		const dy = y - 210;
		if (dx * dx + dy * dy < 100 * 100) {
			g.beginPath();
			g.arc(x, y, 4.2, 0, Math.PI * 2);
			g.fill();
		}
	}
	g.fillStyle = '#cfc6ae';
	g.beginPath();
	g.arc(128, 450, 22, 0, Math.PI * 2);
	g.fill();
	g.strokeStyle = 'rgba(40,30,20,0.5)';
	g.lineWidth = 3;
	g.stroke();
	return aTextura(c, true);
};

/** Hoja impresa y nota con garabatos. */
const texPapel = (nota: boolean) => {
	const {c, g} = lienzo(512, 700);
	g.fillStyle = nota ? '#f6e27a' : '#eeeae0';
	g.fillRect(0, 0, 512, 700);
	g.strokeStyle = nota ? 'rgba(40,40,120,0.75)' : 'rgba(60,60,60,0.55)';
	for (let i = 0; i < (nota ? 5 : 26); i++) {
		const y = 60 + i * (nota ? 90 : 24);
		const largo = 380 - random(`pa${i}${nota}`) * 200;
		g.lineWidth = nota ? 7 : 5;
		g.beginPath();
		g.moveTo(50, y);
		for (let x = 50; x < 50 + largo; x += 12) g.lineTo(x, y + (nota ? Math.sin(x * 0.2 + i) * 6 : 0));
		g.stroke();
	}
	return aTextura(c, true);
};

/** Fondo de estudio: gris con foco radial (el mismo de los planos 2D). */
const texFondo = () => {
	const {c, g} = lienzo(1024, 1024);
	const gr = g.createRadialGradient(512, 470, 0, 512, 512, 560);
	gr.addColorStop(0, '#47474b');
	gr.addColorStop(0.5, '#252528');
	gr.addColorStop(1, '#0d0d0f');
	g.fillStyle = gr;
	g.fillRect(0, 0, 1024, 1024);
	return aTextura(c, true);
};

// ---------- geometrías ----------
/** Estrecha una geometría hacia atrás (de z0 a z1 escala de 1 a k), como la carcasa de un tubo. */
const estrechar = (geo: THREE.BufferGeometry, z0: number, z1: number, k: number, bajar = 0) => {
	const p = geo.attributes.position as THREE.BufferAttribute;
	for (let i = 0; i < p.count; i++) {
		const z = p.getZ(i);
		const t = Math.min(1, Math.max(0, (z0 - z) / (z0 - z1)));
		const s = 1 - t * (1 - k);
		p.setX(i, p.getX(i) * s);
		p.setY(i, p.getY(i) * s - bajar * t);
	}
	geo.computeVertexNormals();
	return geo;
};

const rectRedondo = <T extends THREE.Path>(x0: number, y0: number, x1: number, y1: number, r: number, forma: T): T => {
	forma.moveTo(x0 + r, y0);
	forma.lineTo(x1 - r, y0);
	forma.quadraticCurveTo(x1, y0, x1, y0 + r);
	forma.lineTo(x1, y1 - r);
	forma.quadraticCurveTo(x1, y1, x1 - r, y1);
	forma.lineTo(x0 + r, y1);
	forma.quadraticCurveTo(x0, y1, x0, y1 - r);
	forma.lineTo(x0, y0 + r);
	forma.quadraticCurveTo(x0, y0, x0 + r, y0);
	return forma;
};

const marcoConHueco = (ext: number[], hueco: number[], rExt: number, rHueco: number, prof: number, bisel: number) => {
	const s = rectRedondo(ext[0], ext[1], ext[2], ext[3], rExt, new THREE.Shape());
	s.holes.push(rectRedondo(hueco[0], hueco[1], hueco[2], hueco[3], rHueco, new THREE.Path()));
	return new THREE.ExtrudeGeometry(s, {
		depth: prof,
		bevelEnabled: bisel > 0,
		bevelThickness: bisel,
		bevelSize: bisel,
		bevelSegments: 4,
		curveSegments: 10,
	});
};

// ---------- materiales compartidos ----------
type Mats = ReturnType<typeof crearMateriales>;
const crearMateriales = () => {
	const grano = texPlastico();
	const plastico = (c: string, r = 0.5) =>
		new THREE.MeshPhysicalMaterial({color: c, roughness: r, clearcoat: 0.18, clearcoatRoughness: 0.5, bumpMap: grano, bumpScale: 0.35, sheen: 0.1});
	const madera = texMadera();
	return {
		beige: plastico(BEIGE),
		beigeOsc: plastico(BEIGE_OSC, 0.55),
		tecla: plastico('#e8e1cd', 0.42),
		teclaMod: plastico('#c4bba3', 0.45),
		oscuro: new THREE.MeshStandardMaterial({color: '#1c1b19', roughness: 0.6}),
		goma: new THREE.MeshStandardMaterial({color: '#141a24', roughness: 0.92}),
		madera: new THREE.MeshPhysicalMaterial({map: madera.mapa, roughnessMap: madera.rug, roughness: 0.75, clearcoat: 0.25, clearcoatRoughness: 0.35}),
		vidrio: new THREE.MeshPhysicalMaterial({color: '#000000', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.22, envMapIntensity: 1.4}),
		torre: new THREE.MeshPhysicalMaterial({map: texTorre(), roughness: 0.5, clearcoat: 0.15, bumpMap: grano, bumpScale: 0.25}),
		rejilla: new THREE.MeshStandardMaterial({map: texRejilla(), roughness: 0.6}),
		papel: new THREE.MeshStandardMaterial({map: texPapel(false), roughness: 0.95}),
		nota: new THREE.MeshStandardMaterial({map: texPapel(true), roughness: 0.9}),
		leyendas: new THREE.MeshStandardMaterial({map: texLeyendas(), transparent: true, roughness: 0.5, depthWrite: false}),
		cd: new THREE.MeshPhysicalMaterial({color: '#d6dde6', roughness: 0.12, metalness: 0.95, iridescence: 1, iridescenceIOR: 1.6}),
		taza: new THREE.MeshPhysicalMaterial({color: '#8a2f24', roughness: 0.25, clearcoat: 0.8}),
		fondo: new THREE.MeshBasicMaterial({map: texFondo(), toneMapped: false, fog: false}),
	};
};

const Caja: React.FC<{p: [number, number, number]; s: [number, number, number]; m: THREE.Material; r?: number; rot?: [number, number, number]; sombra?: boolean}> = ({
	p,
	s,
	m,
	r = 0.04,
	rot,
	sombra = true,
}) => {
	const geo = useMemo(() => new RoundedBoxGeometry(s[0], s[1], s[2], 3, Math.min(r, Math.min(...s) / 2.05)), [s, r]);
	return <mesh position={p} rotation={rot} geometry={geo} material={m} castShadow={sombra} receiveShadow />;
};

// ---------- modelos ----------
const Monitor: React.FC<{textura: THREE.CanvasTexture; m: Mats; f: number}> = ({textura, m, f}) => {
	const g = useMemo(() => {
		// vidrio abombado
		const vidrio = new THREE.PlaneGeometry(3.24, 2.43, 48, 36);
		const pos = vidrio.attributes.position as THREE.BufferAttribute;
		for (let i = 0; i < pos.count; i++) {
			const x = pos.getX(i) / 1.62;
			const y = pos.getY(i) / 1.215;
			pos.setZ(i, 0.1 * (1 - x * x * 0.85) * (1 - y * y * 0.85));
		}
		vidrio.computeVertexNormals();
		const marco = marcoConHueco([-2.05, -1.92, 2.05, 1.82], [-1.66, -1.18, 1.66, 1.28], 0.3, 0.16, 0.3, 0.07);
		const surco = marcoConHueco([-1.7, -1.22, 1.7, 1.32], [-1.6, -1.15, 1.6, 1.25], 0.18, 0.12, 0.34, 0);
		const carcasa = estrechar(new RoundedBoxGeometry(3.98, 3.62, 1.75, 5, 0.2), 0.1, -0.8, 0.88, 0.05);
		const cuello = estrechar(new RoundedBoxGeometry(2.8, 2.5, 1.5, 5, 0.25), 0.7, -0.7, 0.78, 0.1);
		return {vidrio, marco, surco, carcasa, cuello};
	}, []);
	const led = Math.floor(f / 45) % 8 === 0 ? 0.6 : 3.2;
	return (
		<group position={[0, 2.15, 0]}>
			<mesh geometry={g.marco} material={m.beige} position={[0, 0, 0.12]} castShadow receiveShadow />
			<mesh geometry={g.surco} material={m.oscuro} position={[0, 0, 0.0]} receiveShadow />
			<mesh geometry={g.carcasa} material={m.beigeOsc} position={[0, -0.05, -0.78]} castShadow receiveShadow />
			<mesh geometry={g.cuello} material={m.beigeOsc} position={[0, -0.12, -2.25]} castShadow receiveShadow />
			{/* rejillas de ventilación arriba */}
			{new Array(9).fill(0).map((_, i) => (
				<Caja key={i} p={[-1.2 + i * 0.3, 1.74, -0.95]} s={[0.13, 0.03, 1.0]} m={m.oscuro} r={0.012} sombra={false} />
			))}
			{/* imagen */}
			<mesh geometry={g.vidrio} position={[0, 0.05, 0.2]}>
				<meshBasicMaterial map={textura} color={[1.0, 1.0, 1.0]} />
			</mesh>
			{/* reflejo del vidrio */}
			<mesh geometry={g.vidrio} position={[0, 0.05, 0.205]} material={m.vidrio} />
			{/* botonera */}
			<Caja p={[1.42, -1.62, 0.5]} s={[0.3, 0.14, 0.08]} m={m.beigeOsc} r={0.03} />
			{[-0.55, -0.3, -0.05, 0.2].map((x, i) => (
				<mesh key={i} position={[x, -1.62, 0.5]} rotation={[Math.PI / 2, 0, 0]} castShadow>
					<cylinderGeometry args={[0.055, 0.055, 0.06, 20]} />
					<primitive object={m.beigeOsc} attach="material" />
				</mesh>
			))}
			<mesh position={[1.12, -1.62, 0.52]}>
				<sphereGeometry args={[0.035, 16, 12]} />
				<meshBasicMaterial color={[0.3 * led, 1.0 * led, 0.35 * led]} />
			</mesh>
			{/* pie giratorio */}
			<Caja p={[0, -1.98, -0.7]} s={[1.3, 0.3, 1.3]} m={m.beigeOsc} r={0.1} />
			<mesh position={[0, -2.08, -0.7]} castShadow receiveShadow>
				<cylinderGeometry args={[1.15, 1.3, 0.14, 48]} />
				<primitive object={m.beige} attach="material" />
			</mesh>
			{/* notas pegadas */}
			<mesh position={[-1.78, 1.32, 0.5]} rotation={[0, 0.05, 0.12]} material={m.nota} castShadow>
				<planeGeometry args={[0.55, 0.55]} />
			</mesh>
			<mesh position={[1.86, -1.0, 0.5]} rotation={[0, -0.05, -0.16]} material={m.nota} castShadow>
				<planeGeometry args={[0.42, 0.42]} />
			</mesh>
		</group>
	);
};

const Teclado: React.FC<{m: Mats}> = ({m}) => {
	const {teclas, geo} = useMemo(() => {
		const geo = new RoundedBoxGeometry(0.235, 0.13, 0.215, 2, 0.035);
		const im = new THREE.InstancedMesh(geo, m.tecla, 60);
		const o = new THREE.Object3D();
		let n = 0;
		FILAS.forEach((fila, r) =>
			fila.forEach((t, k) => {
				o.position.set(KX(k), 0.15, KZ(r));
				o.updateMatrix();
				im.setMatrixAt(n++, o.matrix);
			}),
		);
		im.count = n;
		im.castShadow = true;
		im.receiveShadow = true;
		return {teclas: im, geo};
	}, [m]);
	return (
		<group position={[0, 0.12, 2.75]} rotation={[0.07, 0, 0]}>
			<Caja p={[0, 0, 0]} s={[4.5, 0.2, 1.62]} m={m.beige} r={0.07} />
			<primitive object={teclas} />
			{TECLAS_FILA5.map((k, i) =>
				k.w > 1 ? (
					<Caja key={i} p={[k.x, 0.15, KZ(4)]} s={[k.w, 0.13, 0.215]} m={m.tecla} r={0.035} />
				) : (
					<mesh key={i} position={[k.x, 0.15, KZ(4)]} geometry={geo} material={m.teclaMod} castShadow receiveShadow />
				),
			)}
			<mesh position={[0, 0.217, -0.05]} rotation={[-Math.PI / 2, 0, 0]} material={m.leyendas}>
				<planeGeometry args={[4.3, 1.5]} />
			</mesh>
			{/* luces de Bloq Num / Mayús */}
			{[1.7, 1.85, 2.0].map((x, i) => (
				<mesh key={i} position={[x, 0.11, -0.72]}>
					<boxGeometry args={[0.06, 0.01, 0.03]} />
					<meshBasicMaterial color={i === 0 ? [0.4, 2.2, 0.5] : [0.08, 0.15, 0.08]} />
				</mesh>
			))}
		</group>
	);
};

const Raton: React.FC<{x: number; z: number; m: Mats}> = ({x, z, m}) => {
	const cable = useMemo(() => {
		const curva = new THREE.CatmullRomCurve3([
			new THREE.Vector3(0, 0.08, -0.5),
			new THREE.Vector3(-0.15, 0.03, -1.2),
			new THREE.Vector3(-0.9, 0.03, -2.2),
			new THREE.Vector3(-2.0, 0.03, -2.9),
			new THREE.Vector3(-2.8, 0.03, -3.6),
		]);
		return new THREE.TubeGeometry(curva, 64, 0.022, 8, false);
	}, []);
	const almohadilla = useMemo(() => new RoundedBoxGeometry(1.6, 0.04, 1.35, 2, 0.02), []);
	return (
		<group>
			<mesh geometry={almohadilla} material={m.goma} position={[3.35, 0.02, 2.75]} receiveShadow />
			<group position={[x, 0.07, z]}>
				<mesh scale={[0.32, 0.15, 0.5]} castShadow receiveShadow>
					<sphereGeometry args={[1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
					<primitive object={m.beige} attach="material" />
				</mesh>
				{/* separación de botones */}
				<mesh position={[0, 0.115, -0.25]} rotation={[-0.35, 0, 0]}>
					<boxGeometry args={[0.008, 0.01, 0.2]} />
					<primitive object={m.oscuro} attach="material" />
				</mesh>
				<mesh geometry={cable} castShadow>
					<primitive object={m.beigeOsc} attach="material" />
				</mesh>
			</group>
		</group>
	);
};

const Torre: React.FC<{f: number; m: Mats}> = ({f, m}) => {
	const disco = random(`hd${Math.floor(f / 2)}`) > 0.55 ? 3 : 0.15;
	return (
		<group position={[-4.4, 0, -0.4]} rotation={[0, 0.18, 0]}>
			<Caja p={[0, 2.06, 0]} s={[1.6, 4.12, 3.4]} m={m.beige} r={0.06} />
			<mesh position={[0, 2.06, 1.701]} material={m.torre}>
				<planeGeometry args={[1.48, 4.04]} />
			</mesh>
			<mesh position={[0.36, 0.55, 1.72]}>
				<sphereGeometry args={[0.03, 12, 8]} />
				<meshBasicMaterial color={[0.4, 2.6, 0.5]} />
			</mesh>
			<mesh position={[0.36, 0.45, 1.72]}>
				<sphereGeometry args={[0.03, 12, 8]} />
				<meshBasicMaterial color={[disco, disco * 0.55, 0.05]} />
			</mesh>
		</group>
	);
};

const Altavoz: React.FC<{p: [number, number, number]; m: Mats; rot?: number}> = ({p, m, rot = 0}) => (
	<group position={p} rotation={[0, rot, 0]}>
		<Caja p={[0, 0.8, 0]} s={[0.85, 1.6, 0.9]} m={m.beige} r={0.08} />
		<mesh position={[0, 0.8, 0.452]} material={m.rejilla}>
			<planeGeometry args={[0.76, 1.52]} />
		</mesh>
	</group>
);

const Taza: React.FC<{m: Mats}> = ({m}) => {
	const cuerpo = useMemo(() => {
		const pts = [
			[0, 0],
			[0.3, 0],
			[0.31, 0.02],
			[0.33, 0.4],
			[0.35, 0.82],
			[0.32, 0.82],
			[0.3, 0.42],
			[0.28, 0.1],
			[0, 0.1],
		].map(([x, y]) => new THREE.Vector2(x, y));
		return new THREE.LatheGeometry(pts, 48);
	}, []);
	return (
		<group position={[4.0, 0, 0.7]} rotation={[0, -0.6, 0]}>
			<mesh geometry={cuerpo} material={m.taza} castShadow receiveShadow />
			<mesh position={[0.36, 0.45, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
				<torusGeometry args={[0.17, 0.045, 12, 24, Math.PI]} />
				<primitive object={m.taza} attach="material" />
			</mesh>
			<mesh position={[0, 0.76, 0]} rotation={[-Math.PI / 2, 0, 0]}>
				<circleGeometry args={[0.3, 32]} />
				<meshStandardMaterial color="#1e120a" roughness={0.1} />
			</mesh>
		</group>
	);
};

const Polvo3D: React.FC<{f: number; opacidad?: number}> = ({f, opacidad = 1}) => {
	const {geo, mat} = useMemo(() => {
		const n = 260;
		const pos = new Float32Array(n * 3);
		for (let i = 0; i < n; i++) {
			pos[i * 3] = (random(`dx${i}`) - 0.5) * 12;
			pos[i * 3 + 1] = random(`dy${i}`) * 7;
			pos[i * 3 + 2] = (random(`dz${i}`) - 0.5) * 10;
		}
		const geo = new THREE.BufferGeometry();
		geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
		const {c, g} = lienzo(64, 64);
		const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
		gr.addColorStop(0, 'rgba(255,240,220,1)');
		gr.addColorStop(1, 'rgba(255,240,220,0)');
		g.fillStyle = gr;
		g.fillRect(0, 0, 64, 64);
		const mat = new THREE.PointsMaterial({size: 0.05, map: aTextura(c), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending});
		return {geo, mat};
	}, []);
	mat.opacity = 0.55 * opacidad;
	return <points geometry={geo} material={mat} visible={opacidad > 0.01} position={[Math.sin(f / 200) * 0.3, -f * 0.0015, Math.cos(f / 240) * 0.2]} />;
};

// ---------- persona de espaldas (2.5D) ----------
/**
 * Una persona REAL (recorte sin fondo de una foto con licencia libre) sentada frente al ordenador, vista
 * de espaldas. Queda casi en silueta: solo la ilumina el resplandor de la pantalla, que le dibuja el borde
 * (blanco con la página, azul con la pantalla azul, nada cuando se apaga). Se mueve como un títere 2.5D:
 * respira, se inclina para cerrar la página, se agita mientras salen ventanas y se echa atrás con el azul.
 */
const ANCHO_P = 6.0;
const Persona: React.FC<{tex: THREE.Texture; f: number; ev: Ev; luz: {brillo: number; color: string}}> = ({tex, f, ev, luz}) => {
	const {cuerpo, halo, asp, aspH, extra} = useMemo(() => {
		const img = tex.image as HTMLImageElement;
		const W = img.width;
		const H = img.height;
		// cuerpo: el borde de abajo se desvanece (la silla y las piernas se pierden en la sombra)
		const c = document.createElement('canvas');
		c.width = W;
		c.height = H;
		const g = c.getContext('2d')!;
		g.drawImage(img, 0, 0);
		g.globalCompositeOperation = 'destination-in';
		const gr = g.createLinearGradient(0, H * 0.6, 0, H);
		gr.addColorStop(0, 'rgba(0,0,0,1)');
		gr.addColorStop(1, 'rgba(0,0,0,0)');
		g.fillStyle = gr;
		g.fillRect(0, 0, W, H);
		// halo: la silueta desenfocada y blanca, para el resplandor de la pantalla en el contorno
		const pad = Math.round(W * 0.12);
		const h = document.createElement('canvas');
		h.width = W + pad * 2;
		h.height = H + pad * 2;
		const hg = h.getContext('2d')!;
		hg.filter = `blur(${Math.round(W * 0.05)}px)`;
		hg.drawImage(c, pad, pad);
		hg.filter = 'none';
		hg.globalCompositeOperation = 'source-in';
		hg.fillStyle = '#fff';
		hg.fillRect(0, 0, h.width, h.height);
		const t1 = new THREE.CanvasTexture(c);
		t1.colorSpace = THREE.SRGBColorSpace;
		const t2 = new THREE.CanvasTexture(h);
		return {cuerpo: t1, halo: t2, asp: H / W, aspH: h.height / h.width, extra: h.width / W};
	}, [tex]);
	const alto = ANCHO_P * asp;
	// títere 2.5D
	const inclina = iv(f, [ev.clic - 24, ev.clic - 2], [0, 1]) * (1 - iv(f, [ev.azul, ev.azul + 10], [0, 1]));
	const agita = iv(f, [ev.clic + 10, ev.lag], [0, 1]) * (f < ev.azul ? 1 : 0);
	const atras = iv(f, [ev.azul, ev.azul + 9], [0, 1]);
	const x = -1.25 + Math.sin(f * 0.55) * 0.025 * agita + Math.sin(f * 1.3) * 0.012 * agita;
	const z = 6.3 - 0.28 * inclina + 0.4 * atras;
	const y = 2.0 - 0.1 * inclina + 0.05 * atras + Math.sin(f / 22) * 0.012;
	const rx = -0.06 * inclina + 0.05 * atras;
	return (
		<group position={[x, y, z]} rotation={[rx, 0.12, 0.012 * Math.sin(f / 37)]} scale={[1, 1 + Math.sin(f / 22) * 0.004, 1]}>
			{/* resplandor de la pantalla en el contorno (queda detrás del cuerpo) */}
			<mesh position={[0, 0, -0.04]}>
				<planeGeometry args={[ANCHO_P * extra, ANCHO_P * extra * aspH]} />
				<meshBasicMaterial map={halo} color={luz.color} transparent opacity={0.38 * luz.brillo} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
			</mesh>
			{/* el cuerpo, casi en silueta */}
			<mesh>
				<planeGeometry args={[ANCHO_P, alto]} />
				<meshBasicMaterial map={cuerpo} color={[0.085, 0.085, 0.1]} alphaTest={0.45} side={THREE.DoubleSide} />
			</mesh>
		</group>
	);
};

// ---------- cámara ----------
const curva = (pts: number[][]) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
const suaveT = (t: number) => t * t * (3 - 2 * t);
/** Recorre una curva por tramos sincronizados con cuadros clave, sin frenar en cada punto. */
const recorrer = (c: THREE.CatmullRomCurve3, claves: number[], f: number) => {
	const n = claves.length - 1;
	let u = 0;
	if (f <= claves[0]) u = 0;
	else if (f >= claves[n]) u = 1;
	else {
		for (let i = 0; i < n; i++) {
			if (f < claves[i + 1]) {
				u = (i + (f - claves[i]) / Math.max(1, claves[i + 1] - claves[i])) / n;
				break;
			}
		}
	}
	return c.getPoint(Math.min(1, Math.max(0, u)));
};

// ---------- escena ----------
let areaLista = false;

const Post: React.FC<{foco: number}> = ({foco}) => {
	const {gl, scene, camera, size} = useThree();
	const comp = useMemo(() => {
		const rt = new THREE.WebGLRenderTarget(size.width * gl.getPixelRatio(), size.height * gl.getPixelRatio(), {type: THREE.HalfFloatType, samples: 4});
		const c = new EffectComposer(gl, rt);
		c.setPixelRatio(gl.getPixelRatio());
		c.setSize(size.width, size.height);
		c.addPass(new RenderPass(scene, camera));
		const bokeh = new BokehPass(scene, camera, {focus: 10, aperture: 0.0009, maxblur: 0.0065});
		c.addPass(bokeh);
		c.addPass(new UnrealBloomPass(new THREE.Vector2(size.width, size.height), 0.32, 0.45, 0.93));
		c.addPass(new OutputPass());
		return {c, bokeh};
	}, [gl, scene, camera, size.width, size.height]);
	(comp.bokeh.uniforms as Record<string, {value: number}>).focus.value = foco;
	useFrame(() => comp.c.render(), 1);
	return null;
};

const Escena: React.FC<{p: BloqueProps['p']; textura: THREE.CanvasTexture; luz: {brillo: number; color: string}; cursor: [number, number]; persona: THREE.Texture | null}> = ({
	p,
	textura,
	luz,
	cursor,
	persona,
}) => {
	const f = useCurrentFrame();
	const {camera, scene, gl} = useThree();
	const modo: string = p.params.modo ?? 'gancho';
	const dur = p.duracion + (p.trans ?? 0);
	const ev: Ev | undefined = p.params.ev;
	const m = useMemo(() => crearMateriales(), []);
	const area = useMemo(() => {
		if (!areaLista) {
			RectAreaLightUniformsLib.init();
			areaLista = true;
		}
		const l = new THREE.RectAreaLight('#ffffff', 5, 3.2, 2.4);
		l.position.set(0, 2.2, 0.75);
		l.lookAt(0, 2.2, 6);
		return l;
	}, []);
	useEffect(() => {
		const pm = new THREE.PMREMGenerator(gl);
		const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
		scene.environment = env;
		scene.environmentIntensity = 0.28;
		gl.toneMapping = THREE.NeutralToneMapping;
		gl.toneMappingExposure = 1.0;
		gl.shadowMap.type = THREE.PCFSoftShadowMap;
		return () => {
			env.dispose();
			pm.dispose();
		};
	}, [gl, scene]);
	scene.background = new THREE.Color('#0e0e10');

	let pos: THREE.Vector3;
	let mira = new THREE.Vector3(0, 2.2, 0);
	let holandes = 0;
	if (modo === 'gancho' && ev) {
		const claves = [0, ev.clic, ev.lag, ev.azul - 6, ev.azul + 18, Math.max(ev.azul + 19, dur)];
		pos = recorrer(
			curva(
				persona
					? // por encima del hombro de la persona → pasa a su lado → entra en la pantalla
					  [
							[2.5, 5.1, 13.6],
							[2.0, 4.4, 11.0],
							[1.75, 3.5, 7.6],
							[0.8, 2.6, 4.7],
							[0.0, 2.25, 2.7],
							[0.0, 2.22, 2.25],
					  ]
					: [
							[-3.6, 4.4, 15.8],
							[-1.3, 3.3, 10.2],
							[1.1, 2.75, 7.0],
							[0.7, 2.5, 5.4],
							[0.0, 2.25, 2.7],
							[0.0, 2.22, 2.25],
					  ],
			),
			claves,
			f,
		);
		mira = new THREE.Vector3(
			iv(f, [0, ev.clic, ev.lag, ev.azul], persona ? [0.35, 0.15, 0.1, 0] : [-0.3, 0, 0.1, 0]),
			iv(f, [0, ev.azul], [2.0, 2.2]),
			0,
		);
		holandes = iv(f, [ev.clic, ev.lag, ev.azul - 4, ev.azul + 10], [0, 2.5, 5.5, 0]);
		if (f >= ev.lag && f < ev.azul) {
			// cámara «nerviosa» pero continua: ondas lentas, no saltos al azar
			const k = iv(f, [ev.lag, ev.lag + 15], [0, 1]);
			pos.x += (Math.sin(f * 0.37) * 0.05 + Math.sin(f * 0.91) * 0.02) * k;
			pos.y += (Math.cos(f * 0.43) * 0.04 + Math.sin(f * 1.13) * 0.015) * k;
		}
	} else if (modo === 'codigo') {
		pos = recorrer(curva([[1.5, 2.75, 6.2], [0.8, 2.45, 5.1], [0.3, 2.3, 4.3]]), [0, dur * 0.5, dur], f);
		holandes = iv(f, [0, dur], [-2.5, -1]);
	} else {
		pos = recorrer(curva([[0.2, 2.3, 3.9], [-1.0, 2.7, 6.5], [-3.6, 4.0, 13.8]]), [0, dur * 0.45, dur], f);
		mira = new THREE.Vector3(0, iv(f, [0, dur], [2.2, 1.7]), 0);
		holandes = iv(f, [0, dur], [1.5, 0]);
	}
	// respiración de cámara en mano, muy leve
	pos.x += Math.sin(f / 47) * 0.025;
	pos.y += Math.cos(f / 59) * 0.02;
	camera.position.copy(pos);
	const a = (holandes * Math.PI) / 180;
	camera.up.set(Math.sin(a), Math.cos(a), 0);
	camera.lookAt(mira);
	const foco = camera.position.distanceTo(new THREE.Vector3(0, 2.2, 0.3));

	// con la cámara pegada al vidrio, el reflejo de las luces del cuarto se ve como una mancha gris: se apaga
	const reflejo = modo === 'gancho' && ev ? iv(f, [ev.azul - 12, ev.azul + 6], [1, 0]) : 1;
	m.vidrio.opacity = 0.22 * reflejo;
	m.vidrio.envMapIntensity = 1.4 * reflejo;

	area.color.set(luz.color);
	area.intensity = 4.2 * luz.brillo;

	const rx = 3.35 + ((cursor[0] - SW / 2) / SW) * 0.7;
	const rz = 2.75 + ((cursor[1] - SH / 2) / SH) * 0.5;
	return (
		<>
			<hemisphereLight args={['#b9c6dc', '#2a1d12', 0.35]} />
			<spotLight
				position={[-6, 10, 7]}
				angle={0.5}
				penumbra={1}
				intensity={260}
				distance={40}
				decay={1.8}
				color="#ffdcb0"
				castShadow
				shadow-mapSize-width={2048}
				shadow-mapSize-height={2048}
				shadow-bias={-0.0002}
				shadow-normalBias={0.02}
			/>
			{/* contraluz frío que dibuja el contorno */}
			<spotLight position={[7, 7, -7]} angle={0.6} penumbra={0.8} intensity={160} distance={30} decay={1.6} color="#7f9dff" />
			<primitive object={area} />
			{/* fondo de estudio */}
			<mesh position={[0, 6, -26]} material={m.fondo}>
				<planeGeometry args={[110, 70]} />
			</mesh>
			{/* escritorio */}
			<Caja p={[0, -0.16, 0.6]} s={[13.5, 0.32, 7.6]} m={m.madera} r={0.05} />
			<Monitor textura={textura} m={m} f={f} />
			<Teclado m={m} />
			<Raton x={rx} z={rz} m={m} />
			<Torre f={f} m={m} />
			<Altavoz p={[2.95, 0, -0.9]} m={m} rot={-0.25} />
			<Taza m={m} />
			{/* hoja impresa, disquetes y un CD */}
			<mesh position={[-2.6, 0.005, 2.5]} rotation={[-Math.PI / 2, 0, 0.32]} material={m.papel} receiveShadow>
				<planeGeometry args={[1.3, 1.75]} />
			</mesh>
			{[0, 1, 2].map((i) => (
				<Caja key={i} p={[-2.25 + i * 0.03, 0.03 + i * 0.045, 1.25 - i * 0.02]} s={[0.75, 0.04, 0.78]} m={i === 1 ? m.oscuro : m.goma} r={0.01} rot={[0, 0.2 + i * 0.12, 0]} />
			))}
			<mesh position={[2.15, 0.012, 1.45]} rotation={[0, 0.4, 0]} material={m.cd} receiveShadow>
				<cylinderGeometry args={[0.6, 0.6, 0.015, 64]} />
			</mesh>
			{persona && ev && <Persona tex={persona} f={f} ev={ev} luz={luz} />}
			{/* el polvo se apaga cuando la cámara llega al vidrio: una mota pegada a la lente se ve como una mancha */}
			<Polvo3D f={f} opacidad={modo === 'gancho' && ev ? iv(f, [ev.azul - 20, ev.azul - 4], [1, 0]) : 1} />
			<Post foco={foco} />
		</>
	);
};

/**
 * Ordenador de 2002 en 3D. modo: gancho (la broma en acción) · codigo (cómo funcionaba) · final (se apaga).
 * ARRANQUE (gancho con "persona" y "apagar"): una persona real de espaldas intenta cerrar la página, salen
 * ventanas sin parar, la cámara entra en la pantalla con el azul, el tubo se apaga y recién ahí habla la voz.
 */
export const Ordenador3D: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const {width, height, fps} = useVideoConfig();
	const rp = rec(ep, p.params.persona);
	const persona = useTexturaLibre(rp?.src ? staticFile(rp.src) : null);
	const apagar: number | undefined = p.params.apagarFrame;
	const negro = p.params.apagar && apagar !== undefined ? iv(f, [apagar + 10, apagar + 24], [0, 1]) : 0;
	const {lienzo: lz, textura} = useMemo(() => {
		const c = document.createElement('canvas');
		c.width = SW * ESC;
		c.height = SH * ESC;
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		t.anisotropy = 8;
		return {lienzo: c, textura: t};
	}, []);
	const luz = pintar(lz, p.params.modo ?? 'gancho', f, fps, p.duracion, p.params.ev, p.params.apagarFrame);
	textura.needsUpdate = true;
	return (
		<AbsoluteFill style={{backgroundColor: '#0e0e10'}}>
			<ThreeCanvas width={width} height={height} shadows camera={{fov: 34, near: 0.1, far: 200, position: [0, 3, 14]}} gl={{antialias: false}}>
				<Escena p={p} textura={textura} luz={luz} cursor={luz.cursor} persona={persona} />
			</ThreeCanvas>
			<Vineta fuerza={0.55} />
			<div
				style={{
					position: 'absolute',
					top: 36,
					right: 44,
					fontFamily: F.mono,
					fontSize: 20,
					letterSpacing: 4,
					color: 'rgba(237,237,240,0.5)',
				}}
			>
				RECREACIÓN
			</div>
			{/* después del apagado queda negro: ahí empieza la voz */}
			{negro > 0 && <AbsoluteFill style={{backgroundColor: '#000', opacity: negro}} />}
		</AbsoluteFill>
	);
};
