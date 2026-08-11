# SPDI Portal

```bash
cd web
npm install
npm run dev
```

Requires the backend at `http://localhost:3000` (override with `VITE_API_URL` in `.env`).

Open the URL Vite prints.

## Demo

1. Start Hardhat node, deploy the contract, and run `back-end` (`npm run dev`).
2. **Registrar** a PDF with a processo id (e.g. `demo-001`).
3. **Verificar** the same PDF → Íntegro.
4. Verificar a different PDF → Não encontrado.
5. Verificar a different PDF with the registered processo id → Divergente.
6. **Auditoria** → custody events + divergence alerts.
