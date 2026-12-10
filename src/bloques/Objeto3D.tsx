import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, random, staticFile, useCurrentFrame} from 'remotion';
import {Polvo, Vineta} from '../comun/Escena';
import {GRIS} from '../comun/Estudio';
import {Icono} from '../comun/Iconos';
import {CL, rec} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps, Episodio} from '../tipos';

/**
 * OBJETO3D: los objetos y escenarios 3D de la referencia, en CSS 3D (rápidos y nítidos en la nube).
 * params.modo:
 *  "sello"       un sello o emblema (img o icono) que cuelga y se balancea como péndulo; la cámara baja
 *                siguiendo una línea punteada (Kryptos: el sello de la CIA). texto? debajo.
 *  "moneda"      moneda 3D que gira (icono "bitcoin" o img) con un anillo rojo punteado alrededor y,
 *                opcional, usuarios a los lados (lados: true) (Silk Road).
 *  "muro"        pared de fotos flotando (imgs) que la cámara recorre; vertical: true = como pantallas de
 *                celular (4chan).
 *  "boveda"      marco de hormigón tipo bóveda con una imagen (img) o un ícono (icono) al fondo; la cámara
 *                entra. persiana: {img, en} = otra imagen que baja como persiana (Kryptos: la bandera).
 *  "chapa"       fondo de chapa perforada con una foto (img) y datos en etiquetas amarillas
 *                (datos: [{texto, en}]); suma una línea que mide con params.marcas (Kryptos).
 *  "maqueta"     maqueta blanca de bloques sobre piso de azulejos, con etiquetas negras y líneas rojas
 *                (bloques: [{x, z, w, d, h, texto?, en?}], en px de maqueta) (Chernóbil).
 *  "reproductor" un reproductor de video hecho de líneas flotando en 3D, con comentarios en código
 *                (comentarios: ["…"]) e img opcional adentro (Red Triangle).
 *  "laptop"      estudio blanco con una laptop; su pantalla (img) se pone roja con un candado en
 *                rojo.en (Marcus Hutchins: el ataque recreado). texto? en la pantalla roja.
 *  "reloj"       reloj digital 2.5D con la hora (hora: "08:00") y los dos puntos que parpadean.
 *  "calendario"  hoja de calendario en la pared con el día marcado en rojo y la luz de una persiana
 *                que pasa (mes, dia, anio) (Minecraft/Mirai: la fecha dentro de la escena).
 */

const frena = Easing.bezier(0.16, 1, 0.3, 1);
const ROJO = GRIS.rojo;
type Prm = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const Foto: React.FC<{ep: Episodio; img?: string; style?: React.CSSProperties}> = ({ep, img, style}) => {
	const r = rec(ep, img);
	return r?.src ? (
		<Img src={staticFile(r.src)} style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block', ...style}} />
	) : (
		<div style={{width: '100%', height: '100%', background: 'repeating-linear-gradient(45deg,#2a2d31 0 18px,#24272b 18px 36px)', ...style}} />
	);
};

/** Textura de hormigón (ruido SVG) como fondo CSS. */
const HORMIGON = `url("data:image/svg+xml;utf8,${encodeURIComponent(
	"<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.55  0 0 0 0 0.55  0 0 0 0 0.56  0 0 0 0.55 0'/></filter><rect width='400' height='400' filter='url(%23n)'/></svg>",
).replace(/%2523/g, '%23')}")`;

