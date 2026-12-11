import React, {useId} from 'react';
import {AbsoluteFill, random, useCurrentFrame, useVideoConfig} from 'remotion';

/**
 * ATMÓSFERA (pedido del 10-dic-2026, «Atmósfera global»): lo que hace que todo el video parezca
 * filmado en el mismo cuarto oscuro. Va sobre TODO el episodio (storyboard "atmosfera") y cada plano
 * puede sumar más con sus params (src/comun/Efectos.tsx).
 *
 *  polvo       polvo 3D: motas a distintas distancias que vienen hacia la cámara; las cercanas son
 *              grandes y desenfocadas (bokeh), las lejanas chicas y nítidas, con paralaje (densidad, 1)
 *  niebla      humo/niebla baja que se arrastra por la parte de abajo (fuerza, 1)
 *  vineta      viñeta viva: respira, se corre apenas y late con el parpadeo (fuerza, 0,45)
 *  flicker     parpadeo de luz de proyector, con alguna caída suelta (amplitud, 0,025)
 *  aberracion  aberración cromática de lente: 0 en el centro y crece hacia las esquinas (px, 4)
 *  archivo     textura de archivo: fibra de papel, rayones verticales y motas que saltan (fuerza, 1)
 *  trama       trama de puntos de imprenta (halftone) muy suave encima de todo (fuerza, 1)
 *
 * Sin "atmosfera" en el storyboard se usa ATMOSFERA_BASE; "atmosfera": false la apaga.
 */
export type AtmosferaP = {
	polvo?: boolean | number;
	niebla?: boolean | number;
	vineta?: boolean | number;
	flicker?: boolean | number;
	aberracion?: number;
	archivo?: boolean | number;
	trama?: boolean | number;
};

export const ATMOSFERA_BASE: AtmosferaP = {polvo: 1, vineta: 0.45, flicker: 0.025, aberracion: 4};

/** true → valor por defecto; número → ese valor; false/undefined → 0. */
export const num = (v: boolean | number | undefined, def: number) => (v === true ? def : typeof v === 'number' ? v : 0);

// ---------- texturas hechas una sola vez en el navegador (deterministas) ----------
const cache: Record<string, string> = {};
const lienzo = (clave: string, w: number, h: number, dibujar: (g: CanvasRenderingContext2D) => void) => {
	if (cache[clave]) return cache[clave];
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	dibujar(c.getContext('2d')!);
	cache[clave] = c.toDataURL('image/png');
	return cache[clave];
};

/** Mapa de desplazamiento de la lente: R = x y G = y, con fuerza que crece al cuadrado hacia las esquinas. */
const mapaLente = () =>
	lienzo('lente', 256, 144, (g) => {
		const im = g.createImageData(256, 144);
		for (let y = 0; y < 144; y++) {
			for (let x = 0; x < 256; x++) {
				const u = (x / 255) * 2 - 1;
				const v = (y / 143) * 2 - 1;
				const r2 = (u * u + v * v) / 2;
				const i = (y * 256 + x) * 4;
				im.data[i] = 128 + 127 * u * r2;
				im.data[i + 1] = 128 + 127 * v * r2;
				im.data[i + 2] = 128;
				im.data[i + 3] = 255;
			}
		}
		g.putImageData(im, 0, 0);
	});

/** Niebla: manchas blancas suaves que se repiten de costado sin costura. */
const texturaNiebla = () =>
	lienzo('niebla', 1024, 256, (g) => {
		for (let i = 0; i < 80; i++) {
			const x = random(`nb${i}x`) * 1024;
			const y = 256 * (0.3 + random(`nb${i}y`) * 0.65);
			const r = 50 + random(`nb${i}r`) * 130;
			const a = 0.04 + random(`nb${i}a`) * 0.1;
			for (const dx of [-1024, 0, 1024]) {
				const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, r);
				gr.addColorStop(0, `rgba(255,255,255,${a})`);
				gr.addColorStop(1, 'rgba(255,255,255,0)');
				g.fillStyle = gr;
				g.fillRect(x + dx - r, y - r, r * 2, r * 2);
			}
		}
	});

