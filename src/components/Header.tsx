import React from 'react';

interface HeaderProps {
  onUploadClick: () => void;
  onPasteClick: () => void;
  onToggleCompare: () => void;
  isComparing: boolean;
  onReset: () => void;
  onExportPng: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onUploadClick,
  onPasteClick,
  onToggleCompare,
  isComparing,
  onReset,
  onExportPng,
}) => {
  return (
    <header className="h-14 shrink-0 border-b border-zinc-800/90 bg-[#09090B] px-5 lg:px-6 flex items-center justify-between gap-8">
      {/* Zone 1: Single-element brand wordmark */}
      <a
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          onReset();
        }}
        className="text-base font-semibold tracking-tight text-zinc-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-500 rounded"
      >
        MatrixLab
      </a>

      {/* Zone 2: Clean single-line text links */}
      <nav aria-label="Workspace actions" className="hidden sm:flex items-center gap-6 text-sm text-zinc-400">
        <button
          type="button"
          onClick={onUploadClick}
          className="hover:text-zinc-100 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500 rounded px-1 py-1"
        >
          Upload Image
        </button>
        <button
          type="button"
          onClick={onPasteClick}
          className="hover:text-zinc-100 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500 rounded px-1 py-1"
        >
          Paste Clipboard
        </button>
        <button
          type="button"
          onClick={onToggleCompare}
          className={`transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500 rounded px-1 py-1 ${
            isComparing ? 'text-amber-400 font-medium' : 'hover:text-zinc-100'
          }`}
        >
          Split Compare
        </button>
        <button
          type="button"
          onClick={onReset}
          className="hover:text-zinc-100 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500 rounded px-1 py-1"
        >
          Reset
        </button>
      </nav>

      {/* Zone 3: Single primary CTA */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onExportPng}
          className="px-4 py-2 text-xs font-semibold text-zinc-950 bg-zinc-100 hover:bg-white active:scale-[0.98] rounded-md transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500"
        >
          Export PNG
        </button>
      </div>
    </header>
  );
};
