import React from "react";
import ReactDOM from "react-dom/client";
import {
  createBrowserRouter,
  RouterProvider,
  Outlet,
  Navigate,
} from "react-router-dom";
import "./tokens.css";
import "./index.css";

import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Forgot from "./pages/Forgot.jsx";
import Reset from "./pages/Reset.jsx";

import Layout from "./pages/Layout.jsx";
import Servicos from "./pages/Servicos.jsx";
import MinhasSolicitacoes from "./pages/MinhasSolicitacoes.jsx";
import Perfil from "./pages/Perfil.jsx";
import Historico from "./pages/Historico.jsx";
import AdminRegister from "./pages/AdminRegister.jsx";
import GerenciarUsuarios from "./pages/GerenciarUsuarios.jsx";
import Support from "./pages/Support.jsx";

import ServicesList from "./pages/ServicesList.jsx";
import Units from "./pages/Units.jsx";
import Exams from "./pages/Exams.jsx";
import Solicitacoes from "./pages/Solicitacoes.jsx";
import Fisioterapia from "./pages/Fisioterapia.jsx";
import Nutricionista from "./pages/Nutricionista.jsx";
import Psicologo from "./pages/Psicologo.jsx";
import Cras from "./pages/Cras.jsx";
import Medicamentos from "./pages/Medicamentos.jsx";

import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { AuthProvider } from "./stores/auth.jsx";
import { useAuth } from "./stores/auth-context.js";
import { useTheme } from "./stores/theme.jsx"; // Import theme store

const Painel = React.lazy(() => import("./pages/Painel.jsx"));
const PainelEspecializado = React.lazy(() => import("./pages/PainelEspecializado.jsx"));
const carregandoPainel = <p className="saude-page" role="status">Carregando painel…</p>;

function ErrorFallback({ error }) {
  // Fallback component for error handling
  const message =
    error?.message || (typeof error === "string" ? error : "Erro desconhecido");
  return (
    <div
      style={{
        padding: 24,
        fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Arial",
      }}
    >
      <h1>⚠️ Ocorreu um erro</h1>
      <p style={{ opacity: 0.8 }}>Copie os detalhes abaixo se precisar:</p>
      <pre
        style={{
          whiteSpace: "pre-wrap",
          background: "#111",
          color: "#0f0",
          padding: 16,
          borderRadius: 12,
          overflowX: "auto",
        }}
      >
        {String(message)}{"\n\n"}
        {error?.stack || ""}
      </pre>
      <button onClick={() => (window.location.href = "/")} style={{ marginTop: 12 }}>
        Voltar para o início
      </button>
    </div>
  );
}

// Define para onde cada tipo de usuário vai após login
function HomeByRole() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.tipo === "SECUNDARIO") return <Navigate to="/servicos" replace />;
  if (user.tipo === "PRIMARIO" || user.tipo === "ADMIN")
    return <Navigate to="/painel" replace />;
  // New user types
  if (["FISIOTERAPIA", "NUTRICIONISTA", "PSICOLOGO", "CRAS", "MEDICAMENTOS"].includes(user.tipo))
    return <Navigate to="/painel-especializado" replace />;
  return <Navigate to="/perfil" replace />;
}

function App() {
  const { initTheme } = useTheme();

  React.useEffect(() => {
    initTheme();
  }, [initTheme]);

  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  );
}

