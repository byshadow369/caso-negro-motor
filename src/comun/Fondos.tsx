import React from 'react';
import {AbsoluteFill, random, useCurrentFrame} from 'remotion';
import {FondoEstudio} from './Estudio';

/**
 * Fondos propios del canal (10-dic-2026). Son de la misma familia que el estudio gris de la referencia
 * (neutros, oscuros, para que las tarjetas y el texto blanco resalten), pero con diseño nuestro.
 * Todos se mueven despacio: nada queda congelado.
 *
 *  estudio     el gris con foco al centro (el de siempre, por defecto)
 *  grafito     gris carbón con textura de concreto y una luz que barre de costado
 *  cuadricula  piso de cuadrícula en perspectiva (2.5D) que avanza hacia la cámara y se pierde en la niebla
 *  baldosas    pared de cuadrados de tonos distintos, algunos se encienden y apagan despacio
 *  puntos      trama de puntos en dos capas con paralaje (2.5D)
 *  niebla      casi negro con bancos de niebla que pasan
 *  rayas       rayas diagonales finas que se deslizan, con viñeta
 *  foco        negro con un cono de luz desde arriba que se balancea y polvo en el aire
 *
 * Se elige para todo el episodio con "estudio" en el storyboard, o por plano con "estudio" en params.
 */
export const FONDOS = ['estudio', 'grafito', 'cuadricula', 'baldosas', 'puntos', 'niebla', 'rayas', 'foco'] as const;

const vineta = (fuerza = 0.75) => (
	<AbsoluteFill style={{background: `radial-gradient(ellipse 75% 70% at 50% 48%, rgba(0,0,0,0) 40%, rgba(0,0,0,${fuerza}) 100%)`}} />
);

const Grafito: React.FC = () => {
	const f = useCurrentFrame();
	const x = 50 + Math.sin(f / 160) * 38;
	return (
		<AbsoluteFill style={{background: '#1c1c1e'}}>
			<svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: 0.16}}>
				<filter id="fondoConcreto">
					<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={3} seed={7} />
					<feColorMatrix type="saturate" values="0" />
				</filter>
				<rect width="100%" height="100%" filter="url(#fondoConcreto)" />
			</svg>
			<AbsoluteFill style={{background: `radial-gradient(ellipse 34% 80% at ${x}% 40%, rgba(170,170,176,0.22) 0%, rgba(0,0,0,0) 70%)`}} />
			{vineta(0.7)}
		</AbsoluteFill>
	);
};

const Cuadricula: React.FC = () => {
	const f = useCurrentFrame();
	const paso = 96;
	const avance = (f * 0.6) % paso;
	const linea = 'rgba(205,210,220,0.16)';
	return (
		<AbsoluteFill style={{background: 'linear-gradient(180deg, #0a0b0d 0%, #16181c 46%, #121316 100%)', overflow: 'hidden'}}>
			<div style={{position: 'absolute', left: 0, right: 0, top: '44%', bottom: 0, perspective: 700, perspectiveOrigin: '50% 0%'}}>
				<div
					style={{
						position: 'absolute',
						left: '-150%',
						width: '400%',
						top: 0,
						height: 2600,
						transformOrigin: '50% 0%',
						transform: 'rotateX(74deg)',
						backgroundImage: `linear-gradient(${linea} 2px, transparent 2px), linear-gradient(90deg, ${linea} 2px, transparent 2px)`,
						backgroundSize: `${paso}px ${paso}px`,
						backgroundPosition: `0 ${avance}px`,
						maskImage: 'linear-gradient(180deg, transparent 0%, #000 22%, #000 100%)',
						WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, #000 22%, #000 100%)',
					}}
				/>
			</div>
			{/* niebla en el horizonte */}
			<div style={{position: 'absolute', left: 0, right: 0, top: '34%', height: '22%', background: 'radial-gradient(ellipse 60% 50% at 50% 50%, rgba(120,126,138,0.22), rgba(0,0,0,0) 70%)'}} />
			{vineta(0.6)}
		</AbsoluteFill>
	);
};

const Baldosas: React.FC = () => {
	const f = useCurrentFrame();
	const lado = 132;
	const cols = Math.ceil(2300 / lado);
	const filas = Math.ceil(1400 / lado);
	return (
		<AbsoluteFill style={{background: '#08090a', perspective: 1400, overflow: 'hidden'}}>
			<div style={{position: 'absolute', left: -190, top: -160, width: cols * lado, height: filas * lado, transform: `rotateY(${-9 + Math.sin(f / 200) * 2}deg) rotateX(4deg)`, transformOrigin: '30% 50%'}}>
				{new Array(cols * filas).fill(0).map((_, i) => {
					const base = 26 + Math.round(random(`bal${i}`) * 16);
					const fase = random(`balf${i}`) * Math.PI * 2;
					const enciende = random(`bale${i}`) > 0.93 ? Math.max(0, Math.sin(f / 55 + fase)) * 22 : 0;
					const c = base + enciende;
					return (
						<div
							key={i}
							style={{
								position: 'absolute',
								left: (i % cols) * lado + 3,
								top: Math.floor(i / cols) * lado + 3,
								width: lado - 6,
								height: lado - 6,
								borderRadius: 6,
								background: `rgb(${c},${c},${c + 3})`,
								boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.05), inset 0 -2px 4px rgba(0,0,0,0.35)',
							}}
						/>
					);
				})}
			</div>
			{vineta(0.85)}
		</AbsoluteFill>
	);
};

