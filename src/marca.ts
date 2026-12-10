import {loadFont as cargarBebas} from '@remotion/google-fonts/BebasNeue';
import {loadFont as cargarInter} from '@remotion/google-fonts/Inter';
import {loadFont as cargarElite} from '@remotion/google-fonts/SpecialElite';
import {loadFont as cargarMono} from '@remotion/google-fonts/IBMPlexMono';
import {loadFont as cargarAnton} from '@remotion/google-fonts/Anton';
import {loadFont as cargarCaveat} from '@remotion/google-fonts/Caveat';
import {loadFont as cargarPlayfair} from '@remotion/google-fonts/PlayfairDisplay';
import {loadFont as cargarVT} from '@remotion/google-fonts/VT323';
import {loadFont as cargarPinyon} from '@remotion/google-fonts/PinyonScript';
import {loadFont as cargarPoppins} from '@remotion/google-fonts/Poppins';
import {loadFont as cargarRunas} from '@remotion/google-fonts/NotoSansRunic';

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
	/** letra a mano (pegatinas y notas) */
	mano: cargarCaveat('normal', {weights: ['500', '700'], subsets: ['latin', 'latin-ext']}).fontFamily,
	/** serif cursiva fina (citas de cartas y la parte en cursiva de las fechas) */
	cita: cargarPlayfair('italic', {weights: ['400', '700'], subsets: ['latin', 'latin-ext']}).fontFamily,
	/** pixelada de terminal o VHS */
	pixel: cargarVT('normal', {weights: ['400'], subsets: ['latin', 'latin-ext']}).fontFamily,
	/** caligrafía elegante («Es viernes.», Marcus Hutchins) */
	caligrafia: cargarPinyon('normal', {weights: ['400'], subsets: ['latin', 'latin-ext']}).fontFamily,
	/** la sans redonda de los textos de la referencia (Kryptos, Jonathan James, Satoshi) */
	redonda: cargarPoppins('normal', {weights: ['500', '700', '800'], subsets: ['latin', 'latin-ext']}).fontFamily,
	/** serif derecha (la fecha en tiras de resaltador de Marcus Hutchins) */
	serif: cargarPlayfair('normal', {weights: ['400', '700'], subsets: ['latin', 'latin-ext']}).fontFamily,
	/** runas (el Liber Primus de Cicada 3301) */
	runas: cargarRunas('normal', {weights: ['400'], subsets: ['runic']}).fontFamily,
};

export const brillo = (color: string, r = 40) => `0 0 ${r}px ${color}, 0 0 ${r * 2}px ${color}55`;
