// Top 10 scores saved in this browser with localStorage. Nicknames only.
const Leaderboard = (() => {
  const KEY = 'battleman.scores.v1';
  const MAX = 10;

  // Blocked words, stored encoded so the source stays kid-friendly.
  // Before the '|' they are blocked anywhere in a name; after it, only as the whole name.
  const [PARTS, EXACT] = atob(
    'ZnVjayxzaGl0LGJpdGNoLGN1bnQsZGljayxjb2NrLHB1c3N5LHNsdXQsd2hvcmUsZmFnLG5pZ2csbmF6aSxwZW5pcyx2YWdpbixwb3JuLHNleCxib29iLHBpc3MsdHdhdCx3YW5rLGJhc3RhcmQsYXNzaG9sZSxkYW1uLGRpbGRvLHRpdHMsaG9ybnl8YXNzLGt5cyx3dGYsc3RmdSxidXR0LHBvbyxzdWNr'
  ).split('|').map(s => s.split(','));
  const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' };

  function isEntry(e) {
    return e && typeof e.name === 'string' && typeof e.score === 'number' && typeof e.date === 'string';
  }

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(data) ? data.filter(isEntry).slice(0, MAX) : [];
    } catch (e) {
      return [];
    }
  }

  function save(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* storage blocked */ }
  }

  function isBlocked(name) {
    const n = name.toLowerCase().replace(/[013457]/g, c => LEET[c]);
    return PARTS.some(w => n.includes(w)) || EXACT.includes(n);
  }

  // Returns an error message, or '' when the name is fine.
  function validate(name) {
    if (!name) return 'Type a nickname first.';
    if (/\s/.test(name)) return 'No spaces, please.';
    if (!/^[A-Za-z0-9]+$/.test(name)) return 'Letters and numbers only.';
    if (name.length < 3) return 'At least 3 characters.';
    if (name.length > 12) return '12 characters max.';
    if (isBlocked(name)) return 'Please pick a friendlier name.';
    return '';
  }

  function qualifies(score) {
    const list = load();
    return score > 0 && (list.length < MAX || score > list[list.length - 1].score);
  }

  function today() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  // Adds a score and returns its place (0-based), or -1 if it did not make the top 10.
  function add(name, score) {
    const entry = { name, score, date: today() };
    const list = load();
    list.push(entry);
    list.sort((a, b) => b.score - a.score);
    const top = list.slice(0, MAX);
    save(top);
    return top.indexOf(entry);
  }

  function reset() {
    try { localStorage.removeItem(KEY); } catch (e) { /* storage blocked */ }
  }

  return { MAX, load, add, reset, validate, qualifies };
})();
