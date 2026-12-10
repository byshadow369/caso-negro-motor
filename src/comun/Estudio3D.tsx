/**
 * ESTUDIO 3D (Three.js): la base de los objetos 3D reales del motor (ESTILO.md §13).
 * - Luz de estudio de tres puntos: principal con sombra suave, relleno y contraluz.
 * - Reflejos reales en el metal y el vidrio: un entorno de habitación (RoomEnvironment) como luz ambiente.
 * - Piso que recibe la sombra (claro: estudio blanco de maqueta; oscuro: mesa negra con reflejo mate).
 * - Cámara con un movimiento lento y continuo (nunca quieta).
 * - Lienzos (íconos, textos, pantallas) dibujados en el navegador y usados como textura.
 *
 * Cada episodio estrena sus animaciones 3D (regla del usuario, ESTILO.md §12): una animación nueva se arma
 * sobre <Estudio3D>, que le da la luz y la calidad; la animación solo pone las piezas y su movimiento.
 */
import React, {useEffect, useLayoutEffect, useMemo, useState} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {Icono} from './Iconos';

export type Vec3 = [number, number, number];
export type Camara3D = {pos: Vec3; mira?: Vec3; fov?: number; orbita?: number; acerca?: number};

/** Posición de la cámara en el cuadro f: órbita lenta alrededor de lo que mira y un acercamiento suave. */
export const camaraEn = (f: number, dur: number, c: Camara3D) => {
	const mira = c.mira ?? [0, 0, 0];
	const k = Math.min(1, f / Math.max(1, dur));
	const ang = ((c.orbita ?? 10) * Math.PI) / 180 * (k - 0.5);
	const rel = new THREE.Vector3(c.pos[0] - mira[0], c.pos[1] - mira[1], c.pos[2] - mira[2]);
	rel.applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
	rel.multiplyScalar(1 - (c.acerca ?? 0.08) * k);
	return {pos: new THREE.Vector3(mira[0] + rel.x, mira[1] + rel.y, mira[2] + rel.z), mira: new THREE.Vector3(...mira)};
};

/** Proyecta un punto 3D a píxeles de pantalla (para poner etiquetas HTML encima de lo 3D). */
export const proyectar = (punto: Vec3, f: number, dur: number, c: Camara3D, ancho = 1920, alto = 1080) => {
	const {pos, mira} = camaraEn(f, dur, c);
	const cam = new THREE.PerspectiveCamera(c.fov ?? 30, ancho / alto, 0.1, 200);
	cam.position.copy(pos);
	cam.lookAt(mira);
	cam.updateMatrixWorld();
	const v = new THREE.Vector3(...punto).project(cam);
	return {x: ((v.x + 1) / 2) * ancho, y: ((1 - v.y) / 2) * alto, delante: v.z < 1};
};

const CamaraMovil: React.FC<{c: Camara3D; dur: number}> = ({c, dur}) => {
	const f = useCurrentFrame();
	const {camera} = useThree();
	const {pos, mira} = camaraEn(f, dur, c);
	camera.position.copy(pos);
	camera.lookAt(mira);
	if ((camera as THREE.PerspectiveCamera).fov !== (c.fov ?? 30)) {
		(camera as THREE.PerspectiveCamera).fov = c.fov ?? 30;
		(camera as THREE.PerspectiveCamera).updateProjectionMatrix();
	}
	return null;
};

/** Entorno de reflejos y respuesta de color de cine (ACES). */
const Ambiente: React.FC<{claro: boolean}> = ({claro}) => {
	const {gl, scene} = useThree();
	useMemo(() => {
		gl.toneMapping = THREE.ACESFilmicToneMapping;
		gl.toneMappingExposure = claro ? 0.78 : 1.15;
		gl.shadowMap.enabled = true;
		gl.shadowMap.type = THREE.PCFSoftShadowMap;
		const pm = new THREE.PMREMGenerator(gl);
		scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
		scene.environmentIntensity = claro ? 0.45 : 0.55;
		pm.dispose();
	}, [gl, scene, claro]);
	return null;
};

/** Luces de estudio de tres puntos. La principal hace la sombra suave sobre el piso. */
const Luces: React.FC<{claro: boolean}> = ({claro}) => (
	<>
		<directionalLight
			position={[4, 7, 5]}
			intensity={claro ? 2.8 : 2.6}
			castShadow
			shadow-mapSize-width={2048}
			shadow-mapSize-height={2048}
			shadow-camera-left={-8}
			shadow-camera-right={8}
			shadow-camera-top={8}
			shadow-camera-bottom={-8}
			shadow-bias={-0.0004}
			shadow-radius={6}
		/>
		<directionalLight position={[-6, 3, 2]} intensity={claro ? 0.6 : 0.45} color={claro ? '#ffffff' : '#9fb4ff'} />
		<directionalLight position={[0, 4, -7]} intensity={claro ? 0.8 : 1.6} color={claro ? '#ffffff' : '#ffd9b0'} />
		<ambientLight intensity={claro ? 0.12 : 0.08} />
	</>
);

