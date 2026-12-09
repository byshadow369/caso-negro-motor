import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Fondo, Vineta} from '../comun/Escena';
import {CL, Foto, iv, rec} from '../comun/util';
import {C, F} from '../marca';
import type {BloqueProps} from '../tipos';

type FotoP = {img?: string; silueta?: boolean; tarjeta?: string; pie: string; enFrame: number};

// Posiciones en un tablero de 2400×1350 (más grande que la pantalla)
const POS = [
	[620, 480],
	[1180, 420],
	[1760, 520],
	[1220, 1000],
	[640, 1020],
	[1800, 1040],
];
const GIRO = [-4, 3, -2, 5, -3, 2];
// Notas de fondo: [x, y, ancho, alto, giro, tipo]
const NOTAS: [number, number, number, number, number, 'nota' | 'recorte' | 'ficha'][] = [
	[180, 140, 260, 200, -6, 'nota'],
	[1500, 110, 300, 170, 4, 'ficha'],
	[2050, 180, 250, 320, -3, 'recorte'],
	[90, 760, 280, 360, 3, 'recorte'],
	[930, 690, 230, 170, -8, 'nota'],
	[2080, 780, 260, 200, 7, 'ficha'],
	[1500, 1180, 300, 150, -2, 'nota'],
];
const Notas: React.FC = () => (
	<>
		{NOTAS.map(([x, y, w, h, g, tipo], i) => (
			<div
				key={i}
				style={{
					position: 'absolute',
					left: x,
					top: y,
					width: w,
					height: h,
					transform: `rotate(${g}deg)`,
					background: tipo === 'nota' ? '#e8d77a' : tipo === 'ficha' ? '#efeadc' : '#d9d2bf',
					boxShadow: '0 12px 25px rgba(0,0,0,0.45)',
					padding: 22,
					opacity: 0.92,
				}}
			>
				{Array.from({length: tipo === 'recorte' ? 14 : 5}, (_, k) => (
					<div
						key={k}
						style={{
							height: tipo === 'recorte' ? 7 : 5,
							width: `${60 + random(`n${i}-${k}`) * 38}%`,
							background: tipo === 'nota' ? 'rgba(40,40,90,0.45)' : 'rgba(30,30,30,0.35)',
							marginBottom: tipo === 'recorte' ? 13 : 22,
							borderRadius: 3,
						}}
					/>
				))}
				<div style={{position: 'absolute', top: -10, left: w / 2 - 11, width: 22, height: 22, borderRadius: 11, background: '#9c2a1d', boxShadow: '0 4px 6px rgba(0,0,0,0.5)'}} />
			</div>
		))}
	</>
);
const TAB_W = 2400;
const TAB_H = 1350;

/** Pizarra de investigación: polaroids con chinchetas, hilo que las une (ámbar, o rojo de detective con
 *  params.hilo = "rojo") y sello final. Las fotos pueden ser personas reales (img) o siluetas. */
