const SPECIAL_CHARS = /[!@#$%^&*(),.?":{}|<>_\-+=\\\/\[\]~`';]/;

export interface PasswordValidation {
  valid: boolean;
  message: string;
  hasMinLength: boolean;
  hasSpecialChar: boolean;
}

export function validateStrongPassword(senha: string): PasswordValidation {
  const hasMinLength = senha.length >= 8;
  const hasSpecialChar = SPECIAL_CHARS.test(senha);
  const valid = hasMinLength && hasSpecialChar;

  let message = "";
  if (!hasMinLength) {
    message = "A senha deve ter no mínimo 8 caracteres.";
  } else if (!hasSpecialChar) {
    message = "A senha deve conter pelo menos 1 caractere especial (ex: @, #, !, %).";
  }

  return { valid, message, hasMinLength, hasSpecialChar };
}
