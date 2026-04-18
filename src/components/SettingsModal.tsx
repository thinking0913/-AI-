import React, { useState, useEffect } from 'react';
import { X, Key, ShieldCheck, AlertCircle, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const [apiKey, setApiKey] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    // Load existing key from localStorage if available
    const savedKey = localStorage.getItem('GEMINI_API_KEY_OVERRIDE');
    if (savedKey) {
      setApiKey(savedKey);
    }
  }, [isOpen]);

  const handleSave = () => {
    // Save to localStorage so it persists in the user's browser
    localStorage.setItem('GEMINI_API_KEY_OVERRIDE', apiKey.trim());
    
    // Also try to update the environment-like access if needed, 
    // but the primary way will be through the service reading localStorage
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onClose();
      // Reload is often best to ensure the new AI client is instantiated with the new key
      window.location.reload();
    }, 1500);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden border border-border-sleek"
        >
          <div className="px-6 py-4 border-b border-border-sleek flex items-center justify-between bg-zinc-50">
            <div className="flex items-center gap-2 text-text-primary font-bold">
              <ShieldCheck className="text-accent-sleek" size={20} />
              系统服务配置
            </div>
            <button onClick={onClose} className="p-1 hover:bg-black/5 rounded-full transition-colors">
              <X size={20} className="text-text-secondary" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg flex gap-3 text-sm text-blue-800">
              <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold mb-1">解决“编码失败”问题的关键</p>
                <p>由于系统内置密钥额度限制，建议配置您自己的 API 密钥以获得稳定的分析体验。</p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-text-primary flex items-center gap-2">
                <Key size={16} className="text-text-secondary" />
                Gemini API Key
              </label>
              <input
                type="password"
                placeholder="在此粘贴 AIza... 开头的密钥"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-50 border border-border-sleek rounded-lg focus:ring-2 focus:ring-accent-sleek/20 focus:border-accent-sleek outline-none transition-all font-mono text-sm leading-relaxed"
              />
              <a 
                href="https://aistudio.google.com/app/apikey" 
                target="_blank" 
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-accent-sleek hover:underline mt-1"
              >
                没有密钥？去 Google 官网免费申请 <ExternalLink size={12} />
              </a>
            </div>

            <div className="space-y-4 pt-4 text-xs text-text-secondary leading-relaxed list-disc">
              <p>说明：</p>
              <ul className="pl-4 space-y-1">
                <li>本密钥仅存储在您的本地浏览器中，非常安全。</li>
                <li>配置后，系统分析效率将大幅提升。</li>
                <li>保存后页面将自动刷新以应用新密码。</li>
              </ul>
            </div>
          </div>

          <div className="p-6 bg-zinc-50 border-t border-border-sleek flex justify-end gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-text-secondary hover:text-text-primary transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleSave}
              disabled={isSaved}
              className={cn(
                "px-6 py-2 text-sm font-bold rounded-lg transition-all shadow-sm",
                isSaved 
                  ? "bg-green-500 text-white" 
                  : "bg-accent-sleek text-white hover:shadow-md hover:-translate-y-0.5"
              )}
            >
              {isSaved ? "保存成功！" : "保存并刷新"}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

// Help helper for class name
function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}
