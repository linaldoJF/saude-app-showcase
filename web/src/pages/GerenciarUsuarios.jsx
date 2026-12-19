import { validatePassword } from "../utils/security.js";
import Dialogo from "../components/Dialogo.jsx";
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../stores/auth-context.js";
import api from "../lib/api";
import {
  Search,
  X,
  Save,
  Lock,
  Power,
  Trash2,
  Edit2,
  User,
  CheckCircle,
  XCircle,
  Eye,
  EyeOff,
  MoreVertical,
} from "lucide-react";

const UNIDADES = [
  { key: "UNIDADE_1", label: "Unidade Básica Belo Jardim" },
  { key: "UNIDADE_2", label: "Unidade Básica Mangueira" },
  { key: "UNIDADE_3", label: "Unidade Básica Aristheu" },
];

const TIPO_LABELS = {
  ADMIN: "Administrador",
  PRIMARIO: "Primário",
  SECUNDARIO: "Secundário",
  FISIOTERAPIA: "Fisioterapia",
  NUTRICIONISTA: "Nutricionista",
  PSICOLOGO: "Psicólogo",
  CRAS: "CRAS",
  MEDICAMENTOS: "Medicamentos",
};

export default function GerenciarUsuarios() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchedTerm, setSearchedTerm] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [passwordForm, setPasswordForm] = useState({ novaSenha: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [msg, setMsg] = useState({ text: "", type: "" });
  const [erroDialogo, setErroDialogo] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [openMenuId, setOpenMenuId] = useState(null);
  const menuTriggerRef = useRef(null);
  const retornoDialogoRef = useRef(null);

  useEffect(() => {
    if (!user || user.tipo !== "ADMIN") {
      navigate("/servicos");
    }
  }, [user, navigate]);

  async function handleSearch() {
    if (!searchTerm.trim()) return;
    
    setLoading(true);
    try {
      const { data } = await api.get(`/usuarios?q=${encodeURIComponent(searchTerm)}`);
      setSearchResults(data);
      setSearchedTerm(searchTerm);
    } catch (err) {
      console.error(err);
      setMsg({ text: "Erro ao buscar usuários", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  function openEditModal(usuario, acionador) {
    retornoDialogoRef.current = acionador;
    setSelectedUser(usuario);
    setEditForm({
      nome: usuario.nome || "",
      email: usuario.email || "",
      login: usuario.login || "",
      telefone: usuario.telefone || "",
      cpf: usuario.cpf || "",
      endereco: usuario.endereco || "",
      unidadeSaude: usuario.unidadeSaude || "",
      tipo: usuario.tipo || "SECUNDARIO",
    });
    setShowEditModal(true);
    setErroDialogo("");
    setMsg({ text: "", type: "" });
  }

  async function handleSaveEdit() {
    setErroDialogo("");
    setSalvando(true);
    try {
      const { tipo, ...dados } = editForm;
      if (tipo !== selectedUser.tipo) dados.tipo = tipo;
      await api.patch(`/usuarios/${selectedUser.id}`, dados);
      setMsg({ text: "Usuário atualizado com sucesso!", type: "success" });
      setShowEditModal(false);
      handleSearch();
    } catch (err) {
      setErroDialogo(err?.response?.data?.message || "Erro ao atualizar");
    } finally {
      setSalvando(false);
    }
  }

  function openPasswordModal(usuario, acionador) {
    retornoDialogoRef.current = acionador;
    setSelectedUser(usuario);
    setPasswordForm({ novaSenha: "" });
    setShowPasswordModal(true);
    setShowPassword(false);
    setErroDialogo("");
    setMsg({ text: "", type: "" });
  }

  async function handleSavePassword() {
    const validation = validatePassword(passwordForm.novaSenha);
    if (!validation.isValid) {
      setErroDialogo(validation.errors.join(". "));
      return;
    }

    setErroDialogo("");
    setSalvando(true);
    try {
      await api.patch(`/usuarios/${selectedUser.id}/senha`, passwordForm);
      setMsg({ text: "Senha alterada com sucesso!", type: "success" });
      setShowPasswordModal(false);
    } catch (err) {
      setErroDialogo(err?.response?.data?.message || "Erro ao alterar senha");
    } finally {
      setSalvando(false);
    }
  }

  async function handleToggleStatus(usuario) {
    if (!confirm(`${usuario.ativo ? 'Desativar' : 'Ativar'} usuário ${usuario.nome}?`)) return;

    try {
      await api.patch(`/usuarios/${usuario.id}/ativo`, { ativo: !usuario.ativo });
      setMsg({ text: `Usuário ${usuario.ativo ? 'desativado' : 'ativado'}!`, type: "success" });
      handleSearch();
    } catch (err) {
      setMsg({ text: err?.response?.data?.message || "Erro ao alterar status", type: "error" });
    }
  }

  async function handleDelete(usuario) {
    if (!confirm(`DELETAR usuário ${usuario.nome}? Esta ação não pode ser desfeita!`)) return;

    try {
      await api.delete(`/usuarios/${usuario.id}`);
      setMsg({ text: "Usuário deletado!", type: "success" });
      handleSearch();
    } catch (err) {
      setMsg({ text: err?.response?.data?.message || "Erro ao deletar", type: "error" });
    }
  }

  return (
    <div className="saude-page">
      <div className="saude-page-title">
        <h1>Gerenciar usuários</h1>
        <p>Busque e edite usuários do sistema.</p>
      </div>

      {/* Mensagem */}
      {msg.text && (
        <div role={msg.type === "success" ? "status" : "alert"} className={`flex items-center gap-3 p-4 mb-4 rounded-xl ${
          msg.type === "error" 
            ? "bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400"
            : "bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400"
        }`}>
          {msg.type === "error" ? <XCircle size={20} /> : <CheckCircle size={20} />}
          <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{msg.text}</span>
        </div>
      )}

      {/* Search Card */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-lg border border-gray-100 dark:border-zinc-800 p-4 sm:p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
          <Search size={20} className="text-sky-500" />
          Buscar Usuário
        </h2>
        
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              aria-label="Nome, e-mail, CPF ou telefone"
              placeholder="Nome, e-mail, CPF ou telefone"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !loading && handleSearch()}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none transition-all text-gray-800 dark:text-white placeholder-gray-400"
            />
          </div>
          <button
            onClick={handleSearch}
            disabled={loading || !searchTerm.trim()}
            className="px-6 py-3 bg-gradient-to-r from-sky-500 to-sky-500 hover:from-sky-600 hover:to-sky-600 text-white font-medium rounded-xl shadow-lg shadow-sky-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Buscando..." : "Buscar"}
          </button>
        </div>
      </div>

      {/* Results */}
      {loading && <p role="status" className="saude-empty">Buscando usuários…</p>}
      {searchedTerm !== null && (searchResults.length > 0 || !loading) && (
        <div className="space-y-3">
          {searchResults.length === 0 ? (
            <div className="text-center py-12 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-100 dark:border-zinc-800">
              <User size={48} className="mx-auto text-gray-300 dark:text-zinc-600 mb-3" />
              <p className="px-4 text-gray-500 dark:text-gray-400 [overflow-wrap:anywhere]">Nenhum usuário encontrado para "{searchedTerm}"</p>
            </div>
          ) : (
            <>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                {searchResults.length} usuário(s) encontrado(s)
              </p>
              
              {searchResults.map((usuario) => (
                <div
                  key={usuario.id}
                  className="bg-white dark:bg-zinc-900 rounded-2xl shadow-lg border border-gray-100 dark:border-zinc-800 p-4 hover:border-sky-300 dark:hover:border-sky-700 transition-all"
                  onKeyDown={(event) => {
                    if (openMenuId === usuario.id && event.key === "Escape") {
                      menuTriggerRef.current?.focus();
                      setOpenMenuId(null);
                    }
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
                    {/* User Info */}
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-sky-100 to-sky-100 dark:from-sky-900/30 dark:to-sky-900/30 flex items-center justify-center text-sky-600 dark:text-sky-400 font-bold text-base sm:text-lg flex-shrink-0">
                        {usuario.nome?.charAt(0).toUpperCase() || "?"}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-gray-800 dark:text-white [overflow-wrap:anywhere] sm:truncate">{usuario.nome || "Sem nome"}</h3>
                        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 [overflow-wrap:anywhere] sm:truncate">{usuario.email}</p>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span className={`text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 rounded-full font-medium ${
                            usuario.tipo === "ADMIN" ? "bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300" :
                            usuario.tipo === "PRIMARIO" ? "bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300" :
                            "bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300"
                          }`}>
                            {TIPO_LABELS[usuario.tipo] || usuario.tipo}
                          </span>
                          <span className={`text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 rounded-full font-medium ${
                            usuario.ativo 
                              ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300"
                              : "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300"
                          }`}>
                            {usuario.ativo ? "Ativo" : "Inativo"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      ref={openMenuId === usuario.id ? menuTriggerRef : null}
                      type="button"
                      title="Ações do usuário"
                      aria-label={`Ações do usuário: ${usuario.nome || usuario.email || "sem identificação"}`}
                      aria-expanded={openMenuId === usuario.id}
                      aria-controls={`acoes-usuario-${usuario.id}`}
                      onClick={(event) => {
                        event.currentTarget.focus();
                        setOpenMenuId(openMenuId === usuario.id ? null : usuario.id);
                      }}
                      className="grid shrink-0 place-items-center p-2 bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-400 rounded-lg hover:bg-gray-200 dark:hover:bg-zinc-700 transition-colors sm:hidden"
                    >
                      <MoreVertical size={20} />
                    </button>

                    <div
                      id={`acoes-usuario-${usuario.id}`}
                      className={`${openMenuId === usuario.id ? "flex" : "hidden"} basis-full flex-col gap-1.5 sm:flex sm:shrink-0 sm:basis-auto sm:flex-row sm:items-center`}
                    >
                      <button
                        onClick={(event) => {
                          const acionador = menuTriggerRef.current?.offsetWidth ? menuTriggerRef.current : event.currentTarget;
                          openEditModal(usuario, acionador);
                          setOpenMenuId(null);
                        }}
                        className="flex items-center gap-3 p-2 text-left sm:justify-center bg-sky-50 dark:bg-sky-900/20 text-sky-600 dark:text-sky-400 rounded-lg hover:bg-sky-100 dark:hover:bg-sky-900/30 transition-colors"
                        title="Editar"
                      >
                        <Edit2 size={16} />
                        <span className="sm:sr-only">Editar</span>
                      </button>
                      <button
                        onClick={(event) => {
                          const acionador = menuTriggerRef.current?.offsetWidth ? menuTriggerRef.current : event.currentTarget;
                          openPasswordModal(usuario, acionador);
                          setOpenMenuId(null);
                        }}
                        className="flex items-center gap-3 p-2 text-left sm:justify-center bg-sky-50 dark:bg-sky-900/20 text-sky-600 dark:text-sky-400 rounded-lg hover:bg-sky-100 dark:hover:bg-sky-900/30 transition-colors"
                        title="Alterar Senha"
                      >
                        <Lock size={16} />
                        <span className="sm:sr-only">Alterar Senha</span>
                      </button>
                      <button
                        onClick={() => {
                          handleToggleStatus(usuario);
                          menuTriggerRef.current?.focus();
                          setOpenMenuId(null);
                        }}
                        className={`flex items-center gap-3 p-2 text-left rounded-lg transition-colors sm:justify-center ${
                          usuario.ativo 
                            ? "bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400 hover:bg-yellow-100 dark:hover:bg-yellow-900/30"
                            : "bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/30"
                        }`}
                        title={usuario.ativo ? "Desativar" : "Ativar"}
                      >
                        <Power size={16} />
                        <span className="sm:sr-only">{usuario.ativo ? "Desativar" : "Ativar"}</span>
                      </button>
                      <button
                        onClick={() => {
                          handleDelete(usuario);
                          menuTriggerRef.current?.focus();
                          setOpenMenuId(null);
                        }}
                        className="flex items-center gap-3 p-2 text-left sm:justify-center bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                        title="Deletar"
                      >
                        <Trash2 size={16} />
                        <span className="sm:sr-only">Deletar</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {/* Instrução inicial */}
      {!loading && searchedTerm === null && (
        <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-white dark:from-zinc-900 dark:to-zinc-800 rounded-2xl border-2 border-dashed border-gray-200 dark:border-zinc-700">
          <div className="inline-flex p-4 bg-sky-100 dark:bg-sky-900/30 rounded-full mb-4">
            <Search size={40} className="text-sky-500" />
          </div>
          <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-2">Busque um usuário</h3>
          <p className="text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
            Digite o nome, email, CPF ou telefone do usuário que deseja gerenciar
          </p>
        </div>
      )}

      {/* Modal Editar */}
      {showEditModal && selectedUser && (
        <Dialogo fechar={() => { if (!salvando) setShowEditModal(false); }} tituloId="editar-usuario" largura="max-w-lg" retornoRef={retornoDialogoRef}>
          <div className="saude-gestao-dialog bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl max-w-lg w-full animate-in zoom-in-95 duration-200">
            <div className="shrink-0 rounded-t-3xl bg-gradient-to-r from-sky-500 to-cyan-500 p-4 sm:p-6 text-white">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <Edit2 size={24} className="shrink-0" />
                  <div className="min-w-0">
                    <h2 id="editar-usuario" className="text-xl font-bold">Editar Usuário</h2>
                    <p className="text-sm opacity-90 [overflow-wrap:anywhere]">{selectedUser.nome}</p>
                  </div>
                </div>
                <button aria-label="Fechar diálogo" disabled={salvando} onClick={() => setShowEditModal(false)} className="grid shrink-0 place-items-center p-2 hover:bg-white/20 rounded-xl transition-colors">
                  <X size={24} />
                </button>
              </div>
            </div>
            
            <div className="min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="gerenciarusuarios-campo-1" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nome</label>
                  <input id="gerenciarusuarios-campo-1"
                    type="text"
                    value={editForm.nome}
                    onChange={(e) => setEditForm({ ...editForm, nome: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-sky-500 outline-none text-gray-800 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="gerenciarusuarios-campo-2" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                  <input id="gerenciarusuarios-campo-2"
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-sky-500 outline-none text-gray-800 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="gerenciarusuarios-campo-3" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Telefone</label>
                  <input id="gerenciarusuarios-campo-3"
                    type="tel"
                    value={editForm.telefone}
                    onChange={(e) => setEditForm({ ...editForm, telefone: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-sky-500 outline-none text-gray-800 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="gerenciarusuarios-campo-4" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">CPF</label>
                  <input id="gerenciarusuarios-campo-4"
                    type="text"
                    inputMode="numeric"
                    value={editForm.cpf}
                    onChange={(e) => setEditForm({ ...editForm, cpf: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-sky-500 outline-none text-gray-800 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="gerenciarusuarios-campo-5" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Login</label>
                  <input id="gerenciarusuarios-campo-5"
                    type="text"
                    value={editForm.login}
                    onChange={(e) => setEditForm({ ...editForm, login: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-sky-500 outline-none text-gray-800 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="gerenciarusuarios-campo-6" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Endereço</label>
                  <input id="gerenciarusuarios-campo-6"
                    type="text"
                    value={editForm.endereco}
                    onChange={(e) => setEditForm({ ...editForm, endereco: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-sky-500 outline-none text-gray-800 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="gerenciarusuarios-campo-7" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tipo</label>
                  <select id="gerenciarusuarios-campo-7"
                    value={editForm.tipo}
                    onChange={(e) => setEditForm({ ...editForm, tipo: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-sky-500 outline-none text-gray-800 dark:text-white cursor-pointer"
                  >
                    <option value="SECUNDARIO">Secundário</option>
                    <option value="PRIMARIO">Primário</option>
                    <option value="ADMIN">Administrador</option>
                    <option value="FISIOTERAPIA">Fisioterapia</option>
                    <option value="NUTRICIONISTA">Nutricionista</option>
                    <option value="PSICOLOGO">Psicólogo</option>
                    <option value="CRAS">CRAS</option>
                    <option value="MEDICAMENTOS">Medicamentos</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="gerenciarusuarios-campo-8" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Unidade</label>
                  <select id="gerenciarusuarios-campo-8"
                    value={editForm.unidadeSaude}
                    onChange={(e) => setEditForm({ ...editForm, unidadeSaude: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-sky-500 outline-none text-gray-800 dark:text-white cursor-pointer"
                  >
                    <option value="">Nenhuma</option>
                    {UNIDADES.map((u) => (
                      <option key={u.key} value={u.key}>{u.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {erroDialogo && <p role="alert" className="saude-error mx-4 mb-4 max-h-[25dvh] shrink-0 overflow-y-auto [overflow-wrap:anywhere]">{erroDialogo}</p>}
            <div className="flex shrink-0 gap-3 p-4 border-t border-gray-100 dark:border-zinc-800">
              <button
                onClick={() => setShowEditModal(false)}
                disabled={salvando}
                className="flex-1 py-3 text-gray-500 hover:text-gray-800 dark:hover:text-gray-300 font-medium rounded-xl hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveEdit}
                disabled={salvando}
                className="flex-1 py-3 bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-600 hover:to-cyan-600 text-white font-medium rounded-xl shadow-lg shadow-sky-500/30 transition-all flex items-center justify-center gap-2"
              >
                <Save size={18} />
                {salvando ? "Salvando…" : "Salvar"}
              </button>
            </div>
          </div>
        </Dialogo>
      )}

      {/* Modal Alterar Senha */}
      {showPasswordModal && selectedUser && (
        <Dialogo fechar={() => { if (!salvando) setShowPasswordModal(false); }} tituloId="alterar-senha" retornoRef={retornoDialogoRef}>
          <div className="saude-gestao-dialog bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl max-w-md w-full animate-in zoom-in-95 duration-200">
            <div className="shrink-0 rounded-t-3xl bg-gradient-to-r from-sky-500 to-sky-500 p-4 sm:p-6 text-white">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <Lock size={24} className="shrink-0" />
                  <div className="min-w-0">
                    <h2 id="alterar-senha" className="text-xl font-bold">Alterar Senha</h2>
                    <p className="text-sm opacity-90 [overflow-wrap:anywhere]">{selectedUser.nome}</p>
                  </div>
                </div>
                <button aria-label="Fechar diálogo" disabled={salvando} onClick={() => setShowPasswordModal(false)} className="grid shrink-0 place-items-center p-2 hover:bg-white/20 rounded-xl transition-colors">
                  <X size={24} />
                </button>
              </div>
            </div>
            
            <div className="min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">
              <label htmlFor="gerenciarusuarios-campo-9" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nova Senha</label>
              <div className="relative">
                <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input id="gerenciarusuarios-campo-9"
                  type={showPassword ? "text" : "password"}
                  value={passwordForm.novaSenha}
                  onChange={(e) => setPasswordForm({ novaSenha: e.target.value })}
                  placeholder="Mínimo 8 caracteres"
                  className="w-full pl-12 pr-14 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-sky-500 outline-none text-gray-800 dark:text-white"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-1 top-1/2 grid -translate-y-1/2 place-items-center rounded-lg text-gray-400 hover:text-sky-500 transition-colors"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {erroDialogo && <p role="alert" className="saude-error mx-4 mb-4 max-h-[25dvh] shrink-0 overflow-y-auto [overflow-wrap:anywhere]">{erroDialogo}</p>}
            <div className="flex shrink-0 gap-3 p-4 border-t border-gray-100 dark:border-zinc-800">
              <button
                onClick={() => setShowPasswordModal(false)}
                disabled={salvando}
                className="flex-1 py-3 text-gray-500 hover:text-gray-800 dark:hover:text-gray-300 font-medium rounded-xl hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleSavePassword}
                disabled={salvando}
                className="flex-1 py-3 bg-gradient-to-r from-sky-500 to-sky-500 hover:from-sky-600 hover:to-sky-600 text-white font-medium rounded-xl shadow-lg shadow-sky-500/30 transition-all flex items-center justify-center gap-2"
              >
                <Lock size={18} />
                {salvando ? "Salvando…" : "Alterar"}
              </button>
            </div>
          </div>
        </Dialogo>
      )}
    </div>
  );
}
