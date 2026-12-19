/**
 * SECURITY UTILITIES
 * Funções de segurança para o frontend
 */

// ========== SANITIZAÇÃO DE INPUTS ==========

/**
 * Remove caracteres perigosos de strings
 * @param {string} input - String a ser sanitizada
 * @returns {string} - String sanitizada
 */
export function sanitizeInput(input) {
  if (typeof input !== 'string') return input;
  
  return input
    .replace(/[<>]/g, '')                    // Remove < e >
    .replace(/javascript:/gi, '')            // Remove javascript:
    .replace(/on\w+=/gi, '')                 // Remove event handlers (onclick=, etc)
    .replace(/data:/gi, '')                  // Remove data: URLs
    .replace(/vbscript:/gi, '')              // Remove vbscript:
    .replace(/expression\s*\(/gi, '')        // Remove CSS expression()
    .trim();
}

/**
 * Sanitiza um objeto inteiro
 * @param {Object} obj - Objeto a ser sanitizado
 * @returns {Object} - Objeto sanitizado
 */
export function sanitizeObject(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  
  const sanitized = {};
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      sanitized[key] = sanitizeInput(value);
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeObject(value);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

// ========== VALIDAÇÃO DE INPUTS ==========

/**
 * Valida formato de email
 * @param {string} email - Email a ser validado
 * @returns {boolean}
 */
export function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Valida força da senha
 * @param {string} password - Senha a ser validada
 * @returns {{ isValid: boolean, errors: string[] }}
 */
export function validatePassword(password) {
  const errors = [];
  
  if (!password || password.length < 8) {
    errors.push('A senha deve ter no mínimo 8 caracteres');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('A senha deve conter pelo menos uma letra maiúscula');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('A senha deve conter pelo menos uma letra minúscula');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('A senha deve conter pelo menos um número');
  }
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('A senha deve conter pelo menos um caractere especial (!@#$%^&*...)');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Valida CPF
 * @param {string} cpf - CPF a ser validado
 * @returns {boolean}
 */
export function isValidCPF(cpf) {
  if (!cpf) return false;
  
  cpf = cpf.replace(/[^\d]/g, '');
  
  if (cpf.length !== 11) return false;
  if (/^(\d)\1+$/.test(cpf)) return false; // Todos os dígitos iguais
  
  // Validação dos dígitos verificadores
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(cpf[i]) * (10 - i);
  }
  let digit = 11 - (sum % 11);
  if (digit >= 10) digit = 0;
  if (digit !== parseInt(cpf[9])) return false;
  
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cpf[i]) * (11 - i);
  }
  digit = 11 - (sum % 11);
  if (digit >= 10) digit = 0;
  if (digit !== parseInt(cpf[10])) return false;
  
  return true;
}

/**
 * Valida telefone brasileiro
 * @param {string} phone - Telefone a ser validado
 * @returns {boolean}
 */
export function isValidPhone(phone) {
  if (!phone) return false;
  const cleaned = phone.replace(/[^\d]/g, '');
  return cleaned.length >= 10 && cleaned.length <= 11;
}

// ========== PROTEÇÃO CONTRA XSS ==========

/**
 * Escapa caracteres HTML
 * @param {string} str - String a ser escapada
 * @returns {string}
 */
export function escapeHtml(str) {
  if (typeof str !== 'string') return str;
  
  const htmlEntities = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
    '/': '&#x2F;',
    '`': '&#x60;',
    '=': '&#x3D;'
  };
  
  return str.replace(/[&<>"'`=/]/g, char => htmlEntities[char]);
}

// ========== VERIFICAÇÃO DE AMBIENTE ==========

/**
 * Verifica se está em ambiente de produção
 * @returns {boolean}
 */
export function isProduction() {
  return import.meta.env.PROD;
}

/**
 * Log seguro (só em desenvolvimento)
 * @param  {...any} args 
 */
export function secureLog(...args) {
  if (!isProduction()) {
    console.log(...args);
  }
}

/**
 * Detecta se está em contexto de WebView mobile
 * @returns {boolean}
 */
export function isMobileWebView() {
  return !!window.ReactNativeWebView;
}

// ========== PROTEÇÃO DO LOCALSTORAGE ==========

/**
 * Salva dados de forma segura no localStorage
 * @param {string} key 
 * @param {*} value 
 */
export function secureStorage(key, value) {
  try {
    if (value === null || value === undefined) {
      localStorage.removeItem(key);
    } else {
      const data = typeof value === 'string' ? value : JSON.stringify(value);
      localStorage.setItem(key, data);
    }
  } catch {
    console.warn('localStorage não disponível');
  }
}

/**
 * Lê dados do localStorage de forma segura
 * @param {string} key 
 * @param {*} defaultValue 
 * @returns {*}
 */
export function getSecureStorage(key, defaultValue = null) {
  try {
    const value = localStorage.getItem(key);
    if (value === null) return defaultValue;
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  } catch {
    return defaultValue;
  }
}

export default {
  sanitizeInput,
  sanitizeObject,
  isValidEmail,
  validatePassword,
  isValidCPF,
  isValidPhone,
  escapeHtml,
  isProduction,
  secureLog,
  isMobileWebView,
  secureStorage,
  getSecureStorage
};
