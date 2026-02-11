import type { Question, Choice } from '../types';

export interface MergedChoice {
  label: string;
  variants: string[];
  labelConflicts?: string[];
}

export interface MergedQuestion {
  number: number;
  contributors: string[];
  variants: { text: string; choices: Choice[]; contributor: string }[];
  merged: {
    text: string;
    choices: MergedChoice[];
    notes: string[];
  };
}

export interface ContributorStats {
  name: string;
  questionCount: number;
  questionNumbers: number[];
}

function mergeChoices(
  allChoiceSets: Choice[][],
  contributorNames: string[]
): { choices: MergedChoice[]; notes: string[] } {
  const allLabels = new Set<string>();
  for (const set of allChoiceSets) {
    for (const c of set) {
      if (c.text.trim()) allLabels.add(c.label);
    }
  }

  // Detect label shifts: same text appearing at different labels across contributors
  // Map: text -> Map<label, contributor names>
  const textLabelMap = new Map<string, Map<string, string[]>>();
  for (let i = 0; i < allChoiceSets.length; i++) {
    const contributor = contributorNames[i] || `記録者${i + 1}`;
    for (const c of allChoiceSets[i]) {
      const text = c.text.trim();
      if (!text) continue;
      const labelMap = textLabelMap.get(text) ?? new Map<string, string[]>();
      const names = labelMap.get(c.label) ?? [];
      if (!names.includes(contributor)) names.push(contributor);
      labelMap.set(c.label, names);
      textLabelMap.set(text, labelMap);
    }
  }

  // Find texts that appear at multiple different labels
  const shiftedTexts = new Map<string, Map<string, string[]>>();
  for (const [text, labelMap] of textLabelMap) {
    if (labelMap.size > 1) {
      shiftedTexts.set(text, labelMap);
    }
  }

  // Merge by label
  const sorted = [...allLabels].sort();
  const choices: MergedChoice[] = sorted.map(label => {
    const texts: string[] = [];
    for (const set of allChoiceSets) {
      const found = set.find(c => c.label === label);
      const t = found?.text.trim() ?? '';
      if (t && !texts.includes(t)) texts.push(t);
    }

    // Check for label conflicts on each variant text
    const labelConflicts: string[] = [];
    for (const t of texts) {
      const shifted = shiftedTexts.get(t);
      if (shifted) {
        const otherEntries: string[] = [];
        for (const [otherLabel, names] of shifted) {
          if (otherLabel !== label) {
            otherEntries.push(`${otherLabel}(${names.join(',')})`);
          }
        }
        if (otherEntries.length > 0) {
          labelConflicts.push(`「${t}」→ ${otherEntries.join(', ')} にも記録`);
        }
      }
    }

    return {
      label,
      variants: texts,
      labelConflicts: labelConflicts.length > 0 ? labelConflicts : undefined,
    };
  });

  // Build summary notes about label shifts
  const notes: string[] = [];
  if (shiftedTexts.size > 0) {
    for (const [text, labelMap] of shiftedTexts) {
      const entries: string[] = [];
      for (const [label, names] of [...labelMap.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
        entries.push(`${label}(${names.join(',')})`);
      }
      notes.push(`※「${text}」が複数ラベルに記録: ${entries.join(' / ')}`);
    }
  }

  return { choices, notes };
}

export function mergeAllQuestions(allQuestions: Question[]): MergedQuestion[] {
  const groups = new Map<number, Question[]>();

  for (const q of allQuestions) {
    const existing = groups.get(q.number) ?? [];
    existing.push(q);
    groups.set(q.number, existing);
  }

  const result: MergedQuestion[] = [];

  for (const [number, questions] of [...groups.entries()].sort((a, b) => a[0] - b[0])) {
    const variants = questions.map(q => ({
      text: q.text.trim(),
      choices: q.choices,
      contributor: q.contributor || '不明',
    }));

    const contributors = [...new Set(variants.map(v => v.contributor))];

    const uniqueTexts = [...new Set(variants.map(v => v.text))];
    const mergedText = uniqueTexts.length === 1
      ? uniqueTexts[0]
      : uniqueTexts.join('\n【別の記録】');

    const { choices: mergedChoices, notes } = mergeChoices(
      variants.map(v => v.choices),
      variants.map(v => v.contributor)
    );

    result.push({
      number,
      contributors,
      variants,
      merged: {
        text: mergedText,
        choices: mergedChoices,
        notes,
      },
    });
  }

  return result;
}

export function getContributorStats(allQuestions: Question[]): ContributorStats[] {
  const map = new Map<string, number[]>();

  for (const q of allQuestions) {
    const name = q.contributor || '不明';
    const nums = map.get(name) ?? [];
    if (!nums.includes(q.number)) nums.push(q.number);
    map.set(name, nums);
  }

  return [...map.entries()]
    .map(([name, nums]) => ({
      name,
      questionCount: nums.length,
      questionNumbers: nums.sort((a, b) => a - b),
    }))
    .sort((a, b) => b.questionCount - a.questionCount);
}

export function formatMergedAsText(merged: MergedQuestion[]): string {
  return merged.map(q => {
    let text = `問${q.number}. ${q.merged.text}`;

    const choiceLines = q.merged.choices.map(c => {
      if (c.variants.length === 0) return null;
      let line: string;
      if (c.variants.length === 1) {
        line = `  ${c.label}. ${c.variants[0]}`;
      } else {
        line = `  ${c.label}. ${c.variants[0]}\n      【別の記録】${c.variants.slice(1).join('\n      【別の記録】')}`;
      }
      if (c.labelConflicts && c.labelConflicts.length > 0) {
        line += '\n      ' + c.labelConflicts.map(lc => `※${lc}`).join('\n      ');
      }
      return line;
    }).filter(Boolean);

    if (choiceLines.length > 0) {
      text += '\n' + choiceLines.join('\n');
    }

    if (q.merged.notes.length > 0) {
      text += '\n  ' + q.merged.notes.join('\n  ');
    }

    if (q.contributors.length > 0) {
      text += `\n  [記録: ${q.contributors.join(', ')}]`;
    }

    return text;
  }).join('\n\n');
}
