import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Solo en `npm run dev`: expone POST /api/chat y reenvía a DeepSeek con la clave de .env.
 * La clave (DEEPSEEK_API_KEY, sin prefijo VITE_) se queda en el servidor de desarrollo:
 * no llega al navegador ni al build de GitHub Pages.
 */
function proxyDeepSeek(clave: string | undefined): Plugin {
  return {
    name: 'deepseek-dev-proxy',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/chat', async (req, res) => {
        const json = (status: number, data: unknown) => {
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(data))
        }
        if (req.method === 'GET' && req.url?.startsWith('/estado')) return json(200, { clave: !!clave })
        if (req.method !== 'POST') return json(405, { error: 'Método no permitido' })
        if (!clave) return json(503, { error: 'Falta DEEPSEEK_API_KEY en .env' })
        const partes: Buffer[] = []
        for await (const c of req) partes.push(c as Buffer)
        const cuerpo = Buffer.concat(partes).toString('utf8')
        if (cuerpo.length > 300_000) return json(413, { error: 'Petición demasiado grande' })
        try { JSON.parse(cuerpo) } catch { return json(400, { error: 'JSON inválido' }) }
        try {
          const r = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${clave}` },
            body: cuerpo,
            signal: AbortSignal.timeout(20_000),
          })
          res.statusCode = r.status
          res.setHeader('Content-Type', 'application/json')
          res.end(await r.text())
        } catch {
          json(502, { error: 'No se pudo contactar a DeepSeek' })
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), proxyDeepSeek(env.DEEPSEEK_API_KEY)],
    base: './',
    server: { port: 5173 },
  }
})
