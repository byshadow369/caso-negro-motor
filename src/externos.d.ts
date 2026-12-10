// react-dom/server no trae tipos en este proyecto: solo usamos renderToStaticMarkup (íconos a lienzo)
declare module 'react-dom/server' {
	export function renderToStaticMarkup(elemento: unknown): string;
}
