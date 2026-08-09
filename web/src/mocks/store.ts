import type { AlertaDivergencia, Documento, EventoCustodia } from "../lib/types";
import { seedState } from "./seed";

export type StoreState = {
  documentos: Documento[];
  eventos: EventoCustodia[];
  alertas: AlertaDivergencia[];
};

let state: StoreState = seedState();

export function getStore(): StoreState {
  return state;
}

export function resetStore(empty = false): void {
  state = empty
    ? { documentos: [], eventos: [], alertas: [] }
    : seedState();
}

export function replaceStore(next: StoreState): void {
  state = next;
}
