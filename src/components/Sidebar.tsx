import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';

import { 
  FolderPlus, 
  FilePlus, 
  ChevronRight, 
  ChevronDown, 
  Library, 
  Trash2, 
  FileText,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Zap
} from 'lucide-react';
import { cn } from '../lib/utils';

export const Sidebar = () => {
  const { 
    projects, 
    documents, 
    addProject, 
    deleteProject, 
    currentProjectId, 
    setCurrentProject,
    addDocument,
    deleteDocument,
    currentDocumentId,
    setCurrentDocument,
    zenMode,
    view,
    setView,
    setShowSettings,
    loadDemoData
  } = useStore();

  const [collapsed, setCollapsed] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [showAddProject, setShowAddProject] = useState(false);

  React.useEffect(() => {
    // Only set worker if it fails to load or need setup, avoids top-level blocking
    try {
      if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.js`;
      }
    } catch (e) {
      console.warn("PDF Worker setup failed:", e);
    }
  }, []);

  if (zenMode) return null;

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (newProjectName.trim()) {
      addProject(newProjectName.trim());
      setNewProjectName('');
      setShowAddProject(false);
    }
  };

  const handleFileUpload = (projectId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.name.endsWith('.docx')) {
        const reader = new FileReader();
        reader.onload = async (event) => {
          const arrayBuffer = event.target?.result as ArrayBuffer;
          try {
            const result = await mammoth.extractRawText({ arrayBuffer });
            addDocument(projectId, file.name, result.value);
          } catch (err) {
            console.error("Error parsing .docx:", err);
          }
        };
        reader.readAsArrayBuffer(file);
      } else if (file.name.endsWith('.pdf')) {
        const reader = new FileReader();
        reader.onload = async (event) => {
          const arrayBuffer = event.target?.result as ArrayBuffer;
          try {
            const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
            const pdf = await loadingTask.promise;
            let fullText = '';
            
            for (let i = 1; i <= pdf.numPages; i++) {
              const page = await pdf.getPage(i);
              const textContent = await page.getTextContent();
              const pageText = textContent.items
                .map((item: any) => (item as any).str)
                .join(' ');
              fullText += pageText + '\n\n';
            }
            
            if (fullText.trim()) {
              addDocument(projectId, file.name, fullText.trim());
            } else {
              console.warn("PDF seems to be empty or image-based.");
              alert("该 PDF 似乎没有可提取的文本（可能是扫描件）。");
            }
          } catch (err) {
            console.error("Error parsing .pdf:", err);
            alert("解析 PDF 时出错。");
          }
        };
        reader.readAsArrayBuffer(file);
      } else {
        const reader = new FileReader();
        reader.onload = (event) => {
          const content = event.target?.result as string;
          addDocument(projectId, file.name, content);
        };
        reader.readAsText(file);
      }
    }
  };

  return (
    <aside 
      className={cn(
        "bg-sidebar-bg border-r border-border-sleek transition-all duration-300 flex flex-col h-screen",
        collapsed ? "w-12" : "w-[220px]"
      )}
    >
      <div className="sidebar-header p-5 border-b border-border-sleek flex items-center justify-between">
        {!collapsed && (
          <div className="flex items-center gap-2 font-bold text-base text-accent-sleek">
            <span>◈</span> 扎根理论 AI
          </div>
        )}
        <button 
          onClick={() => setCollapsed(!collapsed)}
          className="p-1 hover:bg-black/5 rounded transition-colors text-text-secondary"
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      {!collapsed && (
        <div className="flex-1 overflow-y-auto p-2 space-y-6">
          {/* Projects and Documents Section */}
          <div className="space-y-1">
            <div className="px-3 py-2 text-[10px] uppercase font-bold text-text-secondary tracking-wider">
              我的研究项目
            </div>
            {projects.length === 0 && (
              <div className="mx-2 my-4 p-3 bg-accent-sleek/5 rounded-lg border border-accent-sleek/10">
                <p className="text-[11px] text-text-secondary leading-relaxed mb-3">
                  欢迎使用！您可以创建一个新项目，或者先加载演示数据快速预览。
                </p>
                <button 
                  onClick={loadDemoData}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 text-[11px] font-bold bg-accent-sleek text-white rounded-md hover:bg-zinc-800 transition-colors"
                >
                  <Zap size={14} className="fill-white" /> 一键加载演示数据
                </button>
              </div>
            )}
            
            <button 
              onClick={() => setShowAddProject(!showAddProject)}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-text-primary hover:bg-black/5 rounded-md text-left transition-colors"
            >
              <FolderPlus size={16} className="text-text-secondary" /> 新建项目
            </button>

            {projects.length > 0 && (
              <button 
                onClick={loadDemoData}
                className="w-full flex items-center gap-2 px-3 py-2 text-[11px] font-bold text-accent-sleek hover:bg-accent-sleek/5 rounded-md text-left transition-colors group"
              >
                <Zap size={14} className="fill-accent-sleek group-hover:animate-pulse" /> 
                <span>加载演示数据 (无需联网)</span>
              </button>
            )}
            
            {showAddProject && (
              <form onSubmit={handleCreateProject} className="px-3 py-1">
                <input 
                  autoFocus
                  className="w-full p-2 text-sm bg-white border border-border-sleek rounded-md focus:outline-none focus:ring-1 focus:ring-accent-sleek"
                  placeholder="项目名称..."
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                />
              </form>
            )}

            <div className="mt-2 space-y-1">
              {projects.map(project => (
                <div key={project.id} className="space-y-1">
                  <div 
                    className={cn(
                      "group flex items-center justify-between px-3 py-2 text-sm rounded-md cursor-pointer transition-colors",
                      currentProjectId === project.id ? "bg-black/5 font-medium text-text-primary" : "text-text-primary hover:bg-black/3"
                    )}
                    onClick={() => setCurrentProject(project.id)}
                  >
                    <div className="flex items-center gap-2 overflow-hidden">
                      {currentProjectId === project.id ? <ChevronDown size={14} className="text-text-secondary" /> : <ChevronRight size={14} className="text-text-secondary" />}
                      <span className="truncate text-xs">{project.name}</span>
                    </div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); deleteProject(project.id); }}
                      className="opacity-0 group-hover:opacity-100 hover:text-red-500 transition-opacity text-text-secondary"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>

                  {currentProjectId === project.id && (
                    <div className="ml-4 space-y-1 overflow-hidden border-l border-border-sleek/50 my-1">
                      <div className="px-3 py-1 text-[9px] uppercase font-bold text-text-secondary/40 tracking-wider">
                        访谈/文献库
                      </div>
                      {documents.filter(d => d.projectId === project.id).map(doc => (
                        <div 
                          key={doc.id}
                          className={cn(
                            "group flex items-center justify-between px-3 py-1.5 text-xs rounded-md cursor-pointer transition-colors",
                            currentDocumentId === doc.id ? "bg-white shadow-sm border border-border-sleek text-text-primary font-medium" : "text-text-secondary hover:bg-black/3"
                          )}
                          onClick={() => setCurrentDocument(doc.id)}
                        >
                          <div className="flex items-center gap-2 overflow-hidden">
                            <FileText size={12} />
                            <span className="truncate">{doc.name}</span>
                          </div>
                          <button 
                            onClick={(e) => { e.stopPropagation(); deleteDocument(doc.id); }}
                            className="opacity-0 group-hover:opacity-100 hover:text-red-500 transition-opacity"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                      <label className="flex items-center gap-2 px-3 py-2 text-[11px] text-text-secondary/60 hover:text-text-primary cursor-pointer transition-colors">
                        <FilePlus size={12} /> 导入访谈稿
                        <input 
                          type="file" 
                          accept=".txt,.md,.docx,.pdf" 
                          className="hidden" 
                          onChange={(e) => handleFileUpload(project.id, e)} 
                        />
                      </label>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Research Phase Section (Now below) */}
          <div className="space-y-1 pt-4 border-t border-border-sleek/30">
            <div className="px-3 py-2 text-[10px] uppercase font-bold text-text-secondary tracking-wider">
              研究阶段
            </div>
            <button 
              onClick={() => setView('reader')}
              className={cn(
                "w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md text-left transition-colors",
                view === 'reader' ? "bg-accent-sleek text-white font-medium" : "text-text-primary hover:bg-black/5"
              )}
            >
              <FileText size={16} className={view === 'reader' ? "text-white" : "text-text-secondary"} /> 阅读与分析
            </button>
            <button 
              onClick={() => setView('manager')}
              className={cn(
                "w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md text-left transition-colors",
                view === 'manager' ? "bg-accent-sleek text-white font-medium" : "text-text-primary hover:bg-black/5"
              )}
            >
              <Library size={16} className={view === 'manager' ? "text-white" : "text-text-secondary"} /> 编码工作台
            </button>
          </div>
        </div>
      )}

      <div className="mt-auto p-2 border-t border-border-sleek">
        <button
          onClick={() => setShowSettings(true)}
          className={cn(
            "w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md transition-colors text-text-secondary hover:bg-black/5 hover:text-text-primary",
            collapsed && "justify-center px-0"
          )}
        >
          <Settings size={18} />
          {!collapsed && <span>系统配置</span>}
        </button>
      </div>
    </aside>
  );
};
