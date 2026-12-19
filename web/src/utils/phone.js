/**
 * Formata e valida números de telefone brasileiros
 */

/**
 * Formata um número de telefone brasileiro
 * @param {string} value - Número de telefone bruto
 * @returns {string} Número formatado (XX) XXXXX-XXXX
 */
export function formatPhoneNumber(value) {
  // Remove tudo que não é dígito
  const digits = value.replace(/\D/g, '');
  
  // Limita a 11 dígitos (DDD + 9 dígitos)
  const limitedDigits = digits.slice(0, 11);
  
  // Formata conforme a quantidade de dígitos
  if (limitedDigits.length <= 2) {
    return limitedDigits;
  } else if (limitedDigits.length <= 6) {
    return `(${limitedDigits.slice(0, 2)}) ${limitedDigits.slice(2)}`;
  } else if (limitedDigits.length <= 10) {
    return `(${limitedDigits.slice(0, 2)}) ${limitedDigits.slice(2, 6)}-${limitedDigits.slice(6)}`;
  } else {
    return `(${limitedDigits.slice(0, 2)}) ${limitedDigits.slice(2, 7)}-${limitedDigits.slice(7)}`;
  }
}

/**
 * Valida um número de telefone brasileiro
 * @param {string} phoneNumber - Número de telefone
 * @returns {boolean} True se válido, false caso contrário
 */
export function validatePhoneNumber(phoneNumber) {
  // Remove formatação
  const digits = phoneNumber.replace(/\D/g, '');
  
  // Verifica se tem o tamanho correto (10 ou 11 dígitos)
  if (digits.length !== 10 && digits.length !== 11) {
    return false;
  }
  
  // Para números com 11 dígitos, o segundo dígito do DDD deve ser 9
  if (digits.length === 11 && digits[2] !== '9') {
    return false;
  }
  
  // Verifica se não são todos os mesmos dígitos
  if (/^(\d)\1+$/.test(digits)) {
    return false;
  }
  
  // Verifica DDD válido (não exaustivo, mas cobre os principais)
  const validDDDs = [
    '11', '12', '13', '14', '15', '16', '17', '18', '19',
    '21', '22', '24', '27', '28',
    '31', '32', '33', '34', '35', '37', '38',
    '41', '42', '43', '44', '45', '46', '47', '48', '49',
    '51', '53', '54', '55',
    '61', '62', '63', '64', '65', '66', '67', '68', '69',
    '71', '73', '74', '75', '77', '79',
    '81', '82', '83', '84', '85', '86', '87', '88', '89',
    '91', '92', '93', '94', '95', '96', '97', '98', '99'
  ];
  
  const ddd = digits.substring(0, 2);
  if (!validDDDs.includes(ddd)) {
    return false;
  }
  
  return true;
}