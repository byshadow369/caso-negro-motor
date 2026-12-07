/** Dibujos de una pantalla de PC de principios de los 2000, hechos con canvas 2D.
 *  Recreación genérica (sin logos ni marcas): escritorio, navegador, la página de la broma,
 *  cursor, alerta, pantalla azul y editor de código. Todo es determinista por cuadro. */
import {random} from 'remotion';
import {F} from '../marca';

type G = CanvasRenderingContext2D;

const redondeado = (g: G, x: number, y: number, w: number, h: number, r: number) => {
	g.beginPath();
	g.moveTo(x + r, y);
	g.arcTo(x + w, y, x + w, y + h, r);
	g.arcTo(x + w, y + h, x, y + h, r);
	g.arcTo(x, y + h, x, y, r);
	g.arcTo(x, y, x + w, y, r);
	g.closePath();
};

/** Invertido a 2 cambios por segundo (por debajo del límite de 3 destellos/s para fotosensibilidad). */
export const invertido = (t: number) => Math.floor(t * 2) % 2 === 1;

export const dibujarEscritorio = (g: G, W: number, H: number) => {
	const cielo = g.createLinearGradient(0, 0, 0, H);
	cielo.addColorStop(0, '#2d6fd6');
	cielo.addColorStop(0.55, '#8cc3f2');
	cielo.addColorStop(0.56, '#5fae3a');
	cielo.addColorStop(1, '#2f7d1f');
	g.fillStyle = cielo;
	g.fillRect(0, 0, W, H);
	// colinas suaves
	g.fillStyle = '#4f9d2f';
	g.beginPath();
	g.moveTo(0, H * 0.62);
	g.bezierCurveTo(W * 0.3, H * 0.48, W * 0.6, H * 0.7, W, H * 0.56);
	g.lineTo(W, H);
	g.lineTo(0, H);
	g.fill();
	// nubes
	g.fillStyle = 'rgba(255,255,255,0.55)';
	for (let i = 0; i < 5; i++) {
		const x = random(`nube${i}`) * W;
		const y = H * (0.08 + random(`nubey${i}`) * 0.25);
		g.beginPath();
		g.ellipse(x, y, W * 0.08, H * 0.03, 0, 0, Math.PI * 2);
		g.fill();
	}
	// iconos del escritorio
	for (let i = 0; i < 4; i++) {
		const y = H * 0.05 + i * H * 0.12;
		g.fillStyle = ['#f3d36b', '#d8e6f5', '#9fd16e', '#e9e9e9'][i];
		redondeado(g, W * 0.025, y, W * 0.04, W * 0.035, 4);
		g.fill();
		g.fillStyle = 'rgba(255,255,255,0.9)';
		g.fillRect(W * 0.02, y + W * 0.04, W * 0.05, H * 0.012);
	}
	// barra de tareas
	const bh = H * 0.055;
	const barra = g.createLinearGradient(0, H - bh, 0, H);
	barra.addColorStop(0, '#3d86f0');
	barra.addColorStop(1, '#1f53b8');
	g.fillStyle = barra;
	g.fillRect(0, H - bh, W, bh);
	const boton = g.createLinearGradient(0, H - bh, 0, H);
	boton.addColorStop(0, '#5cbf4a');
	boton.addColorStop(1, '#2f8a22');
	g.fillStyle = boton;
	redondeado(g, 0, H - bh, W * 0.1, bh, bh * 0.4);
	g.fill();
	g.fillStyle = '#fff';
	g.font = `italic 800 ${bh * 0.5}px ${F.texto}`;
	g.fillText('inicio', W * 0.018, H - bh * 0.3);
	g.fillStyle = '#1b8be0';
	g.fillRect(W * 0.88, H - bh, W * 0.12, bh);
	g.fillStyle = '#fff';
	g.font = `600 ${bh * 0.42}px ${F.texto}`;
	g.fillText('3:14 a. m.', W * 0.905, H - bh * 0.34);
};

