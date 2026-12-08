import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F} from '../marca';
import {Sello} from './Sello';

// Banner 2560×1440. Zona que se ve en todos lados (móvil): 1546×423 en el centro (x 507–2053, y 508–931).
// En la computadora se ve la franja completa de 2560×423; en la TV, todo.
const SEGURA = {x: 507, y: 508, w: 1546, h: 423};

const Foto: React.FC<{x: number; y: number; w: number; h: number; giro: number; tapa?: boolean; pie?: string}> = ({x, y, w, h, giro, tapa, pie}) => (
	<div style={{position: 'absolute', left: x, top: y, width: w, height: h, transform: `rotate(${giro}deg)`, background: '#ece6d8', padding: `${w * 0.06}px ${w * 0.06}px ${w * 0.2}px`, boxShadow: '0 30px 60px rgba(0,0,0,0.75)'}}>
		<div style={{position: 'relative', width: '100%', height: '100%', background: 'radial-gradient(ellipse at 50% 30%, #4a4741 0%, #1d1c1a 75%)', overflow: 'hidden', filter: 'sepia(0.35)'}}>
			{/* Silueta de una persona, sin rostro */}
			<div style={{position: 'absolute', left: '50%', top: '22%', width: '34%', height: '30%', marginLeft: '-17%', borderRadius: '50%', background: '#0b0b0b'}} />
			<div style={{position: 'absolute', left: '50%', bottom: '-12%', width: '78%', height: '48%', marginLeft: '-39%', borderRadius: '45% 45% 0 0', background: '#0b0b0b'}} />
			{tapa && <div style={{position: 'absolute', left: '22%', top: '31%', width: '56%', height: '9%', background: '#050505'}} />}
		</div>
		{pie && <div style={{position: 'absolute', left: 0, right: 0, bottom: w * 0.05, textAlign: 'center', fontFamily: F.maquina, fontSize: w * 0.085, color: '#3b3226'}}>{pie}</div>}
	</div>
);

const Hoja: React.FC<{x: number; y: number; w: number; h: number; giro: number; sello?: string; titulo?: string}> = ({x, y, w, h, giro, sello, titulo}) => (
	<div style={{position: 'absolute', left: x, top: y, width: w, height: h, transform: `rotate(${giro}deg)`, background: 'linear-gradient(170deg,#e9e2cf,#d6cdb6)', boxShadow: '0 30px 60px rgba(0,0,0,0.7)', padding: w * 0.08, overflow: 'hidden'}}>
		{titulo && <div style={{fontFamily: F.maquina, fontSize: w * 0.065, color: C.tinta, letterSpacing: 3, marginBottom: w * 0.05}}>{titulo}</div>}
		{Array.from({length: 14}).map((_, i) => (
			<div key={i} style={{height: w * 0.022, width: `${[88, 72, 95, 60, 84, 91, 40, 77, 93, 68, 85, 52, 90, 74][i]}%`, background: i % 5 === 3 ? '#121212' : '#a69d88', marginBottom: w * 0.035}} />
		))}
		{sello && (
			<div style={{position: 'absolute', right: w * 0.08, bottom: h * 0.12, fontFamily: F.titulo, fontSize: w * 0.15, color: '#a3301f', border: `${w * 0.012}px solid #a3301f`, padding: `0 ${w * 0.04}px`, transform: 'rotate(-14deg)', opacity: 0.75, mixBlendMode: 'multiply'}}>
				{sello}
			</div>
		)}
	</div>
);

const Carpeta: React.FC<{x: number; y: number; w: number; h: number; giro: number; exp: string}> = ({x, y, w, h, giro, exp}) => (
	<div style={{position: 'absolute', left: x, top: y, width: w, height: h, transform: `rotate(${giro}deg)`}}>
		<div style={{position: 'absolute', left: w * 0.06, top: -h * 0.09, width: w * 0.36, height: h * 0.12, background: C.ambar, borderRadius: '10px 10px 0 0', fontFamily: F.titulo, fontSize: h * 0.08, color: C.negro, textAlign: 'center', paddingTop: h * 0.012}}>{exp}</div>
		<div style={{position: 'absolute', inset: 0, borderRadius: 12, background: 'linear-gradient(135deg,#232428 0%,#0d0e10 60%,#18191c 100%)', border: '2px solid #2e3035', boxShadow: '0 40px 80px rgba(0,0,0,0.8)'}} />
		<svg style={{position: 'absolute', inset: 0}} width={w} height={h}>
			<Sello cx={w / 2} cy={h / 2} r={Math.min(w, h) * 0.24} brillo={false} />
		</svg>
	</div>
);

