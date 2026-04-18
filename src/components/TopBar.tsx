import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { 
  Maximize2, 
  Minimize2, 
  Settings, 
  Cpu, 
  Zap,
  MoreVertical,
  Layers,
  Sparkles,
  Loader2
} from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { generateOpenCodes, generateAxialCodes } from '../services/gemini';

export const TopBar = () => {
  const { 
    projects,
    zenMode, 
    toggleZenMode, 
    currentProjectId, 
    currentDocumentId, 
    documents,
    addCode,
    setShowSettings
  } = useStore();
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState('');
  const [progress, setProgress] = useState(0);

  const simulateProgress = (target: number, duration: number) => {
    const start = progress;
    const diff = target - start;
    const startTime = Date.now();
    
    const update = () => {
      const elapsed = Date.now() - startTime;
      const step = Math.min(elapsed / duration, 1);
      setProgress(start + diff * step);
      if (step < 1) requestAnimationFrame(update);
    };
    requestAnimationFrame(update);
  };

  const handleOpenCoding = async () => {
    const doc = documents.find(d => d.id === currentDocumentId);
    if (!doc) {
      setProcessingStatus('请先选择一个文档');
      setTimeout(() => setProcessingStatus(''), 2000);
      return;
    }

    if (!doc.content || doc.content.trim().length < 10) {
      setProcessingStatus('文档内容过短或无法提取文本');
      setTimeout(() => setProcessingStatus(''), 2000);
      return;
    }
    
    setIsProcessing(true);
    setProgress(10);
    setProcessingStatus('扫描语料资产...');
    
    try {
      console.log(`Processing document: ${doc.name}, content length: ${doc.content.length}`);
      simulateProgress(40, 5000);
      setTimeout(() => setProcessingStatus('进行语义概念提取...'), 1500);
      
      const results = await generateOpenCodes(doc.content);
      
      if (!results || results.length === 0) {
        throw new Error('未能从文中提取到有效编码，请检查文本质量或重试');
      }

      setProcessingStatus('范畴维度划分...');
      simulateProgress(80, 2000);
      
      results.forEach((res, index) => {
        addCode({
          projectId: doc.projectId,
          documentId: doc.id,
          name: res.code_name,
          category: res.category,
          theme: res.theme,
          quote: res.quote,
          memo: res.memo,
          startIndex: 0,
          endIndex: 0
        });
        setProgress(70 + (index / results.length) * 30);
      });

      setProcessingStatus('编码同步完成！');
      setTimeout(() => {
        setIsProcessing(false);
        setProcessingStatus('');
        setProgress(0);
      }, 1000);
    } catch (err: any) {
      console.error("Open Coding Error:", err);
      const errorMessage = err?.message || '分析遇到障碍，请检查 API 配置后重试';
      
      let displayMessage = errorMessage;
      if (errorMessage.includes('API_KEY' ) || errorMessage.includes('API key')) {
        displayMessage = 'API 密钥缺失或无效。请点击右上角【设置(齿轮)】->【Secrets】进行配置。';
      } else if (errorMessage.includes('limit')) {
        displayMessage = '处理量过大或请求频繁，请稍后再试。';
      }

      setProcessingStatus(displayMessage);
      setTimeout(() => {
        setIsProcessing(false);
        setProcessingStatus('');
      }, 5000);
    }
  };

  const handleAxialCoding = async () => {
    if (!currentProjectId) return;
    const projectDocs = documents.filter(d => d.projectId === currentProjectId);
    if (projectDocs.length === 0) return;

    setIsProcessing(true);
    setProgress(10);
    setProcessingStatus('全项目数据检索...');

    try {
      simulateProgress(50, 4000);
      setTimeout(() => setProcessingStatus('跨文档范畴一致性校验...'), 1500);
      
      const results = await generateAxialCodes(projectDocs.map(d => d.content));
      
      setProcessingStatus('构建核心理论框架...');
      simulateProgress(85, 2000);
      
      results.forEach((res, index) => {
        addCode({
          projectId: currentProjectId,
          documentId: currentDocumentId || projectDocs[0].id,
          name: res.code_name,
          category: res.category,
          theme: res.theme,
          quote: res.quote,
          memo: res.memo,
          startIndex: 0,
          endIndex: 0
        });
        setProgress(85 + (index / results.length) * 15);
      });

      setProcessingStatus('主轴分析完成！');
      setTimeout(() => {
        setIsProcessing(false);
        setProcessingStatus('');
        setProgress(0);
      }, 1000);
    } catch (err) {
      console.error(err);
      setProcessingStatus('主轴分析失败');
      setTimeout(() => setIsProcessing(false), 2000);
    }
  };

  return (
    <header className="h-14 border-b border-border-sleek bg-white flex items-center justify-between px-6 sticky top-0 z-40">
      {/* Progress Bar Overlay */}
      <AnimatePresence>
        {isProcessing && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-full left-0 w-full bg-white border-b border-border-sleek p-2 flex items-center gap-4 px-6 shadow-md z-50"
          >
            <div className="flex-1 h-1.5 bg-zinc-100 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-accent-sleek"
                initial={{ width: '0%' }}
                animate={{ width: `${progress}%` }}
                transition={{ type: 'spring', bounce: 0, duration: 0.5 }}
              />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Loader2 size={12} className="animate-spin text-accent-sleek" />
              <span className="text-[10px] font-bold text-text-secondary uppercase tracking-widest min-w-[120px]">
                {processingStatus}
              </span>
              <span className="text-[10px] font-mono text-text-secondary w-8 text-right">
                {Math.round(progress)}%
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="text-accent-sleek font-bold text-xl">◈</div>
          <div className="flex items-center gap-2 text-text-secondary text-sm">
            {currentProjectId && (
              <>
                <span>{projects.find(p => p.id === currentProjectId)?.name}</span>
                {currentDocumentId && (
                  <>
                    <span className="text-border-sleek">/</span>
                    <span className="text-text-primary font-medium">
                      {documents.find(d => d.id === currentDocumentId)?.name}
                    </span>
                  </>
                )}
              </>
            )}
            {!currentProjectId && <span className="font-bold text-text-primary">扎根理论 AI 工作站</span>}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 mr-2">
          <button 
            disabled={!currentDocumentId || isProcessing}
            onClick={handleOpenCoding}
            className="flex items-center gap-2 px-3 py-1.5 text-xs border border-border-sleek bg-white hover:bg-black/3 rounded transition-all disabled:opacity-40"
          >
            {isProcessing ? <Loader2 size={14} className="animate-spin text-text-secondary" /> : <Sparkles size={14} className="text-accent-sleek" />}
            <span className="font-medium text-text-primary">自动编码分析</span>
          </button>
          
          <button 
            disabled={!currentProjectId || isProcessing}
            onClick={handleAxialCoding}
            className="flex items-center gap-2 px-3 py-1.5 text-xs bg-accent-sleek text-white rounded hover:opacity-90 transition-all disabled:opacity-40"
            title="系统会自动读取当前项目下所有文档，进行跨文档的范畴聚合与主题归纳"
          >
            <Layers size={14} />
            <span className="font-medium">跨文档聚合建模</span>
          </button>
        </div>

        <div className="w-px h-6 bg-border-sleek" />

        <button 
          onClick={toggleZenMode}
          className={cn(
            "p-2 rounded transition-all",
            zenMode ? "bg-accent-sleek text-white shadow-lg" : "text-text-secondary hover:bg-black/5"
          )}
          title={zenMode ? "退出专注模式" : "开启专注模式"}
        >
          {zenMode ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>
        
        <button 
          onClick={() => setShowSettings(true)}
          className="p-2 text-text-secondary hover:bg-black/5 rounded transition-all flex items-center gap-1"
          title="配置 API Key"
        >
          <Settings size={16} />
          <span className="text-[10px] font-bold">配置</span>
        </button>
      </div>
    </header>
  );
};
