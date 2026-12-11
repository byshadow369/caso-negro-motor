import React from 'react';
import {AbsoluteFill, Easing, Loop, OffthreadVideo, staticFile, useCurrentFrame} from 'remotion';
import {Losa, medida, useFlota} from '../comun/Losa';
import {Foto, iv, rec} from '../comun/util';
import type {BloqueProps} from '../tipos';

/**
 * MEDIO: una foto o un VIDEO real dentro de una tarjeta (Losa) que flota en el estudio gris.
 * La tarjeta siempre se mueve un poco y la imagen tiene un Ken Burns lento. Formatos 16:9, 4:3,
 * 3:2 (o 1:1, 3:4, 9:16 para fotos verticales). Para dejar sitio a una frase al costado usar
 * lado: "izquierda" | "derecha" (la tarjeta se corre a ESE lado) y una clave con pos del lado contrario.
 * params: {img? | video?, formato?, lado?, ancho?, giro?, kb?: [zoomIni, zoomFin]}
 * encuadre: "arriba" | "abajo" | "izquierda" | "derecha" | "50% 20%": qué parte se ve si la foto
 * no entra entera (retratos en tarjeta 16:9 → "arriba", así no se corta la cabeza).
 * El video se baja de Commons en la nube (recurso con "video": "Archivo.webm", "desde", "dura").
 * tarjeta: false → SIN tarjeta, a pantalla completa (videos de ambiente, fotos grandes, momentos de
 * tensión): Ken Burns más marcado, viñeta y degradado abajo para que se lea el texto.
 * params.reencuadre: true | 0-1 → a mitad del plano la MISMA foto salta a otro encuadre (zoom + desplazamiento)
 *   sin transición, como los reencuadres de la referencia. El número elige el momento (0,52 por defecto).
 */
const PantallaCompleta: React.FC<{p: BloqueProps['p']; children: React.ReactNode}> = ({p, children}) => {
	const f = useCurrentFrame();
	const largo = p.duracion + p.trans;
	const [z0, z1] = (p.params.kb as number[]) ?? [1.035, 1.12];
	const t = iv(f, [0, largo], [0, 1], Easing.inOut(Easing.sin));
	const dir = p.id.length % 2 === 0 ? 1 : -1;
	const re = p.params.reencuadre as boolean | number | undefined;
	const corte = re ? Math.round(largo * (typeof re === 'number' ? re : 0.52)) : -1;
	const salto = re && f >= corte ? (p.id.length % 2 ? 1.16 : 1.23) : 1;
	const saltoX = re && f >= corte ? (p.id.length % 2 ? -22 : 26) : 0;
	return (
		<AbsoluteFill style={{backgroundColor: '#000', overflow: 'hidden'}}>
			<AbsoluteFill style={{transform: `scale(${(z0 + (z1 - z0) * t) * salto}) translate(${dir * (t - 0.5) * 40 + saltoX}px, ${(0.5 - t) * 18}px)`}}>{children}</AbsoluteFill>
			<AbsoluteFill style={{background: 'radial-gradient(ellipse 75% 70% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)'}} />
			<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0) 62%, rgba(0,0,0,0.5) 100%)'}} />
		</AbsoluteFill>
	);
};

export const Medio: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const fl = useFlota(p.id.length * 1.3);
	const clave: string = p.params.video ?? p.params.img;
	const r = rec(ep, clave);
	const {w, h} = medida(p.params.formato, p.params.ancho ?? (p.params.lado ? 1080 : 1280), 760);
	const lado = p.params.lado as 'izquierda' | 'derecha' | undefined;
	const x = lado === 'izquierda' ? -300 : lado === 'derecha' ? 300 : 0;
	const ry = p.params.giro ?? (lado === 'izquierda' ? 16 : lado === 'derecha' ? -16 : 8);
	const largo = p.duracion + p.trans;
	const [z0, z1] = (p.params.kb as number[]) ?? [1.015, 1.075];
	const re = p.params.reencuadre as boolean | number | undefined;
	const corte = re ? Math.round(largo * (typeof re === 'number' ? re : 0.52)) : -1;
	const salto = re && f >= corte ? (p.id.length % 2 ? 1.16 : 1.23) : 1;
	const saltoX = re && f >= corte ? (p.id.length % 2 ? -18 : 22) : 0;
	const kb = iv(f, [0, largo], [z0, z1]) * salto;
	// encuadre: qué parte de la foto se ve cuando no entra entera ("arriba" para retratos: no corta la cabeza)
	const ENC: Record<string, string> = {arriba: '50% 12%', abajo: '50% 88%', izquierda: '15% 50%', derecha: '85% 50%'};
	const enc: string = ENC[p.params.encuadre] ?? p.params.encuadre ?? '50% 50%';
	const vidF = r?.video && r.dur ? Math.max(1, Math.round(r.dur * 30)) : 0;
	const contenido = r?.video ? (
		<Loop durationInFrames={vidF}>
			<OffthreadVideo src={staticFile(r.video)} muted style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: enc}} />
		</Loop>
	) : (
		<Foto r={r} nombre={clave} style={{objectPosition: enc}} />
	);
	if (p.params.tarjeta === false) return <PantallaCompleta p={p}>{contenido}</PantallaCompleta>;
	return (
		<AbsoluteFill style={{perspective: 1700, perspectiveOrigin: '50% 45%'}}>
			<AbsoluteFill style={{transformStyle: 'preserve-3d', transform: `translate(${fl.x}px, ${fl.y}px) rotateX(${fl.rx}deg) rotateY(${fl.ry}deg)`}}>
				<Losa w={w} h={h} x={x} y={-20} rx={4} ry={ry} rz={lado === 'izquierda' ? 1.5 : -1.5}>
					<AbsoluteFill style={{transform: `translate(${saltoX}px, 0) scale(${kb})`, transformOrigin: enc}}>{contenido}</AbsoluteFill>
				</Losa>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};