const Puntos: React.FC = () => {
	const f = useCurrentFrame();
	const capa = (tam: number, paso: number, op: number, vel: number) => (
		<AbsoluteFill
			style={{
				backgroundImage: `radial-gradient(circle, rgba(220,222,228,${op}) ${tam}px, transparent ${tam + 0.6}px)`,
				backgroundSize: `${paso}px ${paso}px`,
				backgroundPosition: `${f * vel}px ${f * vel * 0.35}px`,
			}}
		/>
	);
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse 70% 70% at 50% 45%, #232427 0%, #101113 100%)'}}>
			{capa(1.4, 30, 0.3, 0.12)}
			{capa(2.8, 74, 0.2, 0.35)}
			{vineta(0.8)}
		</AbsoluteFill>
	);
};

const Niebla: React.FC = () => {
	const f = useCurrentFrame();
	const banco = (i: number) => {
		const v = 0.35 + random(`nv${i}`) * 0.4;
		const x = ((random(`nx${i}`) * 2600 + f * v) % 2600) - 500;
		const y = 140 + random(`ny${i}`) * 760;
		const w = 700 + random(`nw${i}`) * 700;
		return (
			<div
				key={i}
				style={{
					position: 'absolute',
					left: x - w / 2,
					top: y - w * 0.18,
					width: w,
					height: w * 0.36,
					borderRadius: '50%',
					background: 'radial-gradient(ellipse at center, rgba(160,166,176,0.28), rgba(0,0,0,0) 70%)',
					filter: 'blur(30px)',
				}}
			/>
		);
	};
	return (
		<AbsoluteFill style={{background: 'linear-gradient(180deg, #0d0e10, #15161a)', overflow: 'hidden'}}>
			{[0, 1, 2, 3, 4, 5].map(banco)}
			{vineta(0.7)}
		</AbsoluteFill>
	);
};

const Rayas: React.FC = () => {
	const f = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: '#141416'}}>
			<AbsoluteFill
				style={{
					backgroundImage: 'repeating-linear-gradient(135deg, rgba(255,255,255,0.07) 0px, rgba(255,255,255,0.07) 2px, transparent 2px, transparent 22px)',
					backgroundPosition: `${f * 0.4}px 0px`,
				}}
			/>
			<AbsoluteFill style={{background: `radial-gradient(ellipse 50% 60% at ${50 + Math.sin(f / 140) * 6}% 45%, rgba(120,120,126,0.18), rgba(0,0,0,0) 70%)`}} />
			{vineta(0.8)}
		</AbsoluteFill>
	);
};

const Foco: React.FC = () => {
	const f = useCurrentFrame();
	const giro = 24 + Math.sin(f / 120) * 4; // entra en diagonal desde arriba a la izquierda, para que se vea al lado de la tarjeta
	return (
		<AbsoluteFill style={{background: '#050506', overflow: 'hidden'}}>
			<div
				style={{
					position: 'absolute',
					left: 260 - 900,
					top: -160,
					width: 1800,
					height: 1400,
					transformOrigin: '50% 0%',
					transform: `rotate(${giro}deg)`,
					clipPath: 'polygon(40% 0, 60% 0, 100% 100%, 0% 100%)',
					background: 'linear-gradient(180deg, rgba(220,223,232,0.34) 0%, rgba(165,170,180,0.14) 60%, rgba(0,0,0,0) 100%)',
					filter: 'blur(22px)',
				}}
			/>
			{/* charco de luz en el piso */}
			<div style={{position: 'absolute', left: 40 + (giro - 24) * 18, top: 820, width: 1040, height: 220, borderRadius: '50%', background: 'radial-gradient(ellipse at center, rgba(180,184,192,0.14), rgba(0,0,0,0) 70%)'}} />
			{/* polvo */}
			{new Array(70).fill(0).map((_, i) => {
				const x = 40 + random(`px${i}`) * 900 + Math.sin(f / 40 + i) * 8;
				const y = ((random(`py${i}`) * 1100 - f * (0.15 + random(`pv${i}`) * 0.3)) % 1100 + 1100) % 1100;
				const op = 0.25 + random(`po${i}`) * 0.45;
				return <div key={i} style={{position: 'absolute', left: x, top: y, width: 4, height: 4, borderRadius: 2, background: '#dfe2e8', opacity: op, filter: 'blur(0.6px)'}} />;
			})}
			{vineta(0.6)}
		</AbsoluteFill>
	);
};

export const Fondo: React.FC<{tipo?: string}> = ({tipo}) => {
	switch (tipo) {
		case 'grafito':
			return <Grafito />;
		case 'cuadricula':
			return <Cuadricula />;
		case 'baldosas':
			return <Baldosas />;
		case 'puntos':
			return <Puntos />;
		case 'niebla':
			return <Niebla />;
		case 'rayas':
			return <Rayas />;
		case 'foco':
			return <Foco />;
		default:
			return <FondoEstudio />;
	}
};