const carita = (g: G, cx: number, cy: number, r: number, tinta: string, fondo: string) => {
	g.fillStyle = fondo;
	g.strokeStyle = tinta;
	g.lineWidth = r * 0.09;
	g.beginPath();
	g.arc(cx, cy, r, 0, Math.PI * 2);
	g.fill();
	g.stroke();
	g.fillStyle = tinta;
	g.beginPath();
	g.ellipse(cx - r * 0.35, cy - r * 0.25, r * 0.1, r * 0.18, 0, 0, Math.PI * 2);
	g.ellipse(cx + r * 0.35, cy - r * 0.25, r * 0.1, r * 0.18, 0, 0, Math.PI * 2);
	g.fill();
	g.beginPath();
	g.arc(cx, cy + r * 0.05, r * 0.55, 0.15 * Math.PI, 0.85 * Math.PI);
	g.stroke();
};

/** La página de la broma: tres caras sonrientes y el texto, con colores que se invierten. */
export const dibujarIdiota = (g: G, x: number, y: number, w: number, h: number, t: number) => {
	const inv = invertido(t);
	const fondo = inv ? '#000' : '#fff';
	const tinta = inv ? '#fff' : '#000';
	g.fillStyle = fondo;
	g.fillRect(x, y, w, h);
	const r = Math.min(w * 0.11, h * 0.16);
	for (let k = 0; k < 3; k++) {
		const salto = Math.abs(Math.sin(t * Math.PI * 2 + k * 0.9)) * r * 0.25;
		carita(g, x + w * (0.25 + k * 0.25), y + h * 0.36 - salto, r, tinta, fondo);
	}
	g.fillStyle = tinta;
	g.font = `800 ${Math.round(h * 0.12)}px ${F.texto}`;
	g.textAlign = 'center';
	g.fillText('you are an idiot!', x + w / 2, y + h * 0.78);
	g.textAlign = 'left';
};

export type OpcVentana = {titulo?: string; url?: string; t: number; contenido?: 'idiota' | 'blanco'; activa?: boolean};

