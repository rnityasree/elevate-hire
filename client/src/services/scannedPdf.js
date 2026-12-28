// Reads the text out of a scanned (image) PDF, inside the student's own browser.
// No AI key is used and the pages aren't sent to any other service.
import workerUrl from "tesseract.js/dist/worker.min.js?url";
import coreUrl from "tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url";
import pdfWorkerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";

const MAX_PAGES = 4;
const PAGE_WIDTH = 1800; // pixels; small print needs this much detail

export async function readScannedPdf(file, onProgress = () => {}) {
  // Loaded only when needed, so other pages stay fast
  const [pdfjs, { createWorker }] = await Promise.all([
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    import("tesseract.js"),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

  const loading = pdfjs.getDocument({ data: await file.arrayBuffer() });
  const pdf = await loading.promise;
  const pages = Math.min(pdf.numPages, MAX_PAGES);
  let done = 0;

  const worker = await createWorker("eng", 1, {
    workerPath: workerUrl,
    corePath: coreUrl,
    langPath: `${import.meta.env.BASE_URL}ocr`,
    workerBlobURL: false,
    logger: (m) => {
      if (m.status === "recognizing text") onProgress({ page: done + 1, pages, percent: Math.round(((done + m.progress) / pages) * 100) });
    },
  });

  try {
    const texts = [];
    for (let n = 1; n <= pages; n++) {
      onProgress({ page: n, pages, percent: Math.round((done / pages) * 100) });
      const page = await pdf.getPage(n);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: PAGE_WIDTH / base.width });
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
      const { data } = await worker.recognize(canvas);
      texts.push(data.text);
      canvas.width = 0; // frees the memory straight away
      done = n;
    }
    return texts.join("\n");
  } finally {
    await worker.terminate();
    await loading.destroy();
  }
}
