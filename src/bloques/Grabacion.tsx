import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {type AudioData, useAudioData, visualizeAudio} from '@remotion/media-utils';
import {CL} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps, Episodio} from '../tipos';

/**
 * GRABACIÓN (pedido del 10-dic-2026: «Audio Spectrum / carretes de cinta girando»): una grabadora de
 * carretes vista de frente, un poco inclinada sobre una mesa oscura. Los carretes giran (el de la
 * izquierda se vacía y el de la derecha se llena), la cinta pasa por el cabezal, los dos vúmetros
 * saltan y abajo un espectro de barras se mueve con la VOZ REAL del narrador (o la de params.audio).
 *
 * params:
 *   modo?: "carrete" (por defecto) | "casete" (casete en la caja con ventana y dos ruedas chicas)
 *   etiqueta?: "CINTA 3 · 24-NOV-1971"   lo escrito a mano en la etiqueta del carrete o del casete
 *   rotulo?: "INTERROGATORIO"            texto chico arriba, con la luz roja de REC que parpadea
 *   en?: palabra en que la cinta arranca (antes está quieta, el espectro plano)
 */
const frena = Easing.bezier(0.16, 1, 0.3, 1);

/** Trozo de voz que suena en el cuadro global g. */
const vozEn = (ep: Episodio, g: number) => {
	let elegida: Voz | null = null;
	for (const v of ep.audio.voces) if (v.desde <= g) elegida = v;
	return elegida;
};

const Carrete: React.FC<{x: number; y: number; r: number; lleno: number; giro: number; etiqueta?: string}> = ({x, y, r, lleno, giro, etiqueta}) => (
	<div style={{position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2}}>
		{/* rollo de cinta (marrón oscuro brillante), su radio depende de cuánto queda */}
		<div style={{position: 'absolute', inset: r * (1 - lleno) * 0.62, borderRadius: '50%', background: 'radial-gradient(circle, #2a1a10 0%, #3b2617 55%, #1a0f08 100%)', boxShadow: 'inset 0 0 12px rgba(0,0,0,0.8)'}} />
		{/* plato de metal con tres ventanas que gira */}
		<div style={{position: 'absolute', inset: 0, transform: `rotate(${giro}deg)`}}>
			<svg width={r * 2} height={r * 2} viewBox="-100 -100 200 200" style={{position: 'absolute', inset: 0}}>
				<defs>
					<radialGradient id="metal" cx="35%" cy="30%">
						<stop offset="0%" stopColor="#f2f3f5" />
						<stop offset="60%" stopColor="#9a9ca3" />
						<stop offset="100%" stopColor="#55575d" />
					</radialGradient>
				</defs>
				<path
					fillRule="evenodd"
					fill="url(#metal)"
					opacity={0.92}
					d={`M -98 0 A 98 98 0 1 0 98 0 A 98 98 0 1 0 -98 0 Z ${[0, 120, 240]
						.map((a) => {
							const p = (g: number, rr: number) => `${(Math.cos(((a + g) * Math.PI) / 180) * rr).toFixed(1)} ${(Math.sin(((a + g) * Math.PI) / 180) * rr).toFixed(1)}`;
							return `M ${p(-38, 26)} L ${p(-30, 86)} A 86 86 0 0 1 ${p(30, 86)} L ${p(38, 26)} A 26 26 0 0 0 ${p(-38, 26)} Z`;
						})
						.join(' ')}`}
				/>
				<circle r={18} fill="#2b2c30" stroke="#c8cad0" strokeWidth={3} />
				{[0, 120, 240].map((a) => (
					<rect key={a} x={-3} y={-17} width={6} height={9} fill="#c8cad0" transform={`rotate(${a})`} />
				))}
			</svg>
			{etiqueta && (
				<div style={{position: 'absolute', left: r * 0.62, top: r * 1.28, width: r * 0.76, padding: '4px 0', background: '#efe6cc', color: '#1d1a20', fontFamily: F.mano, fontSize: r * 0.11, textAlign: 'center', transform: 'rotate(-4deg)'}}>{etiqueta}</div>
			)}
		</div>
	</div>
);

