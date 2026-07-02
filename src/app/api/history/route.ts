import { NextRequest, NextResponse } from 'next/server';
import { loadHistory, deleteHistoryItem } from '@/lib/utils/history';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const history = await loadHistory();
    return NextResponse.json(history);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to load history' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { id } = await req.json();
    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }
    await deleteHistoryItem(id);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to delete item' }, { status: 500 });
  }
}