/** Fibra de papel viejo: motas y fibras cortas sobre gris claro (se usa con multiply). */
const texturaPapel = () =>
	lienzo('papel', 512, 512, (g) => {
		g.fillStyle = '#f4efe4';
		g.fillRect(0, 0, 512, 512);
		for (let i = 0; i < 2600; i++) {
			const a = random(`pp${i}a`);
			g.fillStyle = `rgba(${90 + a * 60},${70 + a * 50},${40 + a * 30},${0.05 + random(`pp${i}o`) * 0.12})`;
			g.fillRect(random(`pp${i}x`) * 512, random(`pp${i}y`) * 512, 1 + random(`pp${i}s`) * 1.6, 1 + random(`pp${i}t`) * 1.6);
		}
		g.lineWidth = 0.7;
		for (let i = 0; i < 160; i++) {
			const x = random(`pf${i}x`) * 512;
			const y = random(`pf${i}y`) * 512;
			const an = random(`pf${i}a`) * Math.PI;
			const l = 4 + random(`pf${i}l`) * 14;
			g.strokeStyle = `rgba(110,90,60,${0.08 + random(`pf${i}o`) * 0.12})`;
			g.beginPath();
			g.moveTo(x, y);
			g.quadraticCurveTo(x + Math.cos(an) * l * 0.5 + 2, y + Math.sin(an) * l * 0.5, x + Math.cos(an) * l, y + Math.sin(an) * l);
			g.stroke();
		}
	});

/** Celda de la trama de imprenta: 0 en el centro, 1 en las esquinas. */
const celdaTrama = (lado: number) =>
	lienzo(`celda${lado}`, lado, lado, (g) => {
		const im = g.createImageData(lado, lado);
		const c = (lado - 1) / 2;
		for (let y = 0; y < lado; y++) {
			for (let x = 0; x < lado; x++) {
				const d = Math.min(1, Math.hypot(x - c, y - c) / (c * Math.SQRT2));
				const i = (y * lado + x) * 4;
				im.data[i] = im.data[i + 1] = im.data[i + 2] = d * 255;
				im.data[i + 3] = 255;
			}
		}
		g.putImageData(im, 0, 0);
	});

// ---------- piezas ----------

/** Brillo de la luz en el cuadro f: parpadeo de proyector (mezcla de ruido y seno) con caídas sueltas. */
export const parpadeoLuz = (f: number, amp: number) => {
	if (amp <= 0) return 1;
	const ruido = (random(`fl${Math.floor(f / 2)}`) - 0.5) * 2;
	const caida = random(`fd${Math.floor(f / 3)}`) > 0.975 ? -2.5 : 0;
	return 1 + amp * (0.6 * ruido + 0.4 * Math.sin(f * 0.9) + caida);
};

/** Filtro SVG: aberración cromática de lente, nula en el centro y fuerte en las esquinas. */
export const AberracionBordes: React.FC<{id: string; px: number}> = ({id, px}) => {
	const {width, height} = useVideoConfig();
	return (
		<svg width={0} height={0} style={{position: 'absolute'}}>
			<filter id={id} filterUnits="userSpaceOnUse" x={0} y={0} width={width} height={height} colorInterpolationFilters="sRGB">
				<feImage href={mapaLente()} x={0} y={0} width={width} height={height} preserveAspectRatio="none" result="m" />
				<feDisplacementMap in="SourceGraphic" in2="m" scale={px * 2} xChannelSelector="R" yChannelSelector="G" result="dr" />
				<feDisplacementMap in="SourceGraphic" in2="m" scale={-px * 2} xChannelSelector="R" yChannelSelector="G" result="db" />
				<feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
				<feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
				<feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
				<feComposite in="r" in2="g" operator="arithmetic" k2={1} k3={1} result="rg" />
				<feComposite in="rg" in2="b" operator="arithmetic" k2={1} k3={1} />
			</filter>
		</svg>
	);
};

