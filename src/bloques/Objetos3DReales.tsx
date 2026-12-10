/**
 * Objetos 3D reales hechos con Three.js sobre <Estudio3D> (luz de estudio, sombras suaves, reflejos).
 * Reemplazan a las versiones en CSS 3D de Objeto3D para "moneda", "laptop" y "maqueta" (mismos params).
 */
import React, {useMemo} from 'react';
import {Easing, interpolate, staticFile} from 'remotion';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import {Icono} from '../comun/Iconos';
import {cubrir, Estudio3D, imagenFoto, imagenIcono, proyectar, useLienzo3D, type Camara3D} from '../comun/Estudio3D';
import {CL, rec} from '../comun/util';
import {F} from '../marca';
import type {Episodio} from '../tipos';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Prm = Record<string, any>;
const ROJO = '#e0141c';
const frena = Easing.bezier(0.16, 1, 0.3, 1);
const urlDe = (ep: Episodio, img?: string) => {
	const r = rec(ep, img);
	return r?.src ? staticFile(r.src) : null;
};

// ------------------------------------------------------------------------------------------- moneda
/** Cara de la moneda: oro con un relieve (ícono o foto en un círculo). `espejo` para la cara de atrás. */
const caraMoneda = (url: string | null, icono: string, espejo: boolean, relieve: boolean) => async () => {
	const N = 1024;
	const cv = document.createElement('canvas');
	cv.width = cv.height = N;
	const g = cv.getContext('2d')!;
	if (espejo) {
		g.translate(N, 0);
		g.scale(-1, 1);
	}
	if (relieve) {
		// mapa de relieve: gris medio, el borde y el dibujo en blanco (salen hacia afuera)
		g.fillStyle = '#6a6a6a';
		g.fillRect(0, 0, N, N);
		g.strokeStyle = '#fff';
		g.lineWidth = 34;
		g.beginPath();
		g.arc(N / 2, N / 2, N * 0.455, 0, Math.PI * 2);
		g.stroke();
		g.lineWidth = 6;
		g.beginPath();
		g.arc(N / 2, N / 2, N * 0.40, 0, Math.PI * 2);
		g.stroke();
		if (!url) g.drawImage(await imagenIcono(icono, 560, '#ffffff', 2.4), N / 2 - 280, N / 2 - 280);
		return cv;
	}
	const fondo = g.createRadialGradient(N * 0.38, N * 0.32, N * 0.05, N / 2, N / 2, N * 0.55);
	fondo.addColorStop(0, '#ffe7a0');
	fondo.addColorStop(0.55, '#e3a72c');
	fondo.addColorStop(1, '#9a6510');
	g.fillStyle = fondo;
	g.fillRect(0, 0, N, N);
	if (url) {
		g.save();
		g.beginPath();
		g.arc(N / 2, N / 2, N * 0.39, 0, Math.PI * 2);
		g.clip();
		g.filter = 'sepia(1) saturate(1.6) brightness(0.95)';
		cubrir(g, await imagenFoto(url), N * 0.11, N * 0.11, N * 0.78, N * 0.78);
		g.restore();
	} else {
		g.globalAlpha = 0.85;
		g.drawImage(await imagenIcono(icono, 560, '#7a4c06', 2.4), N / 2 - 280 + 6, N / 2 - 280 + 8);
		g.globalAlpha = 1;
		g.drawImage(await imagenIcono(icono, 560, '#fff1c2', 2.4), N / 2 - 280, N / 2 - 280);
	}
	return cv;
};

