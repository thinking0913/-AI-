import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { Tag, Quote, MessageSquare, Trash2, Search, Filter, ChevronDown, ChevronRight, Hash, Layers, Target, FileDown, FileText, Table as TableIcon } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';
import { Document as DocxDocument, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';
import { saveAs } from 'file-saver';

export const CodePanel = () => {
  const { 
    codes, 
    currentProjectId, 
    currentDocumentId, 
    projects,
    documents,
    deleteCode, 
    addCode,
    zenMode, 
    focusedCodeId, 
    setFocusedCode, 
    setCurrentDocument,
    currentSelection,
    setSelection
  } = useStore();
  const [expandedThemes, setExpandedThemes] = useState<Set<string>>(new Set());
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCurrentDoc, setFilterCurrentDoc] = useState(true);
  const [showExportMenu, setShowExportMenu] = useState(false);

  if (zenMode) return null;

  const projectCodes = codes.filter(c => c.projectId === currentProjectId);
  
    // Handling document switch and scroll focus
    const handleCodeClick = (code: any) => {
      if (code.documentId !== currentDocumentId) {
        setCurrentDocument(code.documentId);
      }
      
      // Clear focus first to ensure the effect in Reader triggers even if clicking same code
      setFocusedCode(null);
      
      // Small timeout to ensure document content state is updated before trying to scroll
      setTimeout(() => {
        setFocusedCode(code.id);
      }, 100);
    };
  
  // Filtering based on search and document
  const filteredCodes = projectCodes.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.theme.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesDoc = !filterCurrentDoc || c.documentId === currentDocumentId;
    
    return matchesSearch && matchesDoc;
  });

  // Helper to toggle expansion
  const toggleTheme = (theme: string) => {
    const next = new Set(expandedThemes);
    if (next.has(theme)) next.delete(theme);
    else next.add(theme);
    setExpandedThemes(next);
  };

  const toggleCategory = (cat: string) => {
    const next = new Set(expandedCategories);
    if (next.has(cat)) next.delete(cat);
    else next.add(cat);
    setExpandedCategories(next);
  };

  // Grouping logic
  const handleApplyToSelection = (e: React.MouseEvent, codeDef: { name: string, category: string, theme: string }) => {
    e.stopPropagation();
    if (currentSelection && currentDocumentId) {
      addCode({
        projectId: currentProjectId!,
        documentId: currentDocumentId,
        name: codeDef.name,
        category: codeDef.category,
        theme: codeDef.theme,
        quote: currentSelection.text,
        memo: '',
        startIndex: currentSelection.startIndex,
        endIndex: currentSelection.endIndex
      });
      setSelection(null);
      window.getSelection()?.removeAllRanges();
    }
  };

  // Grouping logic
  const hierarchy: Record<string, Record<string, typeof projectCodes>> = {};
  filteredCodes.forEach(code => {
    if (!hierarchy[code.theme]) hierarchy[code.theme] = {};
    if (!hierarchy[code.theme][code.category]) hierarchy[code.theme][code.category] = [];
    hierarchy[code.theme][code.category].push(code);
  });

  // Export logic
  const handleExportExcel = () => {
    if (!currentProjectId) return;
    const project = projects.find(p => p.id === currentProjectId);
    
    const rows: any[] = [];
    Object.entries(hierarchy).forEach(([theme, categories]) => {
      Object.entries(categories).forEach(([category, codes]) => {
        codes.forEach(code => {
          rows.push({
            '三级主题 (Selective)': theme,
            '二级范畴 (Axial)': category,
            '一级编码 (Open)': code.name,
            '引用原文': `"${code.quote}"`,
            '备忘录': code.memo || '',
            '原始文档': documents.find(d => d.id === code.documentId)?.name || '未知'
          });
        });
      });
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "编码报告");
    
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(data, `${project?.name || '分析报告'}_${new Date().getTime()}.xlsx`);
    setShowExportMenu(false);
  };

  const handleExportDocx = async () => {
    if (!currentProjectId) return;
    const project = projects.find(p => p.id === currentProjectId);
    const doc = documents.find(d => d.id === currentDocumentId);

    const sections = [];
    
    // Title
    sections.push(new Paragraph({
      text: `扎根理论研究报告 - ${project?.name || '未命名项目'}`,
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
    }));

    sections.push(new Paragraph({
      children: [
        new TextRun({ text: `生成时间：${new Date().toLocaleString()}`, size: 20 }),
        new TextRun({ text: `\n分析文档：${doc?.name || '所有文档'}`, size: 20, break: 1 }),
      ],
      spacing: { after: 400 },
    }));

    Object.entries(hierarchy).forEach(([theme, categories]) => {
      sections.push(new Paragraph({
        text: `核心主题：${theme}`,
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 400, after: 200 },
      }));

      Object.entries(categories).forEach(([category, codes]) => {
        sections.push(new Paragraph({
          text: `主轴范畴：${category}`,
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 200, after: 100 },
        }));

        codes.forEach(code => {
          sections.push(new Paragraph({
            children: [
              new TextRun({ text: `开放编码：${code.name}`, bold: true }),
            ],
            spacing: { before: 100 },
          }));

          sections.push(new Paragraph({
            children: [
              new TextRun({ text: `"${code.quote}"`, italics: true, color: "666666" }),
            ],
            indent: { left: 720 },
            spacing: { after: 100 },
          }));

          if (code.memo) {
            sections.push(new Paragraph({
              children: [
                new TextRun({ text: `备忘录：${code.memo}`, size: 18, color: "888888" }),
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
    saveAs(buffer, `${project?.name || '分析报告'}_${new Date().getTime()}.docx`);
    setShowExportMenu(false);
  };

  return (
    <aside className="w-[360px] bg-bg-base flex flex-col h-screen shrink-0 border-l border-border-sleek">
      <div className="p-4 border-b border-border-sleek flex items-center justify-between bg-bg-base relative">
        <div className="flex flex-col">
          <span className="font-bold text-text-primary text-[14px]">
            三级编码视图
          </span>
          <span className="text-[10px] text-text-secondary uppercase font-bold tracking-tighter">
            {"Selective > Axial > Open"}
          </span>
        </div>
        
        <div className="relative">
          <button 
            onClick={() => setShowExportMenu(!showExportMenu)}
            className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-bold text-accent-sleek hover:bg-accent-sleek/5 rounded transition-all"
          >
            <FileDown size={14} />
            导出结果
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
                  className="absolute right-0 mt-2 w-48 bg-white border border-border-sleek rounded-xl shadow-xl z-50 overflow-hidden py-1"
                >
                  <button 
                    onClick={handleExportExcel}
                    className="w-full flex items-center gap-2 px-4 py-2 text-xs text-text-primary hover:bg-zinc-50 transition-colors"
                  >
                    <TableIcon size={14} className="text-green-600" />
                    导出为 Excel (.xlsx)
                  </button>
                  <button 
                    onClick={handleExportDocx}
                    className="w-full flex items-center gap-2 px-4 py-2 text-xs text-text-primary hover:bg-zinc-50 transition-colors"
                  >
                    <FileText size={14} className="text-blue-600" />
                    导出为 Word (.docx)
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="p-3 border-b border-border-sleek bg-white/50 space-y-2">
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-secondary/50" />
          <input 
            className="w-full bg-white border border-border-sleek rounded-md py-1.5 pl-8 pr-3 text-xs focus:outline-none focus:ring-1 focus:ring-accent-sleek transition-all"
            placeholder="搜索编码名称、范畴或主题..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 cursor-pointer group">
            <div 
              onClick={() => setFilterCurrentDoc(!filterCurrentDoc)}
              className={cn(
                "w-7 h-4 rounded-full p-0.5 transition-colors relative",
                filterCurrentDoc ? "bg-accent-sleek" : "bg-border-sleek"
              )}
            >
              <div className={cn(
                "w-3 h-3 bg-white rounded-full transition-transform shadow-sm",
                filterCurrentDoc ? "translate-x-3" : "translate-x-0"
              )} />
            </div>
            <span className="text-[10px] font-bold text-text-secondary uppercase tracking-tight">仅显示当前文档</span>
          </label>
          <span className="text-[10px] font-mono text-text-secondary opacity-50">
            {filteredCodes.length} / {projectCodes.length}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <AnimatePresence initial={false}>
          {Object.keys(hierarchy).length === 0 ? (
            <div className="text-center py-20 text-text-secondary/40">
              <Layers size={32} className="mx-auto mb-2 opacity-10" />
              <p className="text-sm font-medium px-10">暂无编码数据<br/>选中文段点击“AI编码建议”开始</p>
            </div>
          ) : (
            <div className="p-2 space-y-4">
              {Object.entries(hierarchy).map(([themeName, categories]) => (
                <div key={themeName} className="space-y-2">
                  {/* Theme Level (Tier 3) */}
                  <div 
                    onClick={() => toggleTheme(themeName)}
                    className="flex items-center gap-2 px-2 py-1.5 bg-accent-sleek/5 text-accent-sleek rounded cursor-pointer hover:bg-accent-sleek/10 transition-colors"
                  >
                    {expandedThemes.has(themeName) ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    <Target size={14} className="shrink-0" />
                    <span className="text-xs font-bold truncate">
                      三级：{themeName}
                    </span>
                  </div>

                  {!expandedThemes.has(themeName) && (
                    <div className="pl-6 space-y-3 mt-2">
                      {Object.entries(categories).map(([catName, codes]) => (
                        <div key={catName} className="space-y-2">
                          {/* Category Level (Tier 2) */}
                          <div 
                            onClick={() => toggleCategory(catName)}
                            className="flex items-center gap-2 px-2 py-1 text-text-primary/70 bg-black/5 rounded cursor-pointer hover:bg-black/10 transition-colors"
                          >
                            {expandedCategories.has(catName) ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                            <Hash size={12} className="shrink-0" />
                            <span className="text-[11px] font-bold truncate">
                              二级：{catName}
                            </span>
                          </div>

                          {!expandedCategories.has(catName) && (
                            <div className="pl-4 space-y-2">
                              {/* Open Code Level (Tier 1) */}
                              {codes.map(code => (
                                <motion.div
                                  key={code.id}
                                  initial={{ opacity: 0, x: -5 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  onClick={() => handleCodeClick(code)}
                                  className={cn(
                                    "group bg-white border border-border-sleek rounded-lg p-2.5 shadow-sm hover:shadow-md transition-all cursor-pointer relative",
                                    focusedCodeId === code.id ? "ring-1 ring-accent-sleek border-transparent z-10" : "hover:border-accent-sleek/30"
                                  )}
                                >
                                  <div className="flex items-start justify-between gap-2 mb-2">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <div className={cn(
                                        "w-1 h-3 rounded-full flex-shrink-0",
                                        code.documentId === currentDocumentId ? "bg-accent-sleek" : "bg-border-sleek"
                                      )} />
                                      <h3 className="text-[12px] font-bold text-text-primary truncate">{code.name}</h3>
                                    </div>
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                                      {currentSelection && (
                                        <button 
                                          onClick={(e) => handleApplyToSelection(e, { name: code.name, category: code.category, theme: code.theme })}
                                          className="p-1 bg-accent-sleek text-white rounded hover:bg-accent-sleek/90 shadow-sm"
                                          title="将此编码应用到当前选中文段"
                                        >
                                          <Target size={10} />
                                        </button>
                                      )}
                                      <button 
                                        onClick={(e) => { e.stopPropagation(); deleteCode(code.id); }}
                                        className="p-1 text-text-secondary hover:text-red-500 rounded hover:bg-black/5"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                  </div>

                                  <div className="pl-2 border-l border-border-sleek/50 mb-2">
                                    <p className="text-[11px] text-text-secondary italic line-clamp-2 leading-tight">
                                      "{code.quote}"
                                    </p>
                                  </div>

                                  {code.memo && (
                                    <div className="bg-[#F5F5F3] p-2 rounded text-[10px] text-[#555] leading-tight flex gap-1.5 items-start">
                                      <MessageSquare size={10} className="shrink-0 mt-0.5 text-text-secondary" />
                                      <span>{code.memo}</span>
                                    </div>
                                  )}
                                </motion.div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </AnimatePresence>
      </div>
    </aside>
  );
};
