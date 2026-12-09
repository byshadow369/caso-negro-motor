import React from 'react';
import {AbsoluteFill} from 'remotion';
import {F} from '../marca';
import {Titulo} from './Letras';
import {Lluvia} from './Lluvia';
import {FiltroTinta, PAPEL, ROJO_LUZ, Textura} from './Oscuro';

// Banner 2560×1440. Zona que se ve en todos lados (móvil): 1546×423 en el centro (x 507–2053, y 508–931).
// En la computadora se ve la franja completa de 2560×423; en la TV, todo. Solo texto, lluvia de código y textura.
const W = 2560;
const H = 1440;

export const Banner: React.FC<{lema?: string}> = ({lema = 'Aquí se revelan los casos que nadie cerró · Nuevo caso cada semana'}) => (
	<AbsoluteFill style={{background: '#020202'}}>
		<svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
			<defs>
				<radialGradient id="neblina" cx="50%" cy="50%" r="50%">
					<stop offset="0" stopColor="#4a0906" stopOpacity="0.9" />
					<stop offset="0.45" stopColor="#220403" stopOpacity="0.6" />
					<stop offset="1" stopColor="#000" stopOpacity="0" />
				</radialGradient>
				<linearGradient id="tira" x1="0" x2="1">
					<stop offset="0" stopColor={PAPEL} stopOpacity="0" />
					<stop offset="0.5" stopColor={PAPEL} stopOpacity="0.9" />
					<stop offset="1" stopColor={PAPEL} stopOpacity="0" />
				</linearGradient>
				<FiltroTinta id="tinta" semilla={4} desgaste={0.6} borde={2} />
				<FiltroTinta id="tintaChica" semilla={9} desgaste={0.5} borde={1} />
			</defs>

			{/* Lluvia de código roja en profundidad: lejos nítida, en el medio, y cerca desenfocada */}
			<Lluvia id="lejos" ancho={W} alto={H} semilla={11} capas={[{tam: 17, paso: 21, densidad: 0.8, opacidad: 0.32, desenfoque: 0.4}]} hueco={{cx: W / 2, cy: 720, rx: 900, ry: 300}} />
			<ellipse cx={W / 2} cy={720} rx={1250} ry={520} fill="url(#neblina)" />
			<Lluvia id="medio" ancho={W} alto={H} semilla={23} capas={[{tam: 30, paso: 40, densidad: 0.6, opacidad: 0.5, desenfoque: 1.2}]} hueco={{cx: W / 2, cy: 720, rx: 1000, ry: 340}} />
			<Lluvia id="cerca" ancho={W} alto={H} semilla={37} capas={[{tam: 120, paso: 160, densidad: 0.75, opacidad: 0.42, desenfoque: 10, soloLados: 0.22}]} />

			{/* Cortes de imagen tipo VHS */}
			{[
				[640, 3, 0.16],
				[688, 1.5, 0.28],
				[792, 2, 0.14],
				[905, 1, 0.2],
			].map(([y, h, o], i) => (
				<rect key={i} x={0} y={y} width={W} height={h} fill="url(#tira)" opacity={o} />
			))}

			<text x={W / 2} y={606} textAnchor="middle" fontFamily={F.mono} fontSize={26} letterSpacing={12} fill={ROJO_LUZ} filter="url(#tintaChica)">
				MISTERIOS · CRÍMENES REALES · CASOS SIN RESOLVER
			</text>
			<Titulo id="titulo" texto="CUARTO OSCURO" cx={W / 2} y={650} alto={140} espaciado={26} grosor={11} semilla={17} cortes={11} rayas={9} tinta="tinta" />
			<text x={W / 2} y={880} textAnchor="middle" fontFamily={F.mono} fontSize={27} letterSpacing={4} fill={PAPEL} opacity={0.85} filter="url(#tintaChica)">
				{lema.toUpperCase()}
			</text>

			<Textura id="tex" ancho={W} alto={H} semilla={21} />
		</svg>
	</AbsoluteFill>
);
