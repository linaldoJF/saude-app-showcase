import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../stores/auth-context.js";

// 🔹 Componente para proteger rotas por login e tipo de usuário
export default function ProtectedRoute({ roles = [], children }) {
  const { user, loading } = useAuth();

  // Enquanto o estado de autenticação é carregado (evita piscar tela branca)
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50 text-gray-600">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-t-4 border-blue-500 mx-auto mb-3"></div>
          <p>Carregando...</p>
        </div>
      </div>
    );
  }

  // Se não estiver logado → volta para login
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Se o tipo de usuário não for permitido → bloqueia
  if (roles.length > 0 && !roles.includes(user.tipo)) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <div className="text-center max-w-md p-6 bg-white rounded-2xl shadow-md">
          <h1 className="text-2xl font-semibold text-red-600 mb-2">Acesso Negado</h1>
          <p className="text-gray-600 mb-4">
            Você não tem permissão para acessar esta página.
          </p>
          <button
            onClick={() => (window.location.href = "/")}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
          >
            Voltar
          </button>
        </div>
      </div>
    );
  }

  // 🔹 Se tiver permissão, renderiza a rota normalmente
  return children ? children : <Outlet />;
}