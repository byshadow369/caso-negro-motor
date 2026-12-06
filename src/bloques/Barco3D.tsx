import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Vineta} from '../comun/Escena';
import {iv} from '../comun/util';
import type {BloqueProps} from '../tipos';

const FONDO = '#0b1217';
const ola = (x: number, z: number, t: number) =>
	0.38 * Math.sin(x * 0.12 + t * 1.1) + 0.26 * Math.sin(z * 0.17 + t * 0.8) + 0.12 * Math.sin((x + z) * 0.31 + t * 1.7);

const Mar: React.FC<{t: number}> = ({t}) => {
	const geo = useMemo(() => {
		const g = new THREE.PlaneGeometry(320, 320, 150, 150);
		g.rotateX(-Math.PI / 2);
		return g;
	}, []);
	const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo]);
	const pos = geo.attributes.position as THREE.BufferAttribute;
	for (let i = 0; i < pos.count; i++) pos.setY(i, ola(base[i * 3], base[i * 3 + 2], t));
	pos.needsUpdate = true;
	geo.computeVertexNormals();
	return (
		<mesh geometry={geo}>
			<meshStandardMaterial color="#0e1b23" roughness={0.32} metalness={0.65} flatShading />
		</mesh>
	);
};

/** Vela curvada que se infla con el viento. */
const Vela: React.FC<{w: number; h: number; pos: [number, number, number]; rot?: [number, number, number]; t: number; fase: number}> = ({
	w,
	h,
	pos,
	rot = [0, 0, 0],
	t,
	fase,
}) => {
	const geo = useMemo(() => new THREE.PlaneGeometry(w, h, 12, 8), [w, h]);
	const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo]);
	const p = geo.attributes.position as THREE.BufferAttribute;
	const inflado = 0.45 + 0.12 * Math.sin(t * 2 + fase);
	for (let i = 0; i < p.count; i++) {
		const x = base[i * 3] / w;
		const y = base[i * 3 + 1] / h;
		p.setZ(i, inflado * Math.cos(x * Math.PI) * Math.cos(y * Math.PI * 0.9) + 0.05 * Math.sin(t * 6 + x * 9 + fase));
	}
	p.needsUpdate = true;
	geo.computeVertexNormals();
	return (
		<mesh geometry={geo} position={pos} rotation={rot}>
			<meshStandardMaterial color="#c9bea3" roughness={1} side={THREE.DoubleSide} />
		</mesh>
	);
};

/** Cabo (cuerda) entre dos puntos. */
const Cabo: React.FC<{a: [number, number, number]; b: [number, number, number]}> = ({a, b}) => {
	const {pos, quat, largo} = useMemo(() => {
		const va = new THREE.Vector3(...a);
		const vb = new THREE.Vector3(...b);
		const dir = vb.clone().sub(va);
		return {
			pos: va.clone().add(vb).multiplyScalar(0.5),
			quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()),
			largo: dir.length(),
		};
	}, [a, b]);
	return (
		<mesh position={pos} quaternion={quat}>
			<cylinderGeometry args={[0.025, 0.025, largo, 4]} />
			<meshStandardMaterial color="#1a140f" />
		</mesh>
	);
};

const Madera = ({color = '#2a1c13'}: {color?: string}) => <meshStandardMaterial color={color} roughness={0.85} />;

