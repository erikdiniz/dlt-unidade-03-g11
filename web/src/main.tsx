import "@mantine/core/styles.css";
import "@mantine/dropzone/styles.css";
import "@mantine/notifications/styles.css";

import { MantineProvider } from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.tsx";
import { AuthProvider } from "./auth/AuthContext";
import { EventFeedProvider } from "./hooks/useEventFeed";
import "./styles.css";
import { theme } from "./theme";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MantineProvider theme={theme} forceColorScheme="dark" defaultColorScheme="dark">
      <Notifications position="top-right" zIndex={4000} />
      <BrowserRouter>
        <AuthProvider>
          <EventFeedProvider>
            <App />
          </EventFeedProvider>
        </AuthProvider>
      </BrowserRouter>
    </MantineProvider>
  </StrictMode>
);
