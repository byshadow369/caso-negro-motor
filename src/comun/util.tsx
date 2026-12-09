import React, {useEffect, useLayoutEffect, useState} from 'react';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, cancelRender, continueRender, delayRender, Easing, Img, interpolate, staticFile} from 'remotion';
import * as THREE from 'three';
import {C, F} from '../marca';
import type {Episodio, Recurso} from '../tipos';

export const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const suave = Easing.bezier(0.45, 0, 0.55, 1);
export const salida = Easing.out(Easing.cubic);

/** Interpolación con límites y curva suave. */
export const iv = (f: number, entrada: number[], salidaV: number[], easing = suave) =>
	interpolate(f, entrada, salidaV, {...CL, easing});

export const rec = (ep: Episodio, clave?: string): Recurso | undefined => (clave ? ep.recursos[clave] : undefined);

export const tex = (ep: Episodio, nombre: string) => (ep.texturas ? staticFile(`ep/tex/${nombre}`) : null);

/** Imagen de un recurso; si todavía no está descargado, un marcador gris con su nombre. */
export const Foto: React.FC<{r?: Recurso; nombre?: string; style?: React.CSSProperties}> = ({r, nombre, style}) => {
	if (r?.src) {
		return <Img src={staticFile(r.src)} style={{width: '100%', height: '100%', objectFit: 'cover', ...style}} />;
	}
	return (
		<AbsoluteFill
			style={{
				background: 'repeating-linear-gradient(45deg,#2a2d31 0 18px,#24272b 18px 36px)',
				alignItems: 'center',
				justifyContent: 'center',
				color: C.hueso,
				fontFamily: F.texto,
				fontSize: 28,
				opacity: 0.8,
				...style,
			}}
		>
			{nombre ?? 'imagen'}
		</AbsoluteFill>
	);
};

/** Carga una textura de Three.js y detiene el render hasta que esté lista. */
/**
 * Textura para usar DENTRO de un <ThreeCanvas>. Al renderizar, R3F solo dibuja cuando cambia el
 * cuadro; si la textura llega después, nadie vuelve a dibujar y la foto sale negra. Por eso, cuando
 * la textura ya está puesta en la escena, se fuerza un dibujo (advance) y recién ahí se suelta el render.
 */
export const useTextura = (url: string | null, color = true) => {
	const {advance} = useThree();
	const [textura, setTextura] = useState<THREE.Texture | null>(null);
	const [handle] = useState(() => (url ? delayRender(`textura ${url}`) : null));
	useEffect(() => {
		if (!url || handle === null) return;
		new THREE.TextureLoader().load(
			url,
			(t) => {
				t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
				t.anisotropy = 4;
				setTextura(t);
			},
			undefined,
			(e) => cancelRender(e),
		);
	}, [url, handle, color]);
	// los efectos de layout corren cuando la malla con la textura ya está en la escena
	useLayoutEffect(() => {
		if (textura) advance(performance.now());
	}, [textura, advance]);
	useEffect(() => {
		if (textura && handle !== null) continueRender(handle);
	}, [textura, handle]);
	return textura;
};

/** Igual que useTextura, pero para usar FUERA de un <ThreeCanvas> (no puede forzar el dibujo). */
export const useTexturaLibre = (url: string | null, color = true) => {
	const [textura, setTextura] = useState<THREE.Texture | null>(null);
	const [handle] = useState(() => (url ? delayRender(`textura ${url}`) : null));
	useEffect(() => {
		if (!url || handle === null) return;
		new THREE.TextureLoader().load(
			url,
			(t) => {
				t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
				t.anisotropy = 4;
				setTextura(t);
				continueRender(handle);
			},
			undefined,
			(e) => cancelRender(e),
		);
	}, [url, handle, color]);
	return textura;
};
