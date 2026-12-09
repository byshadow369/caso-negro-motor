import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Titulo} from './Letras';

/** Marca de agua de los videos (botón de suscripción), 300×300 con fondo transparente.
 *  YouTube pide un cuadrado de 150×150 o más, PNG y menos de 1 MB. Solo texto, con una sombra suave detrás. */
export const MarcaAgua: React.FC = () => (
	<AbsoluteFill>
		<svg width={300} height={300} viewBox="0 0 300 300">
			<defs>
				<radialGradient id="sombraMa" cx="50%" cy="50%" r="50%">
					<stop offset="0.3" stopColor="#000" stopOpacity="0.6" />
					<stop offset="1" stopColor="#000" stopOpacity="0" />
				</radialGradient>
			</defs>
			<ellipse cx={150} cy={150} rx={150} ry={110} fill="url(#sombraMa)" />
			<Titulo id="m1" texto="CUARTO" cx={150} y={92} alto={54} espaciado={11} grosor={8} semilla={29} cortes={4} rayas={0} />
			<Titulo id="m2" texto="OSCURO" cx={150} y={160} alto={54} espaciado={11} grosor={8} semilla={31} cortes={4} rayas={0} />
		</svg>
	</AbsoluteFill>
);
