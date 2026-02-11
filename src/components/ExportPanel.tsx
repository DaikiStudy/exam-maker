import { useMemo, useRef } from 'react';
import type { Question } from '../types';
import { useClipboard } from '../hooks/useClipboard';
import { formatQuestionsAsText } from '../utils/textFormatter';
import { downloadBlob } from '../utils/download';
import './ExportPanel.css';

interface Props {
  questions: Question[];
  onImport: (imported: Question[]) => void;
}

export function ExportPanel({ questions, onImport }: Props) {
  const { copy, isCopied } = useClipboard();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formattedText = useMemo(() => formatQuestionsAsText(questions), [questions]);

  const handleCopy = () => {
    if (formattedText) copy(formattedText);
  };

  const handleJsonExport = () => {
    const sorted = [...questions].sort((a, b) => a.number - b.number);
    const json = JSON.stringify(sorted, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    downloadBlob(blob, `exam-questions-${Date.now()}.json`);
  };

  const handleJsonImport = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result as string);
        if (Array.isArray(data)) {
          const valid = data.filter(
            (q): q is Question =>
              typeof q.number === 'number' &&
              typeof q.text === 'string' &&
              Array.isArray(q.choices)
          ).map(q => ({
            ...q,
            id: q.id ?? crypto.randomUUID(),
          }));
          onImport(valid);
          alert(`${valid.length}問をインポートしました。`);
        }
      } catch {
        alert('JSONファイルの読み込みに失敗しました。');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="export-panel">
      <h2 className="export-title">出力・共有</h2>

      <div className="export-buttons">
        <button className="export-btn export-btn-copy" onClick={handleCopy} disabled={questions.length === 0}>
          {isCopied ? 'コピーしました!' : 'テキストをコピー'}
        </button>
        <button className="export-btn export-btn-json-export" onClick={handleJsonExport} disabled={questions.length === 0}>
          JSONエクスポート
        </button>
        <button className="export-btn export-btn-json-import" onClick={handleJsonImport}>
          JSONインポート
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
      </div>

      {questions.length > 0 && (
        <div className="export-preview">
          <label className="export-preview-label">テキストプレビュー</label>
          <textarea
            className="export-preview-text"
            value={formattedText}
            readOnly
            rows={Math.min(20, formattedText.split('\n').length + 1)}
          />
        </div>
      )}
    </div>
  );
}
