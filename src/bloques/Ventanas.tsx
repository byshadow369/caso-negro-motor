import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Vineta} from '../comun/Escena';
import {dibujarAlerta, dibujarCRT, dibujarCursor, dibujarEscritorio, dibujarVentana, posVentanas} from '../comun/pantalla';
import {iv} from '../comun/util';
import {brillo, C, F} from '../marca';
import type {BloqueProps} from '../tipos';

const W = 1920;
const H = 1080;
const PRINCIPAL = {x: 300, y: 90, w: 1320, h: 840};

const Tecla: React.FC<{texto: string; presion: number; ancho?: number}> = ({texto, presion, ancho = 220}) => (
	<div style={{position: 'relative', width: ancho, height: 170, transformStyle: 'preserve-3d'}}>
		<div
			style={{
				position: 'absolute',
				inset: 0,
				borderRadius: 22,
				background: '#8d8676',
				transform: 'translateY(34px)',
			}}
		/>
		<div
			style={{
				position: 'absolute',
				inset: 0,
				borderRadius: 22,
				background: 'linear-gradient(180deg,#f2ede0,#d3ccb9)',
				boxShadow: 'inset 0 -10px 0 rgba(0,0,0,0.12), 0 0 0 3px #6e6858',
				transform: `translateY(${presion * 28}px)`,
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				fontFamily: F.texto,
				fontWeight: 800,
				fontSize: 64,
				color: '#2a2722',
			}}
		>
			{texto}
		</div>
	</div>
);

/** Escritorio 2D de la época. rebote: al cerrar una ventana se abren muchas y rebotan · alerta: Alt+F4 y el mensaje. */
export const Ventanas: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const ref = useRef<HTMLCanvasElement>(null);
	const modo: string = p.params.modo ?? 'rebote';
	const dur = p.duracion;
	const clic: number = p.params.clic ?? 20;
	const nacen: number[] = (p.params.ventanas ?? []).map((v: number) => v + clic + 3).filter((v: number) => v < dur);
	const alertas: number[] = p.params.alertas ?? [];
	const teclas: number[] = p.params.teclas ?? [];

	const xCerrar = PRINCIPAL.x + PRINCIPAL.w - 40;
	const yCerrar = PRINCIPAL.y + 34;
	const vivas = modo === 'rebote' ? nacen.filter((v) => v <= f).length : 0;

	useLayoutEffect(() => {
		const g = ref.current?.getContext('2d');
		if (!g) return;
		const t = f / fps;
		dibujarEscritorio(g, W, H);
		if (modo === 'rebote') {
			if (f < clic) {
				dibujarVentana(g, PRINCIPAL.x, PRINCIPAL.y, PRINCIPAL.w, PRINCIPAL.h, {t, url: 'http://www.youareanidiot.org/'});
			}
			const vw = 560;
			const vh = 420;
			const lista = posVentanas(nacen, f, W, H - 60, vw, vh);
			lista.forEach((v, k) => dibujarVentana(g, v.x, v.y, vw, vh, {t: t + v.i * 0.11, activa: k === lista.length - 1}));
			const ida = iv(f, [0, clic - 2], [0, 1]);
			const cx = 1500 + (xCerrar - 1500) * ida;
			const cy = 900 + (yCerrar - 900) * ida;
			if (f < clic + 6) dibujarCursor(g, cx, cy, 2.2, f >= clic - 6);
		} else {
			dibujarVentana(g, PRINCIPAL.x, PRINCIPAL.y, PRINCIPAL.w, PRINCIPAL.h, {t, url: 'http://www.youareanidiot.org/'});
			alertas.forEach((fa, k) => {
				if (f >= fa) dibujarAlerta(g, 560 + k * 60, 300 + k * 50, 780, 330);
			});
		}
		dibujarCRT(g, W, H, t);
	}, [f, fps, modo, clic, nacen, alertas, xCerrar, yCerrar]);

	// cámara: se acerca a la X antes del clic y se aleja cuando estalla el caos
	let zoom = 1;
	let ox = 50;
	let oy = 50;
	if (modo === 'rebote') {
		zoom = f < clic ? iv(f, [0, clic], [1.15, 1.9]) : iv(f, [clic, clic + 18, dur], [1.9, 1.08, 1.0]);
		ox = (xCerrar / W) * 100;
		oy = (yCerrar / H) * 100;
	} else {
		zoom = iv(f, [0, dur], [1.0, 1.18]);
		ox = 52;
		oy = 50;
	}
	const temblor = modo === 'rebote' && f > clic ? Math.min(1, (f - clic) / 40) * 5 : 0;
	const presion = (fr: number) => (f >= fr ? 1 - spring({frame: f - fr - 4, fps, config: {damping: 10}}) * (f > fr + 4 ? 1 : 0) : 0);
	return (
		<AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
			<AbsoluteFill
				style={{
					transform: `scale(${zoom}) translate(${Math.sin(f * 1.3) * temblor}px, ${Math.cos(f * 1.7) * temblor}px)`,
					transformOrigin: `${ox}% ${oy}%`,
				}}
			>
				<canvas ref={ref} width={W} height={H} style={{width: '100%', height: '100%'}} />
			</AbsoluteFill>
			{modo === 'rebote' && vivas > 0 && (
				<div style={{position: 'absolute', top: 40, right: 50, textAlign: 'right', background: 'rgba(5,6,7,0.82)', padding: '14px 26px', border: `2px solid ${C.ambar}`}}>
					<div style={{fontFamily: F.titulo, fontSize: 34, letterSpacing: 6, color: C.hueso}}>VENTANAS ABIERTAS</div>
					<div style={{fontFamily: F.impacto, fontSize: 110, lineHeight: 1, color: C.ambar, textShadow: brillo('rgba(255,176,0,0.45)', 24)}}>{vivas}</div>
				</div>
			)}
			{modo === 'alerta' && teclas.length > 0 && (
				<AbsoluteFill style={{alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 150, perspective: 900}}>
					<div
						style={{
							display: 'flex',
							gap: 40,
							alignItems: 'center',
							transform: `rotateX(38deg) scale(${iv(f, [teclas[0] - 12, teclas[0]], [0.6, 1])})`,
							opacity: iv(f, [teclas[0] - 12, teclas[0] - 4], [0, 1]) * iv(f, [(alertas[0] ?? dur) + 6, (alertas[0] ?? dur) + 14], [1, 0]),
						}}
					>
						<Tecla texto="Alt" presion={presion(teclas[0])} />
						<div style={{fontFamily: F.impacto, fontSize: 90, color: C.hueso}}>+</div>
						<Tecla texto="F4" presion={presion(teclas[1] ?? teclas[0])} />
					</div>
				</AbsoluteFill>
			)}
			<Vineta fuerza={0.6} />
		</AbsoluteFill>
	);
};