const router = createBrowserRouter([
  {
    element: <App />,
    errorElement: <ErrorFallback />,
    children: [
      // 🔹 Redireciona raiz "/" para /login automaticamente
      { index: true, element: <Navigate to="/login" replace /> },

      // 🔹 Rotas públicas
      { path: "/login", element: <Login /> },
      { path: "/register", element: <Register /> },
      { path: "/forgot", element: <Forgot /> },
      { path: "/reset", element: <Reset /> },

      // 🔹 Área protegida
      {
        path: "/",
        element: (
          <ProtectedRoute roles={["ADMIN", "PRIMARIO", "SECUNDARIO", "FISIOTERAPIA", "NUTRICIONISTA", "PSICOLOGO", "CRAS", "MEDICAMENTOS"]}>
            <Layout />
          </ProtectedRoute>
        ),
        children: [
          { path: "home", element: <HomeByRole /> },
          { path: "suporte", element: <Support /> },

          {
            path: "servicos",
            element: (
              <ProtectedRoute roles={["SECUNDARIO"]}>
                <Servicos />
              </ProtectedRoute>
            ),
          },
          {
            path: "lista-servicos",
            element: (
              <ProtectedRoute roles={["SECUNDARIO"]}>
                <ServicesList />
              </ProtectedRoute>
            ),
          },
          {
            path: "unidades",
            element: (
              <ProtectedRoute roles={["SECUNDARIO"]}>
                <Units />
              </ProtectedRoute>
            ),
          },
          {
            path: "exames",
            element: (
              <ProtectedRoute roles={["SECUNDARIO"]}>
                <Exams />
              </ProtectedRoute>
            ),
          },
          {
            path: "solicitacoes",
            element: (
              <ProtectedRoute roles={["SECUNDARIO"]}>
                <Solicitacoes />
              </ProtectedRoute>
            ),
          },
          {
            path: "minhas",
            element: (
              <ProtectedRoute roles={["SECUNDARIO"]}>
                <MinhasSolicitacoes />
              </ProtectedRoute>
            ),
          },
          {
            path: "painel",
            element: (
              <ProtectedRoute roles={["ADMIN", "PRIMARIO"]}>
                <React.Suspense fallback={carregandoPainel}><Painel /></React.Suspense>
              </ProtectedRoute>
            ),
          },
          {
            path: "painel-especializado",
            element: (
              <ProtectedRoute roles={["FISIOTERAPIA", "NUTRICIONISTA", "PSICOLOGO", "CRAS", "MEDICAMENTOS"]}>
                <React.Suspense fallback={carregandoPainel}><PainelEspecializado /></React.Suspense>
              </ProtectedRoute>
            ),
          },
          {
            path: "historico",
            element: (
              <ProtectedRoute roles={["ADMIN", "PRIMARIO", "SECUNDARIO", "FISIOTERAPIA", "NUTRICIONISTA", "PSICOLOGO", "CRAS", "MEDICAMENTOS"]}>
                <Historico />
              </ProtectedRoute>
            ),
          },
          {
            path: "perfil",
            element: (
              <ProtectedRoute roles={["ADMIN", "PRIMARIO", "SECUNDARIO", "FISIOTERAPIA", "NUTRICIONISTA", "PSICOLOGO", "CRAS", "MEDICAMENTOS"]}>
                <Perfil />
              </ProtectedRoute>
            ),
          },
          {
            path: "register-admin",
            element: (
              <ProtectedRoute roles={["ADMIN", "PRIMARIO"]}>
                <AdminRegister />
              </ProtectedRoute>
            ),
          },
          {
            path: "gerenciar-usuarios",
            element: (
              <ProtectedRoute roles={["ADMIN"]}>
                <GerenciarUsuarios />
              </ProtectedRoute>
            ),
          },
          // New routes for specialized services
          {
            path: "fisioterapia",
            element: (
              <ProtectedRoute roles={["FISIOTERAPIA"]}>
                <Fisioterapia />
              </ProtectedRoute>
            ),
          },
          {
            path: "nutricionista",
            element: (
              <ProtectedRoute roles={["NUTRICIONISTA"]}>
                <Nutricionista />
              </ProtectedRoute>
            ),
          },
          {
            path: "psicologo",
            element: (
              <ProtectedRoute roles={["PSICOLOGO"]}>
                <Psicologo />
              </ProtectedRoute>
            ),
          },
          {
            path: "cras",
            element: (
              <ProtectedRoute roles={["CRAS"]}>
                <Cras />
              </ProtectedRoute>
            ),
          },
          {
            path: "medicamentos",
            element: (
              <ProtectedRoute roles={["MEDICAMENTOS"]}>
                <Medicamentos />
              </ProtectedRoute>
            ),
          },
        ],
      },
    ],
  },
]);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);