// --------------------------------------------------------------------------------------------- sello
const Sello: React.FC<{prm: Prm; ep: Episodio; f: number}> = ({prm, ep, f}) => {
	const baja = interpolate(f, [0, 45], [0, 1], {...CL, easing: Easing.bezier(0.45, 0, 0.2, 1)});
	const t = f / 30;
	const ang = 9 * Math.exp(-t / 3.5) * Math.sin(t * 2.6) + 1.2 * Math.sin(t * 1.1);
	const R = 230;
	return (
		<AbsoluteFill style={{transform: `translateY(${(1 - baja) * -620}px)`}}>
			{/* línea punteada que la cámara sigue hacia abajo */}
			<svg width={1920} height={1700} style={{position: 'absolute', left: 0, top: -700}}>
				<line x1={960} y1={0} x2={960} y2={700 + 90} stroke="rgba(255,255,255,0.75)" strokeWidth={4} strokeDasharray="4 16" strokeLinecap="round" />
			</svg>
			<div style={{position: 'absolute', left: 960, top: 90, transformOrigin: '0 0', transform: `rotate(${ang}deg)`}}>
				<div style={{position: 'absolute', left: -1.5, top: 0, width: 3, height: 140, background: 'linear-gradient(90deg,#777,#ddd,#777)'}} />
				<div
					style={{
						position: 'absolute',
						left: -R,
						top: 140,
						width: R * 2,
						height: R * 2,
						borderRadius: '50%',
						overflow: 'hidden',
						border: '12px solid #c9cdd3',
						boxShadow: '0 30px 60px rgba(0,0,0,0.7), inset 0 0 30px rgba(0,0,0,0.5), 0 0 0 4px #6d7178',
						background: '#1c2430',
						transform: `perspective(1200px) rotateY(${Math.sin(t * 0.9) * 14}deg)`,
					}}
				>
					{prm.img ? <Foto ep={ep} img={prm.img} /> : <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}><Icono nombre={prm.icono ?? 'escudo'} tam={260} color="#e9edf2" /></AbsoluteFill>}
					<AbsoluteFill style={{background: `linear-gradient(${120 + Math.sin(t) * 30}deg, rgba(255,255,255,0.28), rgba(255,255,255,0) 45%, rgba(0,0,0,0.25))`}} />
				</div>
			</div>
			{prm.texto && (
				<div style={{position: 'absolute', left: 0, right: 0, top: 900, textAlign: 'center', fontFamily: F.texto, fontWeight: 800, fontSize: 58, color: '#fff', textShadow: '0 0 14px rgba(255,255,255,0.45)', opacity: interpolate(f, [40, 55], [0, 1], CL)}}>
					{prm.texto}
				</div>
			)}
		</AbsoluteFill>
	);
};

// -------------------------------------------------------------------------------------------- moneda
const Moneda: React.FC<{prm: Prm; ep: Episodio; f: number}> = ({prm, ep, f}) => {
	const giro = f * 2.2;
	const R = 210;
	const capas = 14;
	return (
		<AbsoluteFill style={{perspective: 1600, perspectiveOrigin: '50% 40%'}}>
			<div style={{position: 'absolute', left: 960, top: 520, transformStyle: 'preserve-3d', transform: 'rotateX(8deg)'}}>
				{/* anillo rojo punteado (acostado) que gira alrededor */}
				<div style={{position: 'absolute', left: -380, top: -380, width: 760, height: 760, transform: `rotateX(72deg) rotateZ(${f * 1.4}deg)`, borderRadius: '50%', border: `6px dashed ${ROJO}`, boxShadow: `0 0 18px ${ROJO}`}} />
				<div style={{position: 'absolute', left: 0, top: 0, transformStyle: 'preserve-3d', transform: `rotateY(${giro}deg) translateY(${Math.sin(f / 25) * 10}px)`}}>
					{Array.from({length: capas}, (_, i) => (
						<div
							key={i}
							style={{
								position: 'absolute',
								left: -R,
								top: -R,
								width: R * 2,
								height: R * 2,
								borderRadius: '50%',
								transform: `translateZ(${(i - capas / 2) * 2.4}px)${i === 0 ? ' rotateY(180deg)' : ''}`,
								background: i === capas - 1 || i === 0 ? 'radial-gradient(circle at 35% 30%, #ffe38a, #e7a514 55%, #9a6406)' : '#8a5a06',
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								boxShadow: i === capas - 1 ? 'inset 0 0 0 14px rgba(255,236,170,0.55), inset 0 0 40px rgba(0,0,0,0.35)' : undefined,
								// las dos caras se ocultan de espaldas (la de atrás está dada vuelta); el canto, siempre visible
								backfaceVisibility: i === 0 || i === capas - 1 ? 'hidden' : 'visible',
							}}
						>
							{(i === capas - 1 || i === 0) &&
								(prm.img ? (
									<div style={{width: R * 1.5, height: R * 1.5, borderRadius: '50%', overflow: 'hidden'}}>
										<Foto ep={ep} img={prm.img} />
									</div>
								) : (
									<div>
										<Icono nombre={prm.icono ?? 'bitcoin'} tam={250} color="#fff6d6" grosor={1.8} brillo={false} />
									</div>
								))}
						</div>
					))}
				</div>
			</div>
			{prm.lados && (
				<>
					<div style={{position: 'absolute', left: 200, top: 380}}>
						<Icono nombre="usuario" tam={240} color="#fff" />
					</div>
					<div style={{position: 'absolute', right: 200, top: 380}}>
						<Icono nombre="usuario" tam={240} color="#fff" />
					</div>
				</>
			)}
		</AbsoluteFill>
	);
};

