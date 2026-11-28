const normalize = value => String(value || '').normalize('NFKC').toLocaleLowerCase().replace(/\s+/g, ' ').trim();
const textOf = value => typeof value === 'string' ? value : Array.isArray(value) ? value.map(textOf).join(' ') : value && typeof value === 'object' ? Object.values(value).map(textOf).join(' ') : '';
export const queryTerms = query => [...new Set(normalize(query).slice(0, 200).split(' ').filter(Boolean))];

// Index authored knowledge, never IDs, URLs, provenance or answer indexes.
export function createKnowledgeSearch(units) {
  const entries = units.map(unit => {
    const title = [unit.title, unit.shortTitle, unit.engineeringArticle?.title].filter(Boolean).join(' ');
    const records = [];
    const add = (label, value, target, weight, preview) => {
      const matchText = textOf(value).replace(/\s+/g, ' ').trim();
      const text = preview ? textOf(preview).replace(/\s+/g, ' ').trim() : matchText;
      if (matchText) records.push({label, text, normalized: normalize(matchText), target, weight});
    };
    add('章节概览', [title, unit.goal, unit.kicker, unit.engineeringArticle?.lead], {type:'title'}, 70);
    (unit.engineeringArticle?.sections || []).forEach((section, index) => {
      const target = {type:'section', index};
      add(`正文 · ${section.title}`, section.title, target, 120, [section.title, section.paragraphs?.[0]]);
      add(`正文 · ${section.title}`, [section.paragraphs, section.table, section.code?.text, section.diagram?.nodes?.map(node=>[node.label,node.detail]), section.diagram?.caption, section.result], target, 55);
    });
    add('人物对话', (unit.dialogue || []).map(line => line.text), {type:'card', id:'chatCard'}, 40);
    add('概念与术语', [unit.glossary, unit.agentModule ? [] : unit.eli5], {type:'concept'}, 35);
    if(!unit.engineeringArticle) add('正文', [unit.principles, unit.deepDive, unit.sqlLesson], {type:'card', id:'technicalCard'}, 35);
    add('任务与验收', [unit.task, unit.accept], {type:'card', id:'exerciseCard'}, 30);
    add('论道概览', [unit.interviewSummary?.problem, unit.interviewSummary?.boundary, unit.interviewSummary?.evidence], {type:'card', id:'interviewSummary'}, 30);
    (unit.interviewSummary?.questions || []).forEach((question, index) => {
      add(`追问 · ${question.question}`, [question.question, question.answer, question.followUp], {type:'discussion', index}, 60);
    });
    return {unit, title:normalize(title), records};
  });
  return {
    search(query) {
      const terms = queryTerms(query);
      if (!terms.length) return [];
      const results = [];
      for (const entry of entries) {
        let best;
        for (const record of entry.records) {
          if (!terms.every(term => record.normalized.includes(term))) continue;
          const score = record.weight + (terms.every(term => entry.title.includes(term)) ? 60 : 0);
          if (best && best.score >= score) continue;
          const offset = Math.max(0, normalize(record.text).indexOf(terms[0]) - 38);
          const excerpt = record.text.slice(offset, offset + 150);
          best = {unit:entry.unit, target:record.target, label:record.label, score, snippet:(offset ? '…' : '') + excerpt + (offset + 150 < record.text.length ? '…' : '')};
        }
        if (best) results.push(best);
      }
      return results.sort((a,b) => b.score - a.score);
    }
  };
}