const Vumetro: React.FC<{x: number; y: number; nivel: number; nombre: string}> = ({x, y, nivel, nombre}) => {
	const ang = -48 + nivel * 96;
	return (
		<div style={{position: 'absolute', left: x, top: y, width: 210, height: 120, borderRadius: 8, background: 'linear-gradient(180deg, #f6e7b8, #d9c084)', boxShadow: 'inset 0 0 14px rgba(120,70,0,0.55), 0 0 0 6px #1b1b1e'}}>
			<svg width={210} height={120} style={{position: 'absolute', inset: 0}}>
				{Array.from({length: 11}, (_, i) => {
					const a = ((-48 + i * 9.6 - 90) * Math.PI) / 180;
					return <line key={i} x1={105 + Math.cos(a) * 78} y1={112 + Math.sin(a) * 78} x2={105 + Math.cos(a) * (i % 5 === 0 ? 64 : 70)} y2={112 + Math.sin(a) * (i % 5 === 0 ? 64 : 70)} stroke={i > 7 ? '#c0161c' : '#2a2216'} strokeWidth={2} />;
				})}
				<path d="M 160 52 A 78 78 0 0 1 163 60" stroke="#c0161c" strokeWidth={6} fill="none" />
				<text x={105} y={98} textAnchor="middle" fontFamily="Arial" fontSize={14} fill="#2a2216" letterSpacing={2}>
					{nombre}
				</text>
				<line x1={105} y1={112} x2={105 + Math.cos(((ang - 90) * Math.PI) / 180) * 84} y2={112 + Math.sin(((ang - 90) * Math.PI) / 180) * 84} stroke="#111" strokeWidth={2.4} />
				<circle cx={105} cy={112} r={7} fill="#111" />
			</svg>
		</div>
	);
};

type Voz = {src: string; desde: number};

/** Con voz: lee el audio (frena el render hasta tenerlo) y dibuja. */
const ConVoz: React.FC<BloqueProps & {voz: Voz}> = ({p, ep, voz}) => {
	const audio = useAudioData(staticFile(voz.src));
	return <Cuerpo p={p} ep={ep} voz={voz} audio={audio} />;
};

export const Grabacion: React.FC<BloqueProps> = ({p, ep}) => {
	const voz = vozEn(ep, p.inicio + Math.round(p.duracion / 2));
	return voz ? <ConVoz p={p} ep={ep} voz={voz} /> : <Cuerpo p={p} ep={ep} voz={null} audio={null} />;
};