// ---------------------------------------------------------------------------------------------- muro
const Muro: React.FC<{prm: Prm; ep: Episodio; f: number; dur: number}> = ({prm, ep, f, dur}) => {
	const imgs: string[] = prm.imgs ?? [];
	const vertical = !!prm.vertical;
	const w = vertical ? 250 : 440;
	const h = vertical ? 430 : 285; // dos filas que entran enteras en 1080
	const cols = Math.max(4, Math.ceil(imgs.length / 2) + 1);
	const viaje = interpolate(f, [0, dur], [-260, 260], CL);
	return (
		<AbsoluteFill style={{perspective: 1500, perspectiveOrigin: '50% 45%'}}>
			<div style={{position: 'absolute', left: 960, top: 540, transformStyle: 'preserve-3d', transform: `rotateY(-24deg) rotateX(4deg) translateX(${viaje}px)`}}>
				{Array.from({length: cols * 2}, (_, i) => {
					const c = i % cols;
					const r = Math.floor(i / cols);
					const img = imgs.length ? imgs[i % imgs.length] : undefined;
					const z = (random(`mz${i}`) - 0.5) * 220;
					const en = 4 + i * 3;
					const k = interpolate(f, [en, en + 16], [0, 1], {...CL, easing: frena});
					return (
						<div
							key={i}
							style={{
								position: 'absolute',
								left: (c - (cols - 1) / 2) * (w + 46) - w / 2,
								top: (r - 0.5) * (h + 46) - h / 2,
								width: w,
								height: h,
								transform: `translateZ(${z + (1 - k) * -400}px)`,
								opacity: k,
								borderRadius: vertical ? 22 : 8,
								overflow: 'hidden',
								border: '4px solid rgba(255,255,255,0.8)',
								boxShadow: '0 20px 40px rgba(0,0,0,0.6), 0 0 22px rgba(255,255,255,0.18)',
							}}
						>
							<Foto ep={ep} img={img} />
						</div>
					);
				})}
			</div>
		</AbsoluteFill>
	);
};