const Chinche: React.FC<{x: number; y: number}> = ({x, y}) => (
	<div style={{position: 'absolute', left: x - 14, top: y - 14, width: 28, height: 28, borderRadius: '50%', background: 'radial-gradient(circle at 35% 35%, #ffd36b, #b87800 70%)', boxShadow: '0 6px 10px rgba(0,0,0,0.6)'}} />
);

export const Banner: React.FC<{lema?: string}> = ({lema = 'Casos reales que no terminan de encajar · Nuevo caso cada semana'}) => {
	// Hilo ámbar entre pruebas (pasa por detrás de la franja del título)
	const hilo: [number, number][] = [
		[330, 610],
		[760, 250],
		[1290, 190],
		[1800, 280],
		[2250, 600],
		[2330, 1120],
		[1700, 1230],
		[700, 1180],
		[330, 610],
	];
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, #2a2219 0%, #15120e 45%, #0a0a0b 100%)', overflow: 'hidden'}}>
			{/* Vetas de la mesa */}
			<AbsoluteFill style={{opacity: 0.22, background: 'repeating-linear-gradient(178deg, rgba(0,0,0,0.0) 0px, rgba(0,0,0,0.5) 3px, rgba(255,255,255,0.03) 7px, rgba(0,0,0,0) 13px)'}} />

			{/* Afuera de la zona segura: solo se ve en computadora o TV */}
			<Carpeta x={60} y={120} w={640} h={460} giro={-9} exp="EXP. 001" />
			<Hoja x={880} y={-120} w={520} h={560} giro={4} titulo="INFORME N.º 7731" />
			<Foto x={1520} y={40} w={330} h={380} giro={-6} tapa pie="DESAPARECIDO" />
			<Carpeta x={1960} y={60} w={560} h={420} giro={8} exp="EXP. 014" />
			<Foto x={120} y={640} w={330} h={380} giro={-11} tapa pie="1987" />
			<Hoja x={2120} y={560} w={420} h={520} giro={9} sello="CLASIFICADO" titulo="ALTO SECRETO" />
			<Hoja x={140} y={1050} w={600} h={480} giro={-4} sello="SIN RESOLVER" titulo="DECLARACIÓN" />
			<Foto x={900} y={1030} w={320} h={370} giro={7} pie="?" />
			<Carpeta x={1430} y={1020} w={620} h={440} giro={-5} exp="EXP. 022" />

			<svg style={{position: 'absolute', inset: 0}} width={2560} height={1440}>
				<polyline points={hilo.map(([a, b]) => `${a},${b}`).join(' ')} fill="none" stroke="#d08a00" strokeWidth={5} opacity={0.85} />
			</svg>
			{hilo.slice(0, -1).map(([a, b], i) => (
				<Chinche key={i} x={a} y={b} />
			))}

			{/* Viñeta */}
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 30%, rgba(0,0,0,0.55) 75%, rgba(0,0,0,0.85) 100%)'}} />
			{/* Sombra detrás del título para que se lea sobre las pruebas */}
			<div style={{position: 'absolute', left: SEGURA.x - 260, top: SEGURA.y - 40, width: SEGURA.w + 520, height: SEGURA.h + 80, background: 'radial-gradient(ellipse at 50% 50%, rgba(8,8,9,0.92) 35%, rgba(8,8,9,0) 72%)'}} />

			{/* Zona segura: título */}
			<div style={{position: 'absolute', left: SEGURA.x, top: SEGURA.y, width: SEGURA.w, height: SEGURA.h, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
				<div style={{fontFamily: F.maquina, fontSize: 38, letterSpacing: 10, color: C.ambar, opacity: 0.9, marginBottom: 14}}>ARCHIVO DE CASOS SIN CERRAR</div>
				<div
					style={{
						position: 'relative',
						background: C.ambar,
						padding: '6px 90px 0',
						transform: 'rotate(-1.5deg)',
						boxShadow: '0 20px 50px rgba(0,0,0,0.7), 0 0 80px rgba(255,176,0,0.25)',
						clipPath: 'polygon(0 6%, 2% 0, 98% 3%, 100% 0, 99% 50%, 100% 97%, 97% 100%, 3% 96%, 0 100%, 1% 50%)',
					}}
				>
					<div style={{fontFamily: F.titulo, fontSize: 230, lineHeight: 1, letterSpacing: 22, color: C.negro}}>CASO NEGRO</div>
				</div>
				<div style={{fontFamily: F.texto, fontWeight: 600, fontSize: 34, letterSpacing: 2, color: C.hueso, marginTop: 30, opacity: 0.92}}>{lema}</div>
			</div>
		</AbsoluteFill>
	);
};
