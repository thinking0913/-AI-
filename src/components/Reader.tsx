import React, { useRef, useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Highlighter, Quote, Info, Loader2 } from 'lucide-react';
import { suggestCodeForSelection } from '../services/gemini';
import { AIResult } from '../types';
import { cn } from '../lib/utils';

export const Reader = () => {
  const { currentDocumentId, documents, addCode, codes, focusedCodeId, setFocusedCode, setSelection: setGlobalSelection } = useStore();
  const document = documents.find(d => d.id === currentDocumentId);
  const textRef = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState<{ text: string, range: Range | null, rect: DOMRect | null } | null>(null);
  const [isAIProcessing, setIsAIProcessing] = useState(false);

  // Handle auto-scroll and highlight when a code is focused
  useEffect(() => {
    if (focusedCodeId && textRef.current) {
      const code = codes.find(c => c.id === focusedCodeId);
      if (code && code.documentId === currentDocumentId) {
        // Clear previous selection
        window.getSelection()?.removeAllRanges();
        
        // Find text content and search for quote
        const textNodes = Array.from(textRef.current.childNodes).filter(node => node.nodeType === Node.TEXT_NODE);
        
        // Simple search for the first occurrence of the quote in the main text container
        const fullText = textRef.current.innerText;
        const targetQuote = code.quote.trim();
        const index = fullText.indexOf(targetQuote);
        
        if (index !== -1) {
          try {
            const range = window.document.createRange();
            const walker = window.document.createTreeWalker(textRef.current, NodeFilter.SHOW_TEXT);
            let charCount = 0;
            let startNode: Node | null = null;
            let startOffset = 0;
            let endNode: Node | null = null;
            let endOffset = 0;

            while (walker.nextNode()) {
              const node = walker.currentNode;
              const nodeLength = node.textContent?.length || 0;
              if (!startNode && charCount + nodeLength > index) {
                startNode = node;
                startOffset = index - charCount;
              }
              if (startNode && !endNode && charCount + nodeLength >= index + targetQuote.length) {
                endNode = node;
                endOffset = (index + targetQuote.length) - charCount;
                break;
              }
              charCount += nodeLength;
            }

            if (startNode && endNode) {
              range.setStart(startNode, startOffset);
              range.setEnd(endNode, endOffset);
              const sel = window.getSelection();
              sel?.removeAllRanges();
              sel?.addRange(range);
              
              // Scroll the element into view within its scroll container
              const element = startNode.parentElement;
              if (element) {
                element.scrollIntoView({
                  behavior: 'smooth',
                  block: 'center'
                });
                
                // Add a temporary highlight flash effect
                const span = window.document.createElement('span');
                span.className = 'bg-accent-sleek/30 transition-colors duration-1000 rounded px-0.5';
                try {
                  range.surroundContents(span);
                  setTimeout(() => {
                    const parent = span.parentNode;
                    if (parent) {
                      while (span.firstChild) {
                        parent.insertBefore(span.firstChild, span);
                      }
                      parent.removeChild(span);
                      // Clear focus to allow re-clicking to work if desired, 
                      // or just leave it for re-triggering via dependency change if the ID changes
                    }
                  }, 2000);
                } catch (surroundErr) {
                  // surroundContents fails if range crosses node boundaries, which is likely in prose
                  // Fallback: just use selection (already done)
                  console.warn("Could not wrap quote in span, falling back to selection highlight");
                }
              }
            }
          } catch (e) {
            console.error("Highlight error:", e);
          }
        }
      }
    }
  }, [focusedCodeId, currentDocumentId, codes]);

  useEffect(() => {
    const handleSelection = () => {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && sel.toString().trim().length > 0) {
        const range = sel.getRangeAt(0);
        // Ensure the selection is within our text container
        if (textRef.current?.contains(range.commonAncestorContainer)) {
          const selectionData = {
            text: sel.toString(),
            range,
            rect: range.getBoundingClientRect()
          };
          setSelection(selectionData);
          setGlobalSelection({
            text: selectionData.text,
            startIndex: 0,
            endIndex: 0
          });
          return;
        }
      }
      setSelection(null);
      setGlobalSelection(null);
    };

    window.document.addEventListener('selectionchange', handleSelection);
    return () => window.document.removeEventListener('selectionchange', handleSelection);
  }, []);

  const handleAICode = async () => {
    if (!selection || !document) return;
    setIsAIProcessing(true);
    try {
      const results = await suggestCodeForSelection(selection.text, document.content);
      if (results.length > 0) {
        const res = results[0];
        // Calculate indices if possible, or just use selection start/end in simple way
        // In a real app we'd need more precise range mapping
        addCode({
          projectId: document.projectId,
          documentId: document.id,
          name: res.code_name,
          category: res.category,
          theme: res.theme,
          quote: selection.text,
          memo: res.memo,
          startIndex: 0, // Placeholder
          endIndex: 0 // Placeholder
        });
      }
    } finally {
      setIsAIProcessing(false);
      setSelection(null);
      window.getSelection()?.removeAllRanges();
    }
  };

  if (!document) {
    return (
      <div className="flex-1 flex items-center justify-center text-zinc-400 bg-white">
        <div className="text-center space-y-2">
          <FileText size={48} className="mx-auto opacity-20" />
          <p>请选择左侧文档开始阅读与编码</p>
        </div>
      </div>
    );
  }

  // Find codes for this document to highlight
  const documentCodes = codes.filter(c => c.documentId === document.id);

  return (
    <div className="flex-1 bg-white overflow-y-auto relative p-10 lg:p-20 border-r border-border-sleek">
      <div className="max-w-3xl mx-auto">
        <header className="mb-10 text-center">
          <h1 className="text-3xl font-sans font-bold text-text-primary mb-2">{document.name}</h1>
          <div className="flex items-center justify-center gap-2 text-xs text-text-secondary uppercase tracking-widest font-bold">
            <Quote size={12} /> 质性研究访谈资料
          </div>
        </header>

        <div 
          ref={textRef}
          className="prose prose-zinc prose-lg max-w-none text-text-primary leading-[1.8] font-sans whitespace-pre-wrap selection:bg-accent-sleek/10"
        >
          {document.content}
        </div>

        <AnimatePresence>
          {selection && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed z-50 flex gap-1 bg-text-primary text-white p-1 rounded-lg shadow-2xl"
              style={{ 
                top: (selection.rect?.top ?? 0) - 56, 
                left: (selection.rect?.left ?? 0) + ((selection.rect?.width ?? 0) / 2) - 60 
              }}
            >
              <button 
                onClick={handleAICode}
                disabled={isAIProcessing}
                className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold hover:bg-white/10 rounded transition-colors disabled:opacity-50"
              >
                {isAIProcessing ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} className="text-yellow-400" />}
                AI 编码建议
              </button>
              <div className="w-px bg-white/10 my-1.5" />
              <button className="p-1.5 hover:bg-white/10 rounded transition-colors">
                <Highlighter size={14} className="text-white" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

// Placeholder for missing icon
const FileText = ({ size, className }: { size: number, className: string }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
    <line x1="10" y1="9" x2="8" y2="9" />
  </svg>
);
