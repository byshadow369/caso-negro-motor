import React, {useMemo} from 'react';
import {AbsoluteFill, Easing, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Polvo, Vineta} from '../comun/Escena';
import {rec, useTextura} from '../comun/util';
import type {BloqueProps, Recurso} from '../tipos';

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
 */

const FOV = 38;
const K = 2 * Math.tan(((FOV / 2) * Math.PI) / 180); // alto visible = K · distancia
type V3 = [number, number, number];
const NEUTRO: V3 = [0, 0, 9.2];
const MOVS: Record<string, [V3, V3]> = {
	pushin: [[0, 0, 9.6], [0, 0.05, 7.1]],
	pullout: [[0, 0.05, 7.1], [0, 0, 9.6]],
	'paneo-izq': [[0.9, 0, 8.9], [-0.9, 0, 8.9]],
	'paneo-der': [[-0.9, 0, 8.9], [0.9, 0, 8.9]],
	sube: [[0, -0.6, 8.9], [0, 0.6, 8.9]],
	baja: [[0, 0.6, 8.9], [0, -0.6, 8.9]],
	orbita: [[-1.3, 0.15, 9.1], [1.3, -0.05, 8.5]],
	fijo: [[-0.12, 0, 9.25], [0.12, 0, 9.05]],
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
	sombra?: boolean;
	brillo?: number;
	foco?: boolean;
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
uniform float uBias, uBrillo, uOpac;
uniform vec3 uTinte;
varying vec2 vUv;
void main() {
	vec4 c = texture2D(uMapa, vUv, uBias);
	if (c.a * uOpac < 0.004) discard;
	gl_FragColor = vec4(c.rgb * uBrillo * uTinte, c.a * uOpac);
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
			uT: {value: 0},
			uResp: {value: 0},
			uBal: {value: 0},
			uCab: {value: 0},
			uW: {value: w},
			uH: {value: h},
		},
	});

