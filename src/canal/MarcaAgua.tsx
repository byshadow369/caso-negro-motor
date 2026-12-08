import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sello} from './Sello';

/** Marca de agua de los videos (botón de suscripción), 300×300 con fondo transparente.
 *  YouTube pide un cuadrado de 150×150 o más, PNG y menos de 1 MB. */
export const MarcaAgua: React.FC = () => (
	<AbsoluteFill>
		<svg width={300} height={300} viewBox="0 0 300 300">
			<Sello cx={150} cy={150} r={132} giro={-10} fondo="rgba(14,15,17,0.78)" brillo={false} />
		</svg>
	</AbsoluteFill>
);