// -------------------------------------------------------------------------------------------- bóveda
const Boveda: React.FC<{prm: Prm; ep: Episodio; f: number; dur: number}> = ({prm, ep, f, dur}) => {
	const entra = interpolate(f, [0, dur], [0, 420], {...CL, easing: Easing.bezier(0.3, 0, 0.6, 1)});
	const W = 1100;
	const H = 760;
	const fondo = 1400;
	const pared = (t: string, w: number, h: number, tr: string, sombra: number) => (
		<div style={{position: 'absolute', left: -w / 2, top: -h / 2, width: w, height: h, transform: tr, background: `linear-gradient(rgba(0,0,0,${sombra}), rgba(0,0,0,${sombra})), ${HORMIGON}, #77797c`, backgroundSize: 'auto, 400px 400px, auto'}} data-t={t} />
	);
	const pers: {img?: string; enFrame?: number} | undefined = prm.persiana;
	const kp = pers ? interpolate(f, [pers.enFrame ?? 30, (pers.enFrame ?? 30) + 40], [0, 1], {...CL, easing: Easing.inOut(Easing.quad)}) : 0;
	return (
		<AbsoluteFill style={{perspective: 1100, perspectiveOrigin: '50% 50%', background: '#0c0c0d'}}>
			<div style={{position: 'absolute', left: 960, top: 540, transformStyle: 'preserve-3d', transform: `translateZ(${entra}px)`}}>
				{pared('techo', W, fondo, `translateY(${-H / 2}px) translateZ(${-fondo / 2}px) rotateX(-90deg)`, 0.25)}
				{pared('piso', W, fondo, `translateY(${H / 2}px) translateZ(${-fondo / 2}px) rotateX(90deg)`, 0.45)}
				{pared('izq', fondo, H, `translateX(${-W / 2}px) translateZ(${-fondo / 2}px) rotateY(90deg)`, 0.35)}
				{pared('der', fondo, H, `translateX(${W / 2}px) translateZ(${-fondo / 2}px) rotateY(-90deg)`, 0.55)}
				{/* al fondo: la imagen o el ícono, con su propia luz */}
				<div style={{position: 'absolute', left: -W / 2, top: -H / 2, width: W, height: H, transform: `translateZ(${-fondo}px)`, background: '#16181b', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
					{prm.img ? <Foto ep={ep} img={prm.img} /> : <Icono nombre={prm.icono ?? 'carpeta'} tam={420} color={prm.icono ? '#fff' : '#ffd23f'} />}
					{pers?.img && (
						<div style={{position: 'absolute', left: 0, top: 0, width: '100%', height: `${kp * 100}%`, overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.6)'}}>
							<div style={{width: W, height: H}}>
								<Foto ep={ep} img={pers.img} />
							</div>
							<div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 26, background: 'linear-gradient(#c9c9c9,#7d7d7d)'}} />
						</div>
					)}
					<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 30%, rgba(255,255,255,0.18), rgba(0,0,0,0.45))'}} />
				</div>
			</div>
		</AbsoluteFill>
	);
};

// --------------------------------------------------------------------------------------------- chapa
const Chapa: React.FC<{prm: Prm; ep: Episodio; f: number}> = ({prm, ep, f}) => {
	const datos: {texto: string; enFrame?: number}[] = prm.datos ?? [];
	return (
		<AbsoluteFill style={{perspective: 1600}}>
			<AbsoluteFill
				style={{
					transform: 'rotateY(-14deg) rotateX(6deg) scale(1.35)',
					background: `radial-gradient(circle, #050506 0 5px, rgba(0,0,0,0) 6px) 0 0 / 26px 26px, linear-gradient(${110 + Math.sin(f / 60) * 10}deg, #6d7177 0%, #3a3d42 45%, #7f838a 70%, #2e3034 100%)`,
				}}
			/>
			{prm.img && (
				<div style={{position: 'absolute', left: 230, top: 170, width: 760, height: 740, transform: 'perspective(1400px) rotateY(10deg)', border: '8px solid #e8e8e8', boxShadow: '0 30px 60px rgba(0,0,0,0.7)'}}>
					<Foto ep={ep} img={prm.img} />
				</div>
			)}
			{datos.map((d, i) => {
				const a = d.enFrame ?? 12 + i * 18;
				const k = interpolate(f, [a, a + 12], [0, 1], {...CL, easing: frena});
				if (f < a) return null;
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: prm.img ? 1090 : 640,
							top: 260 + i * 150,
							background: 'rgba(255,214,0,0.94)',
							color: '#111',
							fontFamily: F.texto,
							fontWeight: 800,
							fontSize: 46,
							padding: '14px 30px',
							boxShadow: '0 12px 26px rgba(0,0,0,0.55), 0 0 26px rgba(255,214,0,0.35)',
							opacity: k,
							transform: `translateX(${(1 - k) * 60}px) rotate(${(i % 2 ? 1 : -1) * 1.2}deg)`,
						}}
					>
						{d.texto}
					</div>
				);
			})}
		</AbsoluteFill>
	);
};

