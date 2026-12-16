/* Charlie MJ Capture Studio — Local screenshot documentation builder.
 * Generates a self-contained HTML walkthrough and uses the browser print UI
 * for PDF output. No image or document data is uploaded to a remote service.
 */
(() => {
  'use strict';
  const byId = (id) => document.getElementById(id);
  const imageInput = byId('docImages');
  if (!imageInput) return;
  let generatedHtml = '';

  /** Escape user-provided text before placing it in generated HTML. */
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }

  /** Read an image as a data URL so the exported document is self-contained. */
  function readAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error || new Error(`Could not read ${file.name}.`));
      reader.readAsDataURL(file);
    });
  }

  /** Build a printable, accessible walkthrough from the selected screenshots. */
  async function buildDocument() {
    const files = [...imageInput.files || []];
    if (!files.length) throw new Error('Select at least one screenshot.');
    const title = escapeHtml(byId('docTitle').value.trim() || 'Project walkthrough');
    const project = escapeHtml(byId('docProject').value.trim());
    const intro = escapeHtml(byId('docIntro').value.trim()).replace(/\n/g, '<br>');
    const steps = byId('docSteps').value.split(/\r?\n/).map((line) => line.trim());
    const sections = [];
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      if (!file.type.startsWith('image/')) continue;
      const dataUrl = await readAsDataUrl(file);
      const description = escapeHtml(steps[index] || `Review ${file.name}.`);
      sections.push(`<section class="step"><h2>Step ${index + 1}</h2><p>${description}</p><figure><img src="${dataUrl}" alt="Screenshot for step ${index + 1}: ${escapeHtml(file.name)}"><figcaption>${escapeHtml(file.name)}</figcaption></figure></section>`);
    }
    if (!sections.length) throw new Error('The selected files do not contain supported images.');
    generatedHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>
      :root{font-family:Inter,Segoe UI,Arial,sans-serif;color:#172033;background:#fff}body{max-width:920px;margin:0 auto;padding:42px;line-height:1.6}.cover{padding:34px 0 28px;border-bottom:3px solid #1b9ed1;margin-bottom:28px}.eyebrow{text-transform:uppercase;letter-spacing:.14em;color:#1688b7;font-size:12px;font-weight:700}h1{font-size:34px;margin:8px 0}h2{font-size:22px;margin:0 0 8px}.step{break-inside:avoid;margin:34px 0}.step figure{margin:16px 0}.step img{display:block;max-width:100%;height:auto;border:1px solid #d6dce5;border-radius:8px}.step figcaption{font-size:12px;color:#667085;margin-top:6px}.footer{border-top:1px solid #d6dce5;margin-top:44px;padding-top:12px;color:#667085;font-size:11px}@media print{body{padding:0}.step{break-inside:avoid}a{color:inherit}}
      </style></head><body><header class="cover"><div class="eyebrow">Charlie MJ Capture Studio · Project documentation</div><h1>${title}</h1>${project ? `<p><strong>Project:</strong> ${project}</p>` : ''}${intro ? `<p>${intro}</p>` : ''}<p><small>Generated ${escapeHtml(new Date().toLocaleString())}</small></p></header>${sections.join('')}<footer class="footer">Generated locally with Charlie MJ Capture Studio. Review screenshots for sensitive information before sharing.</footer></body></html>`;
    return generatedHtml;
  }

  byId('buildDoc')?.addEventListener('click', async () => {
    const status = byId('docStatus');
    try {
      status.textContent = 'Preparing document…';
      const html = await buildDocument();
      const preview = window.open('', '_blank');
      if (!preview) throw new Error('Allow pop-ups for this extension page to preview or print the document.');
      preview.document.open();
      preview.document.write(html);
      preview.document.close();
      preview.addEventListener('load', () => preview.print(), { once: true });
      status.textContent = 'Document opened. Choose “Save as PDF” in the print destination to create a PDF.';
    } catch (error) { status.textContent = `Could not build document: ${error.message}`; }
  });

  byId('exportDocHtml')?.addEventListener('click', async () => {
    const status = byId('docStatus');
    try {
      status.textContent = 'Building self-contained HTML…';
      const html = await buildDocument();
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'Charlie-MJ-Project-Documentation.html';
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      status.textContent = 'Self-contained HTML documentation exported.';
    } catch (error) { status.textContent = `Could not export document: ${error.message}`; }
  });
})();
