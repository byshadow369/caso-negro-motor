import React from 'react';
import {AbsoluteFill} from 'remotion';
import {F} from '../marca';
import {Copia, FiltroTinta, Negativos, PAPEL, PLAYFAIR, ROJO, ROJO_LUZ, Textura, cuerda} from './Oscuro';

// Banner 2560×1440. Zona que se ve en todos lados (móvil): 1546×423 en el centro (x 507–2053, y 508–931).
// En la computadora se ve la franja completa de 2560×423; en la TV, todo.
const W = 2560;
const H = 1440;

// Saltos de cada letra (tipos de imprenta que no quedaron parejos)
const SALTOS = [0, 3, -2, 4, -1, 2, 0, -3, 2, -2, 3, -1, 1];
const GIROS = '0 0.6 -0.8 0.4 -0.5 0.9 0 -0.6 0.5 -0.9 0.3 0.7 -0.4';
const dy = SALTOS.map((v, i) => v - (i ? SALTOS[i - 1] : 0)).join(' ');

export const Banner: React.FC<{lema?: string}> = ({lema = 'Aquí se revelan los casos que nadie cerró  ·  Nuevo caso cada semana'}) => {
	const arriba = cuerda(-40, 150, W + 40, 190, 130);
	const izq = cuerda(-40, 470, 600, 430, 40);
	const der = cuerda(1960, 420, W + 40, 470, 40);
	return (
		<AbsoluteFill style={{background: '#030303'}}>
			<svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
				<defs>
					<radialGradient id="lampara" cx="50%" cy="0%" r="75%">
						<stop offset="0" stopColor={ROJO_LUZ} stopOpacity="0.55" />
						<stop offset="0.45" stopColor="#5a0d08" stopOpacity="0.35" />
						<stop offset="1" stopColor="#000" stopOpacity="0" />
					</radialGradient>
					<radialGradient id="centro" cx="50%" cy="50%" r="50%">
						<stop offset="0" stopColor="#000" stopOpacity="0.92" />
						<stop offset="0.6" stopColor="#000" stopOpacity="0.7" />
						<stop offset="1" stopColor="#000" stopOpacity="0" />
					</radialGradient>
					<FiltroTinta id="tinta" semilla={4} />
					<FiltroTinta id="tintaChica" semilla={9} desgaste={0.8} borde={1.5} />
				</defs>

				{/* Luz roja de seguridad desde arriba */}
				<rect width={W} height={H} fill="url(#lampara)" />

				{/* Cuerdas con copias colgadas a secar */}
				<g stroke="#2a1a14" strokeWidth={3} fill="none">
					<path d={arriba.d} />
					<path d={izq.d} />
					<path d={der.d} />
				</g>
				{(
					[
						[180, 250, 290, 3, 'farola', 'EXP. 017'],
						[560, 230, 270, -4, 'bosque', ''],
						[930, 300, 240, 2, 'carretera', '03:12 A.M.'],
						[1330, 260, 230, -2, 'pasillo', ''],
						[1720, 300, 250, 4, 'casa', 'N.º 44'],
						[2110, 240, 280, -3, 'bosque', ''],
						[2440, 250, 290, 2, 'pasillo', 'EXP. 009'],
					] as const
				).map(([x, w, h, g, e, pie], i) => (
					<Copia key={i} id={`a${i}`} x={x} y={arriba.yEn(x) - 6} w={w} h={h} giro={g} escena={e} pie={pie || undefined} />
				))}
				<Copia id="i0" x={150} y={izq.yEn(150) - 6} w={250} h={360} giro={-3} escena="casa" pie="SIN RESOLVER" />
				<Copia id="i1" x={400} y={izq.yEn(400) - 6} w={190} h={250} giro={4} escena="farola" />
				<Copia id="d0" x={2160} y={der.yEn(2160) - 6} w={200} h={260} giro={-4} escena="carretera" />
				<Copia id="d1" x={2410} y={der.yEn(2410) - 6} w={250} h={360} giro={3} escena="pasillo" pie="ÚLTIMA FOTO" />

				{/* Negativos sobre la mesa (solo se ven en la TV) */}
				<Negativos id="neg" x={-60} y={1090} ancho={2700} alto={210} giro={-1.5} escenas={['bosque', 'farola', 'casa', 'pasillo', 'carretera', 'bosque', 'farola', 'casa']} numero={11} />

				{/* Tinte rojo de la lámpara sobre todo lo de atrás */}
				<rect width={W} height={H} fill="#b3281c" opacity={0.42} style={{mixBlendMode: 'multiply'}} />
				<rect width={W} height={H} fill="url(#lampara)" opacity={0.6} style={{mixBlendMode: 'screen'}} />

				{/* Sombra detrás del título */}
				<ellipse cx={W / 2} cy={735} rx={980} ry={270} fill="url(#centro)" />

				{/* Título (zona segura) */}
				<text x={W / 2} y={596} textAnchor="middle" fontFamily={F.maquina} fontSize={30} letterSpacing={12} fill={ROJO_LUZ} filter="url(#tintaChica)">
					MISTERIOS · CRÍMENES REALES · CASOS SIN RESOLVER
				</text>
				<text x={W / 2 + 4} y={782} textAnchor="middle" fontFamily={PLAYFAIR} fontWeight={900} fontSize={156} textLength={1280} lengthAdjust="spacing" dy={dy} rotate={GIROS} fill={ROJO} opacity={0.7} filter="url(#tinta)">
					CUARTO OSCURO
				</text>
				<text x={W / 2} y={778} textAnchor="middle" fontFamily={PLAYFAIR} fontWeight={900} fontSize={156} textLength={1280} lengthAdjust="spacing" dy={dy} rotate={GIROS} fill={PAPEL} filter="url(#tinta)">
					CUARTO OSCURO
				</text>
				<rect x={W / 2 - 640} y={818} width={590} height={2} fill={PAPEL} opacity={0.45} />
				<rect x={W / 2 - 30} y={811} width={60} height={16} fill={ROJO} filter="url(#tintaChica)" />
				<rect x={W / 2 + 50} y={818} width={590} height={2} fill={PAPEL} opacity={0.45} />
				<text x={W / 2} y={884} textAnchor="middle" fontFamily={F.maquina} fontSize={36} fill={PAPEL} opacity={0.88} filter="url(#tintaChica)">
					{lema}
				</text>

				<Textura id="tex" ancho={W} alto={H} semilla={21} />
			</svg>
		</AbsoluteFill>
	);
};
