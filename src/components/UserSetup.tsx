import { useState } from 'react';
import './UserSetup.css';

interface Props {
  onRegister: (name: string) => void;
}

export function UserSetup({ onRegister }: Props) {
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed) onRegister(trimmed);
  };

  return (
    <div className="user-setup">
      <div className="user-setup-card">
        <h1 className="user-setup-title">テスト再現問題作成ツール</h1>
        <p className="user-setup-desc">まずあなたの名前を登録してください。</p>
        <form className="user-setup-form" onSubmit={handleSubmit}>
          <input
            className="user-setup-input"
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="名前を入力（例: 田中）"
            autoFocus
          />
          <button className="user-setup-btn" type="submit" disabled={!name.trim()}>
            登録して開始
          </button>
        </form>
      </div>
    </div>
  );
}
