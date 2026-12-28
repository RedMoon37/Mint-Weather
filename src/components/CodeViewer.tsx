import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FileJson, FileText, TerminalSquare } from 'lucide-react';
import type { AppletConfig, GeneratedFile } from '../types/applet';
import { generateAppletFiles } from '../utils/appletGenerator';

interface CodeViewerProps {
  config: AppletConfig;
  onDownloadZip: () => void;
}

function getFileIcon(filename: string) {
  if (filename.endsWith('.json')) return FileJson;
  if (filename.endsWith('.sh')) return TerminalSquare;
  if (filename.endsWith('.md')) return FileText;
  return FileCode2;
}

function downloadSingleFile(file: GeneratedFile) {
  const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function CodeViewer({ config, onDownloadZip }: CodeViewerProps) {
  const files = useMemo(() => generateAppletFiles(config), [config]);
  const [selectedName, setSelectedName] = useState<string>('applet.js');
  const [copied, setCopied] = useState(false);

  const activeFile = files.find((f) => f.filename === selectedName) ?? files[0];
  const lines = useMemo(() => activeFile.content.split('\n'), [activeFile.content]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="flex flex-1 flex-col overflow-hidden rounded-xl border border-[#2a3038] bg-[#14181c] lg:flex-row">
      {/* Dosya Listesi */}
      <div className="flex shrink-0 flex-col border-b border-[#2a3038] bg-[#181c21] lg:w-64 lg:border-b-0 lg:border-r">
        <div className="border-b border-[#2a3038] px-4 py-3">
          <p className="font-mono text-xs font-medium text-[#b8c1cb] truncate">
            {config.uuid || 'Mint-Weather@RedMoon37'}/
          </p>
          <p className="mt-0.5 text-[11px] text-[#7f8995]">
            {files.length} dosya · Kuruluma hazır
          </p>
        </div>

        <nav className="flex flex-row overflow-x-auto p-2 gap-1 lg:flex-col">
          {files.map((file) => {
            const Icon = getFileIcon(file.filename);
            const active = file.filename === activeFile.filename;
            return (
              <button
                key={file.filename}
                type="button"
                onClick={() => {
                  setSelectedName(file.filename);
                  setCopied(false);
                }}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-left transition-colors shrink-0 lg:w-full ${
                  active
                    ? 'bg-[#252c34] text-white'
                    : 'text-[#9aa4b0] hover:bg-white/5 hover:text-[#e4e8ec]'
                }`}
              >
                <Icon
                  size={15}
                  className={active ? 'text-[#7ecf51] shrink-0' : 'text-[#78828e] shrink-0'}
                />
                <div className="min-w-0">
                  <p className="font-mono text-xs font-medium truncate">{file.filename}</p>
                  <p className="hidden text-[11px] text-[#7a8490] truncate lg:block">
                    {file.description}
                  </p>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="hidden border-t border-[#2a3038] p-3 lg:mt-auto lg:block">
          <button
            type="button"
            onClick={onDownloadZip}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#69b53f] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#5ca335]"
          >
            <Download size={14} />
            Tüm Paketi İndir (.zip)
          </button>
        </div>
      </div>

      {/* Kod İçeriği */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2a3038] bg-[#181c21] px-4 py-2.5">
          <div className="min-w-0">
            <span className="font-mono text-xs font-semibold text-white">
              {activeFile.filename}
            </span>
            <span className="ml-2 text-xs text-[#88929e] hidden sm:inline">
              {lines.length} satır · {activeFile.description}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => downloadSingleFile(activeFile)}
              className="flex items-center gap-1.5 rounded-md border border-[#2f3640] bg-[#1d2228] px-3 py-1.5 text-xs font-medium text-[#cdd4dc] transition-colors hover:border-[#414a56] hover:text-white whitespace-nowrap"
            >
              <Download size={13} />
              Dosyayı İndir
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 rounded-md border border-[#2f3640] bg-[#1d2228] px-3 py-1.5 text-xs font-medium text-[#cdd4dc] transition-colors hover:border-[#414a56] hover:text-white whitespace-nowrap"
            >
              {copied ? <Check size={13} className="text-[#7ecf51]" /> : <Copy size={13} />}
              {copied ? 'Kopyalandı' : 'Kopyala'}
            </button>
          </div>
        </div>

        <div className="desktop-scrollbar max-h-[640px] flex-1 overflow-auto bg-[#111518] p-4">
          <pre className="font-mono text-[12.5px] leading-6 text-[#d5dde6] tabular-nums">
            <code>
              {lines.map((line, i) => (
                <div key={i} className="flex">
                  <span className="w-10 shrink-0 select-none pr-4 text-right text-[#525c68]">
                    {i + 1}
                  </span>
                  <span className="whitespace-pre">{line || ' '}</span>
                </div>
              ))}
            </code>
          </pre>
        </div>
      </div>
    </section>
  );
}
