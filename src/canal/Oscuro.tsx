import React from 'react';

/** Colores y texturas de la marca de Cuarto Oscuro: solo texto, lluvia de código roja y terror
 *  (grano de película, manchas, rayas, polvo y tinta gastada). Sin objetos ni figuras. */

export const ROJO = '#9e1f16'; // rojo seco (tinta de sello)
export const ROJO_LUZ = '#c4271b'; // la lámpara de seguridad
export const PAPEL = '#efe7da';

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
					<stop offset="0" stopColor="#c4271b" stopOpacity="0.55" />
					<stop offset="1" stopColor="#c4271b" stopOpacity="0" />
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
