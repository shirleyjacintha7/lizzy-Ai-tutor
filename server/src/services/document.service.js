import pdf from 'pdf-parse';
import mammoth from 'mammoth';
import { HttpError } from '../utils.js';

const clean = (t) => t.replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();

export async function extractFromBuffer(buf, name = '', mime = '') {
  const n = name.toLowerCase();
  let text = '';
  if (mime === 'application/pdf' || n.endsWith('.pdf')) text = (await pdf(buf)).text;
  else if (n.endsWith('.docx')) text = (await mammoth.extractRawText({ buffer: buf })).value;
  else if (/\.(txt|md|csv)$/.test(n) || mime.startsWith('text/')) text = buf.toString('utf8');
  else throw new HttpError(400, `"${name}" is not supported. Upload a PDF, DOCX, TXT or MD file.`);
  text = clean(text);
  if (text.length < 20) throw new HttpError(422, `We could not read any text from "${name}". If it is a scanned PDF, paste the text instead.`);
  return text;
}

export async function extractFromLink(url) {
  let u; try { u = new URL(url); } catch { throw new HttpError(400, 'That is not a valid link.'); }
  if (!/(^|\.)google\.com$/.test(u.hostname)) throw new HttpError(400, 'Only Google Docs and Drive links are supported.');
  const id = (u.pathname.match(/\/d\/([\w-]+)/) || [])[1] || u.searchParams.get('id');
  if (!id) throw new HttpError(400, 'Could not find a document id in that link.');
  const target = u.pathname.includes('/document/') ? `https://docs.google.com/document/d/${id}/export?format=txt` : `https://drive.google.com/uc?export=download&id=${id}`;
  const r = await fetch(target, { redirect: 'follow', signal: AbortSignal.timeout(30000) });
  if (!/(^|\.)(google\.com|googleusercontent\.com)$/.test(new URL(r.url).hostname)) throw new HttpError(400, 'That link redirected somewhere that is not allowed.');
  const type = r.headers.get('content-type') || '';
  if (!r.ok || type.includes('text/html')) throw new HttpError(422, 'We could not open that link. Set sharing to "Anyone with the link can view" and try again.');
  const buf = Buffer.from(await r.arrayBuffer());
  return extractFromBuffer(buf, type.includes('pdf') ? 'file.pdf' : 'file.txt', type);
}
