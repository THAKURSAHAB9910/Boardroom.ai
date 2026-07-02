import fs from 'fs/promises';
import path from 'path';
import { CommitteeState } from '../agents/state';

const DATA_DIR = path.join(process.cwd(), 'src', 'data');
const FILE_PATH = path.join(DATA_DIR, 'investigations.json');

export interface HistoryItem {
  id: string;
  companyName: string;
  ticker: string;
  date: string;
  decision: 'INVEST' | 'PASS';
  confidence: number;
  state: CommitteeState;
}

/**
 * Saves a completed committee session state to the local JSON file.
 */
export async function saveToHistory(state: CommitteeState): Promise<HistoryItem> {
  await fs.mkdir(DATA_DIR, { recursive: true });

  let items: HistoryItem[] = [];
  try {
    const fileContent = await fs.readFile(FILE_PATH, 'utf-8');
    items = JSON.parse(fileContent);
  } catch (e) {
    // File doesn't exist or is empty
    items = [];
  }

  const newItem: HistoryItem = {
    id: `${state.ticker}_${Date.now()}`,
    companyName: state.companyName,
    ticker: state.ticker,
    date: new Date().toLocaleString(),
    decision: state.finalResolution?.decision || 'PASS',
    confidence: state.finalResolution?.confidence || 0,
    state,
  };

  // Add to the front of the list
  items.unshift(newItem);

  // Keep top 20 items to save space
  if (items.length > 20) {
    items = items.slice(0, 20);
  }

  await fs.writeFile(FILE_PATH, JSON.stringify(items, null, 2), 'utf-8');
  return newItem;
}

/**
 * Loads all investigation history records.
 */
export async function loadHistory(): Promise<HistoryItem[]> {
  try {
    const fileContent = await fs.readFile(FILE_PATH, 'utf-8');
    return JSON.parse(fileContent);
  } catch (e) {
    return [];
  }
}

/**
 * Deletes a history item by ID.
 */
export async function deleteHistoryItem(id: string): Promise<void> {
  try {
    const fileContent = await fs.readFile(FILE_PATH, 'utf-8');
    let items: HistoryItem[] = JSON.parse(fileContent);
    items = items.filter(item => item.id !== id);
    await fs.writeFile(FILE_PATH, JSON.stringify(items, null, 2), 'utf-8');
  } catch (e) {
    console.error('Failed to delete history item:', e);
  }
}
