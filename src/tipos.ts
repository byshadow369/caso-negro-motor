import type {AtmosferaP} from './comun/Atmosfera';
export type Clave = {
	texto: string;
	frame: number;
	hasta: number;
	estilo: 'frase' | 'titulo' | 'rojo' | string;
	/** palabra por palabra, con el cuadro (relativo al plano) en que la voz la dice */
	palabras?: {t: string; f: number; rojo?: boolean}[];
	pos?: 'abajo' | 'centro' | 'arriba' | 'izquierda' | 'derecha' | 'arribaizq' | 'abajoizq';
	tam?: number;
	/** "rojo" | "blanco" | "amarillo" | "azul" según el estilo */
	color?: string;
	/** texto original que se traduce (estilo traduce) */
	de?: string;
	/** "pixel" para la letra de terminal/VHS */
	fuente?: string;
	giro?: number;
	/** letras por cuadro (estilo teclea) */
	velocidad?: number;
	/** la última palabra entra gris y se aclara (estilo frase) */
	ultimaGris?: boolean;
	/** estilo marcador: resaltador detrás de cada línea ("amarilla" | "azul" | "roja" | "") */
	barras?: string[];
	/** estilo marcador: "derecha" = entra desde la derecha con desenfoque de movimiento */
	entra?: string;
};

export type PlanoData = {
	id: string;
	bloque: string;
	texto: string;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	params: Record<string, any>;
	claves: Clave[];
	inicio: number;
	duracion: number;
	transicion: string;
	trans: number;
};

export type Recurso = {
	src: string | null;
	prof: string | null;
	w: number;
	h: number;
	caras?: number[][];
	/** clip de video (mp4) si el recurso es un video; src queda con su primer cuadro */
	video?: string | null;
	/** duración del clip en segundos */
	dur?: number;
	/** PNG con transparencia (recorte sin fondo) */
	alfa?: boolean;
	/** personaje animado: ruta base de sus sprites (ep/agente/Nombre → .png y .json) */
	agente?: string;
};

export type Subtitulo = {frame: number; hasta: number; palabras: {t: string; f: number}[]};

export type Episodio = {
	id: string;
	caso: string;
	expediente: string;
	fps: number;
	ancho: number;
	alto: number;
	total: number;
	estimado: boolean;
	texturas: boolean;
	planos: PlanoData[];
	recursos: Record<string, Recurso>;
	/** tinte y viñeta comunes a todo el episodio */
	paleta?: {tinte?: string; fuerza?: number; vineta?: number};
	estudio?: string;
	/** gradación común: saturación, contraste y brillo de todo el episodio */
	grado?: {saturacion?: number; contraste?: number; brillo?: number};
	/** atmósfera global (src/comun/Atmosfera.tsx); false = apagada, sin dato = ATMOSFERA_BASE */
	atmosfera?: AtmosferaP | false;
	subs?: Subtitulo[];
	audio: {
		voces: {src: string; desde: number}[];
		musica: string | null;
		musicaDesde?: number;
		/** volumen de la música en las pausas (la calcula datos.py: 11,5 dB bajo la voz) */
		musicaVol?: number;
		sfx: {src: string; desde: number; vol: number; hasta?: number; bucle?: boolean; fundido?: number}[];
		ducking: number[][];
		/** [desde, hasta]: la música se calla antes de un cambio de tramo */
		tramos?: number[][];
	};
};

export type BloqueProps = {p: PlanoData; ep: Episodio};
