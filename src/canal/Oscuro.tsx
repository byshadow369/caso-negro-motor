import React from 'react';
import {loadFont as cargarPlayfair} from '@remotion/google-fonts/PlayfairDisplay';
import {F} from '../marca';

/** Piezas de la marca de Cuarto Oscuro: el cuarto donde se revelan las fotos de un caso.
 *  Luz roja de seguridad, copias colgadas con pinzas, negativos, grano de película, rayas, polvo y manchas. */

export const PLAYFAIR = cargarPlayfair('normal', {weights: ['900'], subsets: ['latin', 'latin-ext']}).fontFamily;
export const ROJO = '#9e1f16'; // rojo seco (tinta de sello)
export const ROJO_LUZ = '#c4271b'; // la lámpara de seguridad
export const PAPEL = '#e4dccd';

/** Números pseudoaleatorios con semilla (mulberry32): la misma imagen en cada render. */
export const azar = (semilla: number) => {
	let a = semilla >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
};

// ---------- Escenas de las fotos (en blanco y negro, caja de 100×100) ----------
export type TipoEscena = 'pasillo' | 'bosque' | 'casa' | 'carretera' | 'farola';

export const Escena: React.FC<{id: string; tipo: TipoEscena}> = ({id, tipo}) => {
	const b = `${id}-b`;
	const b2 = `${id}-b2`;
	const defs = (
		<defs>
			<filter id={b} x="-10%" y="-10%" width="120%" height="120%">
				<feGaussianBlur stdDeviation={0.45} />
			</filter>
			<filter id={b2} x="-50%" y="-50%" width="200%" height="200%">
				<feGaussianBlur stdDeviation={2.2} />
			</filter>
			<linearGradient id={`${id}-niebla`} x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stopColor="#5d5c59" />
				<stop offset="0.55" stopColor="#2a2a29" />
				<stop offset="1" stopColor="#070707" />
			</linearGradient>
		</defs>
	);
	if (tipo === 'pasillo')
		return (
			<g filter={`url(#${b})`}>
				{defs}
				<rect width={100} height={100} fill="#070707" />
				<polygon points="0,0 40,30 40,70 0,100" fill="#1a1a1a" />
				<polygon points="100,0 60,30 60,70 100,100" fill="#141414" />
				<polygon points="0,0 100,0 60,30 40,30" fill="#0b0b0b" />
				<polygon points="0,100 40,70 60,70 100,100" fill="#222" />
				<ellipse cx={50} cy={55} rx={26} ry={24} fill="#d8d4cc" opacity={0.22} filter={`url(#${b2})`} />
				<rect x={44} y={40} width={12} height={30} fill="#ebe7df" />
				<polygon points="44,70 56,70 74,100 26,100" fill="#fff" opacity={0.12} />
				<circle cx={50} cy={48.5} r={1.9} fill="#050505" />
				<path d="M46.4 70 L46.8 53.5 Q50 50.8 53.2 53.5 L53.6 70 Z" fill="#050505" />
			</g>
		);
	if (tipo === 'bosque') {
		const r = azar(id.length * 97 + 13);
		const arboles = Array.from({length: 16}, (_, i) => ({x: r() * 104 - 2, w: 0.8 + (i / 16) * 5 * r() + i * 0.25, c: i < 8 ? '#3b3b3a' : '#080808', z: i}));
		return (
			<g filter={`url(#${b})`}>
				{defs}
				<rect width={100} height={100} fill={`url(#${id}-niebla)`} />
				{arboles.map((a, i) => (
					<rect key={i} x={a.x} y={-5} width={a.w} height={110} fill={a.c} filter={a.z < 8 ? `url(#${b2})` : undefined} />
				))}
				<polygon points="84,86 6,42 16,26" fill="#fff" opacity={0.16} filter={`url(#${b2})`} />
				<rect y={84} width={100} height={16} fill="#060606" />
			</g>
		);
	}
	if (tipo === 'casa')
		return (
			<g filter={`url(#${b})`}>
				{defs}
				<rect width={100} height={100} fill={`url(#${id}-niebla)`} />
				<circle cx={78} cy={20} r={10} fill="#bdbab3" opacity={0.35} filter={`url(#${b2})`} />
				<circle cx={78} cy={20} r={5} fill="#e2ded6" />
				<path d="M0 78 Q30 70 55 76 T100 72 V100 H0 Z" fill="#090909" />
				<polygon points="22,57 45,38 68,57" fill="#050505" />
				<rect x={26} y={56} width={38} height={24} fill="#050505" />
				<rect x={56} y={40} width={4} height={10} fill="#050505" />
				<rect x={48} y={62} width={6} height={7} fill="#e7dfc8" />
				<rect x={46} y={60} width={10} height={11} fill="#e7dfc8" opacity={0.25} filter={`url(#${b2})`} />
			</g>
		);
	if (tipo === 'carretera')
		return (
			<g filter={`url(#${b})`}>
				{defs}
				<rect width={100} height={100} fill={`url(#${id}-niebla)`} />
				<path d="M0 54 Q8 46 16 52 Q24 44 33 51 Q40 47 46 52 L54 52 Q62 45 70 51 Q80 43 88 50 Q95 47 100 52 V58 H0 Z" fill="#0b0b0b" />
				<polygon points="0,100 100,100 54,53 46,53" fill="#151515" />
				{[0, 1, 2, 3].map((i) => {
					const t = (i + 0.5) / 4.5;
					const y = 53 + 47 * t * t;
					return <rect key={i} x={50 - 0.3 - t * 1.2} y={y} width={0.6 + t * 2.4} height={1 + t * 5} fill="#9a968e" opacity={0.7} />;
				})}
				{[47.6, 52.4].map((x) => (
					<g key={x}>
						<circle cx={x} cy={55.5} r={3.2} fill="#fff" opacity={0.35} filter={`url(#${b2})`} />
						<circle cx={x} cy={55.5} r={0.9} fill="#fff" />
					</g>
				))}
				<rect x={30} y={55} width={40} height={0.6} fill="#fff" opacity={0.3} filter={`url(#${b2})`} />
			</g>
		);
	// farola
	return (
		<g filter={`url(#${b})`}>
			{defs}
			<rect width={100} height={100} fill="#0a0a0a" />
			<rect y={80} width={100} height={20} fill="#151515" />
			<polygon points="62,19 38,82 86,82" fill="#fff" opacity={0.17} filter={`url(#${b2})`} />
			<ellipse cx={62} cy={83} rx={24} ry={4} fill="#fff" opacity={0.22} filter={`url(#${b2})`} />
			<rect x={66} y={14} width={1.6} height={68} fill="#1c1c1c" />
			<rect x={58} y={14} width={9.5} height={2} fill="#1c1c1c" />
			<rect x={59.5} y={16} width={5} height={2.2} fill="#f2efe8" />
			<ellipse cx={42} cy={83} rx={14} ry={1.6} fill="#000" opacity={0.7} />
			<circle cx={55} cy={61} r={2.4} fill="#040404" />
			<path d="M51.6 82 L51.8 66 Q55 62.6 58.2 66 L58.4 82 Z" fill="#040404" />
		</g>
	);
};

// ---------- Copia colgada con su pinza ----------
/** (x, y) es el punto del que cuelga (la pinza); la copia gira desde ahí. */
export const Copia: React.FC<{
	id: string;
	x: number;
	y: number;
	w: number;
	h: number;
	giro: number;
	escena: TipoEscena;
	pie?: string;
	pinza?: boolean;
	sombra?: boolean;
}> = ({id, x, y, w, h, giro, escena, pie, pinza = true, sombra = true}) => {
	const borde = w * 0.055;
	const abajo = pie ? h * 0.16 : borde;
	return (
		<g transform={`translate(${x} ${y}) rotate(${giro})`}>
			<defs>
				<filter id={`${id}-s`} x="-30%" y="-30%" width="160%" height="160%">
					<feGaussianBlur stdDeviation={w * 0.035} />
				</filter>
				<linearGradient id={`${id}-p`} x1="0" y1="0" x2="1" y2="1">
					<stop offset="0" stopColor={PAPEL} />
					<stop offset="0.7" stopColor="#d3c9b6" />
					<stop offset="1" stopColor="#b9ad97" />
				</linearGradient>
			</defs>
			{sombra && <rect x={-w / 2 + w * 0.04} y={h * 0.05} width={w} height={h} fill="#000" opacity={0.7} filter={`url(#${id}-s)`} />}
			<rect x={-w / 2} y={0} width={w} height={h} fill={`url(#${id}-p)`} />
			<svg x={-w / 2 + borde} y={borde} width={w - borde * 2} height={h - borde - abajo} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
				<Escena id={`${id}-e`} tipo={escena} />
			</svg>
			{pie && (
				<text x={-w / 2 + borde * 1.3} y={h - abajo * 0.38} fontFamily={F.maquina} fontSize={abajo * 0.42} fill="#2a2119" opacity={0.85}>
					{pie}
				</text>
			)}
			{pinza && (
				<g>
					<rect x={-w * 0.045} y={-h * 0.075} width={w * 0.09} height={h * 0.16} rx={w * 0.012} fill="#5e432b" />
					<rect x={-w * 0.045} y={-h * 0.075} width={w * 0.03} height={h * 0.16} fill="#7a5a3c" opacity={0.6} />
					<rect x={-w * 0.05} y={-h * 0.01} width={w * 0.1} height={h * 0.018} fill="#8a8a88" />
				</g>
			)}
		</g>
	);
};