// ------------------------------------------------------------------------------------------- maqueta
const Caja: React.FC<{x: number; z: number; w: number; d: number; h: number; k: number}> = ({x, z, w, d, h, k}) => {
	const hh = h * k;
	const cara = (st: React.CSSProperties, luz: number) => <div style={{position: 'absolute', background: `rgb(${luz},${luz},${luz + 3})`, outline: '1px solid rgba(0,0,0,0.08)', ...st}} />;
	return (
		<div style={{position: 'absolute', left: x, top: 0, transformStyle: 'preserve-3d', transform: `translateZ(${z}px)`}}>
			{cara({left: -w / 2, top: -hh, width: w, height: hh, transform: `translateZ(${d / 2}px)`}, 236)}
			{cara({left: -w / 2, top: -hh, width: w, height: hh, transform: `translateZ(${-d / 2}px) rotateY(180deg)`}, 200)}
			{cara({left: -d / 2, top: -hh, width: d, height: hh, transform: `translateX(${w / 2}px) rotateY(90deg)`}, 214)}
			{cara({left: -d / 2, top: -hh, width: d, height: hh, transform: `translateX(${-w / 2}px) rotateY(-90deg)`}, 190)}
			{cara({left: -w / 2, top: -d / 2, width: w, height: d, transform: `translateY(${-hh}px) rotateX(90deg)`}, 250)}
		</div>
	);
};

const Maqueta: React.FC<{prm: Prm; f: number; dur: number}> = ({prm, f, dur}) => {
	const bloques: {x?: number; z?: number; w?: number; d?: number; h?: number; texto?: string; enFrame?: number}[] = prm.bloques ?? [
		{x: -260, z: 0, w: 380, d: 300, h: 260},
		{x: 200, z: -40, w: 300, d: 360, h: 420},
	];
	const orb = interpolate(f, [0, dur], [-22, -8], CL);
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 35%, #fbfbfc 0%, #d9dade 70%, #b9bbc0 100%)', perspective: 1700, perspectiveOrigin: '50% 30%'}}>
			<div style={{position: 'absolute', left: 960, top: 790, transformStyle: 'preserve-3d', transform: `rotateX(-24deg) rotateY(${orb}deg) scale(0.9)`}}>
				{/* piso de azulejos blancos */}
				<div style={{position: 'absolute', left: -1400, top: -1400, width: 2800, height: 2800, transform: 'rotateX(90deg)', background: 'linear-gradient(90deg, rgba(0,0,0,0.07) 2px, transparent 2px) 0 0 / 90px 90px, linear-gradient(rgba(0,0,0,0.07) 2px, transparent 2px) 0 0 / 90px 90px, radial-gradient(circle, #f4f4f6 0%, #d7d8dc 70%)'}} />
				{bloques.map((b, i) => {
					const a = b.enFrame ?? i * 8;
					const k = interpolate(f, [a, a + 22], [0.02, 1], {...CL, easing: frena});
					return <Caja key={i} x={b.x ?? 0} z={b.z ?? 0} w={b.w ?? 300} d={b.d ?? 300} h={b.h ?? 300} k={k} />;
				})}
				{bloques.map((b, i) => {
					if (!b.texto) return null;
					const a = (b.enFrame ?? i * 8) + 20;
					const k = interpolate(f, [a, a + 14], [0, 1], {...CL, easing: frena});
					const alto = (b.h ?? 300) + 110 + (i % 2) * 55; // la etiqueta no se sale por arriba
					return (
						<div key={`e${i}`} style={{position: 'absolute', left: b.x ?? 0, top: 0, transformStyle: 'preserve-3d', transform: `translateZ(${b.z ?? 0}px) rotateY(${-orb}deg)`, opacity: k}}>
							<div style={{position: 'absolute', left: -2, top: -alto, width: 4, height: (alto - (b.h ?? 300)) * k, background: ROJO, boxShadow: `0 0 10px ${ROJO}`}} />
							<div style={{position: 'absolute', left: 0, top: -alto - 30, transform: 'translateX(-50%)', background: '#0b0b0c', color: '#fff', fontFamily: F.texto, fontWeight: 800, fontSize: 30, letterSpacing: 2, padding: '10px 18px', whiteSpace: 'nowrap', textTransform: 'uppercase'}}>
								{b.texto}
							</div>
						</div>
					);
				})}
			</div>
		</AbsoluteFill>
	);
};

