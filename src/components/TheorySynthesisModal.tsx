import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sparkles, Loader2, Workflow, Download, CheckCircle2, RefreshCw } from 'lucide-react';
import Markdown from 'react-markdown';
import { useStore } from '../store/useStore';
import { generateGroundedTheory } from '../services/gemini';
import { cn } from '../lib/utils';

interface TheorySynthesisModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TheorySynthesisModal: React.FC<TheorySynthesisModalProps> = ({ isOpen, onClose }) => {
  const { codes, currentProjectId, projects, updateProject } = useStore();
  const [isGenerating, setIsGenerating] = React.useState(false);
  
  const project = projects.find(p => p.id === currentProjectId);
  const projectCodes = React.useMemo(() => 
    codes.filter(c => c.projectId === currentProjectId),
    [codes, currentProjectId]
  );

  const handleGenerate = async () => {
    if (!currentProjectId || projectCodes.length === 0) return;
    
    setIsGenerating(true);
    try {
      const theory = await generateGroundedTheory(projectCodes);
      updateProject(currentProjectId, { theory });
    } catch (err) {
      console.error("Theory generation failed:", err);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 md:p-10">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-zinc-950/60 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-5xl h-[85vh] bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="px-8 py-6 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-accent-sleek/10 rounded-xl flex items-center justify-center">
                  <Workflow className="text-accent-sleek" size={24} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-zinc-900">核心理论合成与结论</h2>
                  <p className="text-sm text-zinc-500">基于三级编码体系通过 AI 深度合成研究成果</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-zinc-100 rounded-full transition-colors text-zinc-400 hover:text-zinc-600"
              >
                <X size={24} />
              </button>
            </div>

            {/* Content Container */}
            <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
              {/* Left Side: Stats and Info */}
              <div className="w-full md:w-72 border-b md:border-b-0 md:border-r border-zinc-100 p-8 bg-zinc-50/30">
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-4">分析数据统计</h3>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="bg-white p-4 rounded-2xl border border-zinc-200 shadow-sm">
                        <div className="text-2xl font-black text-accent-sleek">{projectCodes.length}</div>
                        <div className="text-xs text-zinc-500 font-medium">一级编码总数</div>
                      </div>
                      <div className="bg-white p-4 rounded-2xl border border-zinc-200 shadow-sm">
                        <div className="text-2xl font-black text-zinc-800">
                          {new Set(projectCodes.map(c => c.category)).size}
                        </div>
                        <div className="text-xs text-zinc-500 font-medium">主轴范畴 (二级)</div>
                      </div>
                      <div className="bg-white p-4 rounded-2xl border border-zinc-200 shadow-sm">
                        <div className="text-2xl font-black text-zinc-800">
                          {new Set(projectCodes.map(c => c.theme)).size}
                        </div>
                        <div className="text-xs text-zinc-500 font-medium">核心主题 (三级)</div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-zinc-100">
                    <button
                      onClick={handleGenerate}
                      disabled={isGenerating || projectCodes.length === 0}
                      className={cn(
                        "w-full flex items-center justify-center gap-2 py-4 rounded-2xl font-bold transition-all shadow-lg",
                        isGenerating 
                          ? "bg-zinc-100 text-zinc-400 cursor-not-allowed" 
                          : "bg-zinc-900 text-white hover:bg-zinc-800 hover:shadow-xl active:scale-[0.98]"
                      )}
                    >
                      {isGenerating ? (
                        <Loader2 className="animate-spin" size={20} />
                      ) : project?.theory ? (
                        <RefreshCw size={20} />
                      ) : (
                        <Sparkles size={20} />
                      )}
                      {project?.theory ? "重新合成结论" : "开始合成理论"}
                    </button>
                    {projectCodes.length === 0 && (
                      <p className="mt-3 text-[10px] text-red-500 text-center leading-relaxed">
                        当前项目尚未进行编码分析，请先前往工作台进行文本编码。
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Side: Theory Display */}
              <div className="flex-1 overflow-auto bg-white p-8 md:p-12 relative">
                {project?.theory ? (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="prose prose-zinc max-w-none"
                  >
                    <div className="flex items-center gap-2 mb-8 text-green-600 font-bold text-sm bg-green-50 w-fit px-3 py-1 rounded-full border border-green-100">
                      <CheckCircle2 size={16} /> 理论体系已生成
                    </div>
                    <div className="markdown-body p-8 bg-white rounded-3xl border border-zinc-100 shadow-sm">
                      <Markdown>{project.theory}</Markdown>
                    </div>
                  </motion.div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4 py-20">
                    <div className="w-20 h-20 bg-zinc-50 rounded-full flex items-center justify-center mb-4">
                      <Sparkles size={40} className="text-zinc-200" />
                    </div>
                    <h3 className="text-xl font-bold text-zinc-800">尚未生成理论体系</h3>
                    <p className="text-zinc-500 max-w-sm mx-auto leading-relaxed">
                      系统将深度解析您的三级编码体系，通过逻辑演进分析构建扎根理论模型，提炼具有学术价值的研究结论。
                    </p>
                  </div>
                )}
                
                {isGenerating && (
                  <div className="absolute inset-0 bg-white/80 backdrop-blur-[2px] z-50 flex flex-col items-center justify-center space-y-4">
                    <div className="p-4 bg-zinc-900 rounded-2xl shadow-2xl">
                      <Loader2 size={32} className="text-white animate-spin" />
                    </div>
                    <div className="text-center">
                      <p className="font-bold text-zinc-900 text-lg">正在深度合成理论成果...</p>
                      <p className="text-zinc-500 text-sm mt-1">这可能需要 30-60 秒，请稍候</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="px-8 py-4 border-t border-zinc-100 bg-zinc-50/50 flex items-center justify-between text-[11px] text-zinc-400 font-medium">
              <div className="flex items-center gap-4">
                <span>模型: Gemini 3 Flash Preview</span>
                <span className="w-1 h-1 bg-zinc-300 rounded-full" />
                <span>输出语言: 中文</span>
              </div>
              <div>
                Grounded Theory Analysis Framework v2.0
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
