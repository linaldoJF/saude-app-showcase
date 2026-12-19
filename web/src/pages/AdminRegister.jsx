import { useState } from "react";
import api from "../lib/api";
import { formatPhoneNumber, validatePhoneNumber } from "../utils/phone";
import { UserPlus, User, Mail, Lock, Phone, MapPin, Building, Eye, EyeOff, CheckCircle, XCircle } from "lucide-react";

const UNIDADES = [
    { key: "UNIDADE_1", label: "Unidade Básica Belo Jardim" },
    { key: "UNIDADE_2", label: "Unidade Básica Mangueira" },
    { key: "UNIDADE_3", label: "Unidade Básica Aristheu" },
];

export default function AdminRegister() {
    const [form, setForm] = useState({
        nome: "",
        cpf: "",
        endereco: "",
        telefone: "",
        email: "",
        login: "",
        senha: "",
        tipo: "SECUNDARIO",
        unidadeSaude: "",
        notificacoesSMS: true,
        notificacoesWhatsApp: true,
    });
    const [msg, setMsg] = useState("");
    const [erro, setErro] = useState("");
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    function formatCPF(value) {
        return value
            .replace(/\D/g, "")
            .replace(/(\d{3})(\d)/, "$1.$2")
            .replace(/(\d{3})(\d)/, "$1.$2")
            .replace(/(\d{3})(\d{1,2})/, "$1-$2")
            .replace(/(-\d{2})\d+?$/, "$1");
    }

    function handleChange(e) {
        const { name, value, type, checked } = e.target;
        if (name === "cpf") {
            setForm((prev) => ({ ...prev, [name]: formatCPF(value) }));
        } else if (name === "telefone") {
            setForm((prev) => ({ ...prev, [name]: formatPhoneNumber(value) }));
        } else if (type === "checkbox") {
            setForm((prev) => ({ ...prev, [name]: checked }));
        } else {
            setForm((prev) => ({ ...prev, [name]: value }));
        }
    }

    async function onSubmit(e) {
        e.preventDefault();
        setMsg("");
        setErro("");
        setLoading(true);

        const senhaRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
        if (!senhaRegex.test(form.senha)) {
            setErro("A senha deve ter no mínimo 8 caracteres, incluindo maiúscula, minúscula, número e especial.");
            setLoading(false);
            return;
        }

        if (form.telefone && !validatePhoneNumber(form.telefone)) {
            setErro("Número de telefone inválido. Use o formato (XX) XXXXX-XXXX");
            setLoading(false);
            return;
        }

        try {
            await api.post("/usuarios", form);
            setMsg("Usuário cadastrado com sucesso!");
            setForm({
                nome: "",
                cpf: "",
                endereco: "",
                telefone: "",
                email: "",
                login: "",
                senha: "",
                tipo: "SECUNDARIO",
                unidadeSaude: "",
                notificacoesSMS: true,
                notificacoesWhatsApp: true,
            });
        } catch (err) {
            console.error(err);
            setErro(err?.response?.data?.message || "Erro ao cadastrar usuário.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="saude-page max-w-5xl">
            <div className="saude-page-title">
                <h1>Cadastrar usuário</h1>
                <p>Preencha os dados da conta e da unidade de saúde.</p>
            </div>
            <div className="card">
                <form onSubmit={onSubmit} className="space-y-6">
                    
                    {/* Dados Pessoais */}
                    <div className="space-y-4">
                        <h2 className="text-lg font-semibold text-gray-800 dark:text-white flex items-center gap-2">
                            <User size={20} className="text-sky-500" />
                            Dados Pessoais
                        </h2>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="md:col-span-2">
                                <label htmlFor="adminregister-campo-1" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Nome Completo *
                                </label>
                                <input id="adminregister-campo-1"
                                    name="nome"
                                    className="w-full px-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none transition-all text-gray-800 dark:text-white placeholder-gray-400"
                                    value={form.nome}
                                    onChange={handleChange}
                                    placeholder="Digite o nome completo"
                                    required
                                />
                            </div>

                            <div>
                                <label htmlFor="adminregister-campo-2" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    CPF *
                                </label>
                                <input id="adminregister-campo-2"
                                    name="cpf"
                                    inputMode="numeric"
                                    className="w-full px-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none transition-all text-gray-800 dark:text-white placeholder-gray-400"
                                    value={form.cpf}
                                    onChange={handleChange}
                                    placeholder="000.000.000-00"
                                    required
                                />
                            </div>

                            <div>
                                <label htmlFor="adminregister-campo-3" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Telefone
                                </label>
                                <div className="relative">
                                    <Phone size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <input id="adminregister-campo-3"
                                        name="telefone"
                                        type="tel"
                                        className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none transition-all text-gray-800 dark:text-white placeholder-gray-400"
                                        value={form.telefone}
                                        onChange={handleChange}
                                        placeholder="(00) 00000-0000"
                                    />
                                </div>
                            </div>

                            <div className="md:col-span-2">
                                <label htmlFor="adminregister-campo-4" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Endereço
                                </label>
                                <div className="relative">
                                    <MapPin size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <input id="adminregister-campo-4"
                                        name="endereco"
                                        className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none transition-all text-gray-800 dark:text-white placeholder-gray-400"
                                        value={form.endereco}
                                        onChange={handleChange}
                                        placeholder="Rua, número, bairro"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Divider */}
                    <div className="border-t border-gray-100 dark:border-zinc-800"></div>

                    {/* Dados de Acesso */}
                    <div className="space-y-4">
                        <h2 className="text-lg font-semibold text-gray-800 dark:text-white flex items-center gap-2">
                            <Lock size={20} className="text-sky-500" />
                            Dados de Acesso
                        </h2>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="adminregister-campo-5" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    E-mail *
                                </label>
                                <div className="relative">
                                    <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <input id="adminregister-campo-5"
                                        name="email"
                                        type="email"
                                        className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none transition-all text-gray-800 dark:text-white placeholder-gray-400"
                                        value={form.email}
                                        onChange={handleChange}
                                        placeholder="email@exemplo.com"
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <label htmlFor="adminregister-campo-6" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Login (Opcional)
                                </label>
                                <input id="adminregister-campo-6"
                                    name="login"
                                    className="w-full px-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none transition-all text-gray-800 dark:text-white placeholder-gray-400"
                                    value={form.login}
                                    onChange={handleChange}
                                    placeholder="Nome de usuário"
                                />
                            </div>

                            <div className="md:col-span-2">
                                <label htmlFor="adminregister-campo-7" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Senha *
                                </label>
                                <div className="relative">
                                    <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <input id="adminregister-campo-7"
                                        name="senha"
                                        type={showPassword ? "text" : "password"}
                                        className="w-full pl-10 pr-14 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none transition-all text-gray-800 dark:text-white placeholder-gray-400"
                                        value={form.senha}
                                        onChange={handleChange}
                                        aria-describedby="adminregister-orientacao-senha"
                                        required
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
                                <p id="adminregister-orientacao-senha" className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                    Use pelo menos 8 caracteres, com maiúscula, minúscula, número e caractere especial.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Divider */}
                    <div className="border-t border-gray-100 dark:border-zinc-800"></div>

                    {/* Tipo e Unidade */}
                    <div className="space-y-4">
                        <h2 className="text-lg font-semibold text-gray-800 dark:text-white flex items-center gap-2">
                            <Building size={20} className="text-sky-500" />
                            Configurações
                        </h2>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="adminregister-campo-8" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Tipo de Usuário
                                </label>
                                <select id="adminregister-campo-8"
                                    name="tipo"
                                    className="w-full px-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none transition-all text-gray-800 dark:text-white cursor-pointer"
                                    value={form.tipo}
                                    onChange={handleChange}
                                >
                                    <option value="SECUNDARIO">Secundário (Paciente)</option>
                                    <option value="PRIMARIO">Primário (Atendente)</option>
                                    <option value="ADMIN">Administrador</option>
                                    <option value="FISIOTERAPIA">Fisioterapia</option>
                                    <option value="NUTRICIONISTA">Nutricionista</option>
                                    <option value="PSICOLOGO">Psicólogo</option>
                                    <option value="CRAS">CRAS</option>
                                    <option value="MEDICAMENTOS">Medicamentos</option>
                                </select>
                            </div>

                            <div>
                                <label htmlFor="adminregister-campo-9" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Unidade de Saúde
                                </label>
                                <select id="adminregister-campo-9"
                                    name="unidadeSaude"
                                    className="w-full px-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none transition-all text-gray-800 dark:text-white cursor-pointer"
                                    value={form.unidadeSaude}
                                    onChange={handleChange}
                                >
                                    <option value="">Selecione uma unidade</option>
                                    {UNIDADES.map((u) => (
                                        <option key={u.key} value={u.key}>
                                            {u.label}
                                        </option>
                                    ))}
                                </select>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                    Obrigatório para usuários Secundários
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Divider */}
                    <div className="border-t border-gray-100 dark:border-zinc-800"></div>

                    {/* Notificações */}
                    <div className="space-y-4">
                        <h2 className="text-lg font-semibold text-gray-800 dark:text-white">
                            Preferências de Notificação
                        </h2>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <label className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-zinc-800 rounded-xl border border-gray-200 dark:border-zinc-700 cursor-pointer hover:border-sky-300 dark:hover:border-sky-700 transition-colors">
                                <input
                                    type="checkbox"
                                    name="notificacoesSMS"
                                    checked={form.notificacoesSMS}
                                    onChange={handleChange}
                                    className="w-5 h-5 shrink-0 text-sky-500 bg-white dark:bg-zinc-700 border-gray-300 dark:border-zinc-600 rounded focus:ring-sky-500"
                                />
                                <div>
                                    <span className="font-medium text-gray-800 dark:text-white">SMS</span>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">Receber notificações por SMS</p>
                                </div>
                            </label>

                            <label className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-zinc-800 rounded-xl border border-gray-200 dark:border-zinc-700 cursor-pointer hover:border-green-300 dark:hover:border-green-700 transition-colors">
                                <input
                                    type="checkbox"
                                    name="notificacoesWhatsApp"
                                    checked={form.notificacoesWhatsApp}
                                    onChange={handleChange}
                                    className="w-5 h-5 shrink-0 text-green-500 bg-white dark:bg-zinc-700 border-gray-300 dark:border-zinc-600 rounded focus:ring-green-500"
                                />
                                <div>
                                    <span className="font-medium text-gray-800 dark:text-white">WhatsApp</span>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">Receber notificações por WhatsApp</p>
                                </div>
                            </label>
                        </div>
                    </div>

                    {/* Messages */}
                    {msg && (
                        <div role="status" className="flex items-center gap-3 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl text-green-700 dark:text-green-400">
                            <CheckCircle size={20} className="shrink-0" />
                            <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{msg}</span>
                        </div>
                    )}
                    {erro && (
                        <div role="alert" className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-400">
                            <XCircle size={20} className="shrink-0" />
                            <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{erro}</span>
                        </div>
                    )}

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-4 bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-600 hover:to-cyan-600 text-white font-bold rounded-xl shadow-lg shadow-sky-500/30 transition-all transform active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {loading ? (
                            <>
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Cadastrando...
                            </>
                        ) : (
                            <>
                                <UserPlus size={20} />
                                Cadastrar Usuário
                            </>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}
