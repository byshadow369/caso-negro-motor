import React, {useMemo} from 'react';
import {AbsoluteFill, random, useCurrentFrame, useVideoConfig} from 'remotion';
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

/** Tela de vela pintada en un canvas: costuras, manchas y, si está rota, bordes rasgados y agujeros. */
const telaVela = (semilla: string, rota: boolean) => {
	const c = document.createElement('canvas');
	c.width = c.height = 256;
	const g = c.getContext('2d')!;
	g.fillStyle = '#ddd3ba';
	g.fillRect(0, 0, 256, 256);
	g.strokeStyle = 'rgba(90,70,45,0.22)';
	g.lineWidth = 2;
	for (let x = 21; x < 256; x += 32) {
		g.beginPath();
		g.moveTo(x, 0);
		g.lineTo(x, 256);
		g.stroke();
	}
	for (let i = 0; i < 9; i++) {
		const x = random(`${semilla}x${i}`) * 256;
		const y = random(`${semilla}y${i}`) * 256;
		const r = 20 + random(`${semilla}r${i}`) * 60;
		const m = g.createRadialGradient(x, y, 0, x, y, r);
		m.addColorStop(0, 'rgba(70,55,35,0.28)');
		m.addColorStop(1, 'rgba(70,55,35,0)');
		g.fillStyle = m;
		g.fillRect(0, 0, 256, 256);
	}
	if (rota) {
		g.globalCompositeOperation = 'destination-out';
		g.beginPath();
		g.moveTo(0, 256);
		for (let x = 0; x <= 256; x += 8) g.lineTo(x, 150 + random(`${semilla}b${x}`) * 70 + (x > 120 && x < 200 ? 30 : 0));
		g.lineTo(256, 256);
		g.closePath();
		g.fill();
		for (let i = 0; i < 4; i++) {
			g.beginPath();
			g.ellipse(40 + random(`${semilla}h${i}`) * 180, 30 + random(`${semilla}v${i}`) * 110, 6 + random(`${semilla}s${i}`) * 16, 4 + random(`${semilla}t${i}`) * 10, random(`${semilla}a${i}`) * 3, 0, Math.PI * 2);
			g.fill();
		}
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
};

/** Vela curvada que se infla con el viento. */
const Vela: React.FC<{w: number; h: number; pos: [number, number, number]; rot?: [number, number, number]; t: number; fase: number; rota?: boolean}> = ({
	w,
	h,
	pos,
	rot = [0, 0, 0],
	t,
	fase,
	rota = false,
}) => {
	const geo = useMemo(() => new THREE.PlaneGeometry(w, h, 14, 10), [w, h]);
	const tela = useMemo(() => telaVela(`vela${fase}`, rota), [fase, rota]);
	const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo]);
	const p = geo.attributes.position as THREE.BufferAttribute;
	const inflado = 0.45 + 0.12 * Math.sin(t * 2 + fase);
	for (let i = 0; i < p.count; i++) {
		const x = base[i * 3] / w;
		const y = base[i * 3 + 1] / h;
		// la parte de abajo flamea más (la vela rota cuelga suelta)
		const suelto = rota ? 0.18 * (0.5 - y) : 0.05;
		p.setZ(i, inflado * Math.cos(x * Math.PI) * Math.cos(y * Math.PI * 0.9) + suelto * Math.sin(t * 6 + x * 9 + fase));
	}
	p.needsUpdate = true;
	geo.computeVertexNormals();
	return (
		<mesh geometry={geo} position={pos} rotation={rot}>
			<meshStandardMaterial map={tela} alphaTest={0.4} color="#ffffff" emissive="#1d1a14" roughness={0.95} side={THREE.DoubleSide} />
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

// Casco de bergantín: secciones en U que se afinan hacia la proa, arrufo y franjas de pintura
const POPA = -5.2;
const PROA = 6.6;
const forma = (u: number) => {
	const proa = Math.max(0, (u - 0.6) / 0.4);
	return {
		w: 1.35 * Math.sqrt(Math.max(0, 1 - proa ** 1.6)) * (0.8 + 0.2 * Math.min(1, u / 0.22)),
		borda: 1.25 + 0.55 * proa * proa + 0.3 * (1 - u) ** 3,
		quilla: -1.25 * (1 - 0.3 * proa),
	};
};
const cascoGeo = () => {
	const NZ = 48;
	const NS = 18;
	const pos: number[] = [];
	const col: number[] = [];
	const idx: number[] = [];
	const negro = new THREE.Color('#15110e');
	const franja = new THREE.Color('#8a826f');
	const fondo = new THREE.Color('#3b1c14');
	for (let i = 0; i <= NZ; i++) {
		const u = i / NZ;
		const z = POPA + (PROA - POPA) * u;
		const {w, borda, quilla} = forma(u);
		for (let j = 0; j <= NS; j++) {
			const th = (j / NS) * Math.PI;
			const y = borda - (borda - quilla) * Math.pow(Math.sin(th), 0.55);
			pos.push(w * Math.cos(th), y, z);
			const c = y > borda - 0.28 ? franja : y < -0.15 ? fondo : negro;
			col.push(c.r, c.g, c.b);
		}
	}
	for (let i = 0; i < NZ; i++)
		for (let j = 0; j < NS; j++) {
			const a = i * (NS + 1) + j;
			const b = a + NS + 1;
			idx.push(a, b, a + 1, b, b + 1, a + 1);
		}
	// espejo de popa
	const c0 = pos.length / 3;
	const f0 = forma(0);
	pos.push(0, (f0.borda + f0.quilla) / 2, POPA);
	col.push(negro.r, negro.g, negro.b);
	for (let j = 0; j < NS; j++) idx.push(c0, j + 1, j);
	const casco = new THREE.BufferGeometry();
	casco.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	casco.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
	casco.setIndex(idx);
	casco.computeVertexNormals();
	// cubierta: un poco por debajo de la borda
	const dp: number[] = [];
	const di: number[] = [];
	for (let i = 0; i <= NZ; i++) {
		const u = i / NZ;
		const {w, borda} = forma(u);
		const z = POPA + (PROA - POPA) * u;
		dp.push(w * 0.97, borda - 0.18, z, -w * 0.97, borda - 0.18, z);
		if (i < NZ) di.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
	}
	const cubierta = new THREE.BufferGeometry();
	cubierta.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
	cubierta.setIndex(di);
	cubierta.computeVertexNormals();
	return {casco, cubierta};
};

const Barco: React.FC<{t: number}> = ({t}) => {
	const y = ola(0, 0, t) + 0.1;
	const {casco, cubierta} = useMemo(cascoGeo, []);
	const farol = 0.75 + 0.25 * Math.sin(t * 7) * Math.sin(t * 2.3);
	return (
		<group position={[0, y, 0]} rotation={[0.035 * Math.sin(t * 0.6 + 1), 0.35 + 0.01 * t, 0.07 * Math.sin(t * 0.9)]}>
			<mesh geometry={casco}>
				<meshStandardMaterial vertexColors roughness={0.7} side={THREE.DoubleSide} />
			</mesh>
			<mesh geometry={cubierta}>
				<meshStandardMaterial color="#5a4734" roughness={0.9} side={THREE.DoubleSide} />
			</mesh>
			{/* Camarote y escotilla */}
			<mesh position={[0, 1.62, -3.6]}>
				<boxGeometry args={[1.7, 0.7, 2.2]} />
				<Madera color="#3a2a1e" />
			</mesh>
			<mesh position={[0, 1.3, 0.4]}>
				<boxGeometry args={[1.0, 0.3, 1.2]} />
				<Madera color="#2c1f15" />
			</mesh>
			{/* Farol que sigue encendido: nadie lo apagó */}
			<mesh position={[0.95, 2.25, -3.6]}>
				<sphereGeometry args={[0.12, 12, 8]} />
				<meshBasicMaterial color="#ffc46b" />
			</mesh>
			<pointLight position={[0.95, 2.3, -3.6]} color="#ffb347" intensity={6 * farol} distance={9} decay={1.6} />
			{/* Mástiles y vergas */}
			<mesh position={[0, 6.6, 2.4]}>
				<cylinderGeometry args={[0.11, 0.16, 11, 8]} />
				<Madera color="#3b2b1f" />
			</mesh>
			<mesh position={[0, 7.1, -1.6]}>
				<cylinderGeometry args={[0.12, 0.17, 12, 8]} />
				<Madera color="#3b2b1f" />
			</mesh>
			<mesh position={[0, 2.2, 8.2]} rotation={[Math.PI / 2 - 0.32, 0, 0]}>
				<cylinderGeometry args={[0.07, 0.1, 4.4, 6]} />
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
			<Vela w={3.6} h={2.2} pos={[0.3, 5.9, 2.75]} rot={[0, 0, 0.22]} t={t} fase={1.3} rota />
			<Vela w={5.4} h={4.2} pos={[0, 4.6, -3.4]} rot={[0, Math.PI / 2, 0]} t={t} fase={2.1} />
			<Vela w={3.2} h={2.4} pos={[0, 3.6, 5.8]} rot={[0, Math.PI / 2, 0.5]} t={t} fase={0.7} rota />
			<Cabo a={[0, 12, 2.4]} b={[0, 2.6, 10.1]} />
			<Cabo a={[0, 12, 2.4]} b={[0, 13, -1.6]} />
			<Cabo a={[0, 13, -1.6]} b={[0, 1.6, -5]} />
			<Cabo a={[1.3, 1.3, 2.4]} b={[0.1, 10, 2.4]} />
			<Cabo a={[-1.3, 1.3, 2.4]} b={[-0.1, 10, 2.4]} />
			<Cabo a={[1.3, 1.3, -1.6]} b={[0.1, 11, -1.6]} />
			<Cabo a={[-1.3, 1.3, -1.6]} b={[-0.1, 11, -1.6]} />
		</group>
	);
};

/** Bancos de niebla baja que se arrastran sobre el agua. */
const NieblaBaja: React.FC<{t: number}> = ({t}) => {
	const tex = useMemo(() => {
		const c = document.createElement('canvas');
		c.width = 512;
		c.height = 128;
		const g = c.getContext('2d')!;
		for (let i = 0; i < 40; i++) {
			const x = 60 + random(`nx${i}`) * 392;
			const y = 40 + random(`ny${i}`) * 48;
			const r = 25 + random(`nr${i}`) * 45;
			const m = g.createRadialGradient(x, y, 0, x, y, r);
			m.addColorStop(0, 'rgba(200,215,230,0.16)');
			m.addColorStop(1, 'rgba(200,215,230,0)');
			g.fillStyle = m;
			g.fillRect(0, 0, 512, 128);
		}
		return new THREE.CanvasTexture(c);
	}, []);
	return (
		<>
			{Array.from({length: 9}, (_, i) => {
				const x = ((random(`bx${i}`) * 120 + t * (0.8 + i * 0.1)) % 120) - 60;
				const z = -40 + random(`bz${i}`) * 60;
				return (
					<sprite key={i} position={[x, 1.2 + random(`by${i}`) * 1.5, z]} scale={[34, 8.5, 1]}>
						<spriteMaterial map={tex} transparent opacity={0.55} depthWrite={false} />
					</sprite>
				);
			})}
		</>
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
		// Plano bajo, casi a ras del agua, que se acerca despacio (sin meterse en el barco)
		const r = iv(f, [0, p.duracion], [19, 15]);
		const a = -0.45 + f * 0.0016;
		camera.position.set(Math.sin(a) * r, iv(f, [0, p.duracion], [1.4, 1.8]), Math.cos(a) * r);
		camera.lookAt(0, 4.4, 0.5);
	} else {
		const a = iv(f, [0, p.duracion], [0.55, 1.1]);
		camera.position.set(Math.sin(a) * 26, iv(f, [0, p.duracion], [5.5, 4.2]), Math.cos(a) * 26);
		camera.lookAt(0, 3.2, 0);
	}
	return (
		<>
			<hemisphereLight args={['#8fa6c0', '#05080b', 0.7]} />
			<directionalLight position={[-20, 18, -25]} intensity={2.6} color="#c9d8ff" />
			<directionalLight position={[25, 16, 22]} intensity={1.1} color="#a9bcd8" />
			<Luna />
			<Mar t={t} />
			<Barco t={t} />
			<NieblaBaja t={t} />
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
