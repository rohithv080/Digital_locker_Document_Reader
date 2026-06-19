/**
 * Documents store — in-memory cache of document metadata from SQLite.
 */
import { create } from 'zustand';
import type { DocumentRecord } from '../lib/db/queries';

interface DocumentsState {
  documents: DocumentRecord[];
  isLoading: boolean;
  setDocuments: (docs: DocumentRecord[]) => void;
  addDocument: (doc: DocumentRecord) => void;
  updateDocument: (id: string, updates: Partial<DocumentRecord>) => void;
  removeDocument: (id: string) => void;
  setLoading: (loading: boolean) => void;
}

export const useDocumentsStore = create<DocumentsState>((set) => ({
  documents: [],
  isLoading: false,

  setDocuments: (docs) => set({ documents: docs }),

  addDocument: (doc) =>
    set((state) => ({
      documents: [doc, ...state.documents],
    })),

  updateDocument: (id, updates) =>
    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === id ? { ...d, ...updates } : d
      ),
    })),

  removeDocument: (id) =>
    set((state) => ({
      documents: state.documents.filter((d) => d.id !== id),
    })),

  setLoading: (loading) => set({ isLoading: loading }),
}));
