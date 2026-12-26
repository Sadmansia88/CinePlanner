/** Read a screenplay from a PDF or text file and split it into scenes. */
export async function readScript(file: File): Promise<string> {
  if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') return file.text();
  const pdfjs = await import('pdfjs-dist');
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  let text = '';
  for (let n = 1; n <= Math.min(pdf.numPages, 300); n++) {
    const content = await (await pdf.getPage(n)).getTextContent();
    for (const item of content.items) if ('str' in item) text += item.str + (item.hasEOL ? '\n' : '');
    text += '\n';
  }
  return text;
}

const HEADING = /^[ \t]*(?:\d{1,3}[.)]?[ \t]+)?(?:INT\.?\/EXT[. ]|INT[. ]|EXT[. ]|SCENE[ \t]*[0-9০-৯]+|দৃশ্য[ \t\-–:]*[0-9০-৯]+|সিন[ \t\-–:]*[0-9০-৯]+)/i;

export function splitScenes(text: string): { heading: string; script: string }[] {
  const scenes: { heading: string; lines: string[] }[] = [];
  for (const line of text.replace(/\r/g, '').split('\n')) {
    if (HEADING.test(line)) scenes.push({ heading: line.trim().slice(0, 200), lines: [] });
    else scenes.at(-1)?.lines.push(line);
  }
  return scenes.map((s) => ({ heading: s.heading, script: s.lines.join('\n').trim().slice(0, 4000) }));
}