/** Filtro SVG: trama de imprenta (halftone) de verdad: puntos negros más grandes donde la imagen es
 *  más oscura, mezclados con la imagen original ("fuerza" 0-1). */
export const TramaFiltro: React.FC<{id: string; fuerza: number; lado?: number}> = ({id, fuerza, lado = 9}) => {
	const {width, height} = useVideoConfig();
	const k = Math.max(0, Math.min(1, fuerza));
	return (
		<svg width={0} height={0} style={{position: 'absolute'}}>
			<filter id={id} filterUnits="userSpaceOnUse" x={0} y={0} width={width} height={height} colorInterpolationFilters="sRGB">
				<feColorMatrix in="SourceGraphic" type="matrix" values="-0.2126 -0.7152 -0.0722 0 1  -0.2126 -0.7152 -0.0722 0 1  -0.2126 -0.7152 -0.0722 0 1  0 0 0 0 1" result="inv" />
				<feImage href={celdaTrama(lado)} x={0} y={0} width={lado} height={lado} result="c" />
				<feTile in="c" result="pat" />
				<feComposite in="inv" in2="pat" operator="arithmetic" k2={1} k3={-1} k4={0.5} result="v" />
				<feComponentTransfer in="v" result="ht">
					<feFuncR type="discrete" tableValues="1 0" />
					<feFuncG type="discrete" tableValues="1 0" />
					<feFuncB type="discrete" tableValues="1 0" />
					<feFuncA type="linear" slope={0} intercept={1} />
				</feComponentTransfer>
				<feComposite in="ht" in2="SourceGraphic" operator="arithmetic" k1={k} k3={1 - k} />
			</filter>
		</svg>
	);
};

/** Polvo 3D: cada mota tiene su distancia y viene despacio hacia la cámara. */
export const Polvo3D: React.FC<{f: number; dens?: number; semilla?: string}> = ({f, dens = 1, semilla = 'p3'}) => {
	const n = Math.round(60 * dens);
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			{Array.from({length: n}, (_, i) => {
				const vida = 300 + random(`${semilla}v${i}`) * 260;
				const t = (f / vida + random(`${semilla}f${i}`)) % 1;
				const d = 1.8 - t * 1.5; // de 1,8 (lejos) a 0,3 (pegada al lente)
				const x0 = (random(`${semilla}x${i}`) - 0.5) * 3.2 + Math.sin(f / 95 + i * 1.3) * 0.05;
				const y0 = (random(`${semilla}y${i}`) - 0.5) * 1.9 + Math.cos(f / 120 + i) * 0.04 - t * 0.06;
				const X = 960 + (x0 / d) * 560 + (Math.sin(f / 170) * 26) / d;
				const Y = 540 + (y0 / d) * 560;
				const tam = (1.4 + random(`${semilla}s${i}`) * 2) / d;
				if (X < -tam * 3 || X > 1920 + tam * 3 || Y < -tam * 3 || Y > 1080 + tam * 3) return null;
				const blur = d < 0.65 ? (0.65 - d) * 26 : d > 1.45 ? 0.5 : 0;
				const op = (0.16 + 0.28 * random(`${semilla}o${i}`)) * Math.min(1, t * 6) * Math.min(1, (1 - t) * 5) * (d < 0.5 ? 0.55 : 1) * (0.75 + 0.25 * Math.sin(f * 0.07 + i));
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: X - tam / 2,
							top: Y - tam / 2,
							width: tam,
							height: tam,
							borderRadius: '50%',
							background: d < 0.65 ? 'radial-gradient(circle, rgba(255,246,230,0.9) 0%, rgba(255,246,230,0.35) 60%, rgba(255,246,230,0) 72%)' : '#fff6e8',
							opacity: op,
							filter: blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined,
						}}
					/>
				);
			})}
		</AbsoluteFill>
	);
};

