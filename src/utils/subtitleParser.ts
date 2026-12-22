import type { SubtitleCue } from '../types/media';

function parseTimestamp(raw: string): number {
  const clean = raw.trim().replace(',', '.');
  const parts = clean.split(':').map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) {
    return (parts[0] ?? 0) * 3600 + (parts[1] ?? 0) * 60 + (parts[2] ?? 0);
  }
  if (parts.length === 2) {
    return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
  }
  return parts[0] ?? 0;
}

/**
 * Parse .srt or .vtt subtitle text into SubtitleCue array.
 */
export function parseSubtitleFile(content: string): SubtitleCue[] {
  const normalized = content.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const blocks = normalized
    .replace(/^WEBVTT[^\n]*\n+/, '')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  const cues: SubtitleCue[] = [];

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) continue;

    const timingIdx = lines.findIndex((l) => l.includes('-->'));
    if (timingIdx < 0) continue;

    const [startRaw, endRaw] = lines[timingIdx]!.split('-->');
    if (!startRaw || !endRaw) continue;

    const startSec = parseTimestamp(startRaw);
    const endSec = parseTimestamp(endRaw.split(/\s+/)[0] ?? '');
    if (endSec <= startSec) continue;

    const textLines = lines
      .slice(timingIdx + 1)
      .map((l) => l.replace(/<[^>]+>/g, '').trim())
      .filter(Boolean);

    if (textLines.length === 0) continue;

    cues.push({
      startSec,
      endSec,
      zh: textLines[0] ?? '',
      en: textLines.slice(1).join(' '),
    });
  }

  return cues;
}
