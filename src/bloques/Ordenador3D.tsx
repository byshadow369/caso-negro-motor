import React, {useMemo} from 'react';
import {AbsoluteFill, random, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Polvo, Vineta} from '../comun/Escena';
import {iv} from '../comun/util';
import {
	dibujarAzul,
	dibujarCodigo,
	dibujarCRT,
	dibujarCursor,
	dibujarEscritorio,
	dibujarIdiota,
	dibujarVentana,
	invertido,
	posVentanas,
} from '../comun/pantalla';
import type {BloqueProps} from '../tipos';

const SW = 1024;
const SH = 768;
const BEIGE = '#d4ccb6';
const BEIGE_OSC = '#a9a08a';

type Ev = {cursor: number; clic: number; ventanas: number[]; lag: number; azul: number};

// ---------- contenido de la pantalla ----------
const VENT = {x: 110, y: 50, w: 800, h: 600};
const tbP = Math.max(14, VENT.h * 0.075);
const bsP = tbP * 0.78;
const XCERRAR = {x: VENT.x + VENT.w - bsP - 4 + bsP / 2, y: VENT.y + (tbP - bsP) / 2 + bsP / 2};

/** Dibuja la pantalla del cuadro f. Devuelve brillo (0..1) y color de la luz que emite. */
const pintar = (g: CanvasRenderingContext2D, modo: string, f: number, fps: number, dur: number, ev?: Ev, apagar?: number) => {
	let brillo = 0.6;
	let color = '#dfe8ff';
	let cursor: [number, number] = [820, 640];
	if (modo === 'gancho' && ev) {
		// durante el «lag» el tiempo avanza a tirones
		const te = f >= ev.lag && f < ev.azul ? ev.lag + Math.floor((f - ev.lag) / 5) * 1.6 : f;
		const t = te / fps;
		if (f >= ev.azul) {
			dibujarAzul(g, SW, SH);
			brillo = 0.75;
			color = '#2a3cff';
		} else {
			dibujarEscritorio(g, SW, SH);
			dibujarVentana(g, VENT.x, VENT.y, VENT.w, VENT.h, {t, url: 'http://www.youareanidiot.org/', activa: f < ev.clic});
			const vw = 300;
			const vh = 230;
			const lista = posVentanas(ev.ventanas, te, SW, SH - 42, vw, vh);
			if (f >= ev.lag) {
				// estelas: el sistema ya no alcanza a redibujar
				for (const k of [4, 3, 2, 1]) {
					for (const v of posVentanas(ev.ventanas, te - k * 3, SW, SH - 42, vw, vh)) {
						dibujarVentana(g, v.x, v.y, vw, vh, {t: t - k * 0.1, activa: false});
					}
				}
			}
			lista.forEach((v, k) => dibujarVentana(g, v.x, v.y, vw, vh, {t: t + v.i * 0.13, activa: k === lista.length - 1}));
			// cursor: va a la X, hace clic y después se mueve con desesperación
			const ida = iv(f, [ev.cursor, ev.clic - 3], [0, 1]);
			cursor = [820 + (XCERRAR.x - 820) * ida, 640 + (XCERRAR.y - 640) * ida - Math.sin(ida * Math.PI) * 60];
			if (f > ev.clic + 4) {
				const k = (f - ev.clic) / fps;
				cursor = [XCERRAR.x + Math.sin(k * 7) * 140 * Math.min(1, k), XCERRAR.y + 180 * Math.min(1, k) + Math.cos(k * 5.3) * 90 * Math.min(1, k)];
			}
			const inv = invertido(t);
			brillo = inv ? 0.35 : 1.0;
			color = inv ? '#8aa0ff' : '#f4f7ff';
			if (f >= ev.lag) {
				brillo *= 0.6 + 0.4 * random(`lagb${Math.floor(f / 2)}`);
			}
		}
		if (f < ev.azul) dibujarCursor(g, cursor[0], cursor[1], 1.6, f >= ev.clic - 6 && f < ev.clic + 4);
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
		brillo = inv ? 0.35 : 1;
		color = inv ? '#8aa0ff' : '#f4f7ff';
	}
	dibujarCRT(g, SW, SH, f / fps);
	// apagado del tubo: la imagen se aplasta en una línea y luego en un punto
	if (apagar !== undefined && f >= apagar) {
		const k = (f - apagar) / 10;
		const img = g.getImageData(0, 0, SW, SH);
		g.fillStyle = '#000';
		g.fillRect(0, 0, SW, SH);
		if (k < 1) {
			const alto = Math.max(4, SH * (1 - k) ** 3);
			const tmp = document.createElement('canvas');
			tmp.width = SW;
			tmp.height = SH;
			tmp.getContext('2d')!.putImageData(img, 0, 0);
			g.drawImage(tmp, 0, (SH - alto) / 2, SW, alto);
		} else if (k < 2) {
			const r = 30 * (2 - k);
			const p = g.createRadialGradient(SW / 2, SH / 2, 0, SW / 2, SH / 2, r);
			p.addColorStop(0, '#fff');
			p.addColorStop(1, 'rgba(255,255,255,0)');
			g.fillStyle = p;
			g.fillRect(0, 0, SW, SH);
		}
		brillo *= Math.max(0, 1 - k);
	}
	return {brillo, color, cursor};
};