// --------------------------------------------------------------------------------------- reproductor
const Reproductor: React.FC<{prm: Prm; ep: Episodio; f: number}> = ({prm, ep, f}) => {
	const comentarios: string[] = prm.comentarios ?? ['4c 6f 6f 6b 20 63 6c 6f 73 65 72', '0x7F 0x45 0x4C 0x46', '5a 65 72 6f 20 69 73 20 6e 6f 74'];
	const lin = '3px solid rgba(255,255,255,0.85)';
	const k = interpolate(f, [0, 20], [0, 1], {...CL, easing: frena});
	return (
		<AbsoluteFill style={{perspective: 1500, background: 'radial-gradient(ellipse at 50% 45%, #1a0607 0%, #050505 75%)'}}>
			<div style={{position: 'absolute', left: 960, top: 520, transformStyle: 'preserve-3d', transform: `rotateY(${-18 + Math.sin(f / 70) * 6}deg) rotateX(8deg) scale(${0.85 + 0.15 * k})`, opacity: k}}>
				<div style={{position: 'absolute', left: -600, top: -340, width: 1200, height: 680, border: lin, boxShadow: '0 0 24px rgba(255,255,255,0.25)', overflow: 'hidden'}}>
					{prm.img && <Foto ep={ep} img={prm.img} style={{opacity: 0.35, filter: 'grayscale(1)'}} />}
					<svg width={1200} height={680} style={{position: 'absolute', inset: 0}}>
						<path d="M560 290 L650 340 L560 390 Z" fill="none" stroke="#fff" strokeWidth={4} />
						<circle cx={604} cy={340} r={90} fill="none" stroke="#fff" strokeWidth={3} opacity={0.7} />
					</svg>
				</div>
				<div style={{position: 'absolute', left: -600, top: 370, width: 1200, height: 6, border: lin}} />
				<div style={{position: 'absolute', left: -600, top: 370, width: 1200 * interpolate(f, [0, 300], [0.08, 0.6], CL), height: 6, background: ROJO, boxShadow: `0 0 10px ${ROJO}`}} />
				{comentarios.map((c, i) => {
					const a = 14 + i * 16;
					const kc = interpolate(f, [a, a + 14], [0, 1], {...CL, easing: frena});
					return (
						<div key={i} style={{position: 'absolute', left: -560 + (i % 2) * 380, top: 430 + i * 74, transform: `translateZ(${120 + i * 60}px)`, opacity: kc, fontFamily: F.mono, fontSize: 30, color: '#ffd7d7', border: '2px solid rgba(255,255,255,0.6)', padding: '8px 18px', background: 'rgba(0,0,0,0.5)', whiteSpace: 'nowrap'}}>
							{c}
						</div>
					);
				})}
			</div>
		</AbsoluteFill>
	);
};

// -------------------------------------------------------------------------------------------- laptop
const Laptop: React.FC<{prm: Prm; ep: Episodio; f: number}> = ({prm, ep, f}) => {
	const rojo: {enFrame?: number} | undefined = prm.rojo;
	const kr = rojo ? interpolate(f, [rojo.enFrame ?? 40, (rojo.enFrame ?? 40) + 10], [0, 1], CL) : 0;
	const W = 760;
	const D = 500;
	const tapa = 470;
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 30%, #ffffff 0%, #e3e4e8 60%, #c6c8cd 100%)', perspective: 1700, perspectiveOrigin: '50% 30%'}}>
			<div style={{position: 'absolute', left: 960, top: 720, transformStyle: 'preserve-3d', transform: `rotateX(-18deg) rotateY(${-24 + Math.sin(f / 80) * 5}deg)`}}>
				{/* sombra */}
				<div style={{position: 'absolute', left: -W * 0.7, top: -D * 0.7, width: W * 1.4, height: D * 1.4, transform: 'rotateX(90deg) translateZ(-2px)', background: 'radial-gradient(ellipse, rgba(0,0,0,0.35), rgba(0,0,0,0) 65%)'}} />
				{/* base */}
				<div style={{position: 'absolute', left: -W / 2, top: -D / 2, width: W, height: D, transform: 'rotateX(90deg)', background: 'linear-gradient(160deg,#d8dade,#9fa3aa)', borderRadius: 18, boxShadow: 'inset 0 0 0 3px rgba(0,0,0,0.1)'}}>
					<div style={{position: 'absolute', left: 40, top: 40, right: 40, height: D * 0.5, background: 'repeating-linear-gradient(90deg,#2b2d31 0 44px,#9fa3aa 44px 50px)', borderRadius: 8, opacity: 0.85}} />
				</div>
				{/* tapa con la pantalla */}
				<div style={{position: 'absolute', left: -W / 2, top: -tapa, width: W, height: tapa, transformOrigin: '50% 100%', transform: `translateZ(${-D / 2}px) rotateX(-12deg)`, background: '#1c1d20', borderRadius: 18, padding: 22, boxSizing: 'border-box'}}>
					<div style={{position: 'relative', width: '100%', height: '100%', overflow: 'hidden', borderRadius: 6, background: '#0d5fb5'}}>
						<Foto ep={ep} img={prm.img} />
						<AbsoluteFill style={{background: '#b30000', opacity: kr, alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16}}>
							<Icono nombre="candado" tam={170} color="#fff" />
							{prm.texto && <div style={{fontFamily: F.texto, fontWeight: 800, fontSize: 34, color: '#fff', textAlign: 'center', padding: '0 30px'}}>{prm.texto}</div>}
						</AbsoluteFill>
						<AbsoluteFill style={{background: 'linear-gradient(125deg, rgba(255,255,255,0.18), rgba(255,255,255,0) 40%)'}} />
					</div>
				</div>
			</div>
		</AbsoluteFill>
	);
};

