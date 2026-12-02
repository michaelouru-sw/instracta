import React from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppRoutes } from "./App.jsx";
import { AuthProvider } from "@/lib/AuthContext";

export function render(url) {
  const qc = new QueryClient();
  return renderToString(
    <QueryClientProvider client={qc}>
      <StaticRouter location={url}>
        <AuthProvider><AppRoutes /></AuthProvider>
      </StaticRouter>
    </QueryClientProvider>
  );
}