const Barco: React.FC<{t: number}> = ({t}) => {
	const y = ola(0, 0, t) + 0.25;
	return (
		<group position={[0, y, 0]} rotation={[0.035 * Math.sin(t * 0.6 + 1), 0.35 + 0.01 * t, 0.07 * Math.sin(t * 0.9)]}>
			<mesh position={[0, 0.4, 0]}>
				<boxGeometry args={[2.6, 1.6, 10]} />
				<Madera />
			</mesh>
			<mesh position={[0, -0.5, 0]}>
				<boxGeometry args={[1.6, 0.8, 9]} />
				<Madera color="#1d130d" />
			</mesh>
			<group position={[0, 0.4, 6.15]} scale={[1, 0.62, 1]}>
				<mesh rotation={[Math.PI / 2, 0, Math.PI / 4]}>
					<coneGeometry args={[1.84, 2.4, 4]} />
					<Madera />
				</mesh>
			</group>
			<mesh position={[0, 1.24, 0]}>
				<boxGeometry args={[2.4, 0.08, 9.6]} />
				<Madera color="#5c4936" />
			</mesh>
			<mesh position={[0, 1.65, -3.7]}>
				<boxGeometry args={[2.0, 0.8, 2.4]} />
				<Madera color="#3a2a1e" />
			</mesh>
			{/* Mástiles y vergas */}
			<mesh position={[0, 6.6, 2.4]}>
				<cylinderGeometry args={[0.11, 0.16, 11, 8]} />
				<Madera color="#3b2b1f" />
			</mesh>
			<mesh position={[0, 7.1, -1.6]}>
				<cylinderGeometry args={[0.12, 0.17, 12, 8]} />
				<Madera color="#3b2b1f" />
			</mesh>
			<mesh position={[0, 1.9, 7.8]} rotation={[Math.PI / 2 - 0.32, 0, 0]}>
				<cylinderGeometry args={[0.07, 0.1, 5, 6]} />
				<Madera color="#3b2b1f" />
			</mesh>
			{[3.0, 5.6, 8.2].map((yy, i) => (
				<mesh key={i} position={[0, yy + 1.4, 2.6]} rotation={[0, 0, Math.PI / 2]}>
					<cylinderGeometry args={[0.06, 0.06, 5 - i * 0.7, 6]} />
					<Madera color="#3b2b1f" />
				</mesh>
			))}
			{/* Velas: la de arriba falta y la del medio está rota */}
			<Vela w={4.6} h={2.6} pos={[0, 3.2, 2.75]} t={t} fase={0} />
			<Vela w={3.6} h={1.5} pos={[0.3, 6.2, 2.75]} rot={[0, 0, 0.22]} t={t} fase={1.3} />
			<Vela w={5.4} h={4.2} pos={[0, 4.6, -3.4]} rot={[0, Math.PI / 2, 0]} t={t} fase={2.1} />
			<Vela w={3.2} h={2.4} pos={[0, 3.4, 5.6]} rot={[0, Math.PI / 2, 0.5]} t={t} fase={0.7} />
			<Cabo a={[0, 12, 2.4]} b={[0, 2.3, 9.9]} />
			<Cabo a={[0, 12, 2.4]} b={[0, 13, -1.6]} />
			<Cabo a={[0, 13, -1.6]} b={[0, 1.4, -5]} />
			<Cabo a={[1.3, 1.3, 2.4]} b={[0.1, 10, 2.4]} />
			<Cabo a={[-1.3, 1.3, 2.4]} b={[-0.1, 10, 2.4]} />
			<Cabo a={[1.3, 1.3, -1.6]} b={[0.1, 11, -1.6]} />
			<Cabo a={[-1.3, 1.3, -1.6]} b={[-0.1, 11, -1.6]} />
		</group>
	);
};

const Luna: React.FC = () => {
	const halo = useMemo(() => {
		const c = document.createElement('canvas');
		c.width = c.height = 256;
		const g = c.getContext('2d')!;
		const r = g.createRadialGradient(128, 128, 10, 128, 128, 128);
		r.addColorStop(0, 'rgba(220,232,255,0.55)');
		r.addColorStop(1, 'rgba(220,232,255,0)');
		g.fillStyle = r;
		g.fillRect(0, 0, 256, 256);
		return new THREE.CanvasTexture(c);
	}, []);
	return (
		<group position={[-70, 38, -130]}>
			<mesh>
				<sphereGeometry args={[4, 32, 16]} />
				<meshBasicMaterial color="#e8eef5" fog={false} />
			</mesh>
			<sprite scale={[60, 60, 1]}>
				<spriteMaterial map={halo} transparent fog={false} depthWrite={false} />
			</sprite>
		</group>
	);
};

const Escena: React.FC<{p: BloqueProps['p']}> = ({p}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const {camera, scene} = useThree();
	const cerca = p.params.camara === 'cerca';
	const t = f / fps + (cerca ? 40 : 0);
	const niebla = useMemo(() => new THREE.FogExp2(FONDO, 0.02), []);
	const fondo = useMemo(() => new THREE.Color(FONDO), []);
	scene.fog = niebla;
	scene.background = fondo;
	if (cerca) {
		const r = iv(f, [0, p.duracion], [14, 10.5]);
		const a = -0.5 + f * 0.0016;
		camera.position.set(Math.sin(a) * r, 2.2, Math.cos(a) * r);
		camera.lookAt(0, 4.2, 0);
	} else {
		const a = iv(f, [0, p.duracion], [0.55, 1.1]);
		camera.position.set(Math.sin(a) * 26, iv(f, [0, p.duracion], [5.5, 4.2]), Math.cos(a) * 26);
		camera.lookAt(0, 3.2, 0);
	}
	return (
		<>
			<ambientLight intensity={0.35} color="#9fb4c8" />
			<directionalLight position={[-20, 18, -25]} intensity={2.4} color="#c9d8ff" />
			<directionalLight position={[15, 6, 10]} intensity={0.4} color="#ffb36b" />
			<Luna />
			<Mar t={t} />
			<Barco t={t} />
		</>
	);
};

/** Barco a la deriva en un mar nocturno con niebla (Three.js). */
export const Barco3D: React.FC<BloqueProps> = ({p}) => {
	const {width, height} = useVideoConfig();
	return (
		<AbsoluteFill style={{backgroundColor: FONDO}}>
			<ThreeCanvas width={width} height={height} camera={{fov: 32, near: 0.1, far: 500, position: [20, 5, 20]}}>
				<Escena p={p} />
			</ThreeCanvas>
			<Vineta fuerza={0.75} />
		</AbsoluteFill>
	);
};
