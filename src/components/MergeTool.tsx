import { useState, useCallback, useRef, useMemo } from 'react';
import type { Question } from '../types';
import { useClipboard } from '../hooks/useClipboard';
import { useUndo } from '../hooks/useUndo';
import { mergeAllQuestions, formatMergedAsText, getContributorStats } from '../utils/mergeQuestions';
import './MergeTool.css';

interface ImportedFile {
  name: string;
  questions: Question[];
}

export function MergeTool() {
  const [importedFiles, setImportedFilesRaw] = useState<ImportedFile[]>([]);
  const filesUndo = useUndo<ImportedFile[]>(20);
  const [mergedText, setMergedText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { copy, isCopied } = useClipboard();

  const setImportedFiles = useCallback((updater: ImportedFile[] | ((prev: ImportedFile[]) => ImportedFile[])) => {
    setImportedFilesRaw(prev => {
      const next = updater instanceof Function ? updater(prev) : updater;
      filesUndo.push(prev);
      return next;
    });
  }, [filesUndo]);

  const handleFilesUndo = useCallback(() => {
    const prev = filesUndo.pop();
    if (prev !== undefined) {
      setImportedFilesRaw(prev);
      setMergedText('');
    }
  }, [filesUndo]);

  const allQuestions = useMemo(
    () => importedFiles.flatMap(f => f.questions),
    [importedFiles]
  );

  const stats = useMemo(
    () => getContributorStats(allQuestions),
    [allQuestions]
  );

  const uniqueQuestionCount = useMemo(() => {
    return new Set(allQuestions.map(q => q.number)).size;
  }, [allQuestions]);

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    for (const file of Array.from(files)) {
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
              contributor: q.contributor ?? '',
              enteredBy: q.enteredBy ?? '',
            }));
            if (valid.length > 0) {
              setImportedFiles(prev => [...prev, { name: file.name, questions: valid }]);
            }
          }
        } catch {
          alert(`${file.name} の読み込みに失敗しました。`);
        }
      };
      reader.readAsText(file);
    }
    e.target.value = '';
  }, [setImportedFiles]);

  const removeFile = useCallback((index: number) => {
    setImportedFiles(prev => prev.filter((_, i) => i !== index));
    setMergedText('');
  }, [setImportedFiles]);

  const handleMerge = useCallback(() => {
    const merged = mergeAllQuestions(allQuestions);
    const text = formatMergedAsText(merged);
    setMergedText(text);
  }, [allQuestions]);

  const handleCopy = () => {
    if (mergedText) copy(mergedText);
  };

  const handlePdfExport = useCallback(async () => {
    if (!mergedText) return;
    try {
      const { exportMergedPdf } = await import('../utils/pdfExport');
      const merged = mergeAllQuestions(allQuestions);
      await exportMergedPdf(merged);
    } catch (err) {
      alert('PDF出力に失敗しました: ' + (err instanceof Error ? err.message : String(err)));
    }
  }, [mergedText, allQuestions]);

  return (
    <div className="merge-tool">
      <h2 className="merge-title">問題統合ツール</h2>
      <p className="merge-desc">
        各メンバーのJSONファイルをインポートして、問題番号順に統合します。
        重複する問題番号は選択肢を比較し、取りこぼしなくまとめます。
      </p>

      <div className="merge-import-section">
        <button className="merge-btn merge-btn-import" onClick={handleImportClick}>
          JSONファイルを追加
        </button>
        {filesUndo.canUndo && (
          <button className="merge-btn merge-btn-undo" onClick={handleFilesUndo}>
            ↩ 戻す（{filesUndo.historyLength}）
          </button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          multiple
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
      </div>

      {importedFiles.length > 0 && (
        <div className="merge-files">
          <h3 className="merge-files-title">読み込み済みファイル</h3>
          <ul className="merge-files-list">
            {importedFiles.map((f, i) => (
              <li key={i} className="merge-file-item">
                <span className="merge-file-name">{f.name}</span>
                <span className="merge-file-count">{f.questions.length}問</span>
                <button className="merge-file-remove" onClick={() => removeFile(i)}>×</button>
              </li>
            ))}
          </ul>
          <p className="merge-files-total">
            合計: {allQuestions.length}件（ユニーク {uniqueQuestionCount}問）
          </p>
        </div>
      )}

      {stats.length > 0 && (
        <div className="merge-stats">
          <h3 className="merge-stats-title">記載率・貢献者一覧</h3>
          <div className="merge-stats-grid">
            {stats.map(s => (
              <div key={s.name} className="merge-stats-card">
                <div className="merge-stats-name">{s.name}</div>
                <div className="merge-stats-count">{s.questionCount}問</div>
                <div className="merge-stats-bar-wrap">
                  <div
                    className="merge-stats-bar"
                    style={{ width: `${Math.min(100, (s.questionCount / Math.max(uniqueQuestionCount, 1)) * 100)}%` }}
                  />
                </div>
                <div className="merge-stats-numbers">
                  {s.questionNumbers.map(n => `問${n}`).join(', ')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {importedFiles.length > 0 && (
        <button className="merge-btn merge-btn-merge" onClick={handleMerge}>
          統合して出力
        </button>
      )}

      {mergedText && (
        <div className="merge-output">
          <div className="merge-output-header">
            <h3 className="merge-output-title">統合結果（編集可能）</h3>
            <div className="merge-output-actions">
              <button className="merge-btn merge-btn-copy" onClick={handleCopy}>
                {isCopied ? 'コピーしました!' : 'テキストをコピー'}
              </button>
              <button className="merge-btn merge-btn-pdf" onClick={handlePdfExport}>
                PDF出力
              </button>
            </div>
          </div>
          <textarea
            className="merge-output-text"
            value={mergedText}
            onChange={e => setMergedText(e.target.value)}
            rows={Math.min(30, mergedText.split('\n').length + 2)}
          />
        </div>
      )}
    </div>
  );
}
