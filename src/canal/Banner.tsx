import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F} from '../marca';
import {Titulo, anchoTexto, azar} from './Letras';
import {Grano, Lluvia} from './Lluvia';

// Banner 2560×1440. Zona que se ve en todos lados (móvil): 1546×423 en el centro (x 507–2053, y 508–931).
// En la computadora se ve la franja completa de 2560×423; en la TV, todo.
const W = 2560;
const H = 1440;

/** Columnas negras (racks de un cuarto de servidores) con lucecitas, entre la lluvia lejana y la cercana. */
const Columnas: React.FC = () => {
	const rnd = azar(91);
	const cols = [
		{x: 120, w: 150, b: 6},
		{x: 430, w: 46, b: 2},
		{x: 700, w: 22, b: 1},
		{x: 1840, w: 26, b: 1},
		{x: 2090, w: 60, b: 2},
		{x: 2330, w: 170, b: 8},
	];
	return (
		<g>
			<defs>
				{cols.map((c, i) => (
					<filter key={i} id={`col-${i}`} x="-50%" y="-5%" width="200%" height="110%">
						<feGaussianBlur stdDeviation={c.b} />
					</filter>
				))}
				<filter id="led" x="-200%" y="-200%" width="500%" height="500%">
					<feGaussianBlur stdDeviation={3} result="b" />
					<feMerge>
						<feMergeNode in="b" />
						<feMergeNode in="SourceGraphic" />
					</feMerge>
				</filter>
			</defs>
			{cols.map((c, i) => (
				<g key={i}>
					<rect x={c.x} y={-20} width={c.w} height={H + 40} fill="#040404" opacity={0.93} filter={`url(#col-${i})`} />
					{c.w > 40 &&
						Array.from({length: 14}).map((_, j) => (
							<circle
								key={j}
								cx={c.x + c.w * (0.15 + 0.7 * rnd())}
								cy={H * rnd()}
								r={2 + 2 * rnd()}
								fill={rnd() < 0.3 ? '#ff3d1a' : C.ambar}
								opacity={0.35 + 0.5 * rnd()}
								filter="url(#led)"
							/>
						))}
				</g>
			))}
		</g>
	);
};

export const Banner: React.FC<{lema?: string}> = ({lema = 'Archivo de casos sin cerrar · Nuevo caso cada semana'}) => {
	const anchoCaso = anchoTexto('CASO', 78, 34);
	const yCaso = 528;
	return (
		<AbsoluteFill style={{background: '#020202'}}>
			<svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
				<defs>
					<radialGradient id="neblina" cx="50%" cy="50%" r="50%">
						<stop offset="0" stopColor="#5a2e05" stopOpacity="0.85" />
						<stop offset="0.45" stopColor="#2a1203" stopOpacity="0.6" />
						<stop offset="1" stopColor="#000" stopOpacity="0" />
					</radialGradient>
					<radialGradient id="vineta" cx="50%" cy="50%" r="72%">
						<stop offset="0.45" stopColor="#000" stopOpacity="0" />
						<stop offset="1" stopColor="#000" stopOpacity="0.92" />
					</radialGradient>
					<linearGradient id="tira" x1="0" x2="1">
						<stop offset="0" stopColor={C.hueso} stopOpacity="0" />
						<stop offset="0.5" stopColor={C.hueso} stopOpacity="0.9" />
						<stop offset="1" stopColor={C.hueso} stopOpacity="0" />
					</linearGradient>
				</defs>

				{/* Fondo: lluvia lejana, neblina ámbar en el centro, columnas, lluvia media y bokeh cercano */}
				<Lluvia id="lejos" ancho={W} alto={H} semilla={11} capas={[{tam: 17, paso: 21, densidad: 0.75, opacidad: 0.3, desenfoque: 0.4}]} hueco={{cx: W / 2, cy: 720, rx: 900, ry: 330}} />
				<ellipse cx={W / 2} cy={720} rx={1250} ry={520} fill="url(#neblina)" />
				<Columnas />
				<Lluvia id="medio" ancho={W} alto={H} semilla={23} capas={[{tam: 30, paso: 44, densidad: 0.55, opacidad: 0.5, desenfoque: 1.2}]} hueco={{cx: W / 2, cy: 720, rx: 1000, ry: 380}} />
				<Lluvia id="cerca" ancho={W} alto={H} semilla={37} capas={[{tam: 110, paso: 170, densidad: 0.7, opacidad: 0.4, desenfoque: 9, soloLados: 0.24}]} />

				{/* Cortes de imagen tipo VHS que atraviesan todo */}
				{[
					[602, 3, 0.18],
					[655, 1.5, 0.3],
					[812, 2, 0.16],
					[905, 1, 0.22],
				].map(([y, h, o], i) => (
					<rect key={i} x={0} y={y} width={W} height={h} fill="url(#tira)" opacity={o} />
				))}

				{/* Título */}
				{[
					[W / 2 - anchoCaso / 2 - 250, 210],
					[W / 2 + anchoCaso / 2 + 40, 210],
				].map(([x, w], i) => (
					<g key={i}>
						<rect x={x} y={yCaso + 37} width={w} height={5} fill="#fff3dc" opacity={0.9} />
						<rect x={x + (i ? 60 : 20)} y={yCaso + 30} width={w * 0.4} height={3} fill={C.ambar} opacity={0.7} />
					</g>
				))}
				<Titulo id="caso" texto="CASO" cx={W / 2} y={yCaso} alto={78} espaciado={34} grosor={6} semilla={5} cortes={5} rayas={3} />
				<Titulo id="negro" texto="NEGRO" cx={W / 2} y={636} alto={244} espaciado={56} grosor={13} semilla={17} cortes={11} rayas={8} />
				<text x={W / 2} y={922} textAnchor="middle" fontFamily={F.mono} fontSize={25} letterSpacing={9} fill={C.ambar} opacity={0.8}>
					{lema.toUpperCase()}
				</text>

				<rect width={W} height={H} fill="url(#vineta)" />
				<Grano id="grano" ancho={W} alto={H} />
			</svg>
		</AbsoluteFill>
	);
};
