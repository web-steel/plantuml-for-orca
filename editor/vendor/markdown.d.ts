export default class MarkdownIt {
  constructor(options: { html: boolean })
  renderer: { rules: Record<string, (tokens: { content: string }[], index: number) => string> }
  utils: { escapeHtml(text: string): string }
  render(text: string): string
}
