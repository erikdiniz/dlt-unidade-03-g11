# SPDI Portal (mock)

```bash
cd web
npm install
npm run dev
```

Open the URL Vite prints. Flows use an in-memory mock store — no backend or chain.

## Demo

1. **Registrar** a PDF with a processo id (e.g. `demo-001`).
2. **Verificar** the same PDF → Íntegro.
3. Verificar a different PDF → Não encontrado.
4. Verificar a different PDF with the registered processo id → Divergente.
5. **Auditoria** → custody events + divergence alerts.
