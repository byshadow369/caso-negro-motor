// Cuadros sueltos para revisar, con UN solo navegador abierto para todos.
// Abrir el navegador para cada cuadro (`npx remotion still` uno por uno) gasta ~2,6 s por cuadro.
// Uso: node pipeline/fotos.mjs build out/fotos 90,183,270
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';

const [serveUrl, carpeta, lista] = process.argv.slice(2);
const cuadros = lista.split(',').map((x) => parseInt(x, 10)).filter((x) => Number.isFinite(x));
fs.mkdirSync(carpeta, {recursive: true});
const chromiumOptions = {gl: 'swangle'};
const browser = await openBrowser('chrome', {chromiumOptions});
const composition = await selectComposition({serveUrl, id: 'Episodio', puppeteerInstance: browser, chromiumOptions, timeoutInMilliseconds: 240000});
let fallos = 0;
for (const frame of cuadros) {
	const t0 = Date.now();
	const output = path.join(carpeta, `${String(frame).padStart(5, '0')}.jpg`);
	try {
		await renderStill({composition, serveUrl, output, frame, imageFormat: 'jpeg', jpegQuality: 85, scale: 0.5, puppeteerInstance: browser, chromiumOptions, timeoutInMilliseconds: 240000});
		console.log(`cuadro ${frame}: ${((Date.now() - t0) / 1000).toFixed(1)} s`);
	} catch (e) {
		fallos++;
		console.error(`cuadro ${frame}: ERROR ${e.message.split('\n')[0]}`);
	}
}
await browser.close({silent: true});
if (fallos) {
	console.error(`${fallos} cuadro(s) fallaron`);
	process.exit(1);
}