/** Niebla baja: dos capas de humo que se arrastran por abajo en sentidos opuestos. */
export const NieblaBaja: React.FC<{f: number; fuerza?: number}> = ({f, fuerza = 1}) => {
	const src = texturaNiebla();
	const capa = (w: number, vel: number, op: number, alto: number, espejo: boolean) => (
		<AbsoluteFill
			style={{
				backgroundImage: `url(${src})`,
				backgroundRepeat: 'repeat-x',
				backgroundSize: `${w}px ${alto}px`,
				backgroundPosition: `${(f * vel) % w}px ${1080 - alto + 40}px`,
				opacity: op * fuerza,
				transform: espejo ? 'scaleX(-1)' : undefined,
			}}
		/>
	);
	return (
		<AbsoluteFill style={{pointerEvents: 'none', maskImage: 'linear-gradient(0deg, #000 0%, #000 22%, rgba(0,0,0,0) 70%)', WebkitMaskImage: 'linear-gradient(0deg, #000 0%, #000 22%, rgba(0,0,0,0) 70%)'}}>
			{capa(2300, -0.9, 0.55, 560, false)}
			{capa(3000, -0.45, 0.4, 720, true)}
		</AbsoluteFill>
	);
};

/** Viñeta viva: respira despacio, el centro se corre un poco y oscurece más cuando baja la luz. */
export const VinetaViva: React.FC<{f: number; fuerza?: number; luz?: number}> = ({f, fuerza = 0.45, luz = 1}) => {
	const cx = 50 + Math.sin(f / 210) * 3;
	const cy = 47 + Math.cos(f / 170) * 2;
	const ini = 44 + Math.sin(f / 95) * 4;
	const a = Math.min(0.95, fuerza * (1 + (1 - luz) * 4));
	return <AbsoluteFill style={{pointerEvents: 'none', background: `radial-gradient(ellipse at ${cx}% ${cy}%, rgba(0,0,0,0) ${ini}%, rgba(0,0,0,${a}) 100%)`}} />;
};

/** Textura de archivo: fibra de papel, rayones verticales que saltan, motas y pelos de la película y,
 *  si "manchas", dos aros de café (fijos en el plano, según la semilla). */
