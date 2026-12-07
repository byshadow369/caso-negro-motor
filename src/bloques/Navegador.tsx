import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Agente} from '../comun/Agente';
import {useFlota} from '../comun/Losa';
import {CL, rec} from '../comun/util';
import type {BloqueProps} from '../tipos';
import '../comun/xp/XP.css';

/**
 * NAVEGADOR: una página REAL de la época (captura de Wayback Machine, recurso "web") dentro de
 * Internet Explorer de Windows XP (plantilla XP.css, MIT). La ventana flota en el estudio, inclinada,
 * y la página baja despacio (scroll). Opcional:
 *  - agente: el personaje animado parado en la esquina de la ventana (como Bonzi sobre el navegador).
 *  - dialogo: ventana «File Download» que aparece cuando la voz dice «dialogoEn».
 *  - alerta: aviso falso estilo Windows con el texto dado (recreación de un anuncio engañoso).
 * params: {img, url?, titulo?, scrollDesde?: 0..1, scroll?: 0..1, agente?, acciones?, dialogoEn?, archivo?, alerta?, alertaEn?}
 */
const frena = Easing.bezier(0.16, 1, 0.3, 1);
const ANCHO = 1240;
const ALTO = 860;

const Ventana: React.FC<{ancho: number; alto: number; titulo: string; children: React.ReactNode; style?: React.CSSProperties}> = ({
	ancho,
	alto,
	titulo,
	children,
	style,
}) => (
	<div className="window" style={{width: ancho, height: alto, boxSizing: 'border-box', position: 'absolute', ...style}}>
		<div className="title-bar">
			<div className="title-bar-text" style={{fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden'}}>
				{titulo}
			</div>
			<div className="title-bar-controls">
				<button aria-label="Minimize" />
				<button aria-label="Maximize" />
				<button aria-label="Close" />
			</div>
		</div>
		<div className="window-body" style={{margin: 0, height: alto - 31, position: 'relative', overflow: 'hidden'}}>
			{children}
		</div>
	</div>
);

const Barra: React.FC<{url: string}> = ({url}) => (
	<div style={{background: '#ece9d8', borderBottom: '1px solid #aca899', fontFamily: 'Tahoma, Arial, sans-serif', fontSize: 15, color: '#000'}}>
		<div style={{display: 'flex', gap: 18, padding: '4px 10px', borderBottom: '1px solid #d4d0c8'}}>
			{['File', 'Edit', 'View', 'Favorites', 'Tools', 'Help'].map((m) => (
				<span key={m}>{m}</span>
			))}
		</div>
		<div style={{display: 'flex', alignItems: 'center', gap: 8, padding: '5px 10px'}}>
			<span style={{color: '#444'}}>Address</span>
			<div style={{flex: 1, background: '#fff', border: '1px solid #7f9db9', padding: '3px 6px', whiteSpace: 'nowrap', overflow: 'hidden'}}>
				{url}
			</div>
			<span style={{background: 'linear-gradient(#5fc35f,#2f8f2f)', color: '#fff', padding: '2px 10px', borderRadius: 3, fontWeight: 700}}>Go</span>
		</div>
	</div>
);

export const Navegador: React.FC<BloqueProps> = ({p, ep}) => {
	const f = useCurrentFrame();
	const fl = useFlota(p.id.length * 0.9, 0.8);
	const r = rec(ep, p.params.img);
	const largo = p.duracion + p.trans;
	const url: string = p.params.url ?? 'http://www.bonzi.com/';
	const titulo: string = p.params.titulo ?? 'Microsoft Internet Explorer';
	const altoPag = r ? (ANCHO * r.h) / r.w : ALTO;
	const visible = ALTO - 31 - 70;
	const recorrido = Math.max(0, altoPag - visible);
	const desliz = interpolate(f, [10, largo - 10], [recorrido * (p.params.scrollDesde ?? 0), recorrido * (p.params.scroll ?? 0.35)], {...CL, easing: Easing.inOut(Easing.sin)});
	const ra = p.params.agente ? rec(ep, p.params.agente) : undefined;
	const dlg: number | undefined = p.params.dialogoFrame;
	const ale: number | undefined = p.params.alertaFrame;
	const aparece = (d: number) => interpolate(d, [0, 12], [0, 1], {...CL, easing: frena});
	const ry = p.params.giro ?? -14;
	return (
		<AbsoluteFill style={{perspective: 1800, perspectiveOrigin: '50% 45%'}}>
			<AbsoluteFill
				style={{
					transformStyle: 'preserve-3d',
					transform: `translate(${fl.x}px, ${fl.y}px) rotateX(${4 + fl.rx}deg) rotateY(${ry + fl.ry}deg) rotateZ(-1.5deg)`,
				}}
			>
				<div style={{position: 'absolute', left: 960 - ANCHO / 2, top: 540 - ALTO / 2 - 10, filter: 'drop-shadow(10px 40px 50px rgba(0,0,0,0.6))'}}>
					<Ventana ancho={ANCHO} alto={ALTO} titulo={titulo} style={{left: 0, top: 0}}>
						<Barra url={url} />
						<div style={{position: 'relative', height: visible, overflow: 'hidden', background: '#fff'}}>
							{r?.src && <Img src={staticFile(r.src)} style={{position: 'absolute', left: 0, top: -desliz, width: ANCHO, height: altoPag}} />}
						</div>
					</Ventana>
					{dlg !== undefined && f >= dlg && (
						<div style={{position: 'absolute', left: ANCHO / 2 - 260, top: ALTO / 2 - 150, opacity: aparece(f - dlg), transform: `scale(${0.9 + 0.1 * aparece(f - dlg)})`}}>
							<Ventana ancho={520} alto={250} titulo="File Download" style={{left: 0, top: 0}}>
								<div style={{padding: 16, fontFamily: 'Tahoma, Arial, sans-serif', fontSize: 15, color: '#000', background: '#ece9d8', height: '100%', boxSizing: 'border-box'}}>
									<div style={{fontWeight: 700, marginBottom: 10}}>Do you want to open or save this file?</div>
									<div>Name: {p.params.archivo ?? 'BonziBUDDY.exe'}</div>
									<div>Type: Application</div>
									<div style={{marginBottom: 18}}>From: www.bonzi.com</div>
									<div style={{display: 'flex', gap: 10, justifyContent: 'flex-end'}}>
										{['Open', 'Save', 'Cancel'].map((b, k) => (
											<span key={b} style={{border: '1px solid #003c74', borderRadius: 3, padding: '4px 18px', background: 'linear-gradient(#fff,#ece9d8)', boxShadow: k === 0 && f > dlg + 30 ? 'inset 0 0 0 2px #f8b636' : undefined}}>
												{b}
											</span>
										))}
									</div>
								</div>
							</Ventana>
						</div>
					)}
					{ale !== undefined && f >= ale && (
						<div style={{position: 'absolute', left: ANCHO / 2 - 300, top: ALTO / 2 - 110, opacity: aparece(f - ale), transform: `scale(${0.9 + 0.1 * aparece(f - ale)})`}}>
							<Ventana ancho={600} alto={210} titulo="Windows Alert" style={{left: 0, top: 0}}>
								<div style={{display: 'flex', gap: 16, padding: 18, fontFamily: 'Tahoma, Arial, sans-serif', fontSize: 18, color: '#000', background: '#ece9d8', height: '100%', boxSizing: 'border-box'}}>
									<div style={{width: 46, height: 46, borderRadius: '50%', background: 'radial-gradient(circle at 35% 35%, #ffef7a, #e8b400)', border: '2px solid #a07a00', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 30, flexShrink: 0}}>!</div>
									<div>
										<div style={{marginBottom: 22}}>{p.params.alerta}</div>
										<span style={{border: '1px solid #003c74', borderRadius: 3, padding: '4px 26px', background: 'linear-gradient(#fff,#ece9d8)'}}>OK</span>
									</div>
								</div>
							</Ventana>
						</div>
					)}
				</div>
				{ra?.agente && (
					<div style={{position: 'absolute', left: 960 + ANCHO / 2 - 330, top: 540 + ALTO / 2 - 430}}>
						<Agente ruta={ra.agente} acciones={p.params.acciones ?? [{anim: 'Greet'}]} escala={1.9} style={{filter: 'drop-shadow(8px 20px 18px rgba(0,0,0,0.5))'}} />
					</div>
				)}
			</AbsoluteFill>
		</AbsoluteFill>
	);
};
