import { BRAND } from '../brand';
import { shortTicketId } from '../lib/keys';

export const ticketUrl = (ticketId, origin = window.location.origin) => `${origin}/verify-ticket/${ticketId}`;

const fileBase = (ticket) => `SemsOut26-Pass-${shortTicketId(ticket.id)}`;

const renderCanvas = async (element) => {
  const { default: html2canvas } = await import('html2canvas');
  await document.fonts?.ready;
  return html2canvas(element, {
    backgroundColor: '#0E3B2C',
    scale: Math.min(3, Math.max(2, window.devicePixelRatio || 2)),
    useCORS: true,
    logging: false,
    // html2canvas restarts CSS animations in its cloned document; freeze everything at the end state.
    onclone: (doc) => {
      const style = doc.createElement('style');
      style.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}.pen-draw{stroke-dashoffset:0!important}';
      doc.head.appendChild(style);
    },
  });
};

const canvasToBlob = (canvas) => new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));

const saveBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

export const downloadTicketImage = async (element, ticket) => {
  const canvas = await renderCanvas(element);
  saveBlob(await canvasToBlob(canvas), `${fileBase(ticket)}.png`);
};

export const downloadTicketPdf = async (element, ticket) => {
  const [{ jsPDF }, canvas] = await Promise.all([import('jspdf'), renderCanvas(element)]);
  const w = canvas.width / 2;
  const h = canvas.height / 2;
  const pdf = new jsPDF({ orientation: w > h ? 'landscape' : 'portrait', unit: 'px', format: [w, h], hotfixes: ['px_scaling'] });
  pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, w, h);
  pdf.setProperties({ title: `${BRAND.fullName} pass ${shortTicketId(ticket.id)}`, creator: BRAND.fullName });
  pdf.save(`${fileBase(ticket)}.pdf`);
};

/** Shares the pass image through the phone's share sheet. Returns false if the browser can't. */
export const shareTicketImage = async (element, ticket) => {
  if (!navigator.share) return false;
  const canvas = await renderCanvas(element);
  const blob = await canvasToBlob(canvas);
  const file = new File([blob], `${fileBase(ticket)}.png`, { type: 'image/png' });
  const data = { files: [file], title: BRAND.fullName, text: `My pass for ${BRAND.fullName}` };
  if (navigator.canShare && !navigator.canShare(data)) return false;
  try {
    await navigator.share(data);
  } catch (error) {
    if (error?.name !== 'AbortError') throw error;
  }
  return true;
};

export const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
};
