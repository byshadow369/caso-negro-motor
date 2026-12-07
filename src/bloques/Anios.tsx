import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/google-fonts/BodoniModa';
import {CL} from '../comun/util';
import type {BloqueProps} from '../tipos';

const BODONI = loadFont('normal', {weights: ['400', '500'], subsets: ['latin']}).fontFamily;
const frena = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * AÑOS: cifras grandes en serif blanca (Bodoni) que se reemplazan una a otra cuando la voz las dice,
 * cada vez más grandes y cerca, como la apertura de la referencia («1999… 2000… 2004»).
 * params: {anios: [{t: "1999", en?: "noventa"}], tam?: 190}
 */
export const Anios: React.FC<BloqueProps> = ({p}) => {
	const f = useCurrentFrame();
	const anios: {t: string; enFrame?: number}[] = p.params.anios ?? [];
	const base: number = p.params.tam ?? 170;
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', perspective: 1200}}>
			{anios.map((a, k) => {
				const ini = a.enFrame ?? k * 25;
				const fin = anios[k + 1]?.enFrame ?? p.duracion + p.trans + 30;
				if (f < ini - 2 || f > fin + 14) return null;
				const entra = interpolate(f, [ini, ini + 16], [0, 1], {...CL, easing: frena});
				const sale = interpolate(f, [fin, fin + 12], [0, 1], {...CL, easing: Easing.in(Easing.quad)});
				const tam = base * (1 + k * 0.35);
				const crece = 1 + (f - ini) * 0.0016;
				return (
					<div
						key={k}
						style={{
							position: 'absolute',
							fontFamily: BODONI,
							fontWeight: 400,
							fontSize: tam,
							letterSpacing: 2,
							color: '#f4f4f6',
							textShadow: '0 0 24px rgba(255,255,255,0.28), 0 10px 30px rgba(0,0,0,0.5)',
							opacity: entra * (1 - sale),
							filter: `blur(${(1 - entra) * 12 + sale * 10}px)`,
							transform: `translateZ(${(1 - entra) * -300 + sale * 400}px) scale(${crece}) rotateX(${(1 - entra) * 25}deg)`,
						}}
					>
						{a.t}
					</div>
				);
			})}
		</AbsoluteFill>
	);
};
