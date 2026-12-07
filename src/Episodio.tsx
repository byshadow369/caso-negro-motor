import React from 'react';
import {AbsoluteFill, Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {linearTiming, TransitionSeries} from '@remotion/transitions';
import {Archivo} from './bloques/Archivo';
import {Barco3D} from './bloques/Barco3D';
import {Carpeta} from './bloques/Carpeta';
import {Contador} from './bloques/Contador';
import {Documento} from './bloques/Documento';
import {FechaGrande} from './bloques/FechaGrande';
import {FotoProfundidad} from './bloques/FotoProfundidad';
import {MapaRuta} from './bloques/MapaRuta';
import {Pizarra} from './bloques/Pizarra';
import {Rejilla3D, Silueta} from './bloques/Rejilla3D';
import {TarjetasFlotantes} from './bloques/TarjetasFlotantes';
import {Ordenador3D} from './bloques/Ordenador3D';
import {PantallaAzul} from './bloques/PantallaAzul';
import {Titulo3D} from './bloques/Titulo3D';
import {Ventanas} from './bloques/Ventanas';
import {Galeria} from './bloques/Galeria';
import {MapaRed} from './bloques/MapaRed';
import {Personas} from './bloques/Personas';
import {LineaTiempo} from './bloques/LineaTiempo';
import {Subtitulos} from './comun/Subtitulos';
import {Claves} from './comun/Claves';
import {Grano} from './comun/Escena';
import {CL} from './comun/util';
import {C, F} from './marca';
import {presentacion} from './transiciones';
import type {BloqueProps, Episodio as Ep} from './tipos';

const BLOQUES: Record<string, React.FC<BloqueProps>> = {
	Archivo,
	Barco3D,
	Carpeta,
	Contador,
	Documento,
	FechaGrande,
	FotoProfundidad,
	MapaRuta,
	Pizarra,
	Rejilla3D,
	Silueta,
	TarjetasFlotantes,
	Ordenador3D,
	PantallaAzul,
	Titulo3D,
	Ventanas,
	Galeria,
	MapaRed,
	Personas,
	LineaTiempo,
};

const Falta: React.FC<BloqueProps> = ({p}) => (
	<AbsoluteFill style={{background: '#300', color: '#fff', fontFamily: F.texto, fontSize: 50, alignItems: 'center', justifyContent: 'center'}}>
		Bloque desconocido: {p.bloque}
	</AbsoluteFill>
);

/** Cámara viva encima de cada bloque: deriva lenta (alterna acercar/alejar), golpe de zoom en cada
 *  palabra clave y una sacudida corta. Un bloque la apaga con params.rig = false. */
const CamaraViva: React.FC<{p: BloqueProps['p']; i: number; children: React.ReactNode}> = ({p, i, children}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	if (p.params.rig === false) return <>{children}</>;
	const largo = p.duracion + p.trans;
	const deriva = i % 2 === 0 ? interpolate(f, [0, largo], [1.0, 1.06], CL) : interpolate(f, [0, largo], [1.06, 1.0], CL);
	let golpe = 0;
	let sacudida = 0;
	for (const c of p.claves) {
		if (f >= c.frame) {
			golpe += 0.045 * spring({frame: f - c.frame, fps, config: {damping: 16, stiffness: 160}});
			sacudida += 9 * Math.exp(-(f - c.frame) / 4);
		}
	}
	const dx = Math.sin(f * 1.7) * sacudida + Math.sin(f * 0.045 + i) * 6;
	const dy = Math.cos(f * 2.3) * sacudida * 0.7 + Math.cos(f * 0.037 + i) * 4;
	const giro = Math.sin(f * 0.02 + i * 1.3) * 0.35;
	return (
		<AbsoluteFill style={{transform: `translate(${dx}px, ${dy}px) scale(${deriva + golpe}) rotate(${giro}deg)`}}>{children}</AbsoluteFill>
	);
};

const Plano: React.FC<BloqueProps & {i: number}> = ({p, ep, i}) => {
	const B = BLOQUES[p.bloque] ?? Falta;
	return (
		<AbsoluteFill style={{backgroundColor: C.negro, overflow: 'hidden'}}>
			<CamaraViva p={p} i={i}>
				<B p={p} ep={ep} />
			</CamaraViva>
			<Claves claves={p.claves} />
		</AbsoluteFill>
	);
};

const Sonido: React.FC<{ep: Ep}> = ({ep}) => {
	const {voces, musica, sfx, ducking} = ep.audio;
	// La música baja sola mientras habla el narrador
	const volumenMusica = (f: number) => {
		const d = Math.min(...ducking.map(([a, b]) => (f < a ? a - f : f > b ? f - b : 0)), 999);
		return interpolate(d, [0, 12], [0.22, 0.45], CL);
	};
	return (
		<>
			{voces.map((v) => (
				<Sequence key={v.src} from={v.desde} layout="none">
					<Audio src={staticFile(v.src)} volume={1} />
				</Sequence>
			))}
			{musica && <Audio src={staticFile(musica)} volume={volumenMusica} />}
			{sfx.map((s, i) => (
				<Sequence key={i} from={s.desde} layout="none">
					<Audio src={staticFile(s.src)} volume={s.vol} />
				</Sequence>
			))}
		</>
	);
};

export const Episodio: React.FC<{ep: Ep}> = ({ep}) => {
	const f = useCurrentFrame();
	const n = ep.planos.length;
	const negro = Math.max(interpolate(f, [0, 10], [1, 0], CL), interpolate(f, [ep.total - 24, ep.total], [0, 1], CL));
	return (
		<AbsoluteFill style={{backgroundColor: '#000'}}>
			<TransitionSeries>
				{ep.planos.flatMap((p, i) => {
					const ultimo = i === n - 1;
					const items = [
						<TransitionSeries.Sequence key={p.id} durationInFrames={p.duracion + (ultimo ? 0 : p.trans)}>
							<Plano p={p} ep={ep} i={i} />
						</TransitionSeries.Sequence>,
					];
					if (!ultimo && p.trans > 0) {
						items.push(
							<TransitionSeries.Transition
								key={`${p.id}-t`}
								presentation={presentacion(p.transicion, ep.ancho, ep.alto)}
								timing={linearTiming({durationInFrames: p.trans})}
							/>,
						);
					}
					return items;
				})}
			</TransitionSeries>
			<Grano ep={ep} />
			{ep.subs && <Subtitulos subs={ep.subs} />}
			<AbsoluteFill style={{backgroundColor: '#000', opacity: negro}} />
			{ep.estimado && (
				<div style={{position: 'absolute', top: 20, left: 20, fontFamily: F.texto, fontSize: 22, color: '#f55'}}>
					BORRADOR (duraciones estimadas, sin voz ni imágenes)
				</div>
			)}
			<Sonido ep={ep} />
		</AbsoluteFill>
	);
};
