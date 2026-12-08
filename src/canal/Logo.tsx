import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Titulo} from './Letras';
import {Grano, Lluvia} from './Lluvia';

/** Avatar del canal, 800×800. YouTube lo recorta en círculo: todo queda dentro del radio de 400 px.
 *  «CN» con las letras rayadas del canal, trazo grueso para que se lea a 48 px, sobre lluvia de código. */
export const Logo: React.FC = () => (
	<AbsoluteFill style={{background: '#020202'}}>
		<svg width={800} height={800} viewBox="0 0 800 800">
			<defs>
				<radialGradient id="neblinaLogo" cx="50%" cy="48%" r="50%">
					<stop offset="0" stopColor="#6a3606" stopOpacity="0.9" />
					<stop offset="0.5" stopColor="#2a1203" stopOpacity="0.6" />
					<stop offset="1" stopColor="#000" stopOpacity="0" />
				</radialGradient>
				<radialGradient id="vinetaLogo" cx="50%" cy="50%" r="50%">
					<stop offset="0.6" stopColor="#000" stopOpacity="0" />
					<stop offset="1" stopColor="#000" stopOpacity="0.85" />
				</radialGradient>
			</defs>
			<Lluvia id="logoLejos" ancho={800} alto={800} semilla={3} capas={[{tam: 16, paso: 20, densidad: 0.7, opacidad: 0.32, desenfoque: 0.4}]} hueco={{cx: 400, cy: 400, rx: 300, ry: 260}} />
			<rect width={800} height={800} fill="url(#neblinaLogo)" />
			<Lluvia id="logoCerca" ancho={800} alto={800} semilla={8} capas={[{tam: 60, paso: 110, densidad: 0.8, opacidad: 0.35, desenfoque: 6, soloLados: 0.22}]} />
			<Titulo id="cn" texto="CN" cx={400} y={232} alto={300} espaciado={46} grosor={30} semilla={29} cortes={7} rayas={5} />
			<Titulo id="cnSub" texto="CASO NEGRO" cx={400} y={578} alto={40} espaciado={13} grosor={4.5} semilla={41} cortes={3} rayas={0} fantasma={0.6} />
			<rect width={800} height={800} fill="url(#vinetaLogo)" />
			<Grano id="granoLogo" ancho={800} alto={800} fuerza={0.8} />
		</svg>
	</AbsoluteFill>
);
