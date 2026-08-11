# Rotas da API

### `POST /api/documentos`

**Recebe**

```ts
{
  hash: string;        // "0x" + 64 hex SHA-256
  idProcesso: string;
  tipo: "DecisaoJudicial" | "ProvaDigital";
}
```

**Retorna** `201`

```ts
{
  id: string;
  hash: string;
  idProcesso: string;
  tipo: "DecisaoJudicial" | "ProvaDigital";
  status: "PUBLICADO" | "RETIFICADO" | "ARQUIVADO";
  registrador: string;
  timestamp: number;   // epoch ms
  versao: number;
}
```

---

### `POST /api/verificacoes`

**Recebe**

```ts
{
  hash: string;
  idProcesso?: string; // opcional; se presente, compara contra o processo
}
```

**Retorna** `200`

```ts
{
  outcome: "integro" | "divergente" | "nao_encontrado";
  documento?: {
    id: string;
    hash: string;
    idProcesso: string;
    tipo: "DecisaoJudicial" | "ProvaDigital";
    status: "PUBLICADO" | "RETIFICADO" | "ARQUIVADO";
    registrador: string;
    timestamp: number;
    versao: number;
  };
  alerta?: {
    id: string;
    idProcesso: string;
    hashArquivo: string;
    hashRegistrado: string;
    timestamp: number;
  };
}
```

---

### `GET /api/eventos`

**Recebe** — nenhum body (poll a cada 500ms no frontend)

**Retorna** `200`

```ts
Array<{
  docId: string;
  hash: string;
  acao: "registro" | "retificacao" | "arquivamento";
  autor: string;
  timestamp: number;
}>
```

---

### `GET /api/alertas`

**Recebe** — nenhum body

**Retorna** `200`

```ts
Array<{
  id: string;
  idProcesso: string;
  hashArquivo: string;
  hashRegistrado: string;
  timestamp: number;
}>
```
