import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {dibujarAlerta, dibujarCursor, dibujarVentana, posVentanas} from '../comun/pantalla';
import {iv} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

const W = 1920;
const H = 1080;
const PRINCIPAL = {x: 460, y: 170, w: 1000, h: 700};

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

/** Ventanas sobre el estudio gris, como en la referencia (sin escritorio de fondo).
 *  rebote: el cursor va a la X, hace clic y salen ventanas que vuelan con desenfoque de movimiento.
 *  alerta: Alt+F4 y la cascada de mensajes. */
export const Ventanas: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const ref = useRef<HTMLCanvasElement>(null);
	const modo: string = p.params.modo ?? 'rebote';
	const dur = p.duracion + (p.trans ?? 0);
	const clic: number = p.params.clic ?? 20;
	const nacen: number[] = (p.params.ventanas ?? []).map((v: number) => v + clic + 3).filter((v: number) => v < dur);
	const alertas: number[] = p.params.alertas ?? [];
	const teclas: number[] = p.params.teclas ?? [];

	const xCerrar = PRINCIPAL.x + PRINCIPAL.w - 30;
	const yCerrar = PRINCIPAL.y + 26;

	useLayoutEffect(() => {
		const g = ref.current?.getContext('2d');
		if (!g) return;
		const t = f / fps;
		g.clearRect(0, 0, W, H);
		if (modo === 'rebote') {
			if (f < clic) {
				dibujarVentana(g, PRINCIPAL.x, PRINCIPAL.y, PRINCIPAL.w, PRINCIPAL.h, {t, url: 'http://www.youareanidiot.org/'});
			}
			const vw = 520;
			const vh = 390;
			// desenfoque de movimiento: 4 copias tenues en las posiciones anteriores (sub-cuadros)
			for (const [atras, alfa] of [
				[1.2, 0.12],
				[0.9, 0.16],
				[0.6, 0.22],
				[0.3, 0.3],
			] as const) {
				g.globalAlpha = alfa;
				for (const v of posVentanas(nacen, f - atras, W, H, vw, vh)) dibujarVentana(g, v.x, v.y, vw, vh, {t: t + v.i * 0.11, activa: false});
			}
			g.globalAlpha = 1;
			const lista = posVentanas(nacen, f, W, H, vw, vh);
			lista.forEach((v, k) => dibujarVentana(g, v.x, v.y, vw, vh, {t: t + v.i * 0.11, activa: k === lista.length - 1}));
			// el cursor entra desde abajo a la derecha con una curva y frena en la X
			const ida = iv(f, [0, clic - 2], [0, 1]);
			const cx = 1650 + (xCerrar - 1650) * ida;
			const cy = 980 + (yCerrar - 980) * ida - Math.sin(ida * Math.PI) * 90;
			if (f < clic + 10) dibujarCursor(g, cx, cy, 2.4, f >= clic - 8);
		} else {
			dibujarVentana(g, PRINCIPAL.x, PRINCIPAL.y, PRINCIPAL.w, PRINCIPAL.h, {t, url: 'http://www.youareanidiot.org/'});
			alertas.forEach((fa, k) => {
				if (f >= fa) dibujarAlerta(g, 620 + k * 56, 380 + k * 46, 700, 300);
			});
		}
	}, [f, fps, modo, clic, nacen, alertas, xCerrar, yCerrar]);

	// cámara: se acerca a la X antes del clic y se abre cuando estalla el caos; inclinación 3D suave
	let zoom = 1;
	let ox = 50;
	let oy = 50;
	if (modo === 'rebote') {
		zoom = f < clic ? iv(f, [0, clic], [1.05, 1.55]) : iv(f, [clic, clic + 22, dur], [1.55, 1.0, 0.94]);
		ox = (xCerrar / W) * 100;
		oy = (yCerrar / H) * 100;
	} else {
		zoom = iv(f, [0, dur], [0.96, 1.1]);
	}
	const rotY = iv(f, [0, dur], [-9, 6]);
	const rotX = iv(f, [0, dur], [7, 3]);
	const presion = (fr: number) => (f >= fr ? 1 - spring({frame: f - fr - 4, fps, config: {damping: 10}}) * (f > fr + 4 ? 1 : 0) : 0);
	return (
		<AbsoluteFill style={{overflow: 'hidden', perspective: 1800}}>
			<AbsoluteFill
				style={{
					transform: `scale(${zoom}) rotateX(${rotX}deg) rotateY(${rotY}deg)`,
					transformOrigin: `${ox}% ${oy}%`,
					filter: 'drop-shadow(0 30px 40px rgba(0,0,0,0.55))',
				}}
			>
				<canvas ref={ref} width={W} height={H} style={{width: '100%', height: '100%'}} />
			</AbsoluteFill>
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
						<div style={{fontFamily: F.texto, fontWeight: 800, fontSize: 90, color: '#fff', textShadow: '0 0 20px rgba(255,255,255,0.4)'}}>+</div>
						<Tecla texto="F4" presion={presion(teclas[1] ?? teclas[0])} />
					</div>
				</AbsoluteFill>
			)}
		</AbsoluteFill>
	);
};
