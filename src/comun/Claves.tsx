import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import type {Clave} from '../tipos';
import {GRIS, TextoEstudio, TituloEstudio} from './Estudio';
import {ESTILOS_TEXTO} from './Textos';
import {iv} from './util';
import {F} from '../marca';

/**
 * Texto en los momentos importantes (no hay subtítulos), como en Detrás del Enigma:
 * - frase: blanco con brillo, aparece palabra por palabra con la voz; la palabra clave en rojo.
 * - titulo: letras grandes con relieve blanco.
 * - rojo: frase corta grande en rojo brillante (preguntas, cifras).
 */
export const Claves: React.FC<{claves: Clave[]}> = ({claves}) => (
	<>
		{claves.map((c, i) => (
			<Sequence key={i} from={c.frame} durationInFrames={Math.max(1, c.hasta - c.frame)} layout="none">
				{ESTILOS_TEXTO[c.estilo] ? (
					React.createElement(ESTILOS_TEXTO[c.estilo], {c})
				) : c.estilo === 'titulo' ? (
					<Titulo c={c} />
				) : c.estilo === 'rojo' || c.estilo === 'glitch' ? (
					<Rojo c={c} />
				) : (
					<Frase c={c} />
				)}
			</Sequence>
		))}
	</>
);

const POS: Record<string, React.CSSProperties> = {
	abajo: {justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 120},
	centro: {justifyContent: 'center', alignItems: 'center'},
	arriba: {justifyContent: 'flex-start', alignItems: 'center', paddingTop: 110},
	arribaizq: {justifyContent: 'flex-start', alignItems: 'flex-start', padding: '100px 0 0 120px'},
	abajoizq: {justifyContent: 'flex-end', alignItems: 'flex-start', padding: '0 0 140px 130px'},
	izquierda: {justifyContent: 'flex-end', alignItems: 'flex-start', padding: '0 0 140px 130px'},
	// al costado de una tarjeta corrida a la izquierda (Medio con lado: "izquierda")
	derecha: {justifyContent: 'center', alignItems: 'flex-end', paddingRight: 110},
};

const palabrasDe = (c: Clave) =>
	(c.palabras ?? c.texto.split(/\s+/).map((t, k) => ({t, f: c.frame + k * 4, rojo: false}))).map((w, k, todas) => ({
		...w,
		f: w.f - c.frame,
		// «la última palabra entra gris y se aclara» (Silk Road)
		gris: !!c.ultimaGris && k === todas.length - 1,
	}));

const Frase: React.FC<{c: Clave}> = ({c}) => {
	const f = useCurrentFrame();
	const dur = c.hasta - c.frame;
	const fuera = iv(f, [dur - 6, dur], [1, 0]);
	return (
		<AbsoluteFill style={{...POS[c.pos ?? 'abajo'], opacity: fuera, filter: `blur(${(1 - fuera) * 6}px)`}}>
			{/* halo oscuro detrás para que se lea sobre cualquier imagen (en el gris casi no se nota) */}
			<div
				style={{
					position: 'absolute',
					width: c.pos === 'derecha' ? 900 : 1500,
					height: 260,
					left: c.pos === 'izquierda' ? -200 : c.pos === 'derecha' ? 1040 : '50%',
					marginLeft: c.pos === 'izquierda' || c.pos === 'derecha' ? 0 : -750,
					...(c.pos === 'arriba' ? {top: 30} : c.pos === 'centro' || c.pos === 'derecha' ? {top: 410} : {bottom: 30}),
					background: 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.35) 45%, rgba(0,0,0,0) 75%)',
					opacity: iv(f, [0, 6], [0, 1]),
				}}
			/>
			<TextoEstudio palabras={palabrasDe(c)} fuente={F.redonda} tam={c.tam ?? 58} style={{maxWidth: c.pos === 'derecha' ? 760 : 1500, position: 'relative'}} alinear={c.pos === 'izquierda' ? 'left' : 'center'} />
		</AbsoluteFill>
	);
};

const Titulo: React.FC<{c: Clave}> = ({c}) => {
	const f = useCurrentFrame();
	const dur = c.hasta - c.frame;
	const fuera = iv(f, [dur - 8, dur], [1, 0]);
	return (
		<AbsoluteFill style={{...POS[c.pos ?? 'centro'], opacity: fuera}}>
			<TituloEstudio texto={c.texto} tam={c.tam ?? (c.texto.length > 14 ? 120 : 160)} />
		</AbsoluteFill>
	);
};

const Rojo: React.FC<{c: Clave}> = ({c}) => {
	const f = useCurrentFrame();
	const dur = c.hasta - c.frame;
	const fuera = iv(f, [dur - 6, dur], [1, 0]);
	const entra = iv(f, [0, 8], [0, 1]);
	return (
		<AbsoluteFill style={{...POS[c.pos ?? 'centro'], opacity: fuera * entra}}>
			<div
				style={{
					fontFamily: 'Arial, Helvetica, sans-serif',
					fontWeight: 900,
					fontSize: c.tam ?? 96,
					color: GRIS.rojo,
					letterSpacing: 1,
					textShadow: '0 0 14px rgba(255,30,30,0.9), 0 0 42px rgba(255,0,0,0.6), 0 4px 6px rgba(0,0,0,0.7)',
					transform: `scale(${1.12 - 0.12 * entra}) perspective(900px) rotateY(${-8 + iv(f, [0, dur], [0, 6])}deg)`,
					filter: `blur(${(1 - entra) * 8}px)`,
					textAlign: 'center',
				}}
			>
				{c.texto}
			</div>
		</AbsoluteFill>
	);
};
