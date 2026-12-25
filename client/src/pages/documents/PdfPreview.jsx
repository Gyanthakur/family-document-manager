import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import pdfRendererUrl from 'pdfjs-dist/build/pdf.renderer.min.mjs?url';
import LoadingIndicator from '../../components/common/LoadingIndicator';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
GlobalWorkerOptions.rendererSrc = pdfRendererUrl;

export default function PdfPreview({ file }) {
  const canvasRef = useRef(null);
  const pageContainerRef = useRef(null);
  const [pdfDocument, setPdfDocument] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [containerWidth, setContainerWidth] = useState(0);
  const [loading, setLoading] = useState(true);
  const [rendering, setRendering] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let loadingTask;
    setPdfDocument(null);
    setPageNumber(1);
    setPageCount(0);
    setZoom(1);
    setLoading(true);
    setError('');

    file.arrayBuffer().then(data => {
      if (!active) return null;
      loadingTask = getDocument({ data });
      return loadingTask.promise;
    }).then(document => {
      if (!active || !document) return;
      setPdfDocument(document);
      setPageCount(document.numPages);
    }).catch(loadError => {
      if (active) setError(loadError.message || 'Unable to render this PDF. Download it to view the file.');
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      if (loadingTask) loadingTask.destroy();
    };
  }, [file]);

  useEffect(() => {
    const pageContainer = pageContainerRef.current;
    if (!pageContainer) return undefined;
    const observer = new ResizeObserver(([entry]) => setContainerWidth(entry.contentRect.width));
    observer.observe(pageContainer);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!pdfDocument || !containerWidth || !canvasRef.current) return undefined;
    let active = true;
    let renderTask;

    const renderPage = async () => {
      setRendering(true);
      setError('');
      try {
        const page = await pdfDocument.getPage(pageNumber);
        if (!active) return;
        const baseViewport = page.getViewport({ scale: 1 });
        const scale = Math.max(0.1, (containerWidth - 32) / baseViewport.width) * zoom;
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas) return;
        const outputScale = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.ceil(viewport.width * outputScale);
        canvas.height = Math.ceil(viewport.height * outputScale);
        canvas.style.width = `${Math.ceil(viewport.width)}px`;
        canvas.style.height = `${Math.ceil(viewport.height)}px`;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas rendering is not supported in this browser.');
        renderTask = page.render({
          canvas,
          viewport,
          transform: outputScale === 1 ? undefined : [outputScale, 0, 0, outputScale, 0, 0]
        });
        await renderTask.promise;
      } catch (renderError) {
        if (active && renderError.name !== 'RenderingCancelledException') {
          setError(renderError.message || 'Unable to render this PDF. Download it to view the file.');
        }
      } finally {
        if (active) setRendering(false);
      }
    };

    renderPage();
    return () => {
      active = false;
      if (renderTask) renderTask.cancel();
    };
  }, [containerWidth, pageNumber, pdfDocument, zoom]);

  return (
    <div className="pdf-viewer">
      <div className="pdf-viewer-toolbar" role="group" aria-label="PDF controls">
        <div className="pdf-viewer-control-group">
          <button type="button" aria-label="Previous page" onClick={() => setPageNumber(value => value - 1)} disabled={pageNumber <= 1 || loading}>
            <ChevronLeft size={18}/>
          </button>
          <span>Page {pageNumber} of {pageCount || '...'}</span>
          <button type="button" aria-label="Next page" onClick={() => setPageNumber(value => value + 1)} disabled={pageNumber >= pageCount || loading}>
            <ChevronRight size={18}/>
          </button>
        </div>
        <div className="pdf-viewer-control-group">
          <button type="button" aria-label="Zoom out" onClick={() => setZoom(value => Math.max(0.5, value - 0.25))} disabled={zoom <= 0.5 || loading}>
            <ZoomOut size={17}/>
          </button>
          <span>{Math.round(zoom * 100)}%</span>
          <button type="button" aria-label="Zoom in" onClick={() => setZoom(value => Math.min(3, value + 0.25))} disabled={zoom >= 3 || loading}>
            <ZoomIn size={17}/>
          </button>
        </div>
      </div>
      <div className="pdf-viewer-page" ref={pageContainerRef} aria-busy={loading || rendering}>
        {error
          ? <div className="pdf-viewer-message" role="alert">{error}</div>
          : (loading || rendering) && <div className="pdf-viewer-message"><LoadingIndicator label={loading ? 'Loading PDF...' : 'Rendering page...'} compact/></div>}
        <canvas ref={canvasRef} aria-label={`PDF page ${pageNumber} of ${pageCount}`} style={{ visibility: loading || rendering || error ? 'hidden' : 'visible' }}/>
      </div>
    </div>
  );
}