const Cuerpo: React.FC<BloqueProps & {voz: Voz | null; audio: AudioData | null}> = ({p, voz, audio}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const g = p.inicio + f;
	const arranca = (p.params.enFrame as number | undefined) ?? 6;
	const corre = interpolate(f, [arranca, arranca + 14], [0, 1], {...CL, easing: Easing.in(Easing.quad)});
	// espectro: 40 bandas de la voz real; sin audio, ruido suave
	let bandas: number[] = Array.from({length: 40}, (_, i) => 0.05 + 0.04 * random(`b${i}${Math.floor(f / 2)}`));
	if (audio && voz && g - voz.desde >= 0) {
		bandas = visualizeAudio({fps, frame: g - voz.desde, audioData: audio, numberOfSamples: 64}).slice(0, 40).map((v, i) => Math.min(1, Math.sqrt(v) * (1.2 + i * 0.05)));
	}
	bandas = bandas.map((b) => b * corre);
	const nivel = Math.min(1, (bandas.slice(0, 16).reduce((a, b) => a + b, 0) / 16) * 1.6);
	const entra = frena(interpolate(f, [0, 20], [0, 1], CL));
	const dur = p.duracion + p.trans;
	const avance = interpolate(f, [0, dur], [0.15, 0.32], CL);
	const giro = (f - arranca) * 7 * corre;
	const modo = p.params.modo ?? 'carrete';
	const rec = Math.floor(f / 15) % 2 === 0 && corre > 0;
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #24211f 0%, #100e0d 60%, #050404 100%)', overflow: 'hidden'}}>
			<AbsoluteFill style={{perspective: 2000}}>
				<div
					style={{
						position: 'absolute',
						left: 210,
						top: 70,
						width: 1500,
						height: 760,
						borderRadius: 26,
						transform: `translateY(${(1 - entra) * 90}px) rotateX(${14 - entra * 4}deg) scale(${0.96 + interpolate(f, [0, dur], [0, 0.03], CL)})`,
						opacity: entra,
						background: 'linear-gradient(180deg, #2f3034 0%, #1d1e21 60%, #16171a 100%)',
						boxShadow: '0 50px 90px rgba(0,0,0,0.85), inset 0 2px 0 rgba(255,255,255,0.12)',
					}}
				>
					{modo === 'casete' ? (
						<div style={{position: 'absolute', left: 300, top: 70, width: 900, height: 560, borderRadius: 24, background: 'linear-gradient(180deg, #e8e2d3, #cfc6b0)', boxShadow: 'inset 0 0 0 10px #1e1e20'}}>
							<div style={{position: 'absolute', left: 60, top: 40, right: 60, height: 120, background: '#f6f0dc', borderBottom: '6px solid #c0161c', fontFamily: F.mano, fontSize: 52, color: '#1d1a20', padding: '24px 30px'}}>{p.params.etiqueta ?? ''}</div>
							<div style={{position: 'absolute', left: 200, top: 220, width: 500, height: 200, borderRadius: 100, background: 'rgba(30,22,16,0.85)', boxShadow: 'inset 0 0 20px #000'}}>
								<Carrete x={110} y={100} r={80} lleno={1 - avance} giro={giro} />
								<Carrete x={390} y={100} r={80} lleno={avance} giro={giro * 1.3} />
							</div>
						</div>
					) : (
						<>
							<Carrete x={340} y={300} r={245} lleno={1 - avance} giro={giro} etiqueta={p.params.etiqueta} />
							<Carrete x={1160} y={300} r={245} lleno={avance} giro={giro * 1.25} />
							{/* la cinta: de un rollo al cabezal y del cabezal al otro */}
							<svg width={1500} height={760} style={{position: 'absolute', inset: 0}}>
								<path d={`M ${340 - 245 * (0.38 + 0.62 * (1 - avance))} 300 L 560 600 L 940 600 L ${1160 + 245 * (0.38 + 0.62 * avance)} 300`} fill="none" stroke="#3a2416" strokeWidth={9} />
								<rect x={690} y={575} width={120} height={60} rx={6} fill="#a7a9ae" stroke="#4b4d52" strokeWidth={3} />
								<circle cx={560} cy={600} r={16} fill="#c8cad0" />
								<circle cx={940} cy={600} r={16} fill="#c8cad0" transform={`rotate(${giro * 4} 940 600)`} />
							</svg>
						</>
					)}
					<Vumetro x={modo === 'casete' ? 40 : 560} y={modo === 'casete' ? 640 : 60} nivel={nivel} nombre="LEFT" />
					<Vumetro x={modo === 'casete' ? 1250 : 790} y={modo === 'casete' ? 640 : 60} nivel={Math.min(1, nivel * (0.9 + 0.15 * Math.sin(f * 0.7)))} nombre="RIGHT" />
				</div>
			</AbsoluteFill>
			{/* espectro de la voz: barras verdes de equipo viejo, con su reflejo */}
			<div style={{position: 'absolute', left: 360, right: 360, bottom: 60, height: 170, display: 'flex', alignItems: 'flex-end', gap: 6}}>
				{bandas.map((b, i) => (
					<div key={i} style={{flex: 1, height: `${Math.max(3, b * 100)}%`, background: b > 0.8 ? '#ff3b30' : b > 0.55 ? '#ffd23f' : '#3cff8a', boxShadow: '0 0 10px rgba(60,255,138,0.45)', opacity: 0.9}} />
				))}
			</div>
			{p.params.rotulo && (
				<div style={{position: 'absolute', left: 120, top: 60, display: 'flex', alignItems: 'center', gap: 18, fontFamily: F.maquina, fontSize: 40, color: '#e9e2cf', letterSpacing: 4, opacity: entra}}>
					<div style={{width: 22, height: 22, borderRadius: '50%', background: rec ? '#ff1f1f' : '#4a1010', boxShadow: rec ? '0 0 18px #ff1f1f' : 'none'}} />
					{p.params.rotulo}
				</div>
			)}
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.7) 100%)', pointerEvents: 'none'}} />
		</AbsoluteFill>
	);
};
