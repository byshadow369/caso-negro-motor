import React from 'react';
import {C, F} from '../marca';

/** Sello circular «CN» de Caso Negro (SVG). Se usa en el logo, el banner y la marca de agua. */
export const Sello: React.FC<{cx: number; cy: number; r: number; giro?: number; fondo?: string; brillo?: boolean}> = ({
	cx,
	cy,
	r,
	giro = -10,
	fondo,
	brillo = true,
}) => {
	const id = `brillo-${Math.round(cx)}-${Math.round(cy)}-${Math.round(r)}`;
	return (
		<g transform={`rotate(${giro} ${cx} ${cy})`}>
			<defs>
				<filter id={id} x="-50%" y="-50%" width="200%" height="200%">
					<feGaussianBlur stdDeviation={r * 0.09} result="b" />
					<feMerge>
						<feMergeNode in="b" />
						<feMergeNode in="SourceGraphic" />
					</feMerge>
				</filter>
			</defs>
			{fondo && <circle cx={cx} cy={cy} r={r * 1.04} fill={fondo} />}
			<g filter={brillo ? `url(#${id})` : undefined}>
				<circle cx={cx} cy={cy} r={r * 0.95} fill="none" stroke={C.ambar} strokeWidth={r * 0.1} />
				<circle cx={cx} cy={cy} r={r * 0.79} fill="none" stroke={C.ambar} strokeWidth={r * 0.026} />
				<text
					x={cx}
					y={cy + r * 0.46}
					textAnchor="middle"
					fontFamily={F.titulo}
					fontSize={r * 1.32}
					fill={C.ambar}
					letterSpacing={r * 0.02}
				>
					CN
				</text>
			</g>
		</g>
	);
};
