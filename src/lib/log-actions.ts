'use server';

import { auth } from '@/auth';
import { getDb } from './product-service';
import { revalidatePath } from 'next/cache';
import { ObjectId } from 'mongodb';

export async function toggleLogResolvedStatus(logId: string): Promise<{ success: boolean; message: string }> {
  const session = await auth();
  if (!session?.user?.isAdmin) {
    return { success: false, message: 'No autorizado.' };
  }

  if (!ObjectId.isValid(logId)) {
    return { success: false, message: 'Invalid log ID.' };
  }

  try {
    const db = await getDb();
    const logsCollection = db.collection('errorLogs');
    const log = await logsCollection.findOne({ _id: new ObjectId(logId) });
    if (!log) return { success: false, message: 'Log not found.' };

    const newStatus = !log.isResolved;
    await logsCollection.updateOne({ _id: new ObjectId(logId) }, { $set: { isResolved: newStatus } });

    revalidatePath('/admin/logs');
    return { success: true, message: `Log status updated to ${newStatus ? 'resolved' : 'unresolved'}` };
  } catch (error) {
    console.error('Failed to update log status:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, message };
  }
}

export async function clearAllLogs(): Promise<{ success: boolean; message: string }> {
  const session = await auth();
  if (!session?.user?.isAdmin) {
    return { success: false, message: 'No autorizado.' };
  }

  try {
    const db = await getDb();
    const logsCollection = db.collection('errorLogs');
    await logsCollection.deleteMany({});
    revalidatePath('/admin/logs');
    return { success: true, message: 'All logs have been cleared.' };
  } catch (error) {
    console.error('Failed to clear logs:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, message };
  }
}