export const TexturaArchivo: React.FC<{f: number; fuerza?: number; semilla?: string; manchas?: boolean}> = ({f, fuerza = 1, semilla = 'ar', manchas = false}) => {
	const id = useId().replace(/[^a-zA-Z0-9]/g, '');
	const q = Math.floor(f / 2);
	const rayas = [0, 1, 2].filter((j) => random(`${semilla}ra${q}${j}`) > 0.6);
	const motas = [0, 1, 2, 3].filter((j) => random(`${semilla}mo${f}${j}`) > 0.55);
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			<AbsoluteFill style={{backgroundImage: `url(${texturaPapel()})`, backgroundSize: '512px 512px', mixBlendMode: 'multiply', opacity: 0.35 * fuerza}} />
			<svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: Math.min(1, fuerza)}}>
				<defs>
					<filter id={`${id}m`}>
						<feTurbulence type="fractalNoise" baseFrequency={0.04} numOctaves={2} seed={7} />
						<feDisplacementMap in="SourceGraphic" scale={18} xChannelSelector="R" yChannelSelector="G" />
					</filter>
				</defs>
				{rayas.map((j) => {
					const x = random(`${semilla}rx${q}${j}`) * 1920;
					const clara = random(`${semilla}rc${q}${j}`) > 0.5;
					return <line key={`r${j}`} x1={x} y1={0} x2={x + (random(`${semilla}rd${q}${j}`) - 0.5) * 14} y2={1080} stroke={clara ? 'rgba(235,230,220,0.28)' : 'rgba(20,15,10,0.35)'} strokeWidth={0.8 + random(`${semilla}rw${q}${j}`) * 1.4} />;
				})}
				{motas.map((j) => {
					const x = random(`${semilla}mx${f}${j}`) * 1920;
					const y = random(`${semilla}my${f}${j}`) * 1080;
					const pelo = random(`${semilla}mp${f}${j}`) > 0.75;
					return pelo ? (
						<path key={`m${j}`} d={`M${x} ${y} q ${18 + random(`${semilla}m1${f}${j}`) * 30} ${-20} ${40} ${10 + random(`${semilla}m2${f}${j}`) * 30}`} fill="none" stroke="rgba(10,8,6,0.5)" strokeWidth={1.2} />
					) : (
						<circle key={`m${j}`} cx={x} cy={y} r={1.2 + random(`${semilla}mr${f}${j}`) * 3} fill="rgba(10,8,6,0.55)" />
					);
				})}
				{manchas &&
					[0, 1].map((j) => {
						const x = j === 0 ? 180 + random(`${semilla}cx0`) * 360 : 1380 + random(`${semilla}cx1`) * 360;
						const y = j === 0 ? 760 + random(`${semilla}cy0`) * 200 : 120 + random(`${semilla}cy1`) * 200;
						const r = 110 + random(`${semilla}cr${j}`) * 60;
						return (
							<g key={`c${j}`} filter={`url(#${id}m)`} style={{mixBlendMode: 'multiply'}}>
								<circle cx={x} cy={y} r={r} fill="rgba(150,100,45,0.07)" stroke="rgba(120,75,30,0.34)" strokeWidth={5 + random(`${semilla}cw${j}`) * 8} />
								<circle cx={x + r * 0.15} cy={y - r * 0.1} r={r * 0.96} fill="none" stroke="rgba(120,75,30,0.15)" strokeWidth={3} />
							</g>
						);
					})}
			</svg>
		</AbsoluteFill>
	);
};

/** Trama de imprenta suave para todo el episodio (sin filtro: puntos encima, multiply). */
export const TramaSuave: React.FC<{fuerza?: number}> = ({fuerza = 1}) => (
	<AbsoluteFill style={{pointerEvents: 'none', backgroundImage: 'radial-gradient(circle, rgba(0,0,0,0.55) 1.1px, rgba(0,0,0,0) 1.9px)', backgroundSize: '6px 6px', mixBlendMode: 'multiply', opacity: 0.22 * fuerza}} />
);

/** Envuelve el episodio: parpadeo y aberración van en el filtro; el resto son capas encima. */
export const Atmosfera: React.FC<{a: AtmosferaP | false | undefined; filtroBase: string; children: React.ReactNode}> = ({a, filtroBase, children}) => {
	const f = useCurrentFrame();
	const id = useId().replace(/[^a-zA-Z0-9]/g, '');
	const at = a === false ? {} : a ?? ATMOSFERA_BASE;
	const luz = parpadeoLuz(f, num(at.flicker, 0.025));
	const ab = at.aberracion ?? 0;
	const filtro = [filtroBase, luz !== 1 ? `brightness(${luz.toFixed(4)})` : '', ab > 0 ? `url(#${id})` : ''].filter(Boolean).join(' ');
	return (
		<>
			{ab > 0 && <AberracionBordes id={id} px={ab} />}
			<AbsoluteFill style={{filter: filtro || undefined}}>{children}</AbsoluteFill>
			{num(at.niebla, 1) > 0 && <NieblaBaja f={f} fuerza={num(at.niebla, 1)} />}
			{num(at.polvo, 1) > 0 && <Polvo3D f={f} dens={num(at.polvo, 1)} />}
			{num(at.archivo, 1) > 0 && <TexturaArchivo f={f} fuerza={num(at.archivo, 1)} />}
			{num(at.trama, 1) > 0 && <TramaSuave fuerza={num(at.trama, 1)} />}
			{num(at.vineta, 0.45) > 0 && <VinetaViva f={f} fuerza={num(at.vineta, 0.45)} luz={luz} />}
		</>
	);
};
