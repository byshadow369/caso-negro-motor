import React, {useMemo} from 'react';
import {AbsoluteFill, random, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Vineta} from '../comun/Escena';
import {iv} from '../comun/util';
import {brillo, C, F} from '../marca';
import type {BloqueProps} from '../tipos';

const Malla: React.FC<{t: number; avance: number}> = ({t, avance}) => {
	const {camera, scene} = useThree();
	const geo = useMemo(() => {
		const g = new THREE.PlaneGeometry(220, 220, 70, 70);
		g.rotateX(-Math.PI / 2);
		return g;
	}, []);
	const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo]);
	const pos = geo.attributes.position as THREE.BufferAttribute;
	for (let i = 0; i < pos.count; i++) {
		const x = base[i * 3];
		const z = base[i * 3 + 2];
		pos.setY(i, 2.4 * Math.sin(x * 0.13 + t * 0.9) * Math.cos(z * 0.11 + t * 0.6));
	}
	pos.needsUpdate = true;
	scene.fog = useMemo(() => new THREE.FogExp2('#050607', 0.035), []);
	scene.background = useMemo(() => new THREE.Color('#050607'), []);
	camera.position.set(Math.sin(t * 0.2) * 2, 7, 40 - avance);
	camera.lookAt(0, 2, -10 - avance);
	return (
		<mesh geometry={geo}>
			<meshBasicMaterial color={C.cian} wireframe transparent opacity={0.35} />
		</mesh>
	);
};

/** Fondo 3D: rejilla de alambre ondulante por la que avanza la cámara. */
export const RejillaFondo: React.FC<{dur: number}> = ({dur}) => {
	const f = useCurrentFrame();
	const {width, height, fps} = useVideoConfig();
	return (
		<ThreeCanvas width={width} height={height} camera={{fov: 50, near: 0.1, far: 300, position: [0, 7, 40]}}>
			<Malla t={f / fps} avance={iv(f, [0, dur], [0, 14])} />
		</ThreeCanvas>
	);
};

export const Rejilla3D: React.FC<BloqueProps> = ({p}) => (
	<AbsoluteFill style={{background: '#050607'}}>
		<RejillaFondo dur={p.duracion} />
		<Vineta fuerza={0.8} />
	</AbsoluteFill>
);

/** Lo desconocido: silueta que respira sobre la rejilla 3D y un «?» que parpadea. */
export const Silueta: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const resp = 1 + 0.012 * Math.sin((f / fps) * 2.2);
	const parpadeo = random(`q${Math.floor(f / 2)}`) > 0.93 ? 0.35 : 1;
	const entra = iv(f, [0, 14], [0, 1]);
	return (
		<AbsoluteFill style={{background: '#050607'}}>
			<RejillaFondo dur={p.duracion} />
			<AbsoluteFill style={{background: 'linear-gradient(0deg, rgba(5,6,7,0.95) 0%, rgba(5,6,7,0) 45%)'}} />
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'flex-end', flexDirection: 'row', paddingRight: 260}}>
				<svg
					viewBox="0 0 100 130"
					width={520}
					style={{
						transform: `scale(${resp})`,
						transformOrigin: 'bottom center',
						alignSelf: 'flex-end',
						filter: 'drop-shadow(0 0 30px rgba(255,176,0,0.25))',
						opacity: entra,
					}}
				>
					<circle cx={50} cy={34} r={20} fill="#020203" />
					<path d="M8 130 V98 Q8 62 50 62 Q92 62 92 98 V130 Z" fill="#020203" />
				</svg>
				<div
					style={{
						fontFamily: F.titulo,
						fontSize: 560,
						lineHeight: 1,
						color: C.ambar,
						textShadow: brillo('rgba(255,176,0,0.5)', 50),
						opacity: entra * parpadeo,
						marginLeft: 60,
						transform: `translateY(${iv(f, [0, p.duracion], [10, -10])}px)`,
					}}
				>
					?
				</div>
			</AbsoluteFill>
			<Vineta fuerza={0.8} />
		</AbsoluteFill>
	);
};