// ---------- modelos ----------
const Mat: React.FC<{c: string; r?: number; m?: number}> = ({c, r = 0.55, m = 0}) => <meshStandardMaterial color={c} roughness={r} metalness={m} />;

const Caja: React.FC<{p: [number, number, number]; s: [number, number, number]; c: string; r?: number; rot?: [number, number, number]}> = ({p, s, c, r, rot}) => (
	<mesh position={p} rotation={rot} castShadow receiveShadow>
		<boxGeometry args={s} />
		<Mat c={c} r={r} />
	</mesh>
);

const Monitor: React.FC<{textura: THREE.CanvasTexture}> = ({textura}) => {
	const pantalla = useMemo(() => {
		const g = new THREE.PlaneGeometry(3.2, 2.4, 32, 24);
		const pos = g.attributes.position as THREE.BufferAttribute;
		for (let i = 0; i < pos.count; i++) {
			const x = pos.getX(i) / 1.6;
			const y = pos.getY(i) / 1.2;
			pos.setZ(i, 0.09 * (1 - x * x) * (1 - y * y));
		}
		g.computeVertexNormals();
		return g;
	}, []);
	return (
		<group position={[0, 2.15, 0]}>
			{/* marco frontal en 4 piezas alrededor del vidrio */}
			<Caja p={[0, 1.5, 0.25]} s={[4.1, 0.62, 0.5]} c={BEIGE} />
			<Caja p={[0, -1.55, 0.25]} s={[4.1, 0.72, 0.5]} c={BEIGE} />
			<Caja p={[-1.87, 0, 0.25]} s={[0.36, 2.5, 0.5]} c={BEIGE} />
			<Caja p={[1.87, 0, 0.25]} s={[0.36, 2.5, 0.5]} c={BEIGE} />
			{/* bisel interior oscuro */}
			<Caja p={[0, 0, 0.05]} s={[3.5, 2.7, 0.3]} c="#1b1a18" r={0.4} />
			{/* tubo trasero */}
			<Caja p={[0, 0.05, -1.05]} s={[3.8, 3.3, 1.7]} c={BEIGE_OSC} />
			<Caja p={[0, 0.0, -2.35]} s={[2.6, 2.3, 1.2]} c={BEIGE_OSC} />
			{/* rejillas de ventilación */}
			{new Array(7).fill(0).map((_, i) => (
				<Caja key={i} p={[-1.2 + i * 0.4, 1.71, -1.2]} s={[0.22, 0.02, 1.1]} c="#5e5747" />
			))}
			{/* vidrio con la imagen */}
			<mesh geometry={pantalla} position={[0, 0.05, 0.22]}>
				<meshBasicMaterial map={textura} toneMapped={false} />
			</mesh>
			{/* botones y luz de encendido */}
			<Caja p={[1.45, -1.62, 0.52]} s={[0.22, 0.12, 0.06]} c="#bdb49d" />
			<mesh position={[1.1, -1.62, 0.52]}>
				<sphereGeometry args={[0.045, 12, 8]} />
				<meshBasicMaterial color="#6dff7a" toneMapped={false} />
			</mesh>
			{/* pie */}
			<mesh position={[0, -2.0, -0.6]} castShadow receiveShadow>
				<cylinderGeometry args={[1.1, 1.3, 0.3, 32]} />
				<Mat c={BEIGE_OSC} />
			</mesh>
			{/* notas pegadas al marco */}
			<mesh position={[-1.75, 1.3, 0.51]} rotation={[0, 0, 0.12]}>
				<planeGeometry args={[0.5, 0.5]} />
				<meshStandardMaterial color="#f4e06d" roughness={0.9} />
			</mesh>
			<mesh position={[1.82, -1.05, 0.51]} rotation={[0, 0, -0.18]}>
				<planeGeometry args={[0.42, 0.42]} />
				<meshStandardMaterial color="#9fe2f0" roughness={0.9} />
			</mesh>
		</group>
	);
};

