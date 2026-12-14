export function summarizeModality(values) {
  const modes = new Set(values.filter(v => v === 'typed' || v === 'voice' || v === 'choice'));
  return modes.size > 1 ? 'mixed' : ([...modes][0] || 'unknown');
}

export function classifyAttempt(entry) {
  const { type, detail } = entry;
  switch (type) {
    case 'coach': {
      const via = entry.modality || summarizeModality([detail?.via]);
      return { modality: via, skill: via === 'voice' ? 'Spoken response (transcript)' : via === 'typed' ? 'Written practice' : 'Coach practice' };
    }
    case 'lesson': return { modality: 'choice', skill: entry.skill === 'Speaking' ? 'Lesson quiz' : entry.skill || 'Lesson quiz' };
    case 'check': return { modality: 'choice', skill: detail?.kind === 'grammar' ? 'Grammar' : 'Phonics' };
    case 'pron':
    case 'speak': return { modality: 'voice', skill: 'Transcript match' };
    case 'placement': return { modality: detail?.speakingTested ? 'mixed' : 'choice', skill: 'Placement' };
    case 'interview': return { modality: entry.modality || 'unknown', skill: 'Interview' };
    case 'live': return { modality: entry.modality || 'unknown', skill: 'Conversation participation' };
    case 'call': return { modality: entry.modality || 'unknown', skill: 'Call practice' };
    default: return { modality: 'unknown', skill: 'Practice' };
  }
}