/** Ventana de navegador genérica de la época. Devuelve el rectángulo del botón cerrar. */
export const dibujarVentana = (g: G, x: number, y: number, w: number, h: number, o: OpcVentana) => {
	const tb = Math.max(14, h * 0.075);
	g.fillStyle = 'rgba(0,0,0,0.35)';
	g.fillRect(x + 6, y + 8, w, h);
	g.fillStyle = '#ece9d8';
	g.fillRect(x, y, w, h);
	const barra = g.createLinearGradient(0, y, 0, y + tb);
	barra.addColorStop(0, o.activa === false ? '#7b97d4' : '#2a63de');
	barra.addColorStop(1, o.activa === false ? '#94abdc' : '#0f3fb3');
	g.fillStyle = barra;
	redondeado(g, x, y, w, tb, tb * 0.3);
	g.fill();
	g.fillStyle = '#fff';
	g.font = `600 ${tb * 0.55}px ${F.texto}`;
	g.fillText(o.titulo ?? 'you are an idiot!', x + tb * 0.4, y + tb * 0.68);
	// botones
	const bs = tb * 0.78;
	const by = y + (tb - bs) / 2;
	const cerrar = {x: x + w - bs - 4, y: by, w: bs, h: bs};
	[
		[x + w - bs * 3 - 10, '#3d74e0'],
		[x + w - bs * 2 - 7, '#3d74e0'],
		[cerrar.x, '#d9453a'],
	].forEach(([bx, color], i) => {
		g.fillStyle = color as string;
		redondeado(g, bx as number, by, bs, bs, 3);
		g.fill();
		g.strokeStyle = '#fff';
		g.lineWidth = Math.max(1.5, bs * 0.1);
		g.beginPath();
		const cx = (bx as number) + bs / 2;
		const cy = by + bs / 2;
		if (i === 2) {
			g.moveTo(cx - bs * 0.22, cy - bs * 0.22);
			g.lineTo(cx + bs * 0.22, cy + bs * 0.22);
			g.moveTo(cx + bs * 0.22, cy - bs * 0.22);
			g.lineTo(cx - bs * 0.22, cy + bs * 0.22);
		} else if (i === 1) {
			g.rect(cx - bs * 0.22, cy - bs * 0.22, bs * 0.44, bs * 0.44);
		} else {
			g.moveTo(cx - bs * 0.22, cy + bs * 0.2);
			g.lineTo(cx + bs * 0.22, cy + bs * 0.2);
		}
		g.stroke();
	});
	let cy = y + tb;
	if (o.url) {
		const ab = tb * 0.95;
		g.fillStyle = '#f5f3ea';
		g.fillRect(x + 2, cy, w - 4, ab);
		g.fillStyle = '#fff';
		g.strokeStyle = '#7f9db9';
		g.lineWidth = 1;
		g.fillRect(x + tb * 2.2, cy + ab * 0.18, w - tb * 2.6, ab * 0.64);
		g.strokeRect(x + tb * 2.2, cy + ab * 0.18, w - tb * 2.6, ab * 0.64);
		g.fillStyle = '#222';
		g.font = `400 ${ab * 0.4}px ${F.texto}`;
		g.fillText(o.url, x + tb * 2.4, cy + ab * 0.63);
		g.fillStyle = '#444';
		g.fillText('Dirección', x + tb * 0.3, cy + ab * 0.63);
		cy += ab;
	}
	const ch = y + h - cy - 3;
	if (o.contenido === 'blanco') {
		g.fillStyle = '#fff';
		g.fillRect(x + 3, cy, w - 6, ch);
	} else {
		dibujarIdiota(g, x + 3, cy, w - 6, ch, o.t);
	}
	return cerrar;
};

export const dibujarCursor = (g: G, x: number, y: number, s = 1, mano = false) => {
	g.save();
	g.translate(x, y);
	g.scale(s, s);
	g.fillStyle = '#fff';
	g.strokeStyle = '#000';
	g.lineWidth = 1.6;
	g.beginPath();
	if (mano) {
		g.moveTo(6, 0);
		g.lineTo(10, 0);
		g.lineTo(10, 10);
		g.lineTo(20, 12);
		g.lineTo(20, 26);
		g.lineTo(6, 26);
		g.lineTo(0, 16);
		g.lineTo(6, 14);
	} else {
		g.moveTo(0, 0);
		g.lineTo(0, 24);
		g.lineTo(6, 18);
		g.lineTo(10, 28);
		g.lineTo(14, 26);
		g.lineTo(10, 17);
		g.lineTo(18, 17);
	}
	g.closePath();
	g.fill();
	g.stroke();
	g.restore();
};

/** Ventanas que aparecen y rebotan contra los bordes (como el original con moveBy). */
export const posVentanas = (aparicion: number[], f: number, W: number, H: number, vw: number, vh: number) =>
	aparicion
		.map((f0, i) => {
			if (f < f0) return null;
			const dt = f - f0;
			const vel = 4 + random(`v${i}`) * 9;
			const ang = random(`a${i}`) * Math.PI * 2;
			const rebote = (p: number, max: number) => {
				const m = ((p % (2 * max)) + 2 * max) % (2 * max);
				return m > max ? 2 * max - m : m;
			};
			const x0 = random(`x${i}`) * (W - vw);
			const y0 = random(`y${i}`) * (H - vh);
			return {x: rebote(x0 + Math.cos(ang) * vel * dt, W - vw), y: rebote(y0 + Math.sin(ang) * vel * dt, H - vh), i};
		})
		.filter((v): v is {x: number; y: number; i: number} => v !== null);