// --------------------------------------------------------------------------------------------- reloj
const Reloj: React.FC<{prm: Prm; f: number}> = ({prm, f}) => {
	const hora: string = prm.hora ?? '08:00';
	const puntos = Math.floor(f / 15) % 2 === 0;
	const k = interpolate(f, [0, 18], [0, 1], {...CL, easing: frena});
	const digitos = (
		<>
			{hora.split(':')[0]}
			<span style={{opacity: puntos ? 1 : 0.15}}>:</span>
			{hora.split(':')[1] ?? '00'}
		</>
	);
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #16181c 0%, #050506 75%)', perspective: 1500}}>
			<div style={{position: 'absolute', left: 960, top: 470, transform: `translate(-50%,-50%) rotateY(${-20 + Math.sin(f / 70) * 4}deg) rotateX(10deg) scale(${0.9 + 0.1 * k})`, opacity: k}}>
				<div style={{background: 'linear-gradient(180deg,#26282d,#0f1012)', borderRadius: 34, padding: '50px 80px', boxShadow: '0 40px 80px rgba(0,0,0,0.8), inset 0 2px 0 rgba(255,255,255,0.12)'}}>
					<div style={{background: '#0a0202', borderRadius: 14, padding: '10px 40px', fontFamily: F.pixel, fontSize: 300, lineHeight: 1, color: ROJO, textShadow: `0 0 18px ${ROJO}, 0 0 50px rgba(255,0,0,0.5)`, letterSpacing: 10}}>{digitos}</div>
				</div>
			</div>
			{/* reflejo en la mesa */}
			<div style={{position: 'absolute', left: 960, top: 820, transform: 'translate(-50%,-50%) scaleY(-0.35)', opacity: 0.18 * k, filter: 'blur(6px)', fontFamily: F.pixel, fontSize: 300, color: ROJO, letterSpacing: 10}}>{digitos}</div>
		</AbsoluteFill>
	);
};

