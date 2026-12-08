import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C} from '../marca';
import {Sello} from './Sello';

/** Avatar del canal, 800×800. YouTube lo recorta en círculo: todo queda dentro del radio de 400 px
 *  y el sello «CN» es grande para que se lea a 48 px. */
export const Logo: React.FC = () => (
	<AbsoluteFill style={{background: C.negro}}>
		<svg width={800} height={800} viewBox="0 0 800 800">
			<defs>
				<radialGradient id="luz" cx="50%" cy="52%" r="55%">
					<stop offset="0%" stopColor="#3a2a0a" />
					<stop offset="55%" stopColor="#15130f" />
					<stop offset="100%" stopColor={C.negro} />
				</radialGradient>
				<linearGradient id="tapa" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0%" stopColor="#26282d" />
					<stop offset="55%" stopColor="#111215" />
					<stop offset="100%" stopColor="#1b1c20" />
				</linearGradient>
				<linearGradient id="fondoCarpeta" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0%" stopColor="#1c1d21" />
					<stop offset="100%" stopColor="#0c0d0f" />
				</linearGradient>
			</defs>
			<rect width={800} height={800} fill="url(#luz)" />
			{/* Parte de atrás de la carpeta con la pestaña ámbar */}
			<path d="M150 232 Q150 214 168 214 H330 Q344 214 352 226 L364 244 H636 Q652 244 652 260 V600 H150 Z" fill="url(#fondoCarpeta)" />
			<path d="M168 214 H330 Q344 214 352 226 L364 244 H170 Z" fill={C.ambar} />
			{/* Hojas del expediente asomando */}
			<rect x={182} y={236} width={420} height={120} fill="#cfc7b4" transform="rotate(-3 392 296)" />
			<rect x={196} y={244} width={420} height={120} fill={C.hueso} transform="rotate(2 406 304)" />
			<rect x={236} y={268} width={180} height={9} fill="#b9b09b" transform="rotate(2 406 304)" />
			<rect x={236} y={290} width={240} height={9} fill="#b9b09b" transform="rotate(2 406 304)" />
			{/* Tapa delantera */}
			<rect x={128} y={300} width={544} height={326} rx={16} fill="url(#tapa)" stroke="#34363c" strokeWidth={3} />
			<rect x={128} y={300} width={544} height={10} rx={5} fill="#3a3c42" opacity={0.6} />
			<Sello cx={400} cy={463} r={152} />
		</svg>
	</AbsoluteFill>
);
