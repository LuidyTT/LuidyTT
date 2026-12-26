export function assertSafeSvg(svg, { maxBytes = 300000 } = {}) {
  if (!svg.trimStart().startsWith('<svg')) throw new Error('svg must start with <svg');
  if (!/viewBox="/.test(svg)) throw new Error('svg is missing viewBox');
  for (const bad of ['<script', '<foreignObject', 'href="http', '@import']) {
    if (svg.includes(bad)) throw new Error(`svg contains forbidden ${bad}`);
  }
  if (/&(?!amp;|lt;|gt;|quot;|apos;|#)/.test(svg)) throw new Error('svg contains an unescaped &');
  if (Buffer.byteLength(svg) > maxBytes) throw new Error('svg exceeds maxBytes');
}
