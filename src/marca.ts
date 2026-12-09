import {loadFont as cargarBebas} from '@remotion/google-fonts/BebasNeue';
import {loadFont as cargarInter} from '@remotion/google-fonts/Inter';
import {loadFont as cargarElite} from '@remotion/google-fonts/SpecialElite';
import {loadFont as cargarMono} from '@remotion/google-fonts/IBMPlexMono';
import {loadFont as cargarAnton} from '@remotion/google-fonts/Anton';

// Colores de los videos (el canal se llama Cuarto Oscuro; la marca del canal está en src/canal/)
export const C = {
	negro: '#0E0F11',
	carbon: '#17191C',
	ambar: '#FFB000',
	ambarOscuro: '#B87800',
	hueso: '#EDE6D6',
	cian: '#3FC1C9',
	tinta: '#2B2118',
};

export const F = {
	titulo: cargarBebas('normal', {weights: ['400'], subsets: ['latin', 'latin-ext']}).fontFamily,
	texto: cargarInter('normal', {weights: ['400', '600', '800'], subsets: ['latin', 'latin-ext']}).fontFamily,
	maquina: cargarElite('normal', {weights: ['400'], subsets: ['latin']}).fontFamily,
	mono: cargarMono('normal', {weights: ['400', '600'], subsets: ['latin']}).fontFamily,
	impacto: cargarAnton('normal', {weights: ['400'], subsets: ['latin', 'latin-ext']}).fontFamily,
};

export const brillo = (color: string, r = 40) => `0 0 ${r}px ${color}, 0 0 ${r * 2}px ${color}55`;
