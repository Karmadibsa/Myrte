export function safeMfaQrCodeSrc(value: string) {
  const trimmed = value.trim();

  if (trimmed.startsWith('data:image/svg+xml')) {
    return trimmed;
  }

  if (trimmed.startsWith('<svg')) {
    return `data:image/svg+xml;utf8,${encodeURIComponent(trimmed)}`;
  }

  return null;
}
