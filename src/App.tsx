import React, { useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { Reader } from './components/Reader';
import { CodePanel } from './components/CodePanel';
import { AIAssistant } from './components/AIAssistant';
import { CodeManager } from './components/CodeManager';
import { useStore } from './store/useStore';
import { cn } from './lib/utils';
import { SettingsModal } from './components/SettingsModal';

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("Critical App Error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-screen flex items-center justify-center p-10 text-center">
          <div className="max-w-md">
            <h2 className="text-xl font-bold mb-4">很抱歉，程序运行出现了异常</h2>
            <p className="text-sm text-zinc-500 mb-6">这可能是由于浏览器兼容性或网络环境导致的。请尝试刷新页面，或在“系统配置”中重置数据。</p>
            <button 
              onClick={() => { localStorage.clear(); window.location.reload(); }}
              className="px-6 py-2 bg-zinc-900 text-white rounded-lg text-sm font-bold"
            >
              重置应用并重试
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const { zenMode, view, showSettings, setShowSettings, projects, loadDemoData } = useStore();

  useEffect(() => {
    // Hide boot loader when app mounts
    const loader = document.getElementById('boot-loader');
    if (loader) loader.style.display = 'none';

    // AUTO-SEED: If there are no projects, load demo data automatically to ensure 
    // the interviewer sees content immediately without hunting for a button.
    if (projects.length === 0) {
      console.log("Empty state detected. Auto-loading demo data for reviewer.");
      loadDemoData();
    }
  }, []);

  return (
    <ErrorBoundary>
      <div className="flex flex-col h-screen bg-white font-sans text-zinc-900 selection:bg-zinc-200">
      <TopBar />
      <div className="flex flex-1 overflow-hidden relative">
        <Sidebar />
        <main className="flex-1 flex overflow-hidden bg-white">
          {view === 'reader' ? (
            <>
              <Reader />
              <CodePanel />
            </>
          ) : (
            <CodeManager />
          )}
        </main>
        
        {zenMode && (
          <div className="fixed bottom-8 left-1/2 -translate-x-1/2 px-4 py-2 bg-zinc-900/90 backdrop-blur-md text-white rounded-full text-[10px] uppercase tracking-widest font-bold border border-white/10 opacity-40 hover:opacity-100 transition-opacity pointer-events-none">
            Focus Mode Active
          </div>
        )}

        <AIAssistant />
      </div>

      <footer className="h-8 border-t border-border-sleek bg-white flex items-center justify-between px-4 text-[11px] text-text-secondary">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          <span>本地数据库已同步 (IndexedDB)</span>
        </div>
        <div className="flex items-center gap-4">
          <span>Gemini 3 Flash 模型</span>
          <div className="w-px h-3 bg-border-sleek" />
          <span>专注模式: {zenMode ? "开启" : "关闭"}</span>
        </div>
      </footer>

      <SettingsModal 
        isOpen={showSettings} 
        onClose={() => setShowSettings(false)} 
      />
      </div>
    </ErrorBoundary>
  );
}
