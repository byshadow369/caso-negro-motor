# Cómo se hace un video de Cuarto Oscuro

Un episodio pasa por **6 pasos**, siempre en este orden.
- En los 4 primeros **tú eliges** entre unas pocas alternativas.
- Después Claude y GitHub hacen el trabajo pesado: imágenes, voz y video.
- Al final solo queda revisar y publicar.

```
 1 IDEA  →  2 GANCHO  →  3 GUION  →  4 VOZ E IMÁGENES  →  5 VIDEO  →  6 PUBLICAR
 (eliges)   (eliges)     (apruebas)   (apruebas)           (revisas)   (copias y pegas)
```

**Para empezar,** escríbele a Claude `/cuarto-oscuro`.
- **Para seguir un episodio a medias,** escribe `/cuarto-oscuro` y elige el episodio.
- **En cualquier momento puedes preguntar «¿en qué paso vamos?»** La respuesta también está en la ficha `ESTADO.md` de la carpeta del episodio.

---

## Los 6 pasos

| Paso | Qué decides | Qué te muestra Claude | Tiempo aprox. |
|---|---|---|---|
| **1 · Idea** | El caso del episodio | Primero el tipo de caso (hackers, desapariciones, enigmas…). Después 4 casos con título, por qué engancha y riesgos. O escribes el tuyo | 5 min |
| **2 · Gancho** | Cómo empieza el video (minuto 0) | 4 arranques distintos: qué se ve en silencio los primeros segundos y las primeras frases de la voz | 5 min |
| **3 · Guion** | Si el texto está bien | Antes de escribir te pregunta el tono y la duración. Después, un resumen del guion por tramos. Si no te gusta, 3 formas de cambiarlo | 15-30 min |
| **4 · Voz e imágenes** | La voz (solo la primera vez) y si las imágenes sirven | Las imágenes hechas con Google Flow, en una hoja para revisarlas, y la voz elegida | 30-60 min |
| **5 · Video** | Si el video está bien | Primero cuadros sueltos del video (borrador rápido), después el video final | 2-3 h en la nube |
| **6 · Publicar** | Título y miniatura | 4 títulos para elegir, la descripción y las etiquetas listas para pegar en YouTube | 5 min |

**Cada pregunta trae una opción «Otra»** para escribir tu propia idea, gancho o cambio.

---

## Qué hace que un episodio sea viral (por qué las alternativas son esas)

- **Idea:** una persona o un objeto concreto, una pregunta que sigue abierta y cifras grandes. Los temas que mejor rinden son los misterios de internet y hackers, las desapariciones y los desastres, y los enigmas históricos. Los crímenes, solo con un giro raro.
- **Gancho:** el video **nunca** empieza con una fecha. Empieza recreando el momento más fuerte del caso, en silencio. Después entra la voz con una de estas técnicas:
  - **triple negación + giro:** «No era una carta. No era una broma. Era un virus.»;
  - **una cifra que pesa:** «Cuarenta y cinco millones de computadoras.»;
  - **anticipar el giro:** «Nadie sabía que en diez minutos…»;
  - **contraste:** lo que parece contra lo que es.
- **Guion:** 14 a 18 minutos.
  - La frase «Esta es la historia de…» llega antes del minuto 2.
  - Cada tramo termina con un mini gancho («Pero esta historia todavía no ha terminado.»).
  - El final queda abierto, con una pregunta al espectador.
- **Título:** «Frase gancho | Nombre del caso», unos 60 caracteres. Moldes: «El … más … de la historia», «¿Quién…?», «El hombre que…».

---

## Dónde queda cada cosa

```
caso-negro-motor/episodios/EP003_iloveyou/
├── ESTADO.md         ← en qué paso va y qué se decidió (léelo primero)
├── guion.md          ← el texto que lee la voz, con las imágenes al lado
├── storyboard.json   ← el plano por plano del video (lo arma Claude)
└── flow/             ← las imágenes hechas con Google Flow
```

- **El video terminado** queda en GitHub, en la pestaña **Actions**, como un archivo descargable durante 14 días. **No se guardan videos en la PC.**
- **La voz** la genera Google AI Studio (las voces de Gemini) en la nube. No hay que grabar nada. Si un día se acaba la cuota gratis, el video sigue al día siguiente donde quedó.

---

## Palabras que vas a oír

| Palabra | Qué es |
|---|---|
| **Gancho** | Los primeros 10-40 segundos, los que deciden si la gente se queda |
| **Tramo** | Una parte del guion (el origen, la investigación, el final…) |
| **Storyboard** | La lista de planos del video: qué imagen va, cuánto dura y qué dice la voz |
| **Render** | Cuando la nube arma el video a partir del storyboard |
| **Fotos / borrador** | Un render rápido con cuadros sueltos, para revisar antes del final |
| **Artefacto** | El archivo que deja GitHub al terminar (el video o los cuadros) |
| **Flow** | Google Flow: genera las imágenes de las recreaciones |

## Reglas que nunca cambian

- Las personas reales salen de espaldas, en silueta o con la cara en sombra.
- Nada de sangre, de cuerpos ni de inventar datos: lo que no se sabe se dice que no se sabe.
- No se suben claves al repositorio ni material de otros canales.
- Las recreaciones con IA se marcan en YouTube como «contenido alterado o sintético».