export const dibujarAlerta = (g: G, x: number, y: number, w: number, h: number) => {
	dibujarVentana(g, x, y, w, h, {titulo: 'Mensaje de la página web', t: 0, contenido: 'blanco'});
	const tb = Math.max(14, h * 0.075);
	g.fillStyle = '#ece9d8';
	g.fillRect(x + 3, y + tb, w - 6, h - tb - 3);
	// icono de aviso
	const r = h * 0.13;
	g.fillStyle = '#f2c230';
	g.beginPath();
	g.moveTo(x + w * 0.14, y + h * 0.3);
	g.lineTo(x + w * 0.14 + r, y + h * 0.3 + r * 1.7);
	g.lineTo(x + w * 0.14 - r, y + h * 0.3 + r * 1.7);
	g.closePath();
	g.fill();
	g.fillStyle = '#000';
	g.font = `800 ${r * 1.1}px ${F.texto}`;
	g.fillText('!', x + w * 0.14 - r * 0.15, y + h * 0.3 + r * 1.45);
	g.font = `600 ${h * 0.1}px ${F.texto}`;
	g.fillText('you are an idiot!', x + w * 0.3, y + h * 0.48);
	// botón Aceptar
	const bw = w * 0.28;
	const bh = h * 0.16;
	g.fillStyle = '#f4f3ee';
	g.strokeStyle = '#003c74';
	g.lineWidth = 2;
	redondeado(g, x + (w - bw) / 2, y + h * 0.68, bw, bh, 4);
	g.fill();
	g.stroke();
	g.fillStyle = '#000';
	g.font = `400 ${bh * 0.5}px ${F.texto}`;
	g.textAlign = 'center';
	g.fillText('Aceptar', x + w / 2, y + h * 0.68 + bh * 0.66);
	g.textAlign = 'left';
};

export const LINEAS_AZUL = [
	'A problem has been detected and Windows has been shut down to prevent damage',
	'to your computer.',
	'',
	'PAGE_FAULT_IN_NONPAGED_AREA',
	'',
	'If this is the first time you have seen this Stop error screen,',
	'restart your computer. If this screen appears again, follow',
	'these steps:',
	'',
	'Check to make sure any new hardware or software is properly installed.',
	'',
	'Technical information:',
	'',
	'*** STOP: 0x00000050 (0xFD3094C2, 0x00000001, 0xFBFE7617, 0x00000000)',
	'',
	'Beginning dump of physical memory',
	'Physical memory dump complete.',
];

export const dibujarAzul = (g: G, W: number, H: number, lineas = LINEAS_AZUL.length) => {
	g.fillStyle = '#0000aa';
	g.fillRect(0, 0, W, H);
	g.fillStyle = '#ffffff';
	const tam = Math.round(H * 0.034);
	g.font = `400 ${tam}px ${F.mono}`;
	LINEAS_AZUL.slice(0, lineas).forEach((l, i) => g.fillText(l, W * 0.03, H * 0.06 + i * tam * 1.32));
};

export const CODIGO = [
	['<script>', 'c'],
	['', ''],
	['// al cerrar la ventana… se abre otra', 'k'],
	['window.onunload = function () {', 'f'],
	['  window.open("idiota.html");', 'r'],
	['};', 'f'],
	['', ''],
	['// y todas se mueven sin parar', 'k'],
	['setInterval(function () {', 'f'],
	['  window.moveBy(12, 9);', 'r'],
	['}, 20);', 'f'],
	['', ''],
	['</script>', 'c'],
];