const MonedaMalla: React.FC<{prm: Prm; ep: Episodio; f: number}> = ({prm, ep, f}) => {
	const url = urlDe(ep, prm.img);
	const icono: string = prm.icono ?? 'bitcoin';
	const clave = `${url}${icono}`;
	// las caras son círculos planos (su textura queda derecha); el cilindro es solo el cuerpo de oro
	const cara = useLienzo3D(caraMoneda(url, icono, false, false), `mf${clave}`);
	const relieve = useLienzo3D(caraMoneda(url, icono, false, true), `rf${clave}`, false);
	const matCara = useMemo(
		() => (cara && relieve ? new THREE.MeshStandardMaterial({map: cara, bumpMap: relieve, bumpScale: 2.2, metalness: 0.92, roughness: 0.27}) : null),
		[cara, relieve],
	);
	if (!matCara) return null;
	const entra = interpolate(f, [0, 22], [0, 1], {...CL, easing: frena});
	return (
		<group position={[0, 0.25 + Math.sin(f / 25) * 0.07 - (1 - entra) * 0.8, 0]} rotation={[0.08, f * 0.035, 0]} scale={0.6 + 0.4 * entra}>
			<mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
				<cylinderGeometry args={[1.55, 1.55, 0.2, 128, 1]} />
				<meshStandardMaterial color="#d29a2c" metalness={1} roughness={0.3} />
			</mesh>
			<mesh position={[0, 0, 0.101]} material={matCara}>
				<circleGeometry args={[1.55, 128]} />
			</mesh>
			<mesh position={[0, 0, -0.101]} rotation={[0, Math.PI, 0]} material={matCara}>
				<circleGeometry args={[1.55, 128]} />
			</mesh>
			{/* canto estriado: un anillo un poco más grande */}
			<mesh rotation={[0, 0, 0]} castShadow>
				<torusGeometry args={[1.55, 0.06, 16, 128]} />
				<meshStandardMaterial color="#e2ab3c" metalness={1} roughness={0.25} />
			</mesh>
		</group>
	);
};

/** Anillo rojo punteado que gira alrededor (piezas chicas que brillan). */
const AnilloRojo: React.FC<{f: number; radio: number}> = ({f, radio}) => {
	const n = 72;
	const piezas = useMemo(() => Array.from({length: n}, (_, i) => (i / n) * Math.PI * 2), []);
	return (
		<group position={[0, 0.25, 0]} rotation={[1.28, 0, 0.12]}>
			<group rotation={[0, 0, f * 0.012]}>
				{piezas.map((a, i) => (
					<mesh key={i} position={[Math.cos(a) * radio, Math.sin(a) * radio, 0]} rotation={[0, 0, a + Math.PI / 2]}>
						<boxGeometry args={[0.13, 0.035, 0.035]} />
						<meshBasicMaterial color="#ff2a2a" toneMapped={false} />
					</mesh>
				))}
			</group>
		</group>
	);
};

export const Moneda3D: React.FC<{prm: Prm; ep: Episodio; f: number; dur: number}> = ({prm, ep, f, dur}) => {
	const camara: Camara3D = {pos: [0, 0.9, 9.5], mira: [0, 0.2, 0], fov: 30, orbita: 8, acerca: 0.07};
	return (
		<Estudio3D
			camara={camara}
			dur={dur}
			pisoY={-1.9}
			encima={
				prm.lados && (
					<>
						<div style={{position: 'absolute', left: 200, top: 400}}>
							<Icono nombre="usuario" tam={240} color="#fff" />
						</div>
						<div style={{position: 'absolute', right: 200, top: 400}}>
							<Icono nombre="usuario" tam={240} color="#fff" />
						</div>
					</>
				)
			}
		>
			<MonedaMalla prm={prm} ep={ep} f={f} />
			<AnilloRojo f={f} radio={3.1} />
		</Estudio3D>
	);
};

// ------------------------------------------------------------------------------------------- laptop
const teclado = () => async () => {
	const cv = document.createElement('canvas');
	cv.width = 1600;
	cv.height = 1000;
	const g = cv.getContext('2d')!;
	g.fillStyle = '#b9bcc2';
	g.fillRect(0, 0, 1600, 1000);
	// teclas: 6 filas
	const filas = [14, 14, 13, 12, 11, 8];
	filas.forEach((n, r) => {
		const w = 1440 / 14;
		for (let i = 0; i < n; i++) {
			const ancho = r === 5 && i === 3 ? w * 5 : w;
			const x = 80 + i * w + (r === 5 && i > 3 ? w * 4 : 0) + (14 - n) * w * 0.25;
			g.fillStyle = '#1d1e22';
			g.beginPath();
			g.roundRect(x + 5, 60 + r * 92, ancho - 10, 80, 10);
			g.fill();
		}
	});
	// panel táctil
	g.fillStyle = '#a9adb4';
	g.beginPath();
	g.roundRect(560, 640, 480, 300, 18);
	g.fill();
	return cv;
};

