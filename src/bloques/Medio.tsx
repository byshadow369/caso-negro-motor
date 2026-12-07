import React from 'react';
import {AbsoluteFill, Loop, OffthreadVideo, staticFile, useCurrentFrame} from 'remotion';
import {Losa, medida, useFlota} from '../comun/Losa';
import {Foto, iv, rec} from '../comun/util';
import type {BloqueProps} from '../tipos';

/**
 * MEDIO: una foto o un VIDEO real dentro de una tarjeta (Losa) que flota en el estudio gris.
 * La tarjeta siempre se mueve un poco y la imagen tiene un Ken Burns lento. Formatos 16:9, 4:3,
 * 3:2 (o 1:1, 3:4, 9:16 para fotos verticales). Para dejar sitio a una frase al costado usar
 * lado: "izquierda" | "derecha" (la tarjeta se corre a ESE lado) y una clave con pos del lado contrario.
 * params: {img? | video?, formato?, lado?, ancho?, giro?, kb?: [zoomIni, zoomFin]}
 * El video se baja de Commons en la nube (recurso con "video": "Archivo.webm", "desde", "dura").
 */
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
	const [z0, z1] = (p.params.kb as number[]) ?? [1.03, 1.14];
	const kb = iv(f, [0, largo], [z0, z1]);
	const vidF = r?.video && r.dur ? Math.max(1, Math.round(r.dur * 30)) : 0;
	return (
		<AbsoluteFill style={{perspective: 1700, perspectiveOrigin: '50% 45%'}}>
			<AbsoluteFill style={{transformStyle: 'preserve-3d', transform: `translate(${fl.x}px, ${fl.y}px) rotateX(${fl.rx}deg) rotateY(${fl.ry}deg)`}}>
				<Losa w={w} h={h} x={x} y={-20} rx={4} ry={ry} rz={lado === 'izquierda' ? 1.5 : -1.5}>
					<AbsoluteFill style={{transform: `scale(${kb})`}}>
						{r?.video ? (
							<Loop durationInFrames={vidF}>
								<OffthreadVideo src={staticFile(r.video)} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
							</Loop>
						) : (
							<Foto r={r} nombre={clave} />
						)}
					</AbsoluteFill>
				</Losa>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};
