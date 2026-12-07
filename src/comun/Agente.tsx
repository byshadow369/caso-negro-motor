import React, {useEffect, useState} from 'react';
import {continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

/**
 * Personaje de Microsoft Agent (p. ej. Bonzi) con sus SPRITES Y ANIMACIONES ORIGINALES (vía clippy.js):
 * el mapa de imágenes (.png) y la lista de animaciones (.json) los baja recursos.py como uso justo.
 * Cada animación es una lista de cuadros {duration (ms), images: [[x, y], …]}; varias imágenes en un
 * cuadro son capas (la boca, los ojos…) que se dibujan una encima de otra.
 */
type Cuadro = {duration: number; images?: number[][]};
export type DatosAgente = {framesize: [number, number]; animations: Record<string, {frames: Cuadro[]}>};

const cache = new Map<string, DatosAgente>();

export const useAgente = (ruta?: string): DatosAgente | null => {
	const [datos, setDatos] = useState<DatosAgente | null>(ruta ? cache.get(ruta) ?? null : null);
	const [espera] = useState(() => (ruta && !cache.has(ruta) ? delayRender(`agente ${ruta}`) : null));
	useEffect(() => {
		if (!ruta || cache.has(ruta)) return;
		fetch(staticFile(`${ruta}.json`))
			.then((r) => r.json())
			.then((d: DatosAgente) => {
				cache.set(ruta, d);
				setDatos(d);
				if (espera !== null) continueRender(espera);
			})
			.catch(() => espera !== null && continueRender(espera));
	}, [ruta, espera]);
	return datos;
};

export type Accion = {anim: string; enFrame?: number; repetir?: boolean};

/** Qué cuadro del mapa toca en el cuadro de video f (las acciones se encadenan; al terminar una,
 *  el personaje queda en su último cuadro hasta la siguiente acción). */
export const cuadroAgente = (datos: DatosAgente, acciones: Accion[], f: number, fps: number): number[][] => {
	const activas = acciones.filter((a) => (a.enFrame ?? 0) <= f && datos.animations[a.anim]);
	const ac = activas[activas.length - 1] ?? acciones.find((a) => datos.animations[a.anim]);
	if (!ac) return [];
	const cuadros = datos.animations[ac.anim].frames;
	const total = cuadros.reduce((s, c) => s + Math.max(1, c.duration), 0);
	let ms = (Math.max(0, f - (ac.enFrame ?? 0)) / fps) * 1000;
	if (ac.repetir) ms = ms % total;
	let ultimo: number[][] = [];
	for (const c of cuadros) {
		if (c.images && c.images.length) ultimo = c.images;
		ms -= Math.max(1, c.duration);
		if (ms < 0) return ultimo;
	}
	return ultimo;
};

/** Dibuja el personaje: cada capa es un recorte del mapa (sin suavizado raro: se escala con calidad). */
export const Sprite: React.FC<{
	ruta: string;
	datos: DatosAgente;
	capas: number[][];
	escala: number;
	style?: React.CSSProperties;
	/** solo la capa base (para efectos como la desintegración) */
	soloBase?: boolean;
}> = ({ruta, datos, capas, escala, style, soloBase}) => {
	const [w, h] = datos.framesize;
	const lista = soloBase ? capas.slice(0, 1) : capas;
	return (
		<div style={{position: 'relative', width: w * escala, height: h * escala, ...style}}>
			{lista.map(([x, y], k) => (
				<div
					key={k}
					style={{
						position: 'absolute',
						left: 0,
						top: 0,
						width: w,
						height: h,
						transformOrigin: '0 0',
						transform: `scale(${escala})`,
						backgroundImage: `url(${staticFile(`${ruta}.png`)})`,
						backgroundPosition: `${-x}px ${-y}px`,
						backgroundRepeat: 'no-repeat',
					}}
				/>
			))}
		</div>
	);
};

/** Atajo: personaje animado listo (carga datos, calcula el cuadro y lo dibuja). */
export const Agente: React.FC<{ruta?: string; acciones: Accion[]; escala: number; desfase?: number; style?: React.CSSProperties}> = ({
	ruta,
	acciones,
	escala,
	desfase = 0,
	style,
}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const datos = useAgente(ruta);
	if (!ruta || !datos) return null;
	return <Sprite ruta={ruta} datos={datos} capas={cuadroAgente(datos, acciones, f + desfase, fps)} escala={escala} style={style} />;
};
