import { useEffect, useState } from "react";
import api from "../lib/api";
import { useAuth } from "../stores/auth-context.js";
import { useTheme } from "../stores/theme.jsx";
import { useNavigate } from "react-router-dom";
import { User, MapPin, Phone, Mail, Save, LogOut, Sun, Moon, Building2, Bell, Send } from "lucide-react";
import { formatPhoneNumber, validatePhoneNumber } from "../utils/phone";

export default function Perfil() {
  const { user, logout, updatePerfil } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    nome: "",
    cpf: "",
    endereco: "",
    telefone: "",
    email: "",
    unidadeSaude: "",
    notificacoesSMS: true,
    notificacoesWhatsApp: true,
  });
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(false);
  const [testNotificationLoading, setTestNotificationLoading] = useState(false);
  const [saindo, setSaindo] = useState(false);

  // Carrega dados do usuário logado
  useEffect(() => {
    if (user) {
      setForm({
        nome: user.nome || "",
        cpf: user.cpf || "",
        endereco: user.endereco || "",
        telefone: user.telefone || "",
        email: user.email || "",
        unidadeSaude: user.unidadeSaude || "",
        notificacoesSMS: user.notificacoesSMS !== false, // Default to true
        notificacoesWhatsApp: user.notificacoesWhatsApp !== false, // Default to true
      });
    }
  }, [user]);

  function setField(field, value) {
    if (field === "telefone") {
      setForm((prev) => ({ ...prev, [field]: formatPhoneNumber(value) }));
    } else {
      setForm((prev) => ({ ...prev, [field]: value }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMsg(null);
    setLoading(true);

    // Validação de telefone
    if (form.telefone && !validatePhoneNumber(form.telefone)) {
      setMsg({ erro: true, texto: "Número de telefone inválido. Use o formato (XX) XXXXX-XXXX" });
      setLoading(false);
      return;
    }

    try {
      const updateData = {
        nome: form.nome,
        cpf: form.cpf,
        endereco: form.endereco,
        telefone: form.telefone,
        unidadeSaude: form.unidadeSaude,
        email: form.email,
        notificacoesSMS: form.notificacoesSMS,
        notificacoesWhatsApp: form.notificacoesWhatsApp,
      };
      
      await updatePerfil(updateData);
      setMsg({ texto: "Perfil atualizado com sucesso!" });
    } catch (err) {
      console.error(err);
      setMsg({ erro: true, texto: err?.response?.data?.message || "Erro ao atualizar perfil." });
    } finally {
      setLoading(false);
    }
  }

  // Function to send test push notification
  async function sendTestNotification() {
    setTestNotificationLoading(true);
    try {
      const response = await api.post("/auth/test-push-notification");
      setMsg({ texto: response.data.message });
    } catch (err) {
      console.error(err);
      setMsg({ erro: true, texto: err?.response?.data?.message || "Erro ao enviar notificação de teste." });
    } finally {
      setTestNotificationLoading(false);
    }
  }

  async function handleLogout() {
    setSaindo(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch {
      setMsg({ erro: true, texto: "Não foi possível encerrar a sessão. Tente novamente." });
    } finally {
      setSaindo(false);
    }
  }

  if (!user) return <div role="status" className="saude-empty">Carregando...</div>;
  const podeEditarUnidade = user.tipo === "ADMIN" || (user.tipo === "SECUNDARIO" && !user.unidadeSaude);

  return (
    <div className="saude-page max-w-4xl">
      <div className="saude-page-title">
        <h1>Meu perfil</h1>
        <p>Gerencie suas informações pessoais.</p>
      </div>
      <div className="card">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label htmlFor="perfil-campo-1" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Nome Completo</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input id="perfil-campo-1"
                  className={`w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all text-gray-900 dark:text-white ${user.tipo === 'SECUNDARIO' ? 'opacity-60 cursor-not-allowed' : ''}`}
                  value={form.nome || ""}
                  onChange={(e) => setField("nome", e.target.value)}
                  required
                  disabled={user.tipo === 'SECUNDARIO'}
                />
              </div>
            </div>

            <div>
              <label htmlFor="perfil-campo-2" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">CPF</label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">CPF</div>
                <input id="perfil-campo-2"
                  className="w-full pl-10 pr-4 py-3 bg-gray-100 dark:bg-zinc-800/50 border border-gray-200 dark:border-zinc-700 rounded-xl text-gray-500 dark:text-gray-400 cursor-not-allowed"
                  value={form.cpf || ""}
                  onChange={(e) => setField("cpf", e.target.value)}
                  disabled
                />
              </div>
            </div>

            <div>
              <label htmlFor="perfil-campo-3" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Telefone</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input id="perfil-campo-3"
                  type="tel"
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all text-gray-900 dark:text-white"
                  value={form.telefone || ""}
                  onChange={(e) => setField("telefone", e.target.value)}
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="perfil-campo-4" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Endereço</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input id="perfil-campo-4"
                  className={`w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all text-gray-900 dark:text-white ${user.tipo === 'SECUNDARIO' ? 'opacity-60 cursor-not-allowed' : ''}`}
                  value={form.endereco || ""}
                  onChange={(e) => setField("endereco", e.target.value)}
                  disabled={user.tipo === 'SECUNDARIO'}
                />
              </div>
            </div>

            <div>
              <label htmlFor="perfil-campo-5" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">E-mail</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input id="perfil-campo-5"
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all text-gray-900 dark:text-white"
                  type="email"
                  value={form.email || ""}
                  onChange={(e) => setField("email", e.target.value)}
                />
              </div>
            </div>

            <div>
              <label htmlFor="perfil-campo-6" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Unidade de Saúde</label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <select id="perfil-campo-6"
                  className={`w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all text-gray-900 dark:text-white ${!podeEditarUnidade ? 'bg-gray-100 dark:bg-zinc-800/50 cursor-not-allowed' : ''}`}
                  value={form.unidadeSaude || ""}
                  onChange={(e) => setField("unidadeSaude", e.target.value)}
                  disabled={!podeEditarUnidade}
                >
                  <option value="" disabled>Selecione a unidade</option>
                  <option value="UNIDADE_1">Unidade Básica Belo Jardim</option>
                  <option value="UNIDADE_2">Unidade Básica Mangueira</option>
                  <option value="UNIDADE_3">Unidade Básica Aristheu</option>
                </select>
              </div>
            </div>

            {/* Notification Preferences Section */}
            <div className="md:col-span-2">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Bell size={20} className="text-blue-500" />
                Preferências de Notificação
              </h3>
              
              <div className="bg-gray-50 dark:bg-zinc-800/50 rounded-xl p-4 space-y-4">
                <label htmlFor="perfil-notificacoes-sms" className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
                  <span className="min-w-0">
                    <span id="perfil-notificacoes-sms-titulo" className="block font-medium text-gray-900 dark:text-white">Notificações por SMS</span>
                    <span id="perfil-notificacoes-sms-descricao" className="block text-sm text-gray-500 dark:text-gray-400">
                      Receber atualizações de status por mensagens de texto
                    </span>
                  </span>
                  <span className="relative grid h-6 w-12 shrink-0 items-center">
                    <input
                      id="perfil-notificacoes-sms"
                      type="checkbox"
                      className="peer sr-only"
                      aria-labelledby="perfil-notificacoes-sms-titulo"
                      aria-describedby="perfil-notificacoes-sms-descricao"
                      checked={form.notificacoesSMS}
                      onChange={(e) => setForm(prev => ({ ...prev, notificacoesSMS: e.target.checked }))}
                    />
                    <span
                      className={`block w-12 h-6 rounded-full transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--color-focus)] ${form.notificacoesSMS ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'}`}
                    />
                    <span
                      className={`absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${form.notificacoesSMS ? 'transform translate-x-6' : ''}`}
                    />
                  </span>
                </label>
                
                <label htmlFor="perfil-notificacoes-whatsapp" className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
                  <span className="min-w-0">
                    <span id="perfil-notificacoes-whatsapp-titulo" className="block font-medium text-gray-900 dark:text-white">Notificações por WhatsApp</span>
                    <span id="perfil-notificacoes-whatsapp-descricao" className="block text-sm text-gray-500 dark:text-gray-400">
                      Receber atualizações de status pelo WhatsApp
                    </span>
                  </span>
                  <span className="relative grid h-6 w-12 shrink-0 items-center">
                    <input
                      id="perfil-notificacoes-whatsapp"
                      type="checkbox"
                      className="peer sr-only"
                      aria-labelledby="perfil-notificacoes-whatsapp-titulo"
                      aria-describedby="perfil-notificacoes-whatsapp-descricao"
                      checked={form.notificacoesWhatsApp}
                      onChange={(e) => setForm(prev => ({ ...prev, notificacoesWhatsApp: e.target.checked }))}
                    />
                    <span
                      className={`block w-12 h-6 rounded-full transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--color-focus)] ${form.notificacoesWhatsApp ? 'bg-green-600' : 'bg-gray-300 dark:bg-gray-600'}`}
                    />
                    <span
                      className={`absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${form.notificacoesWhatsApp ? 'transform translate-x-6' : ''}`}
                    />
                  </span>
                </label>
                
                {(!form.notificacoesSMS && !form.notificacoesWhatsApp) && (
                  <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-400 rounded-lg text-sm">
                    Todas as notificações estão desativadas. Você não receberá atualizações automáticas sobre suas solicitações.
                  </div>
                )}
                
                {/* Test Push Notification Button */}
                <div className="pt-4 border-t border-gray-200 dark:border-zinc-700">
                  <button
                    type="button"
                    onClick={sendTestNotification}
                    disabled={testNotificationLoading}
                    className="flex min-h-11 items-center gap-2 px-4 py-2 text-left bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
                  >
                    <Send size={16} className="shrink-0" />
                    {testNotificationLoading ? "Enviando..." : "Enviar Notificação de Teste"}
                  </button>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                    Envie uma notificação de teste para verificar se as notificações push estão funcionando.
                  </p>
                </div>
              </div>
            </div>

          </div>

          {msg?.texto && (
            <p role={msg.erro ? "alert" : "status"} className={`[overflow-wrap:anywhere] ${msg.erro
              ? "saude-error"
              : "p-4 rounded-xl bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border border-green-100 dark:border-green-900/30"
              }`}>
              {msg.texto}
            </p>
          )}

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-blue-500/30 active:scale-[0.98]"
            disabled={loading}
          >
            <Save size={20} />
            {loading ? "Salvando..." : "Salvar Alterações"}
          </button>
        </form>

        {/* Configurações Adicionais (Mobile Only for Secondary Users mostly) */}
        <div className="mt-10 pt-8 border-t border-gray-100 dark:border-zinc-800">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Configurações</h2>
          <div className="space-y-3">
            <button
              onClick={toggleTheme}
              className="w-full flex items-center justify-between p-4 bg-gray-50 dark:bg-zinc-800 rounded-xl hover:bg-gray-100 dark:hover:bg-zinc-700 transition-colors"
            >
              <div className="flex items-center gap-3">
                {theme === 'dark' ? <Sun size={20} className="text-orange-500" /> : <Moon size={20} className="text-blue-600" />}
                <span className="font-medium text-gray-700 dark:text-gray-200">
                  {theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}
                </span>
              </div>
              <div className={`w-10 h-6 rounded-full p-1 transition-colors ${theme === 'dark' ? 'bg-blue-600' : 'bg-gray-300'}`}>
                <div className={`w-4 h-4 rounded-full bg-white transition-transform ${theme === 'dark' ? 'translate-x-4' : ''}`} />
              </div>
            </button>

            <button
              onClick={handleLogout}
              disabled={saindo}
              className="w-full flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/10 text-red-600 rounded-xl hover:bg-red-100 dark:hover:bg-red-900/20 transition-colors font-medium"
            >
              <LogOut size={20} />
              Sair da Conta
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
