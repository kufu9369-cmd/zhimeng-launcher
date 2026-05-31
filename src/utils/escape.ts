export function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

export function escapeHtmlWithNewlines(text: string) {
  const escaped = escapeHtml(text)
  const withBr = escaped.replace(/\n/g, "<br/>")
  return text.endsWith("\n") ? `${withBr}<br/>` : withBr
}
