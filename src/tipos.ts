export type Clave = {
	texto: string;
	frame: number;
	hasta: number;
	estilo: 'frase' | 'titulo' | 'rojo' | string;
	/** palabra por palabra, con el cuadro (relativo al plano) en que la voz la dice */
	palabras?: {t: string; f: number; rojo?: boolean}[];
	pos?: 'abajo' | 'centro' | 'arriba' | 'izquierda' | 'derecha';
	tam?: number;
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
	subs?: Subtitulo[];
	audio: {
		voces: {src: string; desde: number}[];
		musica: string | null;
		musicaDesde?: number;
		sfx: {src: string; desde: number; vol: number; hasta?: number}[];
		ducking: number[][];
	};
};

export type BloqueProps = {p: PlanoData; ep: Episodio};
