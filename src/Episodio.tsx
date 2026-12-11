import React from 'react';
import {AbsoluteFill, Audio, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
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
import {Recorte} from './bloques/Recorte';
import {Notas} from './bloques/Notas';
import {Medio} from './bloques/Medio';
import {Personaje} from './bloques/Personaje';
import {Navegador} from './bloques/Navegador';
import {Anios} from './bloques/Anios';
import {Escena25D} from './bloques/Escena25D';
import {MapaVuelo} from './bloques/MapaVuelo';
import {Iconos} from './bloques/Iconos';
import {Comparar} from './bloques/Comparar';
import {Chat} from './bloques/Chat';
import {Objeto3D} from './bloques/Objeto3D';
import {Losa, medida, useFlota} from './comun/Losa';
import {Fondo} from './comun/Fondos';
import {Claves} from './comun/Claves';
import {EfectosPlano, Paleta} from './comun/Efectos';
import {Atmosfera} from './comun/Atmosfera';
import {Marcas} from './comun/Marcas';
import {Foro} from './bloques/Foro';
import {Estego} from './bloques/Estego';
import {Globo} from './bloques/Globo';
import {Runas} from './bloques/Runas';
import {PisoFecha} from './bloques/PisoFecha';
import {NotaDoblada} from './bloques/NotaDoblada';
import {Rescate} from './bloques/Rescate';
import {Desembarco} from './bloques/Desembarco';
import {MapaNoroeste} from './bloques/MapaNoroeste';
import {Evidencia} from './bloques/Evidencia';
import {Colgados} from './bloques/Colgados';
import {Reloj} from './bloques/Reloj';
import {Grabacion} from './bloques/Grabacion';
import {NombresClave} from './bloques/NombresClave';
import {PiramideOjo} from './bloques/PiramideOjo';
import {Encima} from './comun/Encima';
import {Grano} from './comun/Escena';
import {CL, rec} from './comun/util';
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
	Recorte,
	Notas,
	Medio,
	Personaje,
	Navegador,
	Anios,
	Escena25D,
	MapaVuelo,
	Iconos,
	Comparar,
	Chat,
	Objeto3D,
	Foro,
	Estego,
	Globo,
	Runas,
	// EP005 (D. B. Cooper)
	PisoFecha,
	NotaDoblada,
	Rescate,
	Desembarco,
	MapaNoroeste,
	Evidencia,
	Colgados,
	Reloj,
	Grabacion,
	NombresClave,
	PiramideOjo,
};

const Falta: React.FC<BloqueProps> = ({p}) => (
	<AbsoluteFill style={{background: '#300', color: '#fff', fontFamily: F.texto, fontSize: 50, alignItems: 'center', justifyContent: 'center'}}>
		Bloque desconocido: {p.bloque}
	</AbsoluteFill>
);

/** Cámara viva encima de cada bloque. Análisis 3 (11-dic-2026, últimos 20): en la referencia la cámara
 *  apenas se mueve (zoom mediano 0,65 % por plano, p90 4,6 %): un push lento de ~1,3 % y una deriva de
 *  pocos píxeles. Nada de golpes de zoom en cada palabra (sumaban +10 % y se veía barato). Un bloque la
 *  apaga con params.rig = false. */
const CamaraViva: React.FC<{p: BloqueProps['p']; i: number; children: React.ReactNode}> = ({p, i, children}) => {
	const f = useCurrentFrame();
	if (p.params.rig === false) return <>{children}</>;
	const largo = p.duracion + p.trans;
	const t = Easing.bezier(0.45, 0, 0.55, 1)(Math.min(1, Math.max(0, f / largo)));
	const deriva = i % 2 === 0 ? 1 + 0.013 * t : 1.013 - 0.013 * t;
	const dx = Math.sin(f / 90 + i) * 4;
	const dy = Math.cos(f / 110 + i) * 2.5;
	return <AbsoluteFill style={{transform: `translate(${dx}px, ${dy}px) scale(${deriva})`}}>{children}</AbsoluteFill>;
};

/** Bloques que se dibujan sobre el estudio gris común (sin fondo propio): así, al cambiar de plano,
 *  solo se mueven las tarjetas y el fondo queda quieto, como en la referencia. */
