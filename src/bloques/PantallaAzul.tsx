import React from 'react';
import {AbsoluteFill, random, useCurrentFrame} from 'remotion';
import {LINEAS_AZUL} from '../comun/pantalla';
import {iv} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

/** Pantalla azul de error a pantalla completa: entra con interferencia, la cámara se acerca
 *  despacio a la línea del error y el tubo parpadea. */
export const PantallaAzul: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const dur = p.duracion;
	const ruido = iv(f, [0, 8], [1, 0]);
	const dx = (random(`az${f}`) - 0.5) * 40 * ruido;
	const zoom = iv(f, [0, dur], [1.02, 1.32]);
	const parpadeo = 0.93 + 0.07 * random(`pa${Math.floor(f / 2)}`);
	return (
		<AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
			<AbsoluteFill
				style={{
					background: '#0000aa',
					transform: `scale(${zoom}) translateX(${dx}px)`,
					transformOrigin: '30% 22%',
					filter: `brightness(${parpadeo}) contrast(1.1)`,
					padding: '70px 64px',
				}}
			>
				{LINEAS_AZUL.map((l, i) => (
					<div
						key={i}
						style={{
							fontFamily: F.mono,
							fontSize: 38,
							lineHeight: 1.32,
							color: '#fff',
							whiteSpace: 'pre',
							minHeight: 50,
							textShadow: `${2 + ruido * 8}px 0 rgba(255,60,60,0.5), ${-2 - ruido * 8}px 0 rgba(60,200,255,0.5)`,
							background: i === 3 ? `rgba(255,255,255,${iv(f, [dur * 0.4, dur * 0.55], [0, 0.18])})` : undefined,
						}}
					>
						{l}
					</div>
				))}
			</AbsoluteFill>
			{/* líneas del tubo y barra de interferencia */}
			<AbsoluteFill style={{backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0 2px, transparent 2px 4px)'}} />
			<div
				style={{
					position: 'absolute',
					left: 0,
					right: 0,
					top: `${((f * 1.7) % 140) - 20}%`,
					height: 160,
					background: 'linear-gradient(180deg, transparent, rgba(255,255,255,0.07), transparent)',
				}}
			/>
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.75) 100%)'}} />
			<AbsoluteFill style={{background: '#fff', opacity: iv(f, [0, 4], [0.8, 0])}} />
		</AbsoluteFill>
	);
};
