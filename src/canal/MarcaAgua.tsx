import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Titulo} from './Letras';

/** Marca de agua de los videos (botón de suscripción), 300×300 con fondo transparente.
 *  YouTube pide un cuadrado de 150×150 o más, PNG y menos de 1 MB. */
export const MarcaAgua: React.FC = () => (
	<AbsoluteFill>
		<svg width={300} height={300} viewBox="0 0 300 300">
			<rect x={14} y={14} width={272} height={272} rx={18} fill="rgba(4,4,4,0.72)" stroke="rgba(255,176,0,0.45)" strokeWidth={3} />
			<Titulo id="ma" texto="CN" cx={150} y={70} alto={160} espaciado={24} grosor={17} semilla={29} cortes={5} rayas={0} brillo={0.8} />
		</svg>
	</AbsoluteFill>
);
