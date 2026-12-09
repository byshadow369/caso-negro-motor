import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Titulo} from './Letras';
import {Lluvia} from './Lluvia';
import {FiltroTinta, Textura} from './Oscuro';

/** Avatar del canal, 800×800 (YouTube lo recorta en círculo de radio 400). Solo texto: «CUARTO / OSCURO»
 *  con las letras rayadas y el glitch, sobre lluvia de código roja, con grano y textura. Trazo grueso para los 48 px. */
export const Logo: React.FC = () => (
	<AbsoluteFill style={{background: '#020202'}}>
		<svg width={800} height={800} viewBox="0 0 800 800">
			<defs>
				<radialGradient id="neblinaLogo" cx="50%" cy="50%" r="50%">
					<stop offset="0" stopColor="#560a06" stopOpacity="0.95" />
					<stop offset="0.5" stopColor="#220403" stopOpacity="0.6" />
					<stop offset="1" stopColor="#000" stopOpacity="0" />
				</radialGradient>
				<FiltroTinta id="tintaLogo" semilla={6} desgaste={0.55} borde={2} />
			</defs>
			<Lluvia id="logoLejos" ancho={800} alto={800} semilla={3} capas={[{tam: 16, paso: 20, densidad: 0.75, opacidad: 0.34, desenfoque: 0.4}]} hueco={{cx: 400, cy: 400, rx: 320, ry: 200}} />
			<rect width={800} height={800} fill="url(#neblinaLogo)" />
			<Lluvia id="logoCerca" ancho={800} alto={800} semilla={8} capas={[{tam: 64, paso: 110, densidad: 0.8, opacidad: 0.38, desenfoque: 6, soloLados: 0.2}]} />
			<Titulo id="l1" texto="CUARTO" cx={400} y={258} alto={124} espaciado={24} grosor={19} semilla={29} cortes={6} rayas={4} tinta="tintaLogo" />
			<Titulo id="l2" texto="OSCURO" cx={400} y={418} alto={124} espaciado={24} grosor={19} semilla={31} cortes={6} rayas={4} tinta="tintaLogo" />
			<Textura id="texLogo" ancho={800} alto={800} semilla={5} fuerza={0.85} polvo={0.6} />
		</svg>
	</AbsoluteFill>
);
