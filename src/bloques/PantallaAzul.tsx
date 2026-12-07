import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {deriva, Escenario, Tarjeta} from '../comun/Estudio';
import {LINEAS_AZUL} from '../comun/pantalla';
import {iv} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

/** Pantalla azul en una tarjeta flotante sobre el estudio gris (como en la referencia): entra con un
 *  golpe de zoom (transición «golpe») y la cámara se acerca despacio a la línea del error. */
export const PantallaAzul: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const dur = p.duracion + (p.trans ?? 0);
	const d = deriva(f, 2);
	const z = iv(f, [0, dur], [0, 170]);
	const parpadeo = 0.95 + 0.05 * Math.sin(f * 0.9);
	return (
		<AbsoluteFill>
			<Escenario>
				<Tarjeta ancho={1360} alto={765} z={z} y={-70 + d.dy} rotX={4 + d.rx} rotY={-7 + d.ry + iv(f, [0, dur], [0, 5])} radio={26} grosor={16}>
					<AbsoluteFill style={{background: '#0000aa', padding: '54px 56px', filter: `brightness(${parpadeo})`}}>
						{LINEAS_AZUL.map((l, i) => (
							<div
								key={i}
								style={{
									fontFamily: F.mono,
									fontSize: 26,
									lineHeight: 1.33,
									color: '#fff',
									whiteSpace: 'pre',
									minHeight: 38,
									background: i === 3 ? `rgba(255,255,255,${iv(f, [dur * 0.35, dur * 0.5], [0, 0.2])})` : undefined,
								}}
							>
								{l}
							</div>
						))}
					</AbsoluteFill>
					<AbsoluteFill style={{backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.16) 0 2px, transparent 2px 4px)'}} />
				</Tarjeta>
			</Escenario>
			<div style={{position: 'absolute', top: 36, right: 44, fontFamily: F.mono, fontSize: 20, letterSpacing: 4, color: 'rgba(237,237,240,0.5)'}}>RECREACIÓN</div>
		</AbsoluteFill>
	);
};
