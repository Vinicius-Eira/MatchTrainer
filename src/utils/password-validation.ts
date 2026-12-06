const SPECIAL_CHARS = /[!@#$%^&*(),.?":{}|<>_\-+=\\\/\[\]~`';]/;
const UPPERCASE = /[A-Z]/;

export type PasswordStrength = "fraca" | "media" | "forte";

export interface PasswordValidation {
  valid: boolean;
  message: string;
  hasMinLength: boolean;
  hasGoodLength: boolean;
  hasStrongLength: boolean;
  hasSpecialChar: boolean;
  hasUppercase: boolean;
  strength: PasswordStrength;
}

export function validateStrongPassword(senha: string): PasswordValidation {
  const hasMinLength = senha.length >= 8;
  const hasGoodLength = senha.length >= 10;
  const hasStrongLength = senha.length >= 12;
  const hasSpecialChar = SPECIAL_CHARS.test(senha);
  const hasUppercase = UPPERCASE.test(senha);

  const valid = hasMinLength;

  let strength: PasswordStrength = "fraca";
  if (hasMinLength && hasGoodLength) strength = "media";
  if (hasMinLength && (hasStrongLength || (hasSpecialChar && hasUppercase))) strength = "forte";

  let message = "";
  if (!hasMinLength) {
    message = "A senha deve ter no mínimo 8 caracteres.";
  }

  return { valid, message, hasMinLength, hasGoodLength, hasStrongLength, hasSpecialChar, hasUppercase, strength };
}
