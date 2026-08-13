import { notifications } from "@mantine/notifications";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { listarEventos } from "../api";
import { useAuth } from "../auth/AuthContext";
import type { EventoCustodia } from "../lib/types";

const POLL_MS = 500;

function eventKey(evento: EventoCustodia): string {
  return `${evento.docId}|${evento.timestamp}|${evento.acao}|${evento.hash}`;
}

type EventFeedValue = {
  eventos: EventoCustodia[];
  loading: boolean;
};

const EventFeedContext = createContext<EventFeedValue | null>(null);

export function EventFeedProvider({ children }: { children: ReactNode }) {
  const { role, loading: authLoading } = useAuth();
  const [eventos, setEventos] = useState<EventoCustodia[]>([]);
  const [loading, setLoading] = useState(true);
  const knownKeys = useRef<Set<string> | null>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    if (authLoading) return;

    if (role !== "admin") {
      knownKeys.current = null;
      setEventos([]);
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function poll() {
      if (inFlight.current || cancelled) return;
      inFlight.current = true;
      try {
        const fetched = await listarEventos();
        if (cancelled) return;

        const counts = new Map<string, number>();
        for (const evento of fetched) {
          const key = `${evento.acao}|${evento.hash}`;
          counts.set(key, (counts.get(key) ?? 0) + 1);
        }
        const kept = new Set<string>();
        const next = fetched.filter((evento) => {
          const key = `${evento.acao}|${evento.hash}`;
          if ((counts.get(key) ?? 0) <= 2) return true;
          if (kept.has(key)) return false;
          kept.add(key);
          return true;
        });

        if (knownKeys.current === null) {
          knownKeys.current = new Set(next.map(eventKey));
          setEventos(next);
          setLoading(false);
          return;
        }

        const fresh = next.filter(
          (evento) => !knownKeys.current!.has(eventKey(evento))
        );
        for (const evento of fresh) {
          knownKeys.current.add(eventKey(evento));
          notifications.show({
            title: "Novo evento de custódia",
            message: `${evento.acao} · ${evento.hash.slice(0, 10)}…`,
            color: "teal",
            autoClose: 10000,
          });
        }

        setEventos(next);
        setLoading(false);
      } catch {
        if (!cancelled) setLoading(false);
      } finally {
        inFlight.current = false;
      }
    }

    void poll();
    const id = window.setInterval(() => {
      void poll();
    }, POLL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [role, authLoading]);

  const value = useMemo(() => ({ eventos, loading }), [eventos, loading]);

  return (
    <EventFeedContext.Provider value={value}>{children}</EventFeedContext.Provider>
  );
}

export function useEventFeed(): EventFeedValue {
  const ctx = useContext(EventFeedContext);
  if (!ctx) {
    throw new Error("useEventFeed must be used within EventFeedProvider");
  }
  return ctx;
}
