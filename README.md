# Prototipo To-Be · Contratación postpago / portabilidad

Prototipo académico (no oficial) · Ingeniería de Servicios, UNI FIIS 2026-II. Solo frontend, datos ficticios.

```bash
npm install
npm run dev
```

Rutas: `/` Inicio · `/demo` Recorrido guiado · `/cliente` · `/asesor`.

## Versiones

| Versión | Dónde | Qué es |
|---|---|---|
| **Avance** | rama `avance` y tag `avance` | Versión con **flujo predefinido**: el chat sigue un guion fijo y entiende al cliente con palabras clave. Está congelada y no se modifica. |
| **Chat IA** | rama `chat-ia` | El chat usa un LLM (DeepSeek) con *tool calling*: el cliente escribe libremente, en cualquier orden, y el asistente consulta datos y ejecuta acciones. La lógica de Avance queda como respaldo. |

Para ver la versión Avance: `git switch avance` (o descargar el tag `avance` desde GitHub).

## Chat con IA

En la cabecera del chat hay una píldora que muestra qué se está usando:

- **✦ Modo IA · local / clave de sesión**: responde el LLM. Clic para pasar a Modo Avance.
- **Modo Avance**: flujo predefinido con palabras clave (igual que la versión `avance`).
- **Modo Avance · recorrido**: el recorrido guiado `/demo` **siempre** usa el flujo predefinido, para que el guion no cambie.
- Si un mensaje falla (sin internet, clave inválida, más de 15 s), ese mensaje se responde con el flujo predefinido, sin perder lo avanzado, y aparece un aviso.

El engranaje ⚙ junto a la píldora abre **Configurar IA**.

### En local (`npm run dev`)

1. Copia `.env.example` como `.env` y pon tu clave: `DEEPSEEK_API_KEY=sk-...`
2. `npm run dev` y abre `/cliente`. La píldora debe decir **Modo IA · local**.

La clave se queda en el servidor de desarrollo de Vite (middleware `/api/chat` en `vite.config.ts`). `.env` está en `.gitignore`. **Nunca** uses el prefijo `VITE_`: lo expondría en el JavaScript público.

### En GitHub Pages

No hay backend, así que no hay clave en el sitio publicado. Quien presenta pega su clave en **Configurar IA → Probar y guardar**:

- Se guarda solo en `sessionStorage` de esa pestaña y se borra al cerrarla (o con **Borrar clave**).
- El navegador llama directo a `api.deepseek.com` (la API permite CORS desde `*.github.io`).
- No la uses en equipos compartidos.

Sin clave, Pages funciona igual que la versión Avance.

### Dónde está cada cosa

| Archivo | Qué hace |
|---|---|
| `src/logic/systemPrompt.ts` | Reglas del asistente (fácil de editar). |
| `src/logic/aiTools.ts` | Tools que el modelo puede pedir; validan todo contra `src/data/seed.ts`. |
| `src/logic/aiChat.ts` | Bucle conversación → tools (máx. 5 iteraciones) y dudas del contrato. |
| `src/logic/llmClient.ts` | Llamadas a DeepSeek (`deepseek-flash`, sin *thinking*, timeout 15 s). |
| `src/logic/reserva.ts` | Estado por datos: `faltantes()`, validadores de plan, equipo y franjas. |
| `src/logic/intent.ts`, `contractQA.ts` | Lógica Avance (respaldo). |

Pruebas manuales sugeridas: [PRUEBAS_CHAT_IA.md](PRUEBAS_CHAT_IA.md).

## Despliegue

`.github/workflows/pages.yml` publica en GitHub Pages **solo con cada push a `main`**. Las ramas `avance` y `chat-ia` no despliegan.

Cuando se decida publicar el chat con IA:

```bash
git switch main
git pull
git merge chat-ia
npm run build      # verificar que compila
git push origin main   # esto publica en GitHub Pages
```
