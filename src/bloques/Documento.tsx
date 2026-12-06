import React from 'react';
import {AbsoluteFill, Img, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Camara, Fondo, Vineta} from '../comun/Escena';
import {Foto, iv, rec, tex} from '../comun/util';
import {C, F} from '../marca';
import type {BloqueProps} from '../tipos';

/** Documentos: «diario» (página escrita a máquina, resaltado y sello) o «periodico» (recorte real). */
export const Documento: React.FC<BloqueProps> = (props) =>
	props.p.params.tipo === 'periodico' ? <Periodico {...props} /> : <Diario {...props} />;

const Diario: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const dur = p.duracion;
	const {titulo = '', lineas = [] as string[], resaltar = -1, sello = '', recreacion = false, selloFrame = Math.floor(dur * 0.62)} =
		p.params;
	const VEL = 1.6; // letras por cuadro
	let acumulado = 0;
	const inicioTecleo = 12;
	const finTecleo = inicioTecleo + (lineas as string[]).reduce((a: number, l: string) => a + l.length, 0) / VEL;
	const s = spring({frame: f - selloFrame, fps, config: {damping: 10, stiffness: 170}});
	const papel = tex(ep, 'papel.png');
	return (
		<AbsoluteFill>
			<Fondo ep={ep} tipo="mesa" dur={dur} />
			<Camara dur={dur} zoom={[1.04, 1.18]} y={[10, -24]} rot={[-1, 0.4]}>
				<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
					<div
						style={{
							width: 1150,
							height: 800,
							position: 'relative',
							background: '#e8dec6',
							boxShadow: '0 45px 90px rgba(0,0,0,0.7)',
							transform: 'rotate(-2deg)',
							padding: '70px 90px 60px 150px',
							overflow: 'hidden',
						}}
					>
						{papel && <Img src={papel} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.9}} />}
						<div
							style={{
								position: 'absolute',
								inset: 0,
								backgroundImage: 'repeating-linear-gradient(180deg, transparent 0 63px, rgba(60,90,140,0.22) 63px 65px)',
								backgroundPosition: '0 40px',
							}}
						/>
						<div style={{position: 'absolute', top: 0, bottom: 0, left: 120, width: 2, background: 'rgba(180,40,40,0.35)'}} />
						<div style={{position: 'relative', fontFamily: F.maquina, fontSize: 44, color: C.tinta, letterSpacing: 4, borderBottom: `2px solid ${C.tinta}`, paddingBottom: 10, marginBottom: 50, opacity: iv(f, [0, 8], [0, 1])}}>
							{titulo}
						</div>
						{(lineas as string[]).map((l, i) => {
							const desde = inicioTecleo + acumulado / VEL;
							acumulado += l.length;
							const n = Math.max(0, Math.min(l.length, Math.floor((f - desde) * VEL)));
							const res = i === resaltar ? iv(f, [finTecleo + 4, finTecleo + 16], [0, 1]) : 0;
							return (
								<div key={i} style={{position: 'relative', fontFamily: F.maquina, fontSize: 50, color: C.tinta, lineHeight: '65px', marginBottom: 6}}>
									<div style={{position: 'absolute', left: -8, top: 8, height: 52, width: `${res * 102}%`, background: 'rgba(255,176,0,0.55)', mixBlendMode: 'multiply'}} />
									<span style={{position: 'relative'}}>{l.slice(0, n)}</span>
									{n > 0 && n < l.length && <span style={{opacity: f % 10 < 5 ? 1 : 0}}>▌</span>}
								</div>
							);
						})}
						{sello && f >= selloFrame && (
							<div
								style={{
									position: 'absolute',
									right: 70,
									bottom: 90,
									fontFamily: F.titulo,
									fontSize: 92,
									color: '#a34d00',
									border: '7px solid #a34d00',
									padding: '6px 24px 0',
									transform: `rotate(9deg) scale(${2 - s})`,
									opacity: Math.min(1, s * 1.5) * 0.85,
									mixBlendMode: 'multiply',
								}}
							>
								{sello}
							</div>
						)}
					</div>
				</AbsoluteFill>
			</Camara>
			{recreacion && <Etiqueta texto="RECREACIÓN" />}
			<Vineta fuerza={0.8} />
		</AbsoluteFill>
	);
};

const Periodico: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const dur = p.duracion;
	const r = rec(ep, p.params.img);
	const ANCHO = 920;
	const alto = r ? (ANCHO * r.h) / r.w : 1600;
	const sube = Math.max(0, alto - 900) * 0.6;
	return (
		<AbsoluteFill>
			<Fondo ep={ep} tipo="mesa" dur={dur} />
			<Camara dur={dur} zoom={[1.05, 1.22]} temblor={0.6}>
				<AbsoluteFill style={{alignItems: 'center'}}>
					<div
						style={{
							position: 'absolute',
							top: iv(f, [0, dur], [90, 90 - sube]),
							width: ANCHO,
							height: alto,
							transform: 'rotate(-2.5deg)',
							boxShadow: '0 50px 100px rgba(0,0,0,0.75)',
							overflow: 'hidden',
						}}
					>
						<Foto r={r} nombre={p.params.img} style={{filter: 'sepia(0.3) contrast(1.12) brightness(0.95)'}} />
						<div
							style={{
								position: 'absolute',
								inset: 0,
								background: `linear-gradient(105deg, transparent ${iv(f, [0, dur], [-30, 90])}%, rgba(255,240,210,0.22) ${iv(f, [0, dur], [-15, 105])}%, transparent ${iv(f, [0, dur], [0, 120])}%)`,
							}}
						/>
					</div>
				</AbsoluteFill>
			</Camara>
			{p.params.pie && <Pie texto={p.params.pie} />}
			<Vineta fuerza={0.75} />
		</AbsoluteFill>
	);
};

export const Pie: React.FC<{texto: string}> = ({texto}) => {
	const f = useCurrentFrame();
	return (
		<AbsoluteFill style={{justifyContent: 'flex-end', padding: '0 0 70px 110px'}}>
			<div style={{display: 'flex', alignItems: 'center', gap: 18, opacity: iv(f, [8, 20], [0, 1])}}>
				<div style={{width: 6, height: 44, background: C.ambar}} />
				<div style={{fontFamily: F.texto, fontWeight: 600, fontSize: 28, color: C.hueso, textShadow: '0 2px 12px #000'}}>{texto}</div>
			</div>
		</AbsoluteFill>
	);
};

export const Etiqueta: React.FC<{texto: string}> = ({texto}) => (
	<AbsoluteFill style={{alignItems: 'flex-end', padding: '60px 80px'}}>
		<div style={{fontFamily: F.texto, fontWeight: 800, fontSize: 20, letterSpacing: 6, color: C.hueso, border: `2px solid ${C.hueso}`, padding: '8px 16px', opacity: 0.7}}>
			{texto}
		</div>
	</AbsoluteFill>
);