// ---------------------------------------------------------------------------------------- calendario
const MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
const Calendario: React.FC<{prm: Prm; f: number; dur: number}> = ({prm, f, dur}) => {
	const dia = prm.dia ?? 21;
	const mesTxt: string = typeof prm.mes === 'number' ? MESES[(prm.mes - 1) % 12] : (prm.mes ?? 'OCTUBRE').toUpperCase();
	const anio = prm.anio ?? 2016;
	const mesN = Math.max(0, MESES.indexOf(mesTxt));
	const primero = new Date(anio, mesN, 1).getDay(); // 0 = domingo
	const diasMes = new Date(anio, mesN + 1, 0).getDate();
	const circulo = interpolate(f, [18, 40], [0, 1], {...CL, easing: Easing.inOut(Easing.quad)});
	const luz = interpolate(f, [0, dur], [-500, 500], CL);
	return (
		<AbsoluteFill style={{background: '#3a3631'}}>
			<AbsoluteFill style={{background: `${HORMIGON}, linear-gradient(180deg,#4a443c,#2a2622)`, backgroundSize: '400px 400px, auto', opacity: 0.9}} />
			<div style={{position: 'absolute', left: 960, top: 540, width: 820, height: 900, transform: 'translate(-50%,-50%) perspective(1400px) rotateY(-12deg) rotateZ(-1.5deg)', background: '#f3efe4', boxShadow: '0 30px 60px rgba(0,0,0,0.6)', padding: '40px 50px', boxSizing: 'border-box'}}>
				<div style={{fontFamily: F.impacto, fontSize: 96, letterSpacing: 6, color: '#b3121b', textAlign: 'center'}}>{mesTxt}</div>
				<div style={{fontFamily: F.texto, fontWeight: 800, fontSize: 36, color: '#333', textAlign: 'center', marginBottom: 24}}>{anio}</div>
				<div style={{display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8, fontFamily: F.texto, fontWeight: 800, fontSize: 40, color: '#2a2a2a', textAlign: 'center'}}>
					{['D', 'L', 'M', 'M', 'J', 'V', 'S'].map((d, i) => (
						<div key={`h${i}`} style={{fontSize: 26, color: '#888'}}>{d}</div>
					))}
					{Array.from({length: primero}, (_, i) => (
						<div key={`v${i}`} />
					))}
					{Array.from({length: diasMes}, (_, i) => (
						<div key={i} style={{position: 'relative', padding: '14px 0', color: i + 1 === dia ? '#b3121b' : undefined}}>
							{i + 1}
							{i + 1 === dia && (
								<svg width={110} height={90} style={{position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', overflow: 'visible'}}>
									<ellipse cx={55} cy={45} rx={48} ry={36} fill="none" stroke="#c4121b" strokeWidth={6} strokeDasharray={300} strokeDashoffset={300 * (1 - circulo)} strokeLinecap="round" transform="rotate(-8 55 45)" />
								</svg>
							)}
						</div>
					))}
				</div>
			</div>
			{/* luz de persiana que cruza */}
			<AbsoluteFill style={{background: `repeating-linear-gradient(-28deg, rgba(255,220,160,0.20) 0px, rgba(255,220,160,0.20) 34px, rgba(0,0,0,0) 34px, rgba(0,0,0,0) 78px)`, transform: `translateX(${luz}px)`, mixBlendMode: 'screen', WebkitMaskImage: 'radial-gradient(ellipse 60% 70% at 50% 45%, #000 30%, transparent 75%)'}} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.65) 100%)'}} />
		</AbsoluteFill>
	);
};

export const Objeto3D: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const prm = p.params;
	const dur = p.duracion + p.trans;
	const modo: string = prm.modo ?? 'sello';
	const claro = modo === 'maqueta' || modo === 'laptop';
	const cuerpo =
		modo === 'sello' ? <Sello prm={prm} ep={ep} f={f} />
		: modo === 'moneda' ? <Moneda prm={prm} ep={ep} f={f} />
		: modo === 'muro' ? <Muro prm={prm} ep={ep} f={f} dur={dur} />
		: modo === 'boveda' ? <Boveda prm={prm} ep={ep} f={f} dur={dur} />
		: modo === 'chapa' ? <Chapa prm={prm} ep={ep} f={f} />
		: modo === 'maqueta' ? <Maqueta prm={prm} f={f} dur={dur} />
		: modo === 'reproductor' ? <Reproductor prm={prm} ep={ep} f={f} />
		: modo === 'laptop' ? <Laptop prm={prm} ep={ep} f={f} />
		: modo === 'reloj' ? <Reloj prm={prm} f={f} />
		: <Calendario prm={prm} f={f} dur={dur} />;
	return (
		<AbsoluteFill style={{background: claro ? '#e5e6ea' : 'radial-gradient(ellipse at 50% 40%, #17181c 0%, #050506 75%)', overflow: 'hidden'}}>
			{cuerpo}
			{!claro && <Polvo ancho={1920} alto={1080} n={20} />}
			<Vineta fuerza={claro ? 0.3 : 0.65} />
		</AbsoluteFill>
	);
};
