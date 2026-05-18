import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  getDocs, 
  query, 
  where, 
  onSnapshot,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { db, auth } from './firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface KBDocument {
  id?: string;
  title: string;
  content: string;
  type: 'dept' | 'rule' | 'report' | 'shared';
  department: string;
  authorId: string;
  createdAt?: Timestamp;
}

export const knowledgeService = {
  getDocuments: (type?: string, callback?: (docs: KBDocument[]) => void) => {
    const path = 'documents';
    try {
      let q = query(collection(db, path));
      if (type) {
        q = query(q, where('type', '==', type));
      }

      const subscriber = onSnapshot(q, (snapshot) => {
        const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as KBDocument));
        if (callback) callback(docs);
      }, (error) => {
        console.error("Firestore onSnapshot error:", error);
      });
      
      return subscriber;
    } catch (error) {
      console.error("Firestore getDocuments error:", error);
    }
  },

  createDocument: async (docData: Omit<KBDocument, 'id' | 'authorId' | 'createdAt'>, userId?: string) => {
    const path = 'documents';
    const finalUserId = userId || auth.currentUser?.uid;
    if (!finalUserId) throw new Error('Must be signed in or guest');
    
    try {
      const fullDoc = {
        ...docData,
        authorId: finalUserId,
        createdAt: serverTimestamp(),
      };
      return await addDoc(collection(db, path), fullDoc);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  generateKnowledge: async (prompt: string) => {
    try {
      const response = await fetch('/api/khub/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate knowledge');
      }

      const data = await response.json();
      return data.text;
    } catch (error) {
      console.error('Generation Error:', error);
      throw error;
    }
  },

  logUsage: async (tokens: number) => {
    const path = 'usage';
    if (!auth.currentUser) return;
    try {
      await addDoc(collection(db, path), {
        userId: auth.currentUser.uid,
        tokens,
        timestamp: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
};
