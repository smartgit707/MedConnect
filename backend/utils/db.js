import fs from 'fs';
import path from 'path';

const dataDir = './data';

export function readCollection(name) {
  const file = path.join(dataDir, name + '.json');
  if (!fs.existsSync(file)) return [];
  return JSON.parse(fs.readFileSync(file, 'utf-8'));
}

export function writeCollection(name, data) {
  const file = path.join(dataDir, name + '.json');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}
