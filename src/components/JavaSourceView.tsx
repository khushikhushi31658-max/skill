import { useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderGit2 } from 'lucide-react';
import { JAVA_PROJECT_FILES } from '../data/javaProjectFiles';
import { downloadTextFile } from '../utils/cryptoAndExport';

interface JavaSourceViewProps {
  onNotify: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
}

export function JavaSourceView({ onNotify }: JavaSourceViewProps) {
  const [selectedPath, setSelectedPath] = useState(JAVA_PROJECT_FILES[0].path);
  const [copied, setCopied] = useState(false);

  const activeFile =
    JAVA_PROJECT_FILES.find((f) => f.path === selectedPath) ?? JAVA_PROJECT_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      onNotify('success', 'Copied to Clipboard', `${activeFile.path} copied.`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('error', 'Copy Failed', 'Select and copy the code manually from the viewer.');
    }
  };

  const handleDownload = () => {
    const filename = activeFile.path.split('/').pop() ?? 'source.txt';
    downloadTextFile(filename, activeFile.content);
    onNotify('success', 'File Downloaded', `Saved ${filename}.`);
  };

  return (
    <div className="space-y-6">
      {/* Local Setup Checklist */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex items-start gap-3">
          <FolderGit2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0F2744]" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Running the Native Java + Swing + JDBC + MySQL Project Locally
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Install Java JDK 17+, Apache Maven, and MySQL 8.x on your computer (Antigravity IDE). Copy these starter files into your local Maven folder <span className="font-mono">LandRecordsManagementSystem/</span>, run <span className="font-mono">database/land_records.sql</span> in MySQL Workbench, copy <span className="font-mono">db.properties.example</span> to <span className="font-mono">db.properties</span>, then run <span className="font-mono">mvn compile exec:java</span>.
            </p>
          </div>
        </div>
      </section>

      {/* File Browser & Code Viewer */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <aside className="overflow-hidden rounded-lg border border-slate-200 bg-white xl:col-span-4">
          <div className="border-b border-slate-200 px-4 py-3 text-xs font-semibold text-slate-700">
            Maven &amp; SQL Project Files ({JAVA_PROJECT_FILES.length})
          </div>
          <ul className="divide-y divide-slate-100">
            {JAVA_PROJECT_FILES.map((file) => {
              const active = file.path === activeFile.path;
              return (
                <li key={file.path}>
                  <button
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors ${
                      active ? 'bg-[#0F2744]/8' : 'hover:bg-slate-50'
                    }`}
                  >
                    <FileCode2
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        active ? 'text-[#0F2744]' : 'text-slate-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs font-semibold text-slate-900">
                        {file.path}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {file.title} · {file.category}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
            <div className="min-w-0">
              <h3 className="truncate font-mono text-sm font-semibold text-slate-900">
                {activeFile.path}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">{activeFile.description}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-[#0F2744] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1B365D]"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
            </div>
          </div>

          <pre className="max-h-[560px] overflow-auto bg-[#0B192C] p-5 font-mono text-xs leading-relaxed text-slate-100">
            <code>{activeFile.content}</code>
          </pre>
        </section>
      </div>
    </div>
  );
}
