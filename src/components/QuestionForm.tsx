import { useState, useCallback } from 'react';
import type { Question, Choice } from '../types';
import './QuestionForm.css';

const DEFAULT_LABELS = ['a', 'b', 'c', 'd', 'e'];
const ALL_LABELS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k'];

interface DraftQuestion {
  key: string;
  number: string;
  text: string;
  choices: Choice[];
}

function createDraft(): DraftQuestion {
  return {
    key: crypto.randomUUID(),
    number: '',
    text: '',
    choices: DEFAULT_LABELS.map(label => ({ label, text: '' })),
  };
}

interface Props {
  userName: string;
  onSubmitAll: (questions: Question[]) => void;
}

export function QuestionForm({ userName, onSubmitAll }: Props) {
  const [drafts, setDrafts] = useState<DraftQuestion[]>([createDraft()]);
  const [isProxy, setIsProxy] = useState(false);
  const [proxyName, setProxyName] = useState('');

  const updateDraft = useCallback((key: string, field: Partial<DraftQuestion>) => {
    setDrafts(prev => prev.map(d => d.key === key ? { ...d, ...field } : d));
  }, []);

  const handleChoiceChange = useCallback((draftKey: string, index: number, value: string) => {
    setDrafts(prev => prev.map(d => {
      if (d.key !== draftKey) return d;
      const choices = d.choices.map((c, i) => i === index ? { ...c, text: value } : c);
      return { ...d, choices };
    }));
  }, []);

  const addChoice = useCallback((draftKey: string) => {
    setDrafts(prev => prev.map(d => {
      if (d.key !== draftKey || d.choices.length >= ALL_LABELS.length) return d;
      return { ...d, choices: [...d.choices, { label: ALL_LABELS[d.choices.length], text: '' }] };
    }));
  }, []);

  const removeChoice = useCallback((draftKey: string, index: number) => {
    setDrafts(prev => prev.map(d => {
      if (d.key !== draftKey || d.choices.length <= DEFAULT_LABELS.length) return d;
      const filtered = d.choices.filter((_, i) => i !== index);
      return { ...d, choices: filtered.map((c, i) => ({ ...c, label: ALL_LABELS[i] })) };
    }));
  }, []);

  const addDraft = useCallback(() => {
    setDrafts(prev => [...prev, createDraft()]);
  }, []);

  const removeDraft = useCallback((key: string) => {
    setDrafts(prev => prev.length <= 1 ? prev : prev.filter(d => d.key !== key));
  }, []);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();

    const valid = drafts.filter(d => {
      const num = parseInt(d.number, 10);
      return !isNaN(num) && d.text.trim() !== '';
    });

    if (valid.length === 0) return;

    const contributor = isProxy && proxyName.trim() ? proxyName.trim() : userName;

    const questions: Question[] = valid.map(d => ({
      id: crypto.randomUUID(),
      number: parseInt(d.number, 10),
      text: d.text.trim(),
      choices: d.choices.map(c => ({ ...c, text: c.text.trim() })),
      contributor,
      enteredBy: userName,
    }));

    onSubmitAll(questions);
    setDrafts([createDraft()]);
    setIsProxy(false);
    setProxyName('');
  }, [drafts, onSubmitAll, userName, isProxy, proxyName]);

  return (
    <form className="qform" onSubmit={handleSubmit}>
      <h2 className="qform-title">問題入力</h2>
      <p className="qform-desc">担当する問題を入力してください。複数問まとめて送信できます。</p>

      <div className="qform-proxy-section">
        <label className="qform-proxy-toggle">
          <input
            type="checkbox"
            checked={isProxy}
            onChange={e => setIsProxy(e.target.checked)}
          />
          <span>代理記入（他の人の分を入力する）</span>
        </label>
        {isProxy && (
          <input
            className="qform-proxy-input"
            type="text"
            value={proxyName}
            onChange={e => setProxyName(e.target.value)}
            placeholder="担当者名を入力（例: 佐藤）"
          />
        )}
      </div>

      <div className="qform-drafts">
        {drafts.map((draft, draftIndex) => (
          <div key={draft.key} className="qform-draft">
            <div className="qform-draft-header">
              <span className="qform-draft-badge">#{draftIndex + 1}</span>
              {drafts.length > 1 && (
                <button
                  type="button"
                  className="qform-draft-remove"
                  onClick={() => removeDraft(draft.key)}
                >
                  この問題を削除
                </button>
              )}
            </div>

            <div className="qform-row">
              <label className="qform-label">問題番号</label>
              <input
                className="qform-number"
                type="number"
                min="1"
                value={draft.number}
                onChange={e => updateDraft(draft.key, { number: e.target.value })}
                placeholder="例: 1"
              />
            </div>

            <div className="qform-row">
              <label className="qform-label">問題文</label>
              <textarea
                className="qform-textarea"
                value={draft.text}
                onChange={e => updateDraft(draft.key, { text: e.target.value })}
                placeholder="問題文を入力..."
                rows={2}
              />
            </div>

            <div className="qform-row">
              <label className="qform-label">選択肢</label>
              <div className="qform-choices">
                {draft.choices.map((choice, index) => (
                  <div key={choice.label} className="qform-choice">
                    <span className="qform-choice-label">{choice.label}.</span>
                    <input
                      className="qform-choice-input"
                      type="text"
                      value={choice.text}
                      onChange={e => handleChoiceChange(draft.key, index, e.target.value)}
                      placeholder={`選択肢 ${choice.label}`}
                    />
                    {index >= DEFAULT_LABELS.length && (
                      <button
                        type="button"
                        className="qform-choice-remove"
                        onClick={() => removeChoice(draft.key, index)}
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {draft.choices.length < ALL_LABELS.length && (
                <button type="button" className="qform-add-choice" onClick={() => addChoice(draft.key)}>
                  + 選択肢を追加
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <button type="button" className="qform-add-draft" onClick={addDraft}>
        + もう1問追加
      </button>

      <div className="qform-actions">
        <button type="submit" className="qform-submit">
          {drafts.length > 1 ? `${drafts.length}問をまとめて送信` : '送信'}
        </button>
      </div>
    </form>
  );
}
