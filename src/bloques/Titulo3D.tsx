import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {GRIS, TituloEstudio} from '../comun/Estudio';
import {iv} from '../comun/util';
import {F} from '../marca';
import type {BloqueProps} from '../tipos';

/** Título del caso en el estudio gris: letras blancas con relieve que llegan girando y frenan,
 *  una línea roja que se dibuja y el subtítulo que se escribe debajo. */
export const Titulo3D: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const dur = p.duracion + (p.trans ?? 0);
	const titulo: string = p.params.titulo ?? '';
	const sub: string = p.params.sub ?? '';
	const letras = Math.floor(iv(f, [16, 16 + sub.length * 1.3], [0, sub.length]));
	const acerca = iv(f, [0, dur], [0.96, 1.06]);
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
			<div style={{transform: `scale(${acerca})`, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
				<TituloEstudio texto={titulo} tam={titulo.length > 14 ? 150 : 190} desde={0} />
				<div
					style={{
						marginTop: 34,
						height: 4,
						width: iv(f, [10, 28], [0, 520]),
						background: GRIS.rojo,
						boxShadow: '0 0 16px rgba(255,20,20,0.8), 0 0 40px rgba(255,0,0,0.4)',
					}}
				/>
				<div
					style={{
						marginTop: 26,
						fontFamily: F.texto,
						fontWeight: 600,
						fontSize: 38,
						letterSpacing: 14,
						color: 'rgba(240,240,244,0.85)',
						textShadow: '0 0 14px rgba(255,255,255,0.3)',
						minHeight: 46,
					}}
				>
					{sub.slice(0, letras)}
				</div>
			</div>
		</AbsoluteFill>
	);
};
