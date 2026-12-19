# Teskio

**Tus tareas repetitivas, listas en un clic.**
TsachiTech Fest 2026 · Santo Domingo de los Tsáchilas, Ecuador · 19 de diciembre de 2026.

Aplicación web para estudiantes universitarios que convierte una conversación normal en una **Skill reutilizable**: una plantilla para diapositivas, informes, revisiones y otras tareas repetitivas.

## El problema

Cada semana el estudiante vuelve a explicarle a la IA el mismo formato: el tono que pide el docente, la estructura del informe, lo que no debe aparecer. Pierde tiempo, y el resultado cambia en cada intento. Teskio guarda esas correcciones una vez y las reutiliza.

## Flujo MVP

1. El estudiante chatea, pide una tarea y corrige tono, estructura o formato.
2. Pulsa **Guardar en mi panel** y Teskio extrae la Skill en JSON.
3. En el panel elige una tarjeta, pega un texto o tema nuevo y ejecuta.
4. Obtiene el resultado con el mismo estilo.

Fuera del MVP (solo en el pitch): modelo por tokens y marketplace de Skills por carrera. Sin pagos ni login.

## Stack

React + Vite · Firebase Firestore (opcional) · OpenAI (`gpt-6.2-sol` por defecto) con respaldo en OpenRouter · GitHub.

## Levantar en local

Requiere Node 22.12 o superior.

```bash
npm install
cp .env.example .env   # en PowerShell: Copy-Item .env.example .env
npm run dev            # http://localhost:5173
```

Variables mínimas en `.env` (`.env` no viaja con git: cada PC crea el suyo):

```bash
VITE_LLM_PROVIDER=openai
VITE_OPENAI_API_KEY=
VITE_OPENAI_MODEL=gpt-4o-mini
VITE_USE_FIREBASE=false
```

`VITE_USE_FIREBASE=true` solo con las 4 `VITE_FIREBASE_*` y las reglas de `skills` abiertas. Las respuestas son simuladas solo con `VITE_MOCK_MODE=true` o sin ninguna clave. Reinicia `npm run dev` después de cambiar `.env`.

> Las variables `VITE_*` quedan visibles en el navegador. No publiques en internet un build con claves reales; para la demo, corre en local.

## Contingencia

| Falla | Respaldo automático |
| --- | --- |
| OpenAI (`401`, `429`, error o timeout) | OpenRouter `prime-intellect/intellect-4:free` y, si está saturado, `google/gemma-4-26b-a4b-it:free` o `nvidia/nemotron-3.5-lightning:free` |
| Fallan ambos proveedores | Aviso de error con botón **Reintentar** |
| El modelo devuelve JSON sucio | `extractor.js` lo limpia; si no puede, arma la Skill con los mensajes del usuario |
| Firestore caído o sin configurar | `localStorage` + `mockSkills.json` |
| Sin internet | `VITE_MOCK_MODE=true` |

Plan B del pitch: video de la demo grabado antes de las 3:15 p. m.

Firestore: la colección es `skills`. Sin login, las reglas deben permitir lectura y escritura a esa colección; usa un proyecto solo para la demo y ciérralo después del evento.

## Contrato JSON de una Skill

```json
{ "id": "", "name": "", "taskType": "", "tone": "", "structure": [], "rules": [], "avoid": [] }
```

`structure`, `rules` y `avoid` son listas de texto. `normalizeSkill()` en `src/services/extractor.js` garantiza esta forma. No cambiar sin avisar a las 3 máquinas.

## Reparto del equipo

| Máquina | Estado | Responsabilidad |
| --- | --- | --- |
| PC 1 | Activa | Núcleo, integración, pruebas y `main` |
| PC 3 | Activa, sin acceso a GitHub | Branding y pitch; entrega los assets en `.zip` y PC 1 los integra |
| PC 2 | Pendiente, en pausa | Sin tareas asignadas por ahora |

## Adjuntos y dictado

- **Adjuntos:** hasta 3 por mensaje (8 MB cada uno), leídos en el navegador; no se guardan. Se envían a la IA las imágenes (solo a OpenAI) y los primeros 8000 caracteres de archivos de texto. De los PDF se extrae el texto en el navegador (hasta 40 páginas o 40 000 caracteres); los escaneados no tienen texto. De Word y similares solo va el nombre.
- **Dictado:** usa Web Speech API (es-EC, con es-ES de respaldo). Necesita internet y permiso de micrófono, y el audio lo procesa el servicio del navegador. Transcribe sin enviar.

## Cronograma de cortes

| Hora | Corte |
| --- | --- |
| 12:15 | Base subida a `main`; las 3 máquinas la levantan |
| 12:45 | IA real respondiendo con clave en `.env` |
| 13:30 | Flujo completo: chat → guardar → ejecutar |
| 14:15 | UI, mascota y Firebase (si no está, se queda `localStorage`) |
| 14:45 | **Congelar funciones**: solo correcciones |
| 15:15 | Video de respaldo y 2 ensayos de 3 minutos |
| 15:30 | Push final y entrega |
| 15:45 | Pitch |

## Git

- Cada cambio va en su rama y entra a `main` por pull request desde PC 1.
- Commits únicamente a nombre del autor humano, sin líneas de coautoría ni menciones a asistentes de IA.
