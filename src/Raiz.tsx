import React from 'react';
import {Composition} from 'remotion';
import datos from './datos/episodio.json';
import {Episodio} from './Episodio';
import type {Episodio as Ep} from './tipos';

const ep = datos as unknown as Ep;

export const Raiz: React.FC = () => (
	<Composition
		id="Episodio"
		component={Episodio}
		durationInFrames={ep.total}
		fps={ep.fps}
		width={ep.ancho}
		height={ep.alto}
		defaultProps={{ep}}
	/>
);
