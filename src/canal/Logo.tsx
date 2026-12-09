import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Copia, ROJO_LUZ, Textura, cuerda} from './Oscuro';

/** Avatar del canal, 800×800. YouTube lo recorta en círculo: todo queda dentro del radio de 400 px.
 *  Una copia recién revelada colgada de su pinza bajo la luz roja: se reconoce a 48 px por la forma blanca. */
export const Logo: React.FC = () => {
	const c = cuerda(-20, 150, 820, 170, 40);
	return (
		<AbsoluteFill style={{background: '#030303'}}>
			<svg width={800} height={800} viewBox="0 0 800 800">
				<defs>
					<radialGradient id="lamparaLogo" cx="50%" cy="10%" r="80%">
						<stop offset="0" stopColor={ROJO_LUZ} stopOpacity="0.75" />
						<stop offset="0.5" stopColor="#4a0a06" stopOpacity="0.45" />
						<stop offset="1" stopColor="#000" stopOpacity="0" />
					</radialGradient>
				</defs>
				<rect width={800} height={800} fill="url(#lamparaLogo)" />
				<path d={c.d} stroke="#2a1a14" strokeWidth={5} fill="none" />
				<Copia id="logo" x={400} y={c.yEn(400) - 8} w={430} h={540} giro={-4} escena="pasillo" pie="CUARTO OSCURO" />
				<rect width={800} height={800} fill="#b3281c" opacity={0.3} style={{mixBlendMode: 'multiply'}} />
				<rect width={800} height={800} fill="url(#lamparaLogo)" opacity={0.45} style={{mixBlendMode: 'screen'}} />
				<Textura id="texLogo" ancho={800} alto={800} semilla={5} fuerza={0.85} polvo={0.6} />
			</svg>
		</AbsoluteFill>
	);
};
