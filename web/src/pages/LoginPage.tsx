import {
  Alert,
  Button,
  Paper,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { ApiError } from "../api/client";

export function LoginPage() {
  const { role, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from =
    (location.state as { from?: string } | null)?.from &&
    (location.state as { from?: string }).from !== "/login"
      ? (location.state as { from: string }).from
      : "/verificar";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && role === "admin") {
    return <Navigate to={from} replace />;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Falha ao autenticar.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Paper p="lg" radius="md" withBorder bg="dark.7">
      <form onSubmit={onSubmit}>
        <Stack gap="md">
          <div>
            <Title order={3}>Acesso admin</Title>
            <Text c="dimmed" size="sm" mt={4}>
              Informe o e-mail e a senha de administrador para liberar registrar,
              gerenciar e auditoria.
            </Text>
          </div>
          {error && (
            <Alert color="red" title="Erro">
              {error}
            </Alert>
          )}
          <TextInput
            label="E-mail"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.currentTarget.value)}
            required
            autoComplete="username"
          />
          <PasswordInput
            label="Senha"
            value={password}
            onChange={(e) => setPassword(e.currentTarget.value)}
            required
            autoComplete="current-password"
          />
          <Button type="submit" loading={submitting} color="tealAccent">
            Entrar
          </Button>
        </Stack>
      </form>
    </Paper>
  );
}
