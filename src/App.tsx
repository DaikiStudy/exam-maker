import { useState, useCallback } from 'react';
import type { Question } from './types';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useUndo } from './hooks/useUndo';
import { UserSetup } from './components/UserSetup';
import { QuestionForm } from './components/QuestionForm';
import { QuestionList } from './components/QuestionList';
import { ExportPanel } from './components/ExportPanel';
import { MergeTool } from './components/MergeTool';
import './App.css';

type Mode = 'input' | 'merge';

function App() {
  const [userName, setUserName] = useLocalStorage<string>('exam-user-name', '');
  const [mode, setMode] = useState<Mode>('input');
  const [questions, setQuestionsRaw] = useLocalStorage<Question[]>('exam-questions', []);
  const questionsUndo = useUndo<Question[]>(30);

  const setQuestions = useCallback((updater: Question[] | ((prev: Question[]) => Question[])) => {
    questionsUndo.push(questions);
    setQuestionsRaw(updater);
  }, [questions, questionsUndo, setQuestionsRaw]);

  const handleUndo = useCallback(() => {
    const prev = questionsUndo.pop();
    if (prev !== undefined) {
      setQuestionsRaw(prev);
    }
  }, [questionsUndo, setQuestionsRaw]);

  const handleRegister = useCallback((name: string) => {
    setUserName(name);
  }, [setUserName]);

  const handleChangeName = useCallback(() => {
    const newName = prompt('新しい名前を入力:', userName);
    if (newName?.trim()) setUserName(newName.trim());
  }, [userName, setUserName]);

  const handleSubmitAll = useCallback((newQuestions: Question[]) => {
    setQuestions(prev => [...prev, ...newQuestions]);
  }, [setQuestions]);

  const handleDelete = useCallback((id: string) => {
    setQuestions(prev => prev.filter(q => q.id !== id));
  }, [setQuestions]);

  const handleImport = useCallback((imported: Question[]) => {
    setQuestions(prev => [...prev, ...imported]);
  }, [setQuestions]);

  const handleClearAll = useCallback(() => {
    if (confirm('全ての問題を削除しますか？')) {
      setQuestions([]);
    }
  }, [setQuestions]);

  if (!userName) {
    return <UserSetup onRegister={handleRegister} />;
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-user-bar">
          <span className="app-user-name">{userName}</span>
          <button className="app-user-change" onClick={handleChangeName}>名前を変更</button>
        </div>
        <h1 className="app-title">テスト再現問題作成ツール</h1>
        <nav className="app-nav">
          <button
            className={`app-nav-btn ${mode === 'input' ? 'active' : ''}`}
            onClick={() => setMode('input')}
          >
            問題入力
          </button>
          <button
            className={`app-nav-btn ${mode === 'merge' ? 'active' : ''}`}
            onClick={() => setMode('merge')}
          >
            統合ツール
          </button>
        </nav>
      </header>

      <main className="app-main">
        {mode === 'input' ? (
          <>
            <QuestionForm userName={userName} onSubmitAll={handleSubmitAll} />

            <QuestionList
              questions={questions}
              onDelete={handleDelete}
            />

            <ExportPanel
              questions={questions}
              onImport={handleImport}
            />

            <div className="app-bottom-actions">
              {questionsUndo.canUndo && (
                <button className="app-undo-btn" onClick={handleUndo}>
                  ↩ 元に戻す（{questionsUndo.historyLength}）
                </button>
              )}
              {questions.length > 0 && (
                <button className="app-clear-btn" onClick={handleClearAll}>
                  全ての問題を削除
                </button>
              )}
            </div>
          </>
        ) : (
          <MergeTool />
        )}
      </main>
    </div>
  );
}

export default App;
