import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, random, staticFile, useCurrentFrame} from 'remotion';
import {CL, rec} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

/**
 * NOMBRES EN CLAVE (estreno EP006): una hoja de archivo flota inclinada en 2.5D sobre un escritorio oscuro.
 * Cada fila escribe a pluma el nombre real; una raya de tinta roja lo tacha (trazo con temblor) y a la
 * derecha el nombre en clave se descifra letra por letra, de signos al azar a la palabra, con un sello
 * rojo. Un retrato real (opcional) entra en un medallón ovalado que flota más cerca de la cámara.
 *
 * params:
 *   rotulo?: "ORDEN DE LOS ILLUMINATI · NOMBRES EN CLAVE"
 *   filas: [{nombre: "ADAM WEISHAUPT", en?: palabra, clave: {texto: "SPARTACUS", en?: palabra}, img?: recurso}]
 *     sin "en", cada fila entra 16 cuadros después de la anterior; sin clave.en, 14 cuadros después de tachar.
 */
type Fila = {nombre: string; enFrame?: number; img?: string; clave: {texto: string; enFrame?: number}};

const SIGNOS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ⊕∆◊§†‡¶#&%';

/** texto que se descifra: cada letra pasa por signos al azar y se fija en orden */
const descifrar = (txt: string, k: number, semilla: string) =>
	txt
		.split('')
		.map((c, i) => {
			if (c === ' ') return ' ';
			const fija = k * (txt.length + 4) - 4 > i;
			if (fija) return c;
			if (k <= 0) return '';
			return SIGNOS[Math.floor(random(`${semilla}-${i}-${Math.floor(k * 40)}`) * SIGNOS.length)];
		})
		.join('');

export const NombresClave: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const filas: Fila[] = p.params.filas ?? [];
	const dur = p.duracion + p.trans;
	const d = interpolate(f, [0, dur], [0, 1], CL);
	const entra = Easing.out(Easing.cubic)(interpolate(f, [0, 16], [0, 1], CL));
	const W = 1180;
	const H = 150 + filas.length * 170;
	const conRetrato = filas.find((x) => x.img);
	const retrato = conRetrato ? rec(ep, conRetrato.img) : undefined;
	const f0Ret = conRetrato?.enFrame ?? 4;
	const kRet = Easing.out(Easing.back(1.3))(interpolate(f, [f0Ret, f0Ret + 18], [0, 1], CL));
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 45% 40%, #2a2219 0%, #120e0a 55%, #050403 100%)', overflow: 'hidden'}}>
			{/* luz de vela que respira sobre el escritorio */}
			<AbsoluteFill style={{background: `radial-gradient(circle at 30% 30%, rgba(255,170,80,${0.16 + Math.sin(f / 5) * 0.02 + Math.sin(f / 2.3) * 0.01}) 0%, rgba(0,0,0,0) 45%)`}} />
			<AbsoluteFill style={{perspective: 1600}}>
				{/* la hoja */}
				<div
					style={{
						position: 'absolute',
						left: 960 - W / 2 + 120,
						top: 540 - H / 2,
						width: W,
						height: H,
						transform: `translateY(${(1 - entra) * 80}px) rotateX(${14 - d * 6}deg) rotateZ(${-2 + d * 1.2}deg) scale(${0.96 + d * 0.05})`,
						opacity: entra,
						background: 'linear-gradient(170deg, #e9dcc0 0%, #d9c7a0 60%, #c7b085 100%)',
						boxShadow: '0 40px 80px rgba(0,0,0,0.7), inset 0 0 90px rgba(120,80,30,0.45)',
						borderRadius: 3,
					}}
				>
					<div style={{position: 'absolute', left: 60, top: 40, fontFamily: F.maquina, fontSize: 30, letterSpacing: 6, color: 'rgba(60,40,20,0.85)'}}>
						{p.params.rotulo ?? 'NOMBRES EN CLAVE'}
					</div>
					<div style={{position: 'absolute', left: 60, right: 60, top: 92, height: 2, background: 'rgba(60,40,20,0.5)'}} />
					{filas.map((x, i) => {
						const fi = x.enFrame ?? 8 + i * 16;
						const fTacha = fi + 12;
						const fClave = x.clave.enFrame ?? fTacha + 14;
						const kNombre = interpolate(f, [fi, fi + 12], [0, 1], CL);
						const kTacha = Easing.out(Easing.quad)(interpolate(f, [fTacha, fTacha + 8], [0, 1], CL));
						const kClave = interpolate(f, [fClave, fClave + 16], [0, 1], CL);
						const sello = Easing.out(Easing.back(2))(interpolate(f, [fClave + 12, fClave + 20], [0, 1], CL));
						const y = 130 + i * 170;
						const visible = x.nombre.slice(0, Math.round(kNombre * x.nombre.length));
						const largo = 40 + x.nombre.length * 27;
						const temblor = (n: number) => (random(`t${i}-${n}`) - 0.5) * 7;
						const raya = `M 50 ${y + 62 + temblor(0)} C ${50 + largo * 0.3} ${y + 52 + temblor(1)}, ${50 + largo * 0.7} ${y + 70 + temblor(2)}, ${50 + largo} ${y + 58 + temblor(3)}`;
						return (
							<React.Fragment key={i}>
								<div style={{position: 'absolute', left: 60, top: y + 28, fontFamily: F.cita, fontSize: 54, color: 'rgba(35,22,10,0.92)', whiteSpace: 'nowrap'}}>{visible}</div>
								<svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
									<path d={raya} fill="none" stroke="#b3121a" strokeWidth={9} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - kTacha} opacity={0.9} />
									{kClave > 0 && (
										<path d={`M ${70 + largo} ${y + 60} L ${120 + largo} ${y + 60} M ${108 + largo} ${y + 50} L ${120 + largo} ${y + 60} L ${108 + largo} ${y + 70}`} stroke="rgba(60,40,20,0.75)" strokeWidth={4} fill="none" />
									)}
								</svg>
								<div
									style={{
										position: 'absolute',
										left: 150 + largo,
										top: y + 22,
										padding: '6px 18px',
										fontFamily: F.mono,
										fontWeight: 600,
										fontSize: 58,
										letterSpacing: 8,
										color: '#b3121a',
										border: `5px solid rgba(179,18,26,${sello * 0.85})`,
										transform: `rotate(${-4 + i * 2.5}deg) scale(${1.4 - sello * 0.4})`,
										opacity: kClave > 0 ? 1 : 0,
										whiteSpace: 'nowrap',
										mixBlendMode: 'multiply',
									}}
								>
									{descifrar(x.clave.texto, kClave, `${p.id}${i}`)}
								</div>
							</React.Fragment>
						);
					})}
				</div>
				{/* retrato real en medallón, más cerca de la cámara (paralaje) */}
				{retrato?.src && (
					<div
						style={{
							position: 'absolute',
							left: 150 - d * 30,
							top: 250 + d * 12,
							width: 360,
							height: 460,
							borderRadius: '50%',
							overflow: 'hidden',
							border: '10px solid #b89a5e',
							boxShadow: '0 30px 60px rgba(0,0,0,0.75), inset 0 0 40px rgba(0,0,0,0.6)',
							transform: `translateZ(120px) rotateY(${12 - d * 8}deg) scale(${kRet})`,
							opacity: kRet > 0 ? 1 : 0,
						}}
					>
						<Img src={staticFile(retrato.src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 28%', transform: `scale(${1.3 + d * 0.08})`, filter: 'sepia(0.35) contrast(1.1)'}} />
					</div>
				)}
			</AbsoluteFill>
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.7) 100%)'}} />
		</AbsoluteFill>
	);
};
