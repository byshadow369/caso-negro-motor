import React from 'react';

/**
 * ÍCONOS DE LÍNEA dibujados en código (24×24, trazo redondeado), para los motion graphics 2D de la
 * referencia: íconos blancos sobre negro con brillo que se transforman, se multiplican o se ponen rojos.
 * Son propios: no vienen de ninguna librería. Para sumar uno, agrega su dibujo a ICONOS.
 */
const I: Record<string, React.ReactNode> = {
	usuario: (
		<>
			<circle cx={12} cy={8} r={3.6} />
			<path d="M4.5 20.5c0-4.1 3.4-7 7.5-7s7.5 2.9 7.5 7" />
		</>
	),
	usuarios: (
		<>
			<circle cx={9} cy={8.5} r={3.2} />
			<path d="M2.8 20c0-3.6 2.8-6.2 6.2-6.2s6.2 2.6 6.2 6.2" />
			<path d="M15.2 5.6a3 3 0 0 1 0 5.8M17.6 14.2c2.1.7 3.6 2.8 3.6 5.6" />
		</>
	),
	hacker: (
		<>
			<path d="M5 21v-3.5c0-2.6 1.6-4.4 3.6-5.3" />
			<path d="M19 21v-3.5c0-2.6-1.6-4.4-3.6-5.3" />
			<path d="M6.3 12.5C5.4 6.8 8 3 12 3s6.6 3.8 5.7 9.5" />
			<path d="M8.4 12.2c.3-2.6 1.8-4.2 3.6-4.2s3.3 1.6 3.6 4.2c-1 1.2-2.2 1.8-3.6 1.8s-2.6-.6-3.6-1.8Z" />
		</>
	),
	monitor: (
		<>
			<rect x={2.5} y={3.5} width={19} height={13} rx={1.5} />
			<path d="M8.5 20.5h7M12 16.5v4" />
		</>
	),
	laptop: (
		<>
			<rect x={4.5} y={4.5} width={15} height={10.5} rx={1.2} />
			<path d="M2 19h20l-1.6-4H3.6Z" />
		</>
	),
	calavera: (
		<>
			<path d="M12 3c-4.6 0-8 3.2-8 7.4 0 2.6 1.3 4.4 3 5.5V19a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3.1c1.7-1.1 3-2.9 3-5.5C20 6.2 16.6 3 12 3Z" />
			<circle cx={8.8} cy={11} r={1.7} />
			<circle cx={15.2} cy={11} r={1.7} />
			<path d="M10.5 20v-2.5M13.5 20v-2.5M11.2 14.6l.8-1.4.8 1.4" />
		</>
	),
	candado: (
		<>
			<rect x={4.5} y={10.5} width={15} height={10.5} rx={1.8} />
			<path d="M8 10.5V7.4a4 4 0 0 1 8 0v3.1" />
			<path d="M12 14.5v2.8" />
		</>
	),
	abierto: (
		<>
			<rect x={4.5} y={10.5} width={15} height={10.5} rx={1.8} />
			<path d="M8 10.5V7.4a4 4 0 0 1 7.6-1.7" />
			<path d="M12 14.5v2.8" />
		</>
	),
	globo: (
		<>
			<circle cx={12} cy={12} r={9} />
			<path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3Z" />
		</>
	),
	sobre: (
		<>
			<rect x={2.5} y={5} width={19} height={14} rx={1.5} />
			<path d="m3 6 9 7 9-7" />
		</>
	),
	documento: (
		<>
			<path d="M14 2.8H6.5a1.5 1.5 0 0 0-1.5 1.5v15.4a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V7.8Z" />
			<path d="M14 2.8v5h5M8.5 12.5h7M8.5 16h7M8.5 9h3" />
		</>
	),
	carpeta: <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4.6l2 2.4h8.4A1.5 1.5 0 0 1 21 8.9v9.6a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5Z" />,
	telefono: (
		<path d="M6.6 3.5H9l1.4 4.2-2 1.4a12 12 0 0 0 6 6l1.4-2 4.2 1.4v2.4a2 2 0 0 1-2.2 2A16.8 16.8 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2Z" />
	),
	celular: (
		<>
			<rect x={6.5} y={2.5} width={11} height={19} rx={2} />
			<path d="M10.5 18.5h3" />
		</>
	),
	pistola: (
		<>
			<path d="M3 8.5h16.5v3.8H12l-1.4 1.2v1.9H8.4L7.3 20H3.8l1.5-7.7H3Z" />
			<path d="M10.6 13.5c.9 0 1.4-.6 1.4-1.2M19.5 8.5V7" />
		</>
	),
	dinero: (
		<>
			<circle cx={12} cy={12} r={9} />
			<path d="M15 8.6c-.6-1-1.7-1.6-3-1.6-1.8 0-3 1-3 2.4 0 3.2 6 1.8 6 5 0 1.4-1.3 2.5-3.1 2.5-1.4 0-2.5-.6-3.1-1.7M12 5v2M12 17v2" />
		</>
	),
	bitcoin: (
		<>
			<circle cx={12} cy={12} r={9} />
			<path d="M9.5 7.5h3.6a2 2 0 0 1 0 4H9.5Zm0 4h4.2a2.2 2.2 0 0 1 0 4.4H9.5ZM9.5 7.5v8.4M11 6v1.5M11 15.9v1.6M13 6v1.5M13 15.9v1.6" />
		</>
	),
	servidor: (
		<>
			<rect x={3.5} y={3} width={17} height={7.5} rx={1.4} />
			<rect x={3.5} y={13.5} width={17} height={7.5} rx={1.4} />
			<path d="M7 6.8h.01M7 17.3h.01M11 6.8h6M11 17.3h6" />
		</>
	),
	wifi: (
		<>
			<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.4a9.5 9.5 0 0 1 13 0M8.6 15.7a5 5 0 0 1 6.8 0" />
			<circle cx={12} cy={19} r={0.6} />
		</>
	),
	sinwifi: (
		<>
			<path d="M2.5 9a14 14 0 0 1 4.4-2.9M11 4.6a14 14 0 0 1 10.5 4.4M5.5 12.4a9.5 9.5 0 0 1 3.4-2.2M15.5 10.6c1.1.5 2.1 1.1 3 1.8M8.6 15.7a5 5 0 0 1 6.8 0" />
			<circle cx={12} cy={19} r={0.6} />
			<path d="M3 3l18 18" />
		</>
	),
	bicho: (
		<>
			<rect x={7.5} y={7.5} width={9} height={12.5} rx={4.5} />
			<path d="M9.5 7.6a2.5 2.5 0 0 1 5 0M12 11v9M3.5 12.5h4M16.5 12.5h4M4.5 8l3 2M19.5 8l-3 2M4.5 18.5l3-2M19.5 18.5l-3-2" />
		</>
	),
	descarga: <path d="M12 3.5v11.5M7.5 10.5 12 15l4.5-4.5M4 17.5v1.5a1.5 1.5 0 0 0 1.5 1.5h13a1.5 1.5 0 0 0 1.5-1.5v-1.5" />,
	escudo: <path d="M12 2.8 4.5 5.6v6.1c0 4.7 3.2 8.2 7.5 9.6 4.3-1.4 7.5-4.9 7.5-9.6V5.6Z" />,
	alerta: (
		<>
			<path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
			<path d="M12 9.5v4.5M12 17.3h.01" />
		</>
	),
	reloj: (
		<>
			<circle cx={12} cy={12} r={9} />
			<path d="M12 7v5l3.2 2" />
		</>
	),
	ojo: (
		<>
			<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" />
			<circle cx={12} cy={12} r={3} />
		</>
	),
	llave: (
		<>
			<circle cx={7.5} cy={15.5} r={4} />
			<path d="m10.4 12.6 9.1-9.1M16.5 6.5l2.5 2.5M14.5 8.5l2 2" />
		</>
	),
	red: (
		<>
			<circle cx={12} cy={5} r={2.2} />
			<circle cx={5} cy={18} r={2.2} />
			<circle cx={19} cy={18} r={2.2} />
			<circle cx={12} cy={13} r={1.6} />
			<path d="M12 7.2v4.2M10.7 14.2l-4 2.4M13.3 14.2l4 2.4" />
		</>
	),
	corazon: <path d="M12 20s-8-4.6-8-10.4A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.6C20 15.4 12 20 12 20Z" />,
	credencial: (
		<>
			<rect x={2.5} y={5} width={19} height={14} rx={1.5} />
			<circle cx={8.5} cy={11} r={2.2} />
			<path d="M5 16.5c.6-1.6 1.9-2.4 3.5-2.4s2.9.8 3.5 2.4M14.5 9.5h4M14.5 13h4" />
		</>
	),
	camara: (
		<>
			<path d="M3 8a1.5 1.5 0 0 1 1.5-1.5h2.8l1.6-2.2h6.2l1.6 2.2h2.8A1.5 1.5 0 0 1 21 8v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18Z" />
			<circle cx={12} cy={13} r={3.6} />
		</>
	),
	pin: (
		<>
			<path d="M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21Z" />
			<circle cx={12} cy={9.8} r={2.3} />
		</>
	),
	edificio: (
		<>
			<path d="M4 21V4.5A1.5 1.5 0 0 1 5.5 3h8A1.5 1.5 0 0 1 15 4.5V21M15 9h3.5A1.5 1.5 0 0 1 20 10.5V21M2.5 21h19" />
			<path d="M7.5 7h4M7.5 10.5h4M7.5 14h4M10 21v-3.5" />
		</>
	),
	carcel: (
		<>
			<rect x={3.5} y={3.5} width={17} height={17} rx={1.4} />
			<path d="M8 3.5v17M12 3.5v17M16 3.5v17M3.5 10h17" />
		</>
	),
	avion: <path d="M21 15.5v-2l-8-5V4a1.5 1.5 0 0 0-3 0v4.5l-8 5v2l8-2.5V18l-2.5 1.8V21l4-1.2 4 1.2v-1.2L13 18v-5Z" />,
	codigo: <path d="m8.5 7.5-5 4.5 5 4.5M15.5 7.5l5 4.5-5 4.5M13.5 4.5l-3 15" />,
	terminal: (
		<>
			<rect x={2.5} y={4} width={19} height={16} rx={1.5} />
			<path d="m6.5 9 3 3-3 3M12 15.5h5" />
		</>
	),
	balanza: <path d="M12 3.5v17M7 20.5h10M5 7.5h14M5 7.5 2.5 13a2.6 2.6 0 0 0 5 0Zm14 0L16.5 13a2.6 2.6 0 0 0 5 0Z" />,
	martillo: (
		<>
			<path d="m13.5 4.5 6 6-3 3-6-6Z" />
			<path d="M13 11 4.5 19.5" />
		</>
	),
	cruz: <path d="M6 6l12 12M18 6 6 18" />,
	check: <path d="M4.5 12.5 9.5 17.5 19.5 6.5" />,
	pregunta: (
		<>
			<circle cx={12} cy={12} r={9} />
			<path d="M9.4 9.3a2.7 2.7 0 0 1 5.2 1c0 1.8-2.6 2.4-2.6 4M12 17.5h.01" />
		</>
	),
	espadas: <path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 17.5 21 6V3h-3L6.5 14.5M11 19l-6-6M8 16l-4 4M5 21l-2-2" />,
};

export const NOMBRES_ICONOS = Object.keys(I);

/** Un ícono de línea. color = trazo; brillo = halo del mismo color (como en la referencia). */
export const Icono: React.FC<{nombre: string; tam?: number; color?: string; grosor?: number; brillo?: boolean; style?: React.CSSProperties}> = ({
	nombre,
	tam = 120,
	color = '#fff',
	grosor = 1.5,
	brillo = true,
	style,
}) => (
	<svg
		viewBox="0 0 24 24"
		width={tam}
		height={tam}
		fill="none"
		stroke={color}
		strokeWidth={grosor}
		strokeLinecap="round"
		strokeLinejoin="round"
		style={{overflow: 'visible', filter: brillo ? `drop-shadow(0 0 ${tam * 0.05}px ${color}) drop-shadow(0 0 ${tam * 0.14}px ${color}88)` : undefined, ...style}}
	>
		{I[nombre] ?? I.pregunta}
	</svg>
);
