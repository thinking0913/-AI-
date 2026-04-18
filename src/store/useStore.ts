import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import localforage from 'localforage';
import { Project, Document, Code, Category, ViewType } from '../types';
import { v4 as uuidv4 } from 'uuid';

interface State {
  projects: Project[];
  documents: Document[];
  codes: Code[];
  categories: Category[];
  currentProjectId: string | null;
  currentDocumentId: string | null;
  focusedCodeId: string | null;
  currentSelection: {
    text: string;
    startIndex: number;
    endIndex: number;
  } | null;
  zenMode: boolean;
  view: ViewType;
  showSettings: boolean;
  
  // Actions
  setShowSettings: (show: boolean) => void;
  setView: (view: ViewType) => void;
  setSelection: (selection: { text: string; startIndex: number; endIndex: number } | null) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  addProject: (name: string, description?: string) => void;
  deleteProject: (id: string) => void;
  setCurrentProject: (id: string | null) => void;
  
  addDocument: (projectId: string, name: string, content: string) => void;
  deleteDocument: (id: string) => void;
  setCurrentDocument: (id: string | null) => void;
  
  setFocusedCode: (id: string | null) => void;
  
  addCode: (code: Omit<Code, 'id' | 'createdAt'>) => string;
  deleteCode: (id: string) => void;
  updateCode: (id: string, updates: Partial<Code>) => void;
  clearProjectCodes: (projectId: string) => void;
  
  toggleZenMode: () => void;
}

export const useStore = create<State>()(
  persist(
    (set) => ({
      projects: [],
      documents: [],
      codes: [],
      categories: [],
      currentProjectId: null,
      currentDocumentId: null,
      focusedCodeId: null,
      currentSelection: null,
      zenMode: false,
      view: 'reader',
      showSettings: false,

      setShowSettings: (show) => set({ showSettings: show }),

      setView: (view) => set({ view }),

      setSelection: (selection) => set({ currentSelection: selection }),

      updateProject: (id, updates) => set((state) => ({
        projects: state.projects.map(p => p.id === id ? { ...p, ...updates } : p)
      })),

      addProject: (name, description) => set((state) => ({
        projects: [...state.projects, { 
          id: uuidv4(), 
          name, 
          description, 
          createdAt: Date.now() 
        }]
      })),

      deleteProject: (id) => set((state) => ({
        projects: state.projects.filter(p => p.id !== id),
        documents: state.documents.filter(d => d.projectId !== id),
        codes: state.codes.filter(c => c.projectId !== id),
        currentProjectId: state.currentProjectId === id ? null : state.currentProjectId
      })),

      setCurrentProject: (id) => set({ currentProjectId: id, currentDocumentId: null }),

      addDocument: (projectId, name, content) => set((state) => ({
        documents: [...state.documents, {
          id: uuidv4(),
          projectId,
          name,
          content,
          createdAt: Date.now()
        }]
      })),

      deleteDocument: (id) => set((state) => ({
        documents: state.documents.filter(d => d.id !== id),
        codes: state.codes.filter(c => c.documentId !== id),
        currentDocumentId: state.currentDocumentId === id ? null : state.currentDocumentId
      })),

      setCurrentDocument: (id) => set({ currentDocumentId: id }),

      setFocusedCode: (id) => set({ focusedCodeId: id }),

      addCode: (codeData) => {
        const id = uuidv4();
        set((state) => ({
          codes: [...state.codes, {
            ...codeData,
            id,
            createdAt: Date.now()
          }]
        }));
        return id;
      },

      deleteCode: (id) => set((state) => ({
        codes: state.codes.filter(c => c.id !== id)
      })),

      updateCode: (id, updates) => set((state) => ({
        codes: state.codes.map(c => c.id === id ? { ...c, ...updates } : c)
      })),
      
      clearProjectCodes: (projectId) => set((state) => ({
        codes: state.codes.filter(c => c.projectId !== projectId)
      })),

      toggleZenMode: () => set((state) => ({ zenMode: !state.zenMode })),
    }),
    {
      name: 'grounded-theory-storage',
      storage: createJSONStorage(() => localforage as any),
    }
  )
);