const ESTUDIO = new Set(['PantallaAzul', 'Titulo3D', 'Ventanas', 'Galeria', 'Contador', 'Personas', 'LineaTiempo', 'Documento', 'Silueta', 'Recorte', 'Notas', 'Medio', 'Personaje', 'Navegador', 'Anios']);

/** Bloques que se dibujan a pantalla completa por dentro (mapas, pizarra, 3D, foto 2.5D…). Pueden
 *  ir dentro de una tarjeta (Losa) que flota en el estudio gris o a pantalla completa: lo decide
 *  params.tarjeta (true/false). Si el storyboard no lo dice, pipeline/datos.py elige según
 *  ESTILO.md (tarjeta solo cuando hace falta, y alternando). */
const EN_TARJETA = new Set(['FotoProfundidad', 'MapaRuta', 'MapaRed', 'Pizarra', 'Archivo', 'Barco3D', 'Ordenador3D', 'Rejilla3D', 'Carpeta', 'FechaGrande', 'TarjetasFlotantes']);

const Marco: React.FC<{p: BloqueProps['p']; i: number; children: React.ReactNode}> = ({p, i, children}) => {
	const fl = useFlota(i * 1.7);
	const {w, h} = medida(p.params.marco, p.params.marcoAncho ?? 1300, 780);
	const borde = 9;
	const iw = w - borde * 2;
	const ih = h - borde * 2;
	const esc = Math.max(iw / 1920, ih / 1080);
	const ry = p.params.marcoGiro ?? (i % 2 === 0 ? 11 : -11);
	return (
		<AbsoluteFill style={{perspective: 1700, perspectiveOrigin: '50% 45%'}}>
			<AbsoluteFill style={{transformStyle: 'preserve-3d', transform: `translate(${fl.x}px, ${fl.y}px) rotateX(${fl.rx}deg) rotateY(${fl.ry}deg)`}}>
				<Losa w={w} h={h} x={p.params.marcoX ?? 0} y={p.params.marcoY ?? -20} rx={4} ry={ry} rz={p.params.marcoLadeo ?? (i % 2 === 0 ? -1.5 : 1.5)}>
					<div style={{position: 'absolute', left: (iw - 1920 * esc) / 2, top: (ih - 1080 * esc) / 2, width: 1920, height: 1080, transformOrigin: '0 0', transform: `scale(${esc})`, overflow: 'hidden'}}>
						{children}
					</div>
				</Losa>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

const Plano: React.FC<BloqueProps & {i: number}> = ({p, ep, i}) => {
	const B = BLOQUES[p.bloque] ?? Falta;
	const enTarjeta = EN_TARJETA.has(p.bloque) && p.params.tarjeta !== false && p.params.pantallaCompleta !== true;
	const fondoNegro = !ESTUDIO.has(p.bloque) && !enTarjeta;
	return (
		<AbsoluteFill style={{backgroundColor: fondoNegro ? C.negro : undefined, overflow: 'hidden'}}>
			{/* fondo propio del plano (si no, se ve el del episodio, que está detrás de todos) */}
			{!fondoNegro && p.params.estudio && <Fondo tipo={p.params.estudio} />}
			<EfectosPlano params={p.params}>
				<CamaraViva p={p} i={i}>
					{enTarjeta ? (
						<Marco p={p} i={i}>
							<B p={p} ep={ep} />
						</Marco>
					) : (
						<B p={p} ep={ep} />
					)}
					{/* marcas sobre cualquier bloque (en Escena25D las dibuja el bloque, pegadas a su cámara) */}
					{p.bloque !== 'Escena25D' && p.params.marcas?.length > 0 && <Marcas marcas={p.params.marcas} />}
					{/* fotos, capturas o íconos que aparecen ENCIMA (marco a mano, sube, gira, persiana, rueda, vuela) */}
					{p.params.encima?.length > 0 && <Encima lista={p.params.encima} ep={ep} dur={p.duracion} />}
				</CamaraViva>
			</EfectosPlano>
			<Claves claves={p.claves} />
		</AbsoluteFill>
	);
};

const Sonido: React.FC<{ep: Ep}> = ({ep}) => {
	const {voces, musica, sfx, ducking} = ep.audio;
	const desde = ep.audio.musicaDesde ?? 0;
	// Música como en la referencia (análisis 2): ~11,5 dB bajo la voz en las pausas y solo −2,5 dB
	// más cuando habla el narrador. musicaVol la calcula pipeline/datos.py midiendo la voz.
	const vol = ep.audio.musicaVol ?? 0.28;
	const volumenMusica = (f: number) => {
		const fa = f + desde;
		const d = Math.min(...ducking.map(([a, b]) => (fa < a ? a - fa : fa > b ? fa - b : 0)), 999);
		// cambio de tramo: la música se calla 1,2 s antes del corte y vuelve de golpe con el plano nuevo
		// (en la referencia la música «cambia de sección» justo en el corte)
		let tramo = 1;
		for (const [a, b] of ep.audio.tramos ?? []) {
			if (fa >= a - 8 && fa < b) tramo = Math.min(tramo, interpolate(fa, [a - 8, a + 10], [1, 0.35], CL));
		}
		return interpolate(d, [0, 12], [vol * 0.75, vol], CL) * interpolate(f, [0, 20], [0, 1], CL) * tramo;
	};
	return (
		<>
			{voces.map((v) => (
				<Sequence key={v.src} from={v.desde} layout="none">
					<Audio src={staticFile(v.src)} volume={1} />
				</Sequence>
			))}
			{musica && (
				<Sequence from={desde} layout="none">
					<Audio src={staticFile(musica)} volume={volumenMusica} />
				</Sequence>
			)}
			{sfx.map((s, i) => {
				const largo = s.hasta ? Math.max(1, s.hasta - s.desde) : undefined;
				// si se corta antes de terminar, baja en 2 cuadros (sin chasquido)
				const fu = s.fundido ?? 0; // ambientes: entran y salen suave
				const vol = largo
					? (f: number) => s.vol * interpolate(f, [largo - 2 - fu, largo], [1, 0], CL) * (fu ? interpolate(f, [0, fu], [0, 1], CL) : 1)
					: s.vol;
				return (
					<Sequence key={i} from={s.desde} durationInFrames={largo} layout="none">
						<Audio src={staticFile(s.src)} volume={vol} loop={!!s.bucle} />
					</Sequence>
				);
			})}
		</>
	);
};

export const Episodio: React.FC<{ep: Ep}> = ({ep}) => {
	const f = useCurrentFrame();
	const n = ep.planos.length;
	const negro = Math.max(interpolate(f, [0, 10], [1, 0], CL), interpolate(f, [ep.total - 24, ep.total], [0, 1], CL));
	return (
		<AbsoluteFill style={{backgroundColor: '#000'}}>
			<Fondo tipo={ep.estudio} />
			{/* Gradación común (análisis 2): la referencia es poco saturada (mediana 26 de 255) con acentos
			    rojos y un contraste firme. Se aplica a todo el episodio para que fotos, IA y video parezcan uno. */}
			{/* atmósfera global (src/comun/Atmosfera.tsx): polvo 3D, niebla, viñeta viva, parpadeo, aberración de lente */}
			<Atmosfera a={ep.atmosfera} filtroBase={`brightness(${ep.grado?.brillo ?? 1}) saturate(${ep.grado?.saturacion ?? 0.8}) contrast(${ep.grado?.contraste ?? 1.06})`}>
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
								presentation={presentacion(p.transicion, ep.ancho, ep.alto, {
									texto: p.params.atraviesa,
									punto: p.params.punto,
									punto2: p.params.punto2,
									forma: p.params.forma,
									img: p.params.cortina && rec(ep, p.params.cortina)?.src ? staticFile(rec(ep, p.params.cortina)!.src!) : undefined,
								})}
								timing={linearTiming({durationInFrames: p.trans})}
							/>,
						);
					}
					return items;
				})}
			</TransitionSeries>
			</Atmosfera>
			<Paleta paleta={ep.paleta} />
			<Grano ep={ep} />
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
