import React, { useState, useMemo } from 'react';
import { useStore } from '../store/useStore';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { 
  ChevronRight, 
  ChevronDown, 
  Edit3, 
  Trash2, 
  Save, 
  X, 
  Network, 
  GitBranch, 
  Sparkles,
  Database,
  Search,
  Check,
  Loader2,
  Workflow,
  Download,
  RefreshCw
} from 'lucide-react';
import { cn } from '../lib/utils';
import { Code, Document as ProjectDoc } from '../types';
import { generateGroundedTheory, generateOpenCodes } from '../services/gemini';
import { FileText, Table as TableIcon, FileDown } from 'lucide-react';
import * as XLSX from 'xlsx';
import { Document as DocxDocument, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';
import { saveAs } from 'file-saver';

import { TheorySynthesisModal } from './TheorySynthesisModal';

export const CodeManager = () => {
  const { 
    codes, 
    currentProjectId, 
    projects, 
    deleteCode, 
    focusedCodeId,
    documents,
    updateCode,
    addCode,
    clearProjectCodes 
  } = useStore();
  
  const project = projects.find(p => p.id === currentProjectId);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Partial<Code>>({});
  const [viewMode, setViewMode] = useState<'table' | 'tree'>('tree');
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showTheoryModal, setShowTheoryModal] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const projectCodes = useMemo(() => 
    codes.filter(c => c.projectId === currentProjectId),
    [codes, currentProjectId]
  );

  const handleRefreshAnalysis = async () => {
    if (!currentProjectId || !project) return;
    
    const projectDocs = documents.filter(d => d.projectId === currentProjectId);
    if (projectDocs.length === 0) {
      alert("请先上传研究文档再进行分析。");
      return;
    }

    if (!confirm("重新自动化编码将清空当前项目下的所有已有编码，并根据最新文档内容重新生成。是否继续？")) {
      return;
    }

    setIsRefreshing(true);
    try {
      // 1. Clear existing codes
      clearProjectCodes(currentProjectId);
      
      // 2. Combine document text
      const fullText = projectDocs.map(d => d.content).join("\n\n");
      
      // 3. Generate new codes
      const aiGeneratedCodes = await generateOpenCodes(fullText);
      
      // 4. Deduplicate results from AI to avoid redundant entries
      const uniqueCodesMap = new Map();
      aiGeneratedCodes.forEach(c => {
        const key = `${c.code_name}-${c.category}-${c.theme}-${c.quote}`;
        if (!uniqueCodesMap.has(key)) {
          uniqueCodesMap.set(key, c);
        }
      });
      const newCodes = Array.from(uniqueCodesMap.values());
      
      // 5. Add to store
      newCodes.forEach(codeData => {
        addCode({
          name: codeData.code_name,
          category: codeData.category,
          theme: codeData.theme,
          quote: codeData.quote,
          memo: codeData.memo,
          projectId: currentProjectId,
          documentId: projectDocs[0]?.id || 'unknown',
          startIndex: 0,
          endIndex: 0
        });
      });
      
      alert("自动化编码已重新刷新完成。");
    } catch (error: any) {
      alert(`重新分析失败: ${error.message}`);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Group codes for tree structure (Horizontal 3-tier)
  const treeData = useMemo(() => {
    const data: Record<string, Record<string, Code[]>> = {};
    projectCodes.forEach(code => {
      const theme = code.theme || '未分核心主题';
      const category = code.category || '未定义范畴';
      if (!data[theme]) data[theme] = {};
      if (!data[theme][category]) data[theme][category] = [];
      data[theme][category].push(code);
    });
    return data;
  }, [projectCodes]);

  const themeColors = [
    'text-blue-500 bg-blue-500', 
    'text-emerald-500 bg-emerald-500', 
    'text-rose-500 bg-rose-500', 
    'text-amber-500 bg-amber-500', 
    'text-violet-500 bg-violet-500',
    'text-cyan-500 bg-cyan-500'
  ];

  const handleEdit = (code: Code) => {
    setEditingId(code.id);
    setEditValues({
      name: code.name,
      category: code.category,
      theme: code.theme,
      memo: code.memo
    });
  };

  const handleSave = (id: string) => {
    updateCode(id, editValues);
    setEditingId(null);
  };

  const handleExportExcel = () => {
    if (!currentProjectId) return;
    
    const rows: any[] = [];
    Object.entries(treeData).forEach(([theme, categories]) => {
      Object.entries(categories).forEach(([category, codes]) => {
        codes.forEach(code => {
          rows.push({
            '三级主题 (Selective)': theme,
            '二级范畴 (Axial)': category,
            '一级编码 (Open)': code.name,
            '核心引述': `"${code.quote}"`,
            '研究备忘': code.memo || '',
            '原始文档': documents.find(d => d.id === code.documentId)?.name || '未知'
          });
        });
      });
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "扎根理论成果");
    
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(data, `${project?.name || '项目成果'}_完整表单_${new Date().getTime()}.xlsx`);
    setShowExportMenu(false);
  };

  const handleExportDocx = async () => {
    if (!currentProjectId) return;

    const sections = [];
    
    // Title
    sections.push(new Paragraph({
      text: `扎根理论研究完整报告 - ${project?.name || '未命名项目'}`,
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
    }));

    // Theory Section
    sections.push(new Paragraph({
      text: "一、 理论模型与结论",
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 400, after: 200 },
    }));

    if (project?.theory) {
      sections.push(new Paragraph({
        children: [
          new TextRun({ text: project.theory, size: 24 }),
        ],
        spacing: { after: 400 },
      }));
    } else {
      sections.push(new Paragraph({
        text: "（尚未生成理论体系结论）",
        spacing: { after: 400 },
      }));
    }

    sections.push(new Paragraph({
      text: "二、 三级编码体系详情",
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 400, after: 200 },
    }));

    Object.entries(treeData).forEach(([theme, categories]) => {
      sections.push(new Paragraph({
        text: `核心主题：${theme}`,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 400, after: 200 },
      }));

      Object.entries(categories).forEach(([category, codes]) => {
        sections.push(new Paragraph({
          text: `主轴范畴：${category}`,
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 200, after: 100 },
        }));

        codes.forEach(code => {
          sections.push(new Paragraph({
            children: [
              new TextRun({ text: `一级编码：${code.name}`, bold: true }),
            ],
            spacing: { before: 100 },
          }));

          sections.push(new Paragraph({
            children: [
              new TextRun({ text: `引述："${code.quote}"`, italics: true, color: "666666" }),
            ],
            indent: { left: 720 },
            spacing: { after: 100 },
          }));

          if (code.memo) {
            sections.push(new Paragraph({
              children: [
                new TextRun({ text: `研究备忘：${code.memo}`, size: 18, color: "888888" }),
              ],
              indent: { left: 720 },
              spacing: { after: 200 },
            }));
          }
        });
      });
    });

    const docx = new DocxDocument({
      sections: [{ children: sections }],
    });

    const buffer = await Packer.toBlob(docx);
    saveAs(buffer, `${project?.name || '项目成果'}_完整报告_${new Date().getTime()}.docx`);
    setShowExportMenu(false);
  };

  const handleManualAddCode = () => {
    if (!currentProjectId) return;
    
    const newCodeData: Omit<Code, 'id' | 'createdAt'> = {
      projectId: currentProjectId,
      documentId: 'manual', // Marks as manually added
      name: '新编码项',
      quote: '手动添加的观察点',
      category: '未分类范畴',
      theme: '待定核心主题',
      memo: '点此进行修改...',
      startIndex: 0,
      endIndex: 0
    };
    
    const newId = addCode(newCodeData);
    
    // Automatically enter editing mode for the new code
    setEditingId(newId);
    setEditValues({
      name: newCodeData.name,
      category: newCodeData.category,
      theme: newCodeData.theme,
      memo: newCodeData.memo
    });
  };

  const renderEditableBox = (code: Code) => {
    const isEditing = editingId === code.id;

    if (isEditing) {
      return (
        <div className="min-w-64 bg-white border-2 border-zinc-900 p-4 rounded-xl shadow-2xl z-20">
          <div className="space-y-3">
            <div>
              <label className="text-[10px] uppercase font-black tracking-widest text-zinc-400 mb-1 block">Open Code (L1)</label>
              <input 
                className="w-full p-2 text-sm border-2 border-zinc-100 rounded-lg focus:border-zinc-900 outline-none transition-all"
                value={editValues.name}
                onChange={(e) => setEditValues({...editValues, name: e.target.value})}
                autoFocus
              />
            </div>
            <div>
              <label className="text-[10px] uppercase font-black tracking-widest text-zinc-400 mb-1 block">Axial Category (L2)</label>
              <input 
                className="w-full p-2 text-sm border-2 border-zinc-100 rounded-lg focus:border-zinc-900 outline-none transition-all"
                value={editValues.category}
                onChange={(e) => setEditValues({...editValues, category: e.target.value})}
              />
            </div>
            <div>
              <label className="text-[10px] uppercase font-black tracking-widest text-zinc-400 mb-1 block">Selective Theme (L3)</label>
              <input 
                className="w-full p-2 text-sm border-2 border-zinc-100 rounded-lg focus:border-zinc-900 outline-none transition-all"
                value={editValues.theme}
                onChange={(e) => setEditValues({...editValues, theme: e.target.value})}
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button 
                onClick={(e) => { e.stopPropagation(); setEditingId(null); }}
                className="px-3 py-1.5 text-xs font-bold text-zinc-500 hover:text-zinc-900 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={(e) => { e.stopPropagation(); handleSave(code.id); }}
                className="px-4 py-1.5 text-xs font-black bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-all shadow-md"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div 
        onClick={() => handleEdit(code)}
        className={cn(
          "min-w-48 max-w-64 bg-white border border-zinc-200 p-2.5 rounded-xl shadow-sm hover:shadow-md hover:border-zinc-400 transition-all cursor-pointer relative group/item",
          focusedCodeId === code.id ? "ring-2 ring-zinc-900 border-transparent shadow-lg" : ""
        )}
      >
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-[9px] text-zinc-400 font-mono tracking-tighter">#{code.id.slice(-4).toUpperCase()}</span>
          <div className="flex items-center gap-1.5 opacity-0 group-hover/item:opacity-100 transition-opacity">
            <Edit3 size={11} className="text-zinc-400 hover:text-zinc-900" />
            <button 
              onClick={(e) => { e.stopPropagation(); deleteCode(code.id); }}
              className="text-zinc-400 hover:text-red-500"
            >
              <Trash2 size={11} />
            </button>
          </div>
        </div>
        <div className="text-xs font-bold text-zinc-800 mb-1 leading-tight">{code.name}</div>
        <div className="text-[10px] text-zinc-500 line-clamp-1 italic leading-relaxed opacity-80 border-l-2 border-zinc-100 pl-2">"{code.quote}"</div>
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between bg-white">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 capitalize">{project?.name} - 编码谱系管理</h2>
          <p className="text-xs text-zinc-500 mt-1">查看、修改三级编码体系及形成初步结论</p>
        </div>
        <div className="flex items-center gap-2 relative">
          <button 
            onClick={handleManualAddCode}
            className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-zinc-900 border border-zinc-200 hover:bg-zinc-50 rounded-lg transition-all"
          >
            <GitBranch size={14} /> 新增编码
          </button>
          <button 
            onClick={handleRefreshAnalysis}
            disabled={isRefreshing}
            className={cn(
              "flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-lg transition-all shadow-md active:scale-95 disabled:opacity-50 disabled:pointer-events-none",
              "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
            )}
          >
            {isRefreshing ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <RefreshCw size={14} />
            )}
            重新自动编码
          </button>
          <button 
            onClick={() => setShowTheoryModal(true)}
            className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-all shadow-md active:scale-95"
          >
            <Sparkles size={14} /> 合成核心理论
          </button>
          <div className="relative">
            <button 
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-accent-sleek border border-accent-sleek/30 hover:bg-accent-sleek/5 rounded-lg transition-all"
            >
              <FileDown size={14} /> 导出项目成果
            </button>

            <AnimatePresence>
              {showExportMenu && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setShowExportMenu(false)}
                  />
                  <motion.div 
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-2 w-56 bg-white border border-border-sleek rounded-xl shadow-xl z-50 overflow-hidden py-1"
                  >
                    <button 
                      onClick={handleExportExcel}
                      className="w-full flex items-center gap-2 px-4 py-3 text-xs text-text-primary hover:bg-zinc-50 transition-colors border-b border-border-sleek/50"
                    >
                      <TableIcon size={14} className="text-green-600" />
                      <div>
                        <div className="font-bold">导出为 Excel (.xlsx)</div>
                        <div className="text-[10px] text-text-secondary">适用于数据统计与表格展示</div>
                      </div>
                    </button>
                    <button 
                      onClick={handleExportDocx}
                      className="w-full flex items-center gap-2 px-4 py-3 text-xs text-text-primary hover:bg-zinc-50 transition-colors"
                    >
                      <FileText size={14} className="text-blue-600" />
                      <div>
                        <div className="font-bold">导出为 Word (.docx)</div>
                        <div className="text-[10px] text-text-secondary">适用于撰写学术论文与报告</div>
                      </div>
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
          <div className="flex bg-white border border-border-sleek rounded-lg p-1">
            <button 
              onClick={() => setViewMode('tree')}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all",
                viewMode === 'tree' ? "bg-accent-sleek text-white shadow-sm" : "text-text-secondary hover:text-text-primary"
              )}
            >
              <Network size={14} /> 树状视图
            </button>
            <button 
              onClick={() => setViewMode('table')}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all",
                viewMode === 'table' ? "bg-accent-sleek text-white shadow-sm" : "text-text-secondary hover:text-text-primary"
              )}
            >
              <Database size={14} /> 详情列表
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-white relative">
        {viewMode === 'tree' && (
          <div className="fixed bottom-8 right-8 z-30 flex flex-col gap-2">
            <div className="bg-white/80 backdrop-blur-md border border-border-sleek p-1.5 rounded-2xl shadow-xl flex flex-col items-center gap-2">
              <button 
                onClick={() => setZoomLevel(prev => Math.min(prev + 0.1, 2))}
                className="p-2 hover:bg-zinc-100 rounded-xl transition-colors text-text-primary"
                title="放大"
              >
                <ChevronRight size={18} className="-rotate-90" />
              </button>
              <div className="h-px w-6 bg-border-sleek" />
              <div className="text-[10px] font-black text-text-secondary select-none">
                {Math.round(zoomLevel * 100)}%
              </div>
              <div className="h-px w-6 bg-border-sleek" />
              <button 
                onClick={() => setZoomLevel(prev => Math.max(prev - 0.1, 0.5))}
                className="p-2 hover:bg-zinc-100 rounded-xl transition-colors text-text-primary"
                title="缩小"
              >
                <ChevronDown size={18} />
              </button>
              <button 
                onClick={() => setZoomLevel(1)}
                className="mt-2 p-2 hover:bg-zinc-100 rounded-xl transition-colors text-[10px] font-bold text-accent-sleek"
              >
                RESET
              </button>
            </div>
          </div>
        )}

        {viewMode === 'tree' ? (
          <div className="p-16 min-w-max origin-top-left transition-transform duration-200 ease-out select-none" style={{ transform: `scale(${zoomLevel})` }}>
            <div className="flex items-start">
              
              {/* 1. Root Level (Selective Theme Summary) */}
              <div className="relative z-50 self-center">
                <div className="bg-zinc-900 text-white px-5 py-4 rounded-[1.2rem] shadow-xl flex flex-col items-center text-center border-4 border-white mb-2 max-w-[220px]">
                  <Workflow size={20} className="text-zinc-400 mb-2" />
                  <div className="text-[8px] font-black uppercase tracking-[0.2em] text-zinc-500 mb-1">Core Selective Framework</div>
                  <h2 className="text-xs font-black tracking-tight leading-tight">{project?.name || '核心范畴体系'}</h2>
                  <div className="mt-2 px-2 py-0.5 bg-zinc-800 rounded-full text-[7px] font-bold text-zinc-400 border border-zinc-700">
                    {Object.keys(treeData).length} Selective Themes
                  </div>
                </div>
                {/* Lead to Selective Spines */}
                <div className="absolute top-1/2 -right-[24px] w-[24px] h-1 bg-zinc-300 -translate-y-1/2" />
              </div>
 
              {/* 2. Selective Coding (Level 3) */}
              <div 
                className="flex flex-col gap-6 border-l-4 border-zinc-300 py-6 relative"
                style={{ marginLeft: '24px', paddingLeft: '24px' }}
              >
                {Object.entries(treeData).map(([theme, categories], themeIdx) => {
                  const themeColor = themeColors[themeIdx % themeColors.length].split(' ')[1];
                  const axialCount = Object.keys(categories).length;
                  
                  return (
                    <div key={theme} className="flex items-center relative group/theme">
                      {/* Connector from main spine */}
                      <div className="absolute top-1/2 -left-[28px] w-[28px] h-1 bg-zinc-300 -translate-y-1/2" />
                      
                      <div className="flex items-center">
                        <div className="relative z-40 shrink-0">
                          <div className={cn(
                            "bg-white p-3.5 rounded-[1.2rem] shadow-lg border-2 border-zinc-200 hover:border-zinc-900 transition-all duration-300 min-w-[180px] max-w-[260px]",
                            focusedCodeId?.startsWith(theme) ? "border-zinc-900 shadow-xl" : ""
                          )}>
                            <div className="text-[7px] uppercase tracking-widest font-black text-zinc-400 mb-1">Selective (L3)</div>
                            <h3 className="text-sm font-black text-zinc-800 leading-tight mb-1.5 italic">"{theme}"</h3>
                            
                            <div className="flex items-center gap-2">
                              <span className="text-[7px] font-bold px-1.5 py-0.5 bg-zinc-100 text-zinc-600 rounded-full border border-zinc-200">
                                {axialCount} Categories
                              </span>
                            </div>
 
                            {/* Node Caps */}
                            <div className={cn("absolute top-1/2 -left-1.5 w-3 h-3 rounded-full border-[2px] border-white -translate-x-1/2 -translate-y-1/2 z-50 shadow-sm", themeColor)} />
                            <div className={cn("absolute top-1/2 -right-1.5 w-3 h-3 rounded-full border-[2px] border-white translate-x-1/2 -translate-y-1/2 z-50 shadow-sm", themeColor)} />
                          </div>
                          {/* Lead to Axial - 24px */}
                          <div className="absolute top-1/2 -right-[24px] w-[24px] h-0.5 bg-zinc-200 -translate-y-1/2 -z-10" />
                        </div>
 
                        {/* 3. Axial Coding (Level 2) - Branching starts here */}
                        <div 
                          className="flex flex-col gap-4 border-l-2 border-zinc-200 py-3 relative"
                          style={{ marginLeft: '24px', paddingLeft: '24px' }}
                        >
                          {Object.entries(categories).map(([category, codes]) => {
                            const subOpenCount = codes.length;
                            return (
                              <div key={category} className="flex items-center relative group/axial">
                                {/* Connector from Theme Spine */}
                                <div className="absolute top-1/2 -left-[26px] w-[26px] h-0.5 bg-zinc-200 -translate-y-1/2" />
                                
                                <div className="flex items-center">
                                  <div className="relative z-40 shrink-0">
                                    <div className="bg-white border-2 border-zinc-100 px-3.5 py-2.5 rounded-[1rem] shadow-sm hover:border-zinc-400 transition-all duration-300 min-w-[160px] max-w-[220px]">
                                      <div className="text-[7px] uppercase font-black text-zinc-300 tracking-tighter mb-0.5 leading-none">Axial Category (L2)</div>
                                      <h4 className="text-[10px] font-bold text-zinc-700 leading-snug">{category}</h4>
                                      <div className="mt-1 text-[7px] font-bold text-zinc-400 uppercase tracking-tighter opacity-60">
                                        {subOpenCount} Codes
                                      </div>
                                      {/* Output anchor */}
                                      <div className="absolute top-1/2 -right-1 w-2.5 h-2.5 bg-zinc-100 rounded-full border-2 border-white translate-x-1/2 -translate-y-1/2 z-50" />
                                    </div>
                                    {/* Lead to Open Codes - 24px */}
                                    <div className="absolute top-1/2 -right-[24px] w-[24px] h-0.5 bg-zinc-100 -translate-y-1/2 -z-10" />
                                  </div>
 
                                  {/* 4. Open Coding (Level 1) - Multiple codes per category */}
                                  <div 
                                    className="flex flex-col gap-1.5 border-l border-zinc-100 py-1.5 relative"
                                    style={{ marginLeft: '24px', paddingLeft: '24px' }}
                                  >
                                    {codes.map((code) => (
                                      <div key={code.id} className="relative flex items-center py-0.5">
                                        {/* Horizontal connector to code box */}
                                        <div className="absolute top-1/2 -left-[25px] w-[25px] h-[1px] bg-zinc-100 -translate-y-1/2" />
                                        <div className="absolute -left-[14px] top-1/2 w-1 h-1 bg-zinc-200 rounded-full -translate-y-1/2" />
                                        {renderEditableBox(code)}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6">
            <div className="bg-white border border-border-sleek rounded-xl shadow-sm overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white border-b border-border-sleek">
                    <th className="px-6 py-4 text-[11px] font-bold text-text-secondary uppercase tracking-wider">一级 (开放)</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-text-secondary uppercase tracking-wider">二级 (主轴)</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-text-secondary uppercase tracking-wider">三级 (选择)</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-text-secondary uppercase tracking-wider">备注内容</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-text-secondary uppercase tracking-wider w-24 text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-sleek">
                  {projectCodes.map(code => (
                    <tr key={code.id} className="hover:bg-zinc-50/50 transition-colors group">
                      <td className="px-6 py-4">
                        {editingId === code.id ? (
                          <input 
                            className="w-full p-1.5 text-sm border border-border-sleek rounded"
                            value={editValues.name}
                            onChange={(e) => setEditValues({...editValues, name: e.target.value})}
                          />
                        ) : (
                          <span className="text-sm font-bold text-text-primary">{code.name}</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {editingId === code.id ? (
                          <input 
                            className="w-full p-1.5 text-sm border border-border-sleek rounded"
                            value={editValues.category}
                            onChange={(e) => setEditValues({...editValues, category: e.target.value})}
                          />
                        ) : (
                          <span className="text-sm px-2 py-0.5 border border-accent-sleek/30 text-accent-sleek rounded font-medium">{code.category}</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {editingId === code.id ? (
                          <input 
                            className="w-full p-1.5 text-sm border border-border-sleek rounded"
                            value={editValues.theme}
                            onChange={(e) => setEditValues({...editValues, theme: e.target.value})}
                          />
                        ) : (
                          <span className="text-sm px-2 py-0.5 border border-border-sleek text-text-secondary rounded font-medium">{code.theme}</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {editingId === code.id ? (
                          <textarea 
                            className="w-full p-1.5 text-sm border border-border-sleek rounded resize-none"
                            rows={2}
                            value={editValues.memo}
                            onChange={(e) => setEditValues({...editValues, memo: e.target.value})}
                          />
                        ) : (
                          <p className="text-xs text-text-secondary max-w-md line-clamp-2">{code.memo || '无备注'}</p>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {editingId === code.id ? (
                            <>
                              <button onClick={() => handleSave(code.id)} className="p-1.5 bg-accent-sleek text-white rounded-md shadow-sm"><Check size={14} /></button>
                              <button onClick={() => setEditingId(null)} className="p-1.5 bg-sidebar-bg text-text-secondary rounded-md"><X size={14} /></button>
                            </>
                          ) : (
                            <>
                              <button onClick={() => handleEdit(code)} className="opacity-0 group-hover:opacity-100 p-1.5 text-text-secondary hover:text-accent-sleek transition-all"><Edit3 size={14} /></button>
                              <button onClick={() => deleteCode(code.id)} className="opacity-0 group-hover:opacity-100 p-1.5 text-text-secondary hover:text-red-500 transition-all"><Trash2 size={14} /></button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <TheorySynthesisModal 
        isOpen={showTheoryModal} 
        onClose={() => setShowTheoryModal(false)} 
      />
    </div>
  );
};
