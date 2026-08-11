-- CreateTable
CREATE TABLE "Documento" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "hash" TEXT NOT NULL,
    "idProcesso" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "registrador" TEXT NOT NULL,
    "timestamp" BIGINT NOT NULL,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "hashSubstituto" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Evento" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "docId" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "acao" TEXT NOT NULL,
    "autor" TEXT NOT NULL,
    "timestamp" BIGINT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Alerta" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "idProcesso" TEXT NOT NULL,
    "hashArquivo" TEXT NOT NULL,
    "hashRegistrado" TEXT NOT NULL,
    "timestamp" BIGINT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "Documento_hash_key" ON "Documento"("hash");