/** Cuerda con caída (Bézier cuadrática); devuelve también la altura de la cuerda en cada x. */
export const cuerda = (x1: number, y1: number, x2: number, y2: number, caida: number) => {
	const xc = (x1 + x2) / 2;
	const yc = (y1 + y2) / 2 + caida;
	const yEn = (x: number) => {
		const t = (x - x1) / (x2 - x1);
		return (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * yc + t * t * y2;
	};
	return {d: `M${x1} ${y1} Q${xc} ${yc} ${x2} ${y2}`, yEn};
};

// ---------- Tira de negativos ----------
export const Negativos: React.FC<{id: string; x: number; y: number; ancho: number; alto: number; giro: number; escenas: TipoEscena[]; numero: number}> = ({
	id,
	x,
	y,
	ancho,
	alto,
	giro,
	escenas,
	numero,
}) => {
	const cuadro = alto * 0.68;
	const paso = cuadro * 1.5 + alto * 0.12;
	const agujeros = Math.floor(ancho / (alto * 0.12));
	return (
		<g transform={`translate(${x} ${y}) rotate(${giro})`}>
			<defs>
				<filter id={`${id}-inv`}>
					<feColorMatrix values="1 0 0 0 0.04  0 0.86 0 0 0.02  0 0 0.72 0 0  0 0 0 1 0" />
				</filter>
			</defs>
			<rect width={ancho} height={alto} fill="#17110d" />
			{Array.from({length: agujeros}).map((_, i) => (
				<g key={i}>
					<rect x={i * alto * 0.12 + alto * 0.03} y={alto * 0.03} width={alto * 0.06} height={alto * 0.08} rx={alto * 0.012} fill="#000" />
					<rect x={i * alto * 0.12 + alto * 0.03} y={alto * 0.89} width={alto * 0.06} height={alto * 0.08} rx={alto * 0.012} fill="#000" />
				</g>
			))}
			{escenas.map((e, i) => (
				<g key={i}>
					<svg x={alto * 0.1 + i * paso} y={alto * 0.16} width={cuadro * 1.5} height={cuadro} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
						<g filter={`url(#${id}-inv)`}>
							<Escena id={`${id}-${i}`} tipo={e} />
						</g>
					</svg>
					<text x={alto * 0.1 + i * paso + cuadro * 0.1} y={alto * 0.145} fontFamily={F.mono} fontSize={alto * 0.045} fill="#b8452a" opacity={0.85}>
						{`▸ ${numero + i}   ${numero + i}A`}
					</text>
				</g>
			))}
		</g>
	);
};

// ---------- Textura: grano, manchas, rayas, polvo, pelos, fuga de luz y viñeta ----------
export const Textura: React.FC<{id: string; ancho: number; alto: number; semilla: number; fuerza?: number; polvo?: number}> = ({id, ancho, alto, semilla, fuerza = 1, polvo = 1}) => {
	const r = azar(semilla);
	const escala = ancho / 2560;
	const rayas = Array.from({length: Math.round(14 * polvo)}, () => ({x: r() * ancho, y: r() * alto * 0.5, h: alto * (0.3 + 0.7 * r()), w: (0.6 + r() * 1.4) * Math.max(1, escala * 1.5), o: 0.04 + 0.12 * r(), claro: r() < 0.7}));
	const motas = Array.from({length: Math.round(220 * polvo * Math.max(0.3, escala))}, () => ({x: r() * ancho, y: r() * alto, rr: (0.6 + r() * 2.2) * Math.max(0.6, escala * 1.4), o: 0.12 + 0.45 * r(), claro: r() < 0.75}));
	const pelos = Array.from({length: Math.round(10 * polvo)}, () => {
		const x = r() * ancho;
		let y = r() * alto;
		// que no caigan sobre el título (centro de la imagen)
		if (x > ancho * 0.2 && x < ancho * 0.8 && y > alto * 0.36 && y < alto * 0.66) y = r() * alto * 0.3;
		const l = (30 + r() * 90) * Math.max(0.5, escala);
		return {d: `M${x} ${y} q${l * (r() - 0.5)} ${l * 0.4} ${l * (r() - 0.2)} ${l * (r() - 0.5)}`, o: 0.15 + 0.25 * r()};
	});
	return (
		<g>
			<defs>
				<filter id={`${id}-grano`} x="0" y="0" width="100%" height="100%">
					<feTurbulence type="fractalNoise" baseFrequency={0.82} numOctaves={2} seed={semilla} />
					<feColorMatrix type="saturate" values="0" />
				</filter>
				<filter id={`${id}-manchas`} x="0" y="0" width="100%" height="100%">
					<feTurbulence type="fractalNoise" baseFrequency={0.006 / Math.max(0.35, escala)} numOctaves={4} seed={semilla + 3} />
					<feColorMatrix type="saturate" values="0" />
					<feComponentTransfer>
						<feFuncR type="linear" slope={1.8} intercept={-0.35} />
						<feFuncG type="linear" slope={1.8} intercept={-0.35} />
						<feFuncB type="linear" slope={1.8} intercept={-0.35} />
					</feComponentTransfer>
				</filter>
				<filter id={`${id}-blur`}>
					<feGaussianBlur stdDeviation={0.6} />
				</filter>
				<radialGradient id={`${id}-vin`} cx="50%" cy="50%" r="70%">
					<stop offset="0.5" stopColor="#000" stopOpacity="0" />
					<stop offset="1" stopColor="#000" stopOpacity="0.9" />
				</radialGradient>
				<radialGradient id={`${id}-fuga`} cx="0%" cy="80%" r="45%">
					<stop offset="0" stopColor="#ff5a2a" stopOpacity="0.55" />
					<stop offset="1" stopColor="#ff5a2a" stopOpacity="0" />
				</radialGradient>
			</defs>
			<rect width={ancho} height={alto} filter={`url(#${id}-manchas)`} opacity={0.5 * fuerza} style={{mixBlendMode: 'multiply'}} />
			<rect width={ancho} height={alto} fill={`url(#${id}-fuga)`} style={{mixBlendMode: 'screen'}} opacity={0.6 * fuerza} />
			<g filter={`url(#${id}-blur)`}>
				{rayas.map((l, i) => (
					<rect key={i} x={l.x} y={l.y} width={l.w} height={l.h} fill={l.claro ? '#f4efe6' : '#000'} opacity={l.o * fuerza} />
				))}
				{motas.map((m, i) => (
					<circle key={i} cx={m.x} cy={m.y} r={m.rr} fill={m.claro ? '#f4efe6' : '#000'} opacity={m.o * fuerza} />
				))}
				{pelos.map((p, i) => (
					<path key={i} d={p.d} fill="none" stroke="#f4efe6" strokeWidth={Math.max(1, escala * 1.6)} opacity={p.o * fuerza} />
				))}
			</g>
			<rect width={ancho} height={alto} fill={`url(#${id}-vin)`} />
			<rect width={ancho} height={alto} filter={`url(#${id}-grano)`} opacity={0.42 * fuerza} style={{mixBlendMode: 'overlay'}} />
		</g>
	);
};

/** Filtro de tinta gastada para los títulos: huecos de tinta y bordes irregulares. */
export const FiltroTinta: React.FC<{id: string; semilla: number; desgaste?: number; borde?: number}> = ({id, semilla, desgaste = 1, borde = 3}) => (
	<filter id={id} x="-5%" y="-20%" width="110%" height="140%">
		<feTurbulence type="fractalNoise" baseFrequency={0.9} numOctaves={1} seed={semilla} result="fino" />
		<feTurbulence type="fractalNoise" baseFrequency={0.03} numOctaves={3} seed={semilla + 1} result="grueso" />
		<feComposite in="fino" in2="grueso" operator="arithmetic" k2={0.45} k3={0.55} result="ruido" />
		<feColorMatrix in="ruido" type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${-10 * desgaste} 0 0 0 ${0.64 * 10 * desgaste}`} result="huecos" />
		<feComposite in="SourceGraphic" in2="huecos" operator="in" result="tinta" />
		<feTurbulence type="fractalNoise" baseFrequency={0.08} numOctaves={2} seed={semilla + 2} result="d" />
		<feDisplacementMap in="tinta" in2="d" scale={borde} xChannelSelector="R" yChannelSelector="G" />
	</filter>
);