/** Editor de código oscuro: el texto se escribe solo hasta 'caracteres'. */
export const dibujarCodigo = (g: G, W: number, H: number, caracteres: number, t: number, resaltar: number[]) => {
	g.fillStyle = '#1b1d22';
	g.fillRect(0, 0, W, H);
	g.fillStyle = '#262931';
	g.fillRect(0, 0, W, H * 0.07);
	g.fillStyle = '#9aa3b5';
	g.font = `600 ${H * 0.032}px ${F.mono}`;
	g.fillText('idiota.html', W * 0.03, H * 0.048);
	const tam = H * 0.046;
	g.font = `400 ${tam}px ${F.mono}`;
	const colores: Record<string, string> = {c: '#e06c75', k: '#6a7385', f: '#c8ccd4', r: '#ffb000', '': '#c8ccd4'};
	let quedan = caracteres;
	CODIGO.forEach(([linea, tipo], i) => {
		const y = H * 0.14 + i * tam * 1.38;
		if (resaltar.includes(i)) {
			g.fillStyle = 'rgba(255,176,0,0.16)';
			g.fillRect(0, y - tam * 1.0, W, tam * 1.35);
			g.fillStyle = '#ffb000';
			g.fillRect(0, y - tam * 1.0, 6, tam * 1.35);
		}
		g.fillStyle = '#4b5263';
		g.fillText(String(i + 1).padStart(2, ' '), W * 0.02, y);
		const visible = linea.slice(0, Math.max(0, quedan));
		quedan -= linea.length + 1;
		g.fillStyle = colores[tipo];
		g.fillText(visible, W * 0.09, y);
		if (quedan < 0 && quedan > -linea.length - 2 && Math.floor(t * 3) % 2 === 0) {
			const ancho = g.measureText(visible).width;
			g.fillStyle = '#ffb000';
			g.fillRect(W * 0.09 + ancho + 2, y - tam * 0.85, tam * 0.5, tam);
		}
	});
};

/** Acabado de tubo CRT: líneas de barrido, viñeta y reflejo de vidrio. */
export const dibujarCRT = (g: G, W: number, H: number, t: number) => {
	g.fillStyle = 'rgba(0,0,0,0.13)';
	for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1);
	const barra = ((t * 0.35) % 1.4) * H - H * 0.2;
	const b = g.createLinearGradient(0, barra, 0, barra + H * 0.2);
	b.addColorStop(0, 'rgba(255,255,255,0)');
	b.addColorStop(0.5, 'rgba(255,255,255,0.05)');
	b.addColorStop(1, 'rgba(255,255,255,0)');
	g.fillStyle = b;
	g.fillRect(0, barra, W, H * 0.2);
	const v = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.85);
	v.addColorStop(0, 'rgba(0,0,0,0)');
	v.addColorStop(1, 'rgba(0,0,0,0.55)');
	g.fillStyle = v;
	g.fillRect(0, 0, W, H);
	const r = g.createLinearGradient(0, 0, W * 0.6, H * 0.6);
	r.addColorStop(0, 'rgba(255,255,255,0.12)');
	r.addColorStop(0.4, 'rgba(255,255,255,0.02)');
	r.addColorStop(1, 'rgba(255,255,255,0)');
	g.fillStyle = r;
	g.fillRect(0, 0, W, H);
};

/** Cursor de «ocupado» de la época: reloj de arena que gira despacio. */
export const dibujarEspera = (g: G, x: number, y: number, s: number, t: number) => {
	g.save();
	g.translate(x + 10 * s, y + 14 * s);
	g.rotate(Math.floor(t * 6) * (Math.PI / 6) * 0.25);
	g.scale(s, s);
	g.fillStyle = '#fff';
	g.strokeStyle = '#000';
	g.lineWidth = 1.6;
	g.beginPath();
	g.moveTo(-8, -12);
	g.lineTo(8, -12);
	g.lineTo(1.5, 0);
	g.lineTo(8, 12);
	g.lineTo(-8, 12);
	g.lineTo(-1.5, 0);
	g.closePath();
	g.fill();
	g.stroke();
	g.fillStyle = '#c8a24a';
	g.beginPath();
	g.moveTo(-5, 10);
	g.lineTo(5, 10);
	g.lineTo(0, 4);
	g.closePath();
	g.fill();
	g.restore();
};
