import fs from 'node:fs';

export function readLocalDbFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) return {};
    const raw = fs.readFileSync(filePath, 'utf8');
    if (!raw || !raw.trim()) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (error) {
    console.error('Error reading local db:', error);
    return {};
  }
}

export function initializeLocalDbState(filePath, freshDbState) {
  const existingDb = readLocalDbFile(filePath);
  const nextDb = { ...freshDbState };

  Object.keys(freshDbState).forEach((key) => {
    const value = existingDb[key];
    if (Array.isArray(freshDbState[key])) {
      nextDb[key] = Array.isArray(value) ? value : [...freshDbState[key]];
      return;
    }
    nextDb[key] = value !== undefined ? value : freshDbState[key];
  });

  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(nextDb, null, 2), 'utf8');
  }

  return nextDb;
}