/** Prepara la imagen de una capa: tapa caras marcadas y, si es papel, le pone borde rasgado. */
const lienzoCapa = (img: HTMLImageElement, r: Recurso, papel: boolean, semilla: string) => {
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
	// personas reales: franja negra sobre los ojos (caras marcadas por recursos.py)
	g.fillStyle = '#000';
	for (const k of r.caras ?? []) {
		g.fillRect(m + k[0] * iw, m + (k[1] + k[3] * 0.28) * ih, k[2] * iw, k[3] * 0.3 * ih);
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.NoColorSpace;
	t.generateMipmaps = true;
	t.minFilter = THREE.LinearMipmapLinearFilter;
	t.anisotropy = 4;
	return {t, w: c.width, h: c.height, hFoto: ih};
};

type Estado = {f: number; fps: number; inicio: V3; zFoco: number; apertura: number; brillo: number};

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

const CapaMalla: React.FC<{c: Capa; r: Recurso; e: Estado; k: number}> = ({c, r, e, k}) => {
	const base = useTextura(staticFile(r.src!), false);
	const prep = useMemo(() => (base ? lienzoCapa(base.image as HTMLImageElement, r, !!c.papel, `${c.img}${k}`) : null), [base, r, c.papel, c.img, k]);
	const z = c.z ?? 1.5 + k * 0.8;
	const d = e.inicio[2] - z;
	const px = (K * d) / 1080; // unidades por px de pantalla a esa distancia
	// alto = el de la foto; el borde de papel se suma por fuera
	const alto = (c.alto ?? 760) * px * (prep ? prep.h / prep.hFoto : 1);
	const ancho = prep ? (alto * prep.w) / prep.h : alto * 0.6;
	const geo = useMemo(() => new THREE.PlaneGeometry(ancho, alto, 24, 48), [ancho, alto]);
	const mat = useMemo(() => (prep ? material(prep.t, null, ancho, alto) : null), [prep, ancho, alto]);
	const sombraMat = useMemo(() => {
		if (!prep) return null;
		const m = material(prep.t, null, ancho, alto);
		m.uniforms.uTinte.value = new THREE.Color(0, 0, 0);
		return m;
	}, [prep, ancho, alto]);
	if (!mat || !sombraMat) return null;
	const d0 = e.f - (c.enFrame ?? 0);
	if (d0 < 0) return null;
	const entra = Easing.bezier(0.16, 1, 0.3, 1)(Math.min(1, d0 / 18));
	const pins = new Set(Array.isArray(c.pin) ? c.pin : c.pin ? [c.pin] : []);
	const todo = pins.has('persona');
	const fu = c.fuerza ?? 1;
	const t = e.f / e.fps + k * 1.7;
	for (const m of [mat, sombraMat]) {
		m.uniforms.uT.value = t;
		m.uniforms.uResp.value = (todo || pins.has('respira') ? 1 : 0) * fu;
		m.uniforms.uBal.value = (todo || pins.has('balanceo') ? 1 : 0) * fu;
		m.uniforms.uCab.value = (todo || pins.has('cabeza') ? 1 : 0) * fu;
	}
	mat.uniforms.uBias.value = desenfoque(z, e) + (1 - entra) * 3;
	mat.uniforms.uBrillo.value = e.brillo * (c.brillo ?? 1);
	mat.uniforms.uOpac.value = entra;
	sombraMat.uniforms.uBias.value = 3.2;
	sombraMat.uniforms.uOpac.value = entra * 0.55;
	const x = e.inicio[0] + (c.x ?? 0) * px;
	const y = e.inicio[1] - (c.y ?? 0) * px - (1 - entra) * alto * 0.08;
	const giro = ((c.giro ?? 0) * Math.PI) / 180;
	const conSombra = c.sombra ?? !!c.papel;
	return (
		<group position={[x, y, z]} rotation={[0, 0, giro]} scale={[c.espejo ? -1 : 1, 1, 1]}>
			{conSombra && <mesh geometry={geo} material={sombraMat} position={[alto * 0.025, -alto * 0.035, -0.02]} renderOrder={1 + z * 10 - 0.5} />}
			<mesh geometry={geo} material={mat} renderOrder={1 + z * 10} />
		</group>
	);
};

const Mundo: React.FC<{p: BloqueProps['p']; recursos: Record<string, Recurso>}> = ({p, recursos}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const {camera} = useThree();
	const dur = Math.max(1, p.duracion + p.trans);
	const cam: Camara = p.params.camara ?? {};
	const capas: Capa[] = p.params.capas ?? [];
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
	camera.position.set(pos[0] + sx, pos[1] + sy, pos[2]);
	if (cam.mov === 'orbita') camera.lookAt(0, 0, 0);
	else camera.lookAt(pos[0] * 0.25 + sx, pos[1] * 0.25 + sy, 0);
	camera.rotateZ(roll);

	// rack focus: el foco va de una capa a otra cuando se dice la palabra
	const zDe = (c: number | 'fondo') => (c === 'fondo' ? 0 : capas[c]?.z ?? 1.5 + c * 0.8);
	const inicial = capas.findIndex((c) => c.foco);
	let zFoco = capas.length === 0 ? 0 : inicial >= 0 ? zDe(inicial) : Math.max(...capas.map((c, k) => c.z ?? 1.5 + k * 0.8));
	for (const ev of cam.foco ?? []) {
		const d = f - (ev.enFrame ?? 0);
		if (d > 0) zFoco += (zDe(ev.capa) - zFoco) * Easing.bezier(0.45, 0, 0.55, 1)(Math.min(1, d / 20));
	}
	const e: Estado = {f, fps, inicio: A, zFoco, apertura: capas.length ? cam.apertura ?? 1 : 0, brillo: p.params.brillo ?? 1};
	// el fondo tiene que tapar todo el cuadro en cualquier punto del movimiento
	const dMax = Math.max(A[2], B[2]) + 0.3;
	const alto = K * dMax + 2 * Math.max(Math.abs(A[1]), Math.abs(B[1])) + 0.8;
	const ancho = (K * dMax * 16) / 9 + 2 * Math.max(Math.abs(A[0]), Math.abs(B[0])) + 1.2;
	const rf = recursos[p.params.fondo];
	return (
		<>
			{rf?.src && <Placa r={rf} e={e} ancho={ancho} alto={alto} />}
			{capas.map((c, k) => {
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
	const falta = !rec(ep, p.params.fondo)?.src;
	const parp = luz?.parpadeo ? 0.85 + 0.15 * Math.sin(f * 0.9) * Math.sin(f * 0.37 + 1) : 1;
	return (
		<AbsoluteFill style={{background: '#050608'}}>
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
			{p.params.polvo !== false && <Polvo ancho={1920} alto={1080} n={28} />}
			<Vineta fuerza={0.72} />
		</AbsoluteFill>
	);
};
