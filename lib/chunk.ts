const MAX_CHUNK_CHARS = 1200;
const OVERLAP_CHARS = 180;

export function chunkText(text: string) {
  const normalized = text
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!normalized) {
    return [];
  }

  const paragraphs = normalized.split(/\n\s*\n/);
  const chunks: string[] = [];
  let current = "";

  for (const paragraph of paragraphs) {
    const cleanParagraph = paragraph.trim();
    if (!cleanParagraph) {
      continue;
    }

    if ((current + "\n\n" + cleanParagraph).trim().length <= MAX_CHUNK_CHARS) {
      current = (current ? `${current}\n\n` : "") + cleanParagraph;
      continue;
    }

    if (current) {
      chunks.push(current);
    }

    if (cleanParagraph.length <= MAX_CHUNK_CHARS) {
      current = cleanParagraph;
      continue;
    }

    for (let start = 0; start < cleanParagraph.length; start += MAX_CHUNK_CHARS - OVERLAP_CHARS) {
      chunks.push(cleanParagraph.slice(start, start + MAX_CHUNK_CHARS));
    }
    current = "";
  }

  if (current) {
    chunks.push(current);
  }

  return chunks.slice(0, 80);
}
