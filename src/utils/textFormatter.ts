import type { Question } from '../types';

export function formatQuestionsAsText(questions: Question[]): string {
  const sorted = [...questions].sort((a, b) => a.number - b.number);

  return sorted.map(q => {
    const choicesText = q.choices
      .filter(c => c.text.trim() !== '')
      .map(c => `  ${c.label}. ${c.text}`)
      .join('\n');
    return `問${q.number}. ${q.text}\n${choicesText}`;
  }).join('\n\n');
}
