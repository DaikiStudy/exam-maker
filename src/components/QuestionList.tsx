import { useMemo } from 'react';
import type { Question } from '../types';
import './QuestionList.css';

interface Props {
  questions: Question[];
  onDelete: (id: string) => void;
}

export function QuestionList({ questions, onDelete }: Props) {
  const sorted = useMemo(
    () => [...questions].sort((a, b) => a.number - b.number),
    [questions]
  );

  if (sorted.length === 0) {
    return (
      <div className="qlist-empty">
        まだ問題が登録されていません。上のフォームから追加してください。
      </div>
    );
  }

  return (
    <div className="qlist">
      <h2 className="qlist-title">問題一覧（{sorted.length}件）</h2>
      <div className="qlist-cards">
        {sorted.map(q => (
          <div key={q.id} className="qlist-card">
            <div className="qlist-card-header">
              <span className="qlist-card-number">問{q.number}</span>
              <div className="qlist-card-meta">
                {q.contributor && (
                  <span className="qlist-card-contributor">
                    {q.contributor}
                    {q.enteredBy && q.enteredBy !== q.contributor && (
                      <span className="qlist-card-proxy">（代理: {q.enteredBy}）</span>
                    )}
                  </span>
                )}
                <button
                  className="qlist-btn-delete"
                  onClick={() => {
                    if (confirm(`問${q.number} を削除しますか？`)) {
                      onDelete(q.id);
                    }
                  }}
                >
                  削除
                </button>
              </div>
            </div>
            <p className="qlist-card-text">{q.text}</p>
            <ul className="qlist-card-choices">
              {q.choices
                .filter(c => c.text.trim() !== '')
                .map(c => (
                  <li key={c.label} className="qlist-card-choice">
                    <span className="qlist-choice-label">{c.label}.</span>
                    {c.text}
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