export const Pizarra: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const {width: W, height: H, fps} = useVideoConfig();
	const dur = p.duracion;
	const fotos: FotoP[] = p.params.fotos ?? [];
	const selloF: number = p.params.selloFrame ?? dur - 40;
	const colorHilo = p.params.hilo === 'rojo' ? '#c8161d' : C.ambar;

	// Recorrido de cámara: cada foto en su palabra, y al final el tablero entero
	const marcas = fotos.map((ft, i) => ({fr: Math.max(i === 0 ? 18 : 24, ft.enFrame), x: POS[i][0], y: POS[i][1], z: 1.45}));
	marcas.unshift({fr: 0, x: TAB_W / 2 - 150, y: TAB_H / 2 - 60, z: 0.95});
	marcas.push({fr: Math.max(selloF - 14, (marcas.at(-1)?.fr ?? 0) + 10), x: TAB_W / 2, y: TAB_H / 2 + 20, z: 0.8});
	const frs = marcas.map((m) => m.fr);
	for (let i = 1; i < frs.length; i++) frs[i] = Math.max(frs[i], frs[i - 1] + 1); // interpolate exige orden estricto
	const curva = {...CL, easing: Easing.bezier(0.6, 0, 0.3, 1)};
	const cam = (k: 'x' | 'y' | 'z') => (frs.length > 1 ? interpolate(f, frs, marcas.map((m) => m[k]), curva) : marcas[0][k]);
	const cx = cam('x');
	const cy = cam('y');
	const z = cam('z');
	// velocidad de cámara -> desenfoque de movimiento y leve giro (como una cámara en mano que barre)
	const vel = Math.hypot(cam('x') - (frs.length > 1 ? interpolate(f - 1, frs, marcas.map((m) => m.x), curva) : cx), cam('y') - (frs.length > 1 ? interpolate(f - 1, frs, marcas.map((m) => m.y), curva) : cy));
	const desenfoque = Math.min(6, vel / 9);
	const giro = Math.sin(f * 0.03) * 1.2 + Math.min(3, vel / 25) * (Math.floor(f / 40) % 2 ? 1 : -1);
	const golpeSello = f >= selloF ? Math.exp(-(f - selloF) / 5) : 0;
	const sx = Math.sin(f * 2.1) * 14 * golpeSello;
	const sy = Math.cos(f * 2.7) * 10 * golpeSello;

	const pins = fotos.map((_, i) => [POS[i][0], POS[i][1] - 215]);
	const hiloDesde = fotos[1]?.enFrame ?? 10;
	const hilo = iv(f, [hiloDesde, Math.max(hiloDesde + 1, selloF - 10)], [0, Math.max(0, pins.length - 1)]);
	const sello = spring({frame: f - selloF, fps, config: {damping: 11, stiffness: 160}});

	return (
		<AbsoluteFill style={{background: '#000'}}>
			<AbsoluteFill
				style={{
					transform: `translate(${W / 2 + sx}px,${H / 2 + sy}px) rotate(${giro}deg) scale(${z * (1 + golpeSello * 0.04)}) translate(${-cx}px,${-cy}px)`,
					transformOrigin: '0 0',
					filter: desenfoque > 0.4 ? `blur(${desenfoque}px)` : undefined,
				}}
			>
				<div style={{position: 'absolute', width: TAB_W, height: TAB_H}}>
					<Fondo ep={ep} tipo="corcho" dur={dur} />
				</div>
				<Notas />
				{fotos.map((ft, i) => {
					const aparece = i === 0 ? 1 : spring({frame: f - Math.max(0, ft.enFrame - 8), fps, config: {damping: 14}});
					return (
						<div
							key={i}
							style={{
								position: 'absolute',
								left: POS[i][0] - 190,
								top: POS[i][1] - 230,
								width: 380,
								padding: '18px 18px 70px',
								background: '#f1ede2',
								boxShadow: '0 25px 50px rgba(0,0,0,0.55)',
								transform: `rotate(${GIRO[i]}deg) scale(${1.2 - 0.2 * aparece})`,
								opacity: aparece,
							}}
						>
							<div style={{position: 'relative', width: 344, height: 380, overflow: 'hidden', background: '#2a2a2a'}}>
								{ft.tarjeta ? (
									<AbsoluteFill style={{background: '#efe9d8', alignItems: 'center', justifyContent: 'center', padding: 24}}>
										<div style={{fontFamily: F.impacto, fontSize: ft.tarjeta.length > 14 ? 40 : 58, lineHeight: 1.1, color: '#1d1a16', textAlign: 'center', wordBreak: 'break-word'}}>
											{ft.tarjeta}
										</div>
										<div style={{position: 'absolute', bottom: 26, left: 30, right: 30, height: 4, background: '#b8201a', transform: 'rotate(-2deg)'}} />
									</AbsoluteFill>
								) : ft.silueta ? (
									<AbsoluteFill style={{alignItems: 'center', justifyContent: 'flex-end'}}>
										<svg viewBox="0 0 100 120" width={260}>
											<circle cx={50} cy={38} r={22} fill="#111" />
											<path d="M10 120 V95 Q10 66 50 66 Q90 66 90 95 V120 Z" fill="#111" />
										</svg>
										<div style={{position: 'absolute', top: 40, fontFamily: F.titulo, fontSize: 170, color: C.ambar, opacity: 0.85}}>?</div>
									</AbsoluteFill>
								) : (
									<Foto r={rec(ep, ft.img)} nombre={ft.img} style={{filter: 'grayscale(0.4) sepia(0.25) contrast(1.1)'}} />
								)}
							</div>
							<div style={{fontFamily: F.maquina, fontSize: 27, color: '#222', textAlign: 'center', marginTop: 16}}>{ft.pie}</div>
							{/* flash de cámara al clavarla */}
							<div style={{position: 'absolute', inset: 0, background: '#fff', opacity: iv(f, [ft.enFrame - 4, ft.enFrame - 1, ft.enFrame + 7], [0, 0.85, 0])}} />
						</div>
					);
				})}
				<svg width={TAB_W} height={TAB_H} style={{position: 'absolute', overflow: 'visible'}}>
					{pins.slice(0, -1).map((a, i) => {
						const b = pins[i + 1];
						const t = Math.max(0, Math.min(1, hilo - i));
						if (t <= 0) return null;
						const mx = (a[0] + b[0]) / 2;
						const my = (a[1] + b[1]) / 2 + 60;
						const ex = a[0] + (b[0] - a[0]) * t;
						const ey = a[1] + (b[1] - a[1]) * t;
						const qx = a[0] + (mx - a[0]) * t;
						const qy = a[1] + (my - a[1]) * t;
						return <path key={i} d={`M${a[0]},${a[1]} Q${qx},${qy} ${ex},${ey}`} stroke={colorHilo} strokeWidth={5} fill="none" style={{filter: 'drop-shadow(3px 6px 3px rgba(0,0,0,0.45))'}} />;
					})}
					{pins.map((q, i) => (
						<circle key={i} cx={q[0]} cy={q[1]} r={14} fill={colorHilo} stroke="#3a0000" strokeWidth={3} opacity={i === 0 ? 1 : iv(f, [Math.max(0, fotos[i].enFrame - 4), fotos[i].enFrame + 4], [0, 1])} />
					))}
				</svg>
			</AbsoluteFill>
			{f >= selloF && p.params.sello && (
				<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
					<div
						style={{
							fontFamily: F.titulo,
							fontSize: 170,
							letterSpacing: 10,
							color: C.ambar,
							border: `10px solid ${C.ambar}`,
							padding: '10px 40px 0',
							transform: `rotate(-8deg) scale(${2.2 - 1.2 * sello})`,
							boxShadow: `0 0 ${40 * golpeSello}px rgba(255,176,0,0.6)`,
							opacity: Math.min(1, sello * 1.4) * 0.92,
							background: 'rgba(14,15,17,0.55)',
						}}
					>
						{p.params.sello}
					</div>
				</AbsoluteFill>
			)}
			<Vineta fuerza={0.75} />
		</AbsoluteFill>
	);
};
