import React from 'react';
import {random, useCurrentFrame} from 'remotion';
import {C, F} from '../marca';

/** Letras con volumen real: capas apiladas en 3D (preserve-3d) + cara frontal con reflejo que barre. */
export const Texto3D: React.FC<{
	texto: string;
	tam: number;
	rotX?: number;
	rotY?: number;
	capas?: number;
	paso?: number;
	frente?: string;
	lado?: string;
	brilloX?: number; // 0..1: posición del reflejo que cruza las letras
	fuente?: string;
	espaciado?: number;
	style?: React.CSSProperties;
}> = ({texto, tam, rotX = 0, rotY = 0, capas = 22, paso = 2.2, frente = C.hueso, lado = C.ambarOscuro, brilloX = -1, fuente = F.impacto, espaciado = 4, style}) => {
	const base: React.CSSProperties = {
		position: 'absolute',
		left: 0,
		top: 0,
		fontFamily: fuente,
		fontSize: tam,
		lineHeight: 1,
		letterSpacing: espaciado,
		whiteSpace: 'pre',
	};
	return (
		<div style={{position: 'relative', transformStyle: 'preserve-3d', transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)`, ...style}}>
			{/* medida invisible para que el contenedor tenga tamaño */}
			<div style={{...base, position: 'relative', visibility: 'hidden'}}>{texto}</div>
			{new Array(capas).fill(0).map((_, i) => {
				const k = i / capas;
				return (
					<div
						key={i}
						style={{
							...base,
							color: lado,
							filter: `brightness(${0.35 + 0.65 * (1 - k)})`,
							transform: `translateZ(${-(i + 1) * paso}px)`,
						}}
					>
						{texto}
					</div>
				);
			})}
			<div
				style={{
					...base,
					color: frente,
					transform: 'translateZ(0.5px)',
					textShadow: '0 0 30px rgba(255,176,0,0.35)',
				}}
			>
				{texto}
			</div>
			{brilloX > -0.5 && brilloX < 1.5 && (
				<div
					style={{
						...base,
						transform: 'translateZ(1px)',
						color: 'transparent',
						backgroundImage: `linear-gradient(105deg, transparent ${brilloX * 100 - 12}%, rgba(255,255,255,0.95) ${brilloX * 100}%, transparent ${brilloX * 100 + 12}%)`,
						WebkitBackgroundClip: 'text',
						backgroundClip: 'text',
					}}
				>
					{texto}
				</div>
			)}
		</div>
	);
};

/** Texto con glitch: canales de color corridos y franjas que se desplazan. */
export const TextoGlitch: React.FC<{texto: string; tam: number; fuerza: number; fuente?: string; color?: string; style?: React.CSSProperties}> = ({
	texto,
	tam,
	fuerza,
	fuente = F.impacto,
	color = C.hueso,
	style,
}) => {
	const f = useCurrentFrame();
	const salto = random(`gt${Math.floor(f / 2)}`) > 0.6 ? 1 : 0.25;
	const dx = (random(`gx${f}`) - 0.5) * 26 * fuerza * salto;
	const capa = (c: string, x: number, mezcla: React.CSSProperties['mixBlendMode']) => (
		<div style={{position: 'absolute', inset: 0, color: c, transform: `translateX(${x}px)`, mixBlendMode: mezcla}}>{texto}</div>
	);
	const franjas = [0, 1, 2].map((i) => {
		const y0 = random(`fy${Math.floor(f / 3)}-${i}`) * 100;
		const h = 6 + random(`fh${Math.floor(f / 3)}-${i}`) * 18;
		const x = (random(`fx${f}-${i}`) - 0.5) * 60 * fuerza;
		return (
			<div key={i} style={{position: 'absolute', inset: 0, color, clipPath: `inset(${y0}% 0 ${Math.max(0, 100 - y0 - h)}% 0)`, transform: `translateX(${x}px)`}}>
				{texto}
			</div>
		);
	});
	return (
		<div style={{position: 'relative', fontFamily: fuente, fontSize: tam, lineHeight: 1, letterSpacing: 3, whiteSpace: 'pre', ...style}}>
			<div style={{visibility: 'hidden'}}>{texto}</div>
			{capa('#ff2a55', dx * 1.4 + 4 * fuerza, 'screen')}
			{capa('#2af0ff', -dx * 1.2 - 4 * fuerza, 'screen')}
			{capa(color, dx * 0.3, 'normal')}
			{fuerza > 0.05 && franjas}
		</div>
	);
};