const pantalla = (url: string | null) => async () => {
	const cv = document.createElement('canvas');
	cv.width = 1600;
	cv.height = 1000;
	const g = cv.getContext('2d')!;
	g.fillStyle = '#0d5fb5';
	g.fillRect(0, 0, 1600, 1000);
	if (url) cubrir(g, await imagenFoto(url), 0, 0, 1600, 1000);
	return cv;
};

const pantallaRoja = (texto: string) => async () => {
	const cv = document.createElement('canvas');
	cv.width = 1600;
	cv.height = 1000;
	const g = cv.getContext('2d')!;
	const fondo = g.createRadialGradient(800, 460, 100, 800, 500, 900);
	fondo.addColorStop(0, '#d0121a');
	fondo.addColorStop(1, '#7a0005');
	g.fillStyle = fondo;
	g.fillRect(0, 0, 1600, 1000);
	g.drawImage(await imagenIcono('candado', 300, '#ffffff', 1.8), 650, 220);
	if (texto) {
		const fuente = `800 64px "${F.texto}"`;
		await document.fonts.load(fuente);
		g.font = fuente;
		g.fillStyle = '#fff';
		g.textAlign = 'center';
		g.fillText(texto, 800, 680);
	}
	return cv;
};

const LaptopMalla: React.FC<{prm: Prm; ep: Episodio; f: number}> = ({prm, ep, f}) => {
	const url = urlDe(ep, prm.img);
	const texTeclado = useLienzo3D(teclado(), 'teclado');
	const texPantalla = useLienzo3D(pantalla(url), `pant${url}`);
	const texRoja = useLienzo3D(pantallaRoja(prm.texto ?? ''), `roja${prm.texto}`);
	const geos = useMemo(
		() => ({base: new RoundedBoxGeometry(3.4, 0.12, 2.3, 4, 0.06), tapa: new RoundedBoxGeometry(3.4, 2.2, 0.08, 4, 0.04)}),
		[],
	);
	if (!texTeclado || !texPantalla || !texRoja) return null;
	const rojo: {enFrame?: number} | undefined = prm.rojo;
	const kr = rojo ? interpolate(f, [rojo.enFrame ?? 40, (rojo.enFrame ?? 40) + 10], [0, 1], CL) : 0;
	// la tapa se abre al empezar (de casi cerrada a 100°)
	const abre = interpolate(f, [0, 34], [1.35, -0.2], {...CL, easing: Easing.bezier(0.3, 0, 0.2, 1)});
	const aluminio = <meshStandardMaterial color="#c9ccd2" metalness={0.85} roughness={0.32} />;
	return (
		<group position={[0, 0, 0]}>
			<mesh geometry={geos.base} position={[0, 0.06, 0]} castShadow receiveShadow>
				{aluminio}
			</mesh>
			<mesh position={[0, 0.121, 0.08]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
				<planeGeometry args={[3.1, 1.94]} />
				<meshStandardMaterial map={texTeclado} metalness={0.3} roughness={0.55} />
			</mesh>
			{/* tapa con bisagra en el borde de atrás */}
			<group position={[0, 0.12, -1.13]} rotation={[abre, 0, 0]}>
				<mesh geometry={geos.tapa} position={[0, 1.1, -0.04]} castShadow>
					{aluminio}
				</mesh>
				<mesh position={[0, 1.12, 0.002]}>
					<planeGeometry args={[3.28, 2.08]} />
					<meshStandardMaterial color="#0b0b0d" metalness={0.2} roughness={0.15} />
				</mesh>
				<mesh position={[0, 1.14, 0.004]}>
					<planeGeometry args={[3.08, 1.92]} />
					<meshStandardMaterial map={texPantalla} emissiveMap={texPantalla} emissive="#ffffff" emissiveIntensity={0.85} roughness={0.12} metalness={0} />
				</mesh>
				{kr > 0 && (
					<mesh position={[0, 1.14, 0.006]}>
						<planeGeometry args={[3.08, 1.92]} />
						<meshStandardMaterial map={texRoja} emissiveMap={texRoja} emissive="#ffffff" emissiveIntensity={0.95} roughness={0.12} transparent opacity={kr} />
					</mesh>
				)}
			</group>
		</group>
	);
};

export const Laptop3D: React.FC<{prm: Prm; ep: Episodio; f: number; dur: number}> = ({prm, ep, f, dur}) => (
	<Estudio3D claro camara={{pos: [3.2, 2.7, 6.4], mira: [0, 0.75, 0], fov: 30, orbita: 14, acerca: 0.08}} dur={dur} pisoY={0}>
		<LaptopMalla prm={prm} ep={ep} f={f} />
	</Estudio3D>
);

// ------------------------------------------------------------------------------------------ maqueta
type Bloque = {x?: number; z?: number; w?: number; d?: number; h?: number; texto?: string; enFrame?: number};
const bloquesDe = (prm: Prm): Bloque[] =>
	prm.bloques ?? [
		{x: -260, z: 0, w: 380, d: 300, h: 260},
		{x: 200, z: -40, w: 300, d: 360, h: 420},
	];

export const Maqueta3D: React.FC<{prm: Prm; f: number; dur: number}> = ({prm, f, dur}) => {
	const bloques = bloquesDe(prm);
	const camara: Camara3D = {pos: [7, 9.5, 16], mira: [0, 1.4, 0], fov: 30, orbita: 16, acerca: 0.07};
	const crece = (b: Bloque, i: number) => interpolate(f, [b.enFrame ?? i * 8, (b.enFrame ?? i * 8) + 22], [0.02, 1], {...CL, easing: frena});
	const etiquetas = bloques.map((b, i) => {
		if (!b.texto) return null;
		const a = (b.enFrame ?? i * 8) + 20;
		const k = interpolate(f, [a, a + 14], [0, 1], {...CL, easing: frena});
		const x = (b.x ?? 0) / 100;
		const z = (b.z ?? 0) / 100;
		const h = (b.h ?? 300) / 100;
		const arriba = proyectar([x, h, z], f, dur, camara);
		const punta = proyectar([x, h + 1.0 + (i % 2) * 0.55, z], f, dur, camara);
		const yl = arriba.y + (punta.y - arriba.y) * k;
		return (
			<React.Fragment key={i}>
				<svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: k}}>
					<line x1={arriba.x} y1={arriba.y} x2={punta.x} y2={yl} stroke={ROJO} strokeWidth={4} style={{filter: `drop-shadow(0 0 6px ${ROJO})`}} />
				</svg>
				<div style={{position: 'absolute', left: punta.x, top: yl - 30, transform: 'translate(-50%, -100%)', opacity: k, background: '#0b0b0c', color: '#fff', fontFamily: F.texto, fontWeight: 800, fontSize: 30, letterSpacing: 2, padding: '10px 18px', whiteSpace: 'nowrap', textTransform: 'uppercase'}}>
					{b.texto}
				</div>
			</React.Fragment>
		);
	});
	return (
		<Estudio3D claro azulejos camara={camara} dur={dur} pisoY={0} encima={etiquetas}>
			{bloques.map((b, i) => {
				const k = crece(b, i);
				const w = (b.w ?? 300) / 100;
				const d = (b.d ?? 300) / 100;
				const h = ((b.h ?? 300) / 100) * k;
				return (
					<mesh key={i} position={[(b.x ?? 0) / 100, h / 2, (b.z ?? 0) / 100]} castShadow receiveShadow>
						<boxGeometry args={[w, h, d]} />
						<meshStandardMaterial color="#d8d9de" roughness={0.78} metalness={0} />
					</mesh>
				);
			})}
		</Estudio3D>
	);
};
