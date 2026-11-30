import React, { useState, useEffect, useRef } from 'react';
import { X, Download, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { AddressProofFile } from '../../types';
import { ModalPortal } from './ModalPortal';
import { ModalOverlay } from './ModalOverlay';
import { Button } from './Button';
import { supabaseService } from '../../services/supabaseService';

interface DocumentViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  file: AddressProofFile | null;
}

const SAFE_DATA_URL = /^data:(application\/pdf|image\/(jpeg|png|webp));base64,/i;

export const DocumentViewerModal: React.FC<DocumentViewerModalProps> = ({
  isOpen,
  onClose,
  file,
}) => {
  const [zoomScale, setZoomScale] = useState(1.0);
  const [src, setSrc] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Reset zoom when modal opens/closes or file changes
  useEffect(() => {
    setZoomScale(1.0);
  }, [isOpen, file]);

  useEffect(() => {
    setSrc(null);
    setLoadError(null);
    if (!isOpen || !file) return;

    if (file.fileData) {
      if (SAFE_DATA_URL.test(file.fileData)) setSrc(file.fileData);
      else setLoadError('This document format cannot be previewed.');
      return;
    }
    if (!file.storagePath) {
      setLoadError('Document not found.');
      return;
    }

    let cancelled = false;
    supabaseService
      .getProofUrl(file.storagePath)
      .then((url) => { if (!cancelled) setSrc(url); })
      .catch(() => { if (!cancelled) setLoadError('Could not load the document. Please try again.'); });
    return () => { cancelled = true; };
  }, [isOpen, file]);

  if (!isOpen || !file) return null;

  const isImage = file.fileType?.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/i.test(file.fileName);

  const handleZoomIn = () => {
    setZoomScale(prev => Math.min(3.0, Number((prev + 0.25).toFixed(2))));
  };

  const handleZoomOut = () => {
    setZoomScale(prev => Math.max(0.5, Number((prev - 0.25).toFixed(2))));
  };

  const handleResetZoom = () => {
    setZoomScale(1.0);
  };

  const handleDownload = async () => {
    let href = src;
    if (file.storagePath) {
      try {
        href = await supabaseService.getProofUrl(file.storagePath, file.fileName || 'Document');
      } catch {
        setLoadError('Could not download the document. Please try again.');
        return;
      }
    }
    if (!href) return;
    const a = document.createElement('a');
    a.href = href;
    a.download = file.fileName || 'Document';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const formattedFileName = file.fileName || 'Document';

  return (
    <ModalPortal>
      <ModalOverlay onClose={onClose} className="animate-fadeIn">
        {/* Fixed Outer Modal Box */}
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-5xl w-full shadow-2xl flex flex-col h-[88vh] overflow-hidden animate-scaleUp">
          
          {/* Header - No icons, actual document filename only */}
          <div className="px-6 py-3.5 border-b border-slate-100 dark:border-zinc-800/80 flex items-center justify-between shrink-0 bg-white dark:bg-[#141414] z-10">
            <div className="truncate mr-4">
              <h2 className="font-outfit text-base font-bold text-slate-900 dark:text-white truncate">
                {formattedFileName}
              </h2>
            </div>

            {/* Controls Bar */}
            <div className="flex items-center space-x-2 shrink-0">
              
              {/* Zoom Controls */}
              <div className="flex items-center space-x-1 bg-slate-100 dark:bg-zinc-900 p-1 rounded-xl border border-slate-200/80 dark:border-zinc-800 mr-1">
                <button
                  type="button"
                  onClick={handleZoomOut}
                  disabled={zoomScale <= 0.5}
                  className="p-1.5 rounded-lg text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-zinc-800 transition-colors disabled:opacity-40 cursor-pointer"
                  title="Zoom Out (-)"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleResetZoom}
                  className="px-2 py-0.5 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  title="Reset Zoom (100%)"
                >
                  {Math.round(zoomScale * 100)}%
                </button>

                <button
                  type="button"
                  onClick={handleZoomIn}
                  disabled={zoomScale >= 3.0}
                  className="p-1.5 rounded-lg text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-zinc-800 transition-colors disabled:opacity-40 cursor-pointer"
                  title="Zoom In (+)"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>

              {/* Download Button */}
              <Button
                variant="primary"
                size="sm"
                icon={Download}
                onClick={handleDownload}
                disabled={!src}
              >
                Download
              </Button>

              {/* Close Button */}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close document"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer ml-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Fixed Outer Canvas Container */}
          <div className="flex-1 bg-slate-950 relative overflow-hidden w-full h-full flex items-center justify-center p-4">
            
            {/* Scrollable Viewport - Canvas background stays fixed, only content scrolls/pans */}
            <div 
              ref={containerRef}
              className="w-full h-full overflow-auto flex items-center justify-center p-4 custom-scrollbar"
            >
              {loadError ? (
                <p className="text-sm font-semibold text-zinc-300">{loadError}</p>
              ) : !src ? (
                <p className="text-sm font-semibold text-zinc-400">Loading document...</p>
              ) : isImage ? (
                /* Dedicated Image Viewport with Image-only transform scaling */
                <img
                  src={src}
                  alt={formattedFileName}
                  style={{ 
                    transform: `scale(${zoomScale})`, 
                    transformOrigin: 'center center' 
                  }}
                  className="max-w-full max-h-[72vh] object-contain rounded-lg shadow-2xl border border-zinc-800 transition-transform duration-150 ease-out select-none"
                />
              ) : (
                /* Dedicated PDF Viewport with Full Embedded Browser Viewer */
                <div 
                  className="w-full h-full flex items-center justify-center transition-transform duration-150 ease-out"
                  style={{ transform: `scale(${zoomScale})`, transformOrigin: 'center center' }}
                >
                  <object
                    data={`${src}#toolbar=1&navpanes=0&view=FitH`}
                    type="application/pdf"
                    className="w-full h-full rounded-xl border border-zinc-800 bg-white shadow-2xl"
                  >
                    <div className="p-8 text-center text-zinc-300 space-y-3 bg-zinc-900 rounded-xl">
                      <p className="text-sm font-semibold">PDF preview is not supported in this browser.</p>
                      <Button
                        variant="primary"
                        size="sm"
                        icon={Download}
                        onClick={handleDownload}
                      >
                        Download {formattedFileName}
                      </Button>
                    </div>
                  </object>
                </div>
              )}
            </div>

          </div>

        </div>
      </ModalOverlay>
    </ModalPortal>
  );
};
