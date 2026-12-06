import React, {useMemo} from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Camara, Vineta} from '../comun/Escena';
import {Foto, iv, rec, useTextura} from '../comun/util';
import type {BloqueProps, Recurso} from '../tipos';
import {Pie} from './Documento';

const Relieve: React.FC<{r: Recurso; dur: number}> = ({r, dur}) => {
	const f = useCurrentFrame();
	const {camera} = useThree();
	const imagen = useTextura(staticFile(r.src!));
	const prof = useTextura(staticFile(r.prof!), false);
	const aspecto = r.w / r.h;
	const geo = useMemo(() => new THREE.PlaneGeometry(6.6 * aspecto, 6.6, 320, 320), [aspecto]);
	// La cámara entra en la foto y se desplaza: lo cercano se mueve más que el fondo
	camera.position.set(iv(f, [0, dur], [-0.55, 0.55]), iv(f, [0, dur], [0.15, -0.1]), iv(f, [0, dur], [9.6, 7.4]));
	camera.lookAt(0, 0, 0);
	if (!imagen || !prof) return null;
	return (
		<mesh geometry={geo}>
			<meshStandardMaterial
				color="#000000"
				emissive="#ffffff"
				emissiveMap={imagen}
				displacementMap={prof}
				displacementScale={1.2}
				displacementBias={-0.5}
			/>
		</mesh>
	);
};

/** Foto con profundidad (Depth Anything): efecto «foto 3D». Sin mapa, cae a un Ken Burns. */
export const FotoProfundidad: React.FC<BloqueProps> = ({p, ep}) => {
	const {width, height} = useVideoConfig();
	const r = rec(ep, p.params.img);
	const conRelieve = r?.src && r.prof;
	return (
		<AbsoluteFill style={{background: '#000'}}>
			{conRelieve ? (
				<ThreeCanvas width={width} height={height} camera={{fov: 38, near: 0.1, far: 100, position: [0, 0, 9]}}>
					<Relieve r={r} dur={p.duracion} />
				</ThreeCanvas>
			) : (
				<Camara dur={p.duracion} zoom={[1.05, 1.22]} x={[-30, 30]}>
					<Foto r={r} nombre={p.params.img} />
				</Camara>
			)}
			{p.params.pie && <Pie texto={p.params.pie} />}
			<Vineta fuerza={0.7} />
		</AbsoluteFill>
	);
};
