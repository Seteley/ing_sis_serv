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
