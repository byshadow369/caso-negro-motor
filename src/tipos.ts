export type Clave = {
	texto: string;
	frame: number;
	hasta: number;
	estilo: 'caja' | 'titulo' | string;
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

export type Recurso = {src: string | null; prof: string | null; w: number; h: number; caras?: number[][]};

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
		sfx: {src: string; desde: number; vol: number}[];
		ducking: number[][];
	};
};

export type BloqueProps = {p: PlanoData; ep: Episodio};
