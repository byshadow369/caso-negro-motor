import React from 'react';
import {Composition, Still} from 'remotion';
import datos from './datos/episodio.json';
import {Episodio} from './Episodio';
import {Banner} from './canal/Banner';
import {Logo} from './canal/Logo';
import {MarcaAgua} from './canal/MarcaAgua';
import type {Episodio as Ep} from './tipos';

const ep = datos as unknown as Ep;

export const Raiz: React.FC = () => (
	<>
		<Composition
			id="Episodio"
			component={Episodio}
			durationInFrames={ep.total}
			fps={ep.fps}
			width={ep.ancho}
			height={ep.alto}
			defaultProps={{ep}}
		/>
		{/* Marca del canal (workflow marca.yml) */}
		<Still id="Logo" component={Logo} width={800} height={800} />
		<Still id="Banner" component={Banner} width={2560} height={1440} defaultProps={{lema: 'Aquí se revelan los casos que nadie cerró  ·  Nuevo caso cada semana'}} />
		<Still id="MarcaAgua" component={MarcaAgua} width={300} height={300} />
	</>
);
