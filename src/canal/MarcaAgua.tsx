import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Copia} from './Oscuro';

/** Marca de agua de los videos (botón de suscripción), 300×300 con fondo transparente.
 *  YouTube pide un cuadrado de 150×150 o más, PNG y menos de 1 MB. Es la misma copia del logo. */
export const MarcaAgua: React.FC = () => (
	<AbsoluteFill>
		<svg width={300} height={300} viewBox="0 0 300 300">
			<Copia id="ma" x={150} y={26} w={196} h={252} giro={-4} escena="pasillo" sombra={false} />
		</svg>
	</AbsoluteFill>
);