const Teclado: React.FC = () => (
	<group position={[0, 0.12, 2.75]} rotation={[0.06, 0, 0]}>
		<Caja p={[0, 0, 0]} s={[4.4, 0.18, 1.45]} c={BEIGE} />
		{new Array(5).fill(0).flatMap((_, fila) =>
			new Array(fila === 4 ? 1 : 15).fill(0).map((__, col) => (
				<Caja
					key={`${fila}-${col}`}
					p={fila === 4 ? [0, 0.14, 0.52] : [-1.96 + col * 0.28, 0.14, -0.5 + fila * 0.26]}
					s={fila === 4 ? [2.0, 0.1, 0.2] : [0.22, 0.1, 0.2]}
					c={random(`k${fila}-${col}`) > 0.85 ? '#b9b19b' : '#e6dfcc'}
				/>
			)),
		)}
	</group>
);

const Raton: React.FC<{x: number; z: number}> = ({x, z}) => {
	const cable = useMemo(() => {
		const curva = new THREE.CatmullRomCurve3([
			new THREE.Vector3(0, 0.1, -0.3),
			new THREE.Vector3(-0.2, 0.05, -1.2),
			new THREE.Vector3(-1.2, 0.04, -2.4),
			new THREE.Vector3(-2.4, 0.05, -3.4),
		]);
		return new THREE.TubeGeometry(curva, 40, 0.025, 6, false);
	}, []);
	return (
		<group>
			<Caja p={[3.3, 0.02, 2.75]} s={[1.5, 0.04, 1.3]} c="#1d2a3a" r={0.95} />
			<group position={[x, 0.12, z]}>
				<mesh scale={[0.34, 0.16, 0.52]} castShadow>
					<sphereGeometry args={[1, 24, 16]} />
					<Mat c={BEIGE} r={0.4} />
				</mesh>
				<mesh geometry={cable}>
					<Mat c="#c9c1ac" />
				</mesh>
			</group>
		</group>
	);
};

const Torre: React.FC<{f: number}> = ({f}) => (
	<group position={[-4.3, 0, -0.3]}>
		<Caja p={[0, 2.0, 0]} s={[1.5, 4.0, 3.4]} c={BEIGE} />
		{[0, 1].map((i) => (
			<Caja key={i} p={[0, 3.3 - i * 0.45, 1.71]} s={[1.1, 0.3, 0.05]} c="#bdb49d" />
		))}
		<Caja p={[0, 2.2, 1.71]} s={[0.8, 0.12, 0.05]} c="#2c2a26" />
		<mesh position={[0.45, 0.7, 1.74]}>
			<sphereGeometry args={[0.05, 10, 8]} />
			<meshBasicMaterial color={Math.floor(f / 3) % 3 === 0 ? '#ffb347' : '#5a3a10'} toneMapped={false} />
		</mesh>
	</group>
);

const Taza: React.FC = () => (
	<group position={[3.4, 0, -0.6]}>
		<mesh position={[0, 0.42, 0]} castShadow>
			<cylinderGeometry args={[0.34, 0.3, 0.84, 24]} />
			<Mat c="#7a2b22" r={0.35} />
		</mesh>
		<mesh position={[0.36, 0.45, 0]} rotation={[0, 0, Math.PI / 2]}>
			<torusGeometry args={[0.18, 0.05, 8, 16, Math.PI]} />
			<Mat c="#7a2b22" r={0.35} />
		</mesh>
	</group>
);

