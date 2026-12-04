import { getDb } from './product-service';
import type { AppErrorLog } from './types';
import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';

interface LogErrorData {
  path: string;
  functionName: string;
  errorMessage: string;
  stackTrace?: string;
  metadata?: Record<string, any>;
}

export async function logError(errorData: LogErrorData): Promise<void> {
  try {
    const db = await getDb();
    const logsCollection = db.collection('errorLogs');

    const newLogEntry = {
      timestamp: new Date(),
      path: errorData.path,
      functionName: errorData.functionName,
      errorMessage: errorData.errorMessage,
      stackTrace: errorData.stackTrace,
      metadata: errorData.metadata,
      isResolved: false,
    };

    await logsCollection.insertOne(newLogEntry);
    console.log('Error logged successfully.');
    revalidatePath('/admin/logs');
  } catch (dbError) {
    console.error('Failed to log error to database:', dbError);
    console.error('Original error details:', errorData);
  }
}

const logFromDoc = (doc: any): AppErrorLog | null => {
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    timestamp: doc.timestamp.toISOString(),
    path: doc.path,
    functionName: doc.functionName,
    errorMessage: doc.errorMessage,
    stackTrace: doc.stackTrace,
    metadata: doc.metadata,
    isResolved: doc.isResolved || false,
  };
};

export async function getAllLogs(): Promise<AppErrorLog[]> {
  const session = await auth();
  if (!session?.user?.isAdmin) {
    return [];
  }

  try {
    const db = await getDb();
    const logsCollection = db.collection('errorLogs');
    const logs = await logsCollection.find({}).sort({ timestamp: -1 }).toArray();
    return logs.map(logFromDoc).filter((log): log is AppErrorLog => log !== null);
  } catch (error) {
    console.error('Failed to fetch logs:', error);
    return [];
  }
}
