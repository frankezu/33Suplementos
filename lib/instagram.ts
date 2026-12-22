/** Link al perfil. Acepta "usuario", "@usuario" o el link del perfil. Null si no hay cuenta válida. */
export function linkInstagram(cuenta: string): string | null {
  const usuario = cuenta
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?].*$/, "");
  return /^[a-z0-9._]{1,30}$/i.test(usuario) ? `https://www.instagram.com/${usuario}/` : null;
}
