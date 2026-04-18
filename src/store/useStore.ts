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
  loadDemoData: () => void;
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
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

      loadDemoData: () => {
        const pId = uuidv4();
        const dId = uuidv4();
        
        const demoProject: Project = {
          id: pId,
          name: "在线学习挑战质性研究 (Demo)",
          description: "关于成年学生在远程学习环境中所面临的挑战的探索性研究。",
          createdAt: Date.now(),
          theory: "研究发现，成年工薪阶层在在线学习中面临的核心矛盾是：‘灵活性的期望’与‘固定社会职责’之间的张力。这种张力导致了高度的认知负荷，但通过参与式的社群互动可以得到有效缓解。"
        };

        const demoDoc: Document = {
          id: dId,
          projectId: pId,
          name: "访谈记录_学生A.txt",
          content: "“我最大的挑战是时间碎片化。我白天要上班，晚上要照顾孩子。虽然在线课程说是‘随时随地’，但当我真的坐下来学习时，我已经筋疲力尽了。我觉得我很难进入那种深度学习的状态，总是在处理干扰。而且，因为是网课，我感觉自己像是在对着屏幕自言自语，很孤独。”",
          createdAt: Date.now()
        };

        const demoCodes: Code[] = [
          {
            id: uuidv4(),
            projectId: pId,
            documentId: dId,
            name: "多重身份冲突",
            category: "时间与职责冲突",
            theme: "生存空间挤压",
            quote: "白天要上班，晚上要照顾孩子",
            memo: "典型的成年学生身份冲突表现。",
            startIndex: 10,
            endIndex: 22,
            createdAt: Date.now()
          },
          {
            id: uuidv4(),
            projectId: pId,
            documentId: dId,
            name: "学习孤立感",
            category: "心理支持匮乏",
            theme: "学习体验降级",
            quote: "感觉自己像是在对着屏幕自言自语，很孤独",
            memo: "缺乏社交互动导致的负面心理体验。",
            startIndex: 80,
            endIndex: 100,
            createdAt: Date.now()
          },
          {
            id: uuidv4(),
            projectId: pId,
            documentId: dId,
            name: "深度学习障碍",
            category: "认知资源损耗",
            theme: "学习体验降级",
            quote: "很难进入那种深度学习的状态",
            memo: "认知负荷过重导致的学习质量下降。",
            startIndex: 50,
            endIndex: 65,
            createdAt: Date.now()
          }
        ];

        set((state) => ({
          projects: [demoProject, ...state.projects],
          documents: [demoDoc, ...state.documents],
          codes: [...demoCodes, ...state.codes],
          currentProjectId: pId,
          currentDocumentId: dId,
          view: 'manager'
        }));
      }
    }),
    {
      name: 'grounded-theory-storage',
      storage: createJSONStorage(() => localforage as any),
    }
  )
);