const Escena: React.FC<{p: BloqueProps['p']; textura: THREE.CanvasTexture; luz: {brillo: number; color: string}; cursor: [number, number]}> = ({p, textura, luz, cursor}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const {camera, scene} = useThree();
	const modo: string = p.params.modo ?? 'gancho';
	const dur = p.duracion;
	const ev: Ev | undefined = p.params.ev;
	const fondo = useMemo(() => new THREE.Color('#0d0e10'), []);
	const niebla = useMemo(() => new THREE.Fog('#0d0e10', 12, 34), []);
	scene.background = fondo;
	scene.fog = niebla;

	let pos: [number, number, number];
	let mira: [number, number, number] = [0, 2.15, 0];
	let holandes = 0;
	let temblor = 0;
	if (modo === 'gancho' && ev) {
		const k = [0, ev.clic, ev.lag, ev.azul, ev.azul + 22, Math.max(ev.azul + 23, dur)];
		pos = [
			iv(f, k, [-1.6, 0.3, 1.5, 1.2, 0.0, 0.0]),
			iv(f, k, [3.6, 2.7, 2.45, 2.4, 2.2, 2.2]),
			iv(f, k, [14.5, 8.4, 6.0, 5.6, 2.35, 2.05]),
		];
		mira = [iv(f, k, [0, 0, 0.1, 0.1, 0, 0]), 2.2, 0];
		holandes = iv(f, [ev.clic, ev.lag, ev.azul], [0, 5, 7]);
		temblor = f >= ev.lag && f < ev.azul ? 0.06 : f >= ev.clic && f < ev.clic + 5 ? 0.03 : 0;
	} else if (modo === 'codigo') {
		pos = [iv(f, [0, dur], [0.9, 0.3]), iv(f, [0, dur], [2.5, 2.25]), iv(f, [0, dur], [5.4, 4.5])];
		holandes = -2;
	} else {
		pos = [iv(f, [0, dur], [0.4, -2.2]), iv(f, [0, dur], [2.3, 3.6]), iv(f, [0, dur], [4.2, 12.5])];
		mira = [0, iv(f, [0, dur], [2.2, 1.8]), 0];
	}
	const tx = (random(`tx${f}`) - 0.5) * temblor;
	const ty = (random(`ty${f}`) - 0.5) * temblor;
	camera.position.set(pos[0] + tx, pos[1] + ty, pos[2]);
	const a = (holandes * Math.PI) / 180;
	camera.up.set(Math.sin(a), Math.cos(a), 0);
	camera.lookAt(...mira);

	const rx = 3.3 + ((cursor[0] - SW / 2) / SW) * 0.7;
	const rz = 2.75 + ((cursor[1] - SH / 2) / SH) * 0.5;
	return (
		<>
			<ambientLight intensity={0.18} color="#9fb0c8" />
			<spotLight
				position={[-6, 9, 5]}
				angle={0.55}
				penumbra={0.7}
				intensity={140}
				distance={30}
				decay={1.6}
				color="#ffd6a0"
				castShadow
				shadow-mapSize-width={1024}
				shadow-mapSize-height={1024}
				shadow-bias={-0.0005}
			/>
			<directionalLight position={[6, 6, -8]} intensity={0.8} color="#6f8cff" />
			{/* la pantalla ilumina la escena */}
			<pointLight position={[0, 2.2, 1.6]} intensity={18 * luz.brillo} distance={12} decay={1.4} color={luz.color} />
			{/* escritorio y pared */}
			<mesh position={[0, -0.15, 0.5]} receiveShadow>
				<boxGeometry args={[14, 0.3, 7.5]} />
				<meshStandardMaterial color="#3b2b20" roughness={0.6} />
			</mesh>
			<mesh position={[0, 6, -5]} receiveShadow>
				<planeGeometry args={[40, 20]} />
				<meshStandardMaterial color="#2a2c30" roughness={1} />
			</mesh>
			<Monitor textura={textura} />
			<Teclado />
			<Raton x={rx} z={rz} />
			<Torre f={f} />
			<Taza />
			{/* hoja de papel y CD */}
			<mesh position={[-2.4, 0.01, 2.6]} rotation={[-Math.PI / 2, 0, 0.3]} receiveShadow>
				<planeGeometry args={[1.3, 1.8]} />
				<meshStandardMaterial color="#e9e5da" roughness={0.95} />
			</mesh>
			<mesh position={[2.3, 0.02, 1.2]} rotation={[0, 0.4, 0]}>
				<cylinderGeometry args={[0.6, 0.6, 0.02, 40]} />
				<meshStandardMaterial color="#c9d1dc" roughness={0.15} metalness={0.9} />
			</mesh>
		</>
	);
};

/** Ordenador de 2002 en 3D. modo: gancho (la broma en acción) · codigo (cómo funcionaba) · final (se apaga). */
export const Ordenador3D: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const {width, height, fps} = useVideoConfig();
	const {lienzo, textura} = useMemo(() => {
		const c = document.createElement('canvas');
		c.width = SW;
		c.height = SH;
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		t.anisotropy = 4;
		return {lienzo: c, textura: t};
	}, []);
	const g = lienzo.getContext('2d')!;
	const luz = pintar(g, p.params.modo ?? 'gancho', f, fps, p.duracion, p.params.ev, p.params.apagarFrame);
	textura.needsUpdate = true;
	const ev: Ev | undefined = p.params.ev;
	const destelloAzul = ev ? iv(f, [ev.azul, ev.azul + 3, ev.azul + 10], [0, 0.6, 0]) : 0;
	return (
		<AbsoluteFill style={{backgroundColor: '#0d0e10'}}>
			<ThreeCanvas width={width} height={height} shadows camera={{fov: 35, near: 0.1, far: 200, position: [0, 3, 14]}}>
				<Escena p={p} textura={textura} luz={luz} cursor={luz.cursor} />
			</ThreeCanvas>
			<Polvo ancho={width} alto={height} n={60} />
			<AbsoluteFill style={{background: '#4d63ff', opacity: destelloAzul, mixBlendMode: 'screen'}} />
			<Vineta fuerza={0.8} />
			<div
				style={{
					position: 'absolute',
					top: 36,
					right: 44,
					fontFamily: 'monospace',
					fontSize: 22,
					letterSpacing: 3,
					color: 'rgba(237,230,214,0.55)',
				}}
			>
				RECREACIÓN
			</div>
		</AbsoluteFill>
	);
};
