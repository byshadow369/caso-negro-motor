import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Fondo, Polvo, Vineta} from '../comun/Escena';
import {Foto, iv, rec, salida} from '../comun/util';
import {C, F} from '../marca';
import type {BloqueProps} from '../tipos';

/** El ritual de Cuarto Oscuro: la carpeta negra se abre, muestra el expediente y cae el sello del estado. */
export const Carpeta: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const dur = p.duracion;
	const {abrirFrame = 10, selloFrame = 70, estado = 'CASO ABIERTO', img} = p.params;
	const apertura = iv(f, [abrirFrame, abrirFrame + 26], [0, 1], salida);
	const s = spring({frame: f - selloFrame, fps, config: {damping: 10, stiffness: 170}});
	const W = 1100;
	const H = 760;
	const empuje = iv(f, [0, dur], [0.86, 1.05]);
	return (
		<AbsoluteFill>
			<Fondo ep={ep} tipo="mesa" dur={dur} />
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', perspective: 2400}}>
				<div style={{position: 'relative', width: W, height: H, transform: `scale(${empuje}) rotateX(${iv(f, [0, dur], [14, 6])}deg)`, transformStyle: 'preserve-3d'}}>
					{/* Interior de la carpeta + hoja del expediente */}
					<div style={{position: 'absolute', inset: 0, background: '#121214', borderRadius: 10, boxShadow: '0 50px 110px rgba(0,0,0,0.8)'}} />
					<div style={{position: 'absolute', left: 40, top: 34, right: 40, bottom: 34, background: '#e9e2cf', padding: '46px 60px', boxShadow: '0 4px 14px rgba(0,0,0,0.4)'}}>
						<div style={{fontFamily: F.maquina, fontSize: 34, color: C.tinta, letterSpacing: 3}}>EXPEDIENTE N.º {ep.expediente}</div>
						<div style={{height: 3, background: C.tinta, margin: '16px 0 26px', width: 560}} />
						<div style={{fontFamily: F.texto, fontWeight: 800, fontSize: 22, letterSpacing: 8, color: '#6a5d4a'}}>CASO</div>
						<div style={{fontFamily: F.titulo, fontSize: 150, lineHeight: 1, color: '#111', width: 560}}>{ep.caso.toUpperCase()}</div>
						{[420, 380, 460, 300, 400].map((w, i) => (
							<div key={i} style={{height: 16, width: w, background: '#c4bba7', marginTop: 20, borderRadius: 2}} />
						))}
						<div style={{position: 'absolute', right: 60, top: 70, width: 340, height: 260, transform: 'rotate(4deg)', border: '10px solid #f6f3ea', boxShadow: '0 10px 25px rgba(0,0,0,0.35)', overflow: 'hidden'}}>
							<Foto r={rec(ep, img)} nombre={img} style={{filter: 'sepia(0.4) contrast(1.1)'}} />
						</div>
						<div style={{position: 'absolute', right: 190, top: 52, width: 34, height: 84, border: '5px solid #8d8d8d', borderRadius: 18, transform: 'rotate(4deg)'}} />
						{f >= selloFrame && (
							<div
								style={{
									position: 'absolute',
									right: 70,
									bottom: 70,
									fontFamily: F.titulo,
									fontSize: 110,
									letterSpacing: 6,
									color: '#b36b00',
									border: '9px solid #b36b00',
									padding: '6px 30px 0',
									transform: `rotate(-12deg) scale(${2.2 - 1.2 * s})`,
									opacity: Math.min(1, s * 1.5) * 0.9,
									mixBlendMode: 'multiply',
								}}
							>
								{estado}
							</div>
						)}
					</div>
					{/* Tapa: gira sobre el borde izquierdo */}
					<div
						style={{
							position: 'absolute',
							inset: 0,
							transformOrigin: 'left center',
							transform: `rotateY(${-168 * apertura}deg)`,
							transformStyle: 'preserve-3d',
						}}
					>
						<div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden', borderRadius: 10, background: 'linear-gradient(135deg,#1a1a1c 0%,#0b0b0c 60%,#141416 100%)', border: '1px solid #2a2a2e'}}>
							<div style={{position: 'absolute', left: 60, top: -46, width: 300, height: 56, background: C.ambar, borderRadius: '10px 10px 0 0', fontFamily: F.titulo, fontSize: 44, color: C.negro, textAlign: 'center', paddingTop: 6}}>
								CUARTO OSCURO
							</div>
							<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
								<div style={{width: 250, height: 250, borderRadius: '50%', border: `8px solid ${C.ambar}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 40px rgba(255,176,0,0.25)'}}>
									<div style={{fontFamily: F.titulo, fontSize: 150, color: C.ambar, paddingTop: 14}}>CO</div>
								</div>
								<div style={{fontFamily: F.maquina, fontSize: 36, color: C.hueso, marginTop: 34, letterSpacing: 6, opacity: 0.8}}>EXP. {ep.expediente}</div>
							</AbsoluteFill>
						</div>
						<div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', borderRadius: 10, background: '#101012'}} />
					</div>
				</div>
			</AbsoluteFill>
			<Polvo ancho={1920} alto={1080} n={35} />
			<Vineta fuerza={0.85} />
		</AbsoluteFill>
	);
};