/** Piso que recibe la sombra. */
const Piso: React.FC<{claro: boolean; y: number; azulejos?: boolean}> = ({claro, y, azulejos}) => {
	const tex = useMemo(() => {
		if (!azulejos) return null;
		const cv = document.createElement('canvas');
		cv.width = cv.height = 512;
		const g = cv.getContext('2d')!;
		g.fillStyle = '#f2f2f4';
		g.fillRect(0, 0, 512, 512);
		g.strokeStyle = 'rgba(0,0,0,0.10)';
		g.lineWidth = 4;
		for (let i = 0; i <= 512; i += 128) {
			g.beginPath();
			g.moveTo(i, 0);
			g.lineTo(i, 512);
			g.moveTo(0, i);
			g.lineTo(512, i);
			g.stroke();
		}
		const t = new THREE.CanvasTexture(cv);
		t.wrapS = t.wrapT = THREE.RepeatWrapping;
		t.repeat.set(10, 10);
		t.colorSpace = THREE.SRGBColorSpace;
		t.anisotropy = 8;
		return t;
	}, [azulejos]);
	return (
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow>
			<planeGeometry args={[60, 60]} />
			{claro ? (
				<meshStandardMaterial color={tex ? '#ffffff' : '#e9eaee'} map={tex} roughness={0.92} metalness={0} />
			) : (
				<meshStandardMaterial color="#0c0d10" roughness={0.55} metalness={0.2} />
			)}
		</mesh>
	);
};

/**
 * Escena de estudio 3D. `hijos` son mallas de Three.js; `encima` es HTML que va sobre el lienzo
 * (etiquetas, textos), ya proyectado con `proyectar`.
 */
export const Estudio3D: React.FC<{
	claro?: boolean;
	camara: Camara3D;
	dur: number;
	pisoY?: number;
	azulejos?: boolean;
	sinPiso?: boolean;
	children: React.ReactNode;
	encima?: React.ReactNode;
}> = ({claro = false, camara, dur, pisoY = -1, azulejos, sinPiso, children, encima}) => {
	const {width, height} = useVideoConfig();
	return (
		<AbsoluteFill style={{background: claro ? 'radial-gradient(ellipse at 50% 35%, #ffffff 0%, #e4e5e9 60%, #c3c5cb 100%)' : 'radial-gradient(ellipse at 50% 40%, #1a1b20 0%, #060607 75%)'}}>
			<ThreeCanvas width={width} height={height} shadows camera={{fov: camara.fov ?? 30, near: 0.1, far: 200, position: camara.pos}} gl={{antialias: true, alpha: true}}>
				<Ambiente claro={claro} />
				<CamaraMovil c={camara} dur={dur} />
				<Luces claro={claro} />
				{!sinPiso && <Piso claro={claro} y={pisoY} azulejos={azulejos} />}
				{claro ? null : <fog attach="fog" args={['#060607', 12, 34]} />}
				{children}
			</ThreeCanvas>
			{encima}
		</AbsoluteFill>
	);
};

/**
 * Lienzo dibujado en el navegador convertido en textura de Three.js (dentro del ThreeCanvas): frena el
 * render hasta que está listo y fuerza un dibujo, igual que useTextura.
 */
export const useLienzo3D = (crear: () => Promise<HTMLCanvasElement>, clave: string, color = true) => {
	const {advance} = useThree();
	const [tex, setTex] = useState<THREE.CanvasTexture | null>(null);
	const [handle] = useState(() => delayRender(`lienzo3d ${clave}`));
	useEffect(() => {
		crear()
			.then((c) => {
				const t = new THREE.CanvasTexture(c);
				t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
				t.anisotropy = 8;
				setTex(t);
			})
			.catch((e) => cancelRender(e));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [clave]);
	useLayoutEffect(() => {
		if (tex) advance(performance.now());
	}, [tex, advance]);
	useEffect(() => {
		if (tex) continueRender(handle);
	}, [tex, handle]);
	return tex;
};

/** Un ícono del motor como imagen (para dibujarlo en un lienzo). */
export const imagenIcono = async (nombre: string, tam: number, color: string, grosor = 1.6) => {
	const svg = renderToStaticMarkup(<Icono nombre={nombre} tam={tam} color={color} grosor={grosor} brillo={false} />).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
	const img = new Image();
	img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
	await img.decode();
	return img;
};

/** Una imagen (foto del episodio) cargada para dibujarla en un lienzo. */
export const imagenFoto = async (src: string) => {
	const img = new Image();
	img.crossOrigin = 'anonymous';
	img.src = src;
	await img.decode();
	return img;
};

/** Dibuja una imagen cubriendo el rectángulo (como object-fit: cover). */
export const cubrir = (g: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) => {
	const k = Math.max(w / img.width, h / img.height);
	const iw = img.width * k;
	const ih = img.height * k;
	g.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
};
