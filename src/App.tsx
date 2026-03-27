import { useState, useEffect, useRef } from 'react';
import { Send, Sparkles, FileText, Info, Github } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { FileUploader } from './components/FileUploader';
import { ChatWindow, Message } from './components/ChatWindow';
import { askGemini, FileData } from './lib/gemini';

export default function App() {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleFilesSelected = (files: File[]) => {
    setSelectedFiles(prev => [...prev, ...files]);
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const fileDataPromises = selectedFiles.map(async (file) => {
        const base64 = await fileToBase64(file);
        return {
          inlineData: {
            data: base64,
            mimeType: file.type
          }
        } as FileData;
      });

      const fileData = await Promise.all(fileDataPromises);
      const response = await askGemini(userMessage, fileData);
      
      setMessages(prev => [...prev, { role: 'assistant', content: response }]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: "Sorry, I encountered an error while processing your request. Please check your API key and file formats." 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-200">
              <Sparkles size={18} />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">File Insight <span className="text-blue-600">AI</span></h1>
          </div>
          
          <div className="hidden sm:flex items-center space-x-4">
            <a href="#" className="text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">Documentation</a>
            <a href="#" className="p-2 text-slate-400 hover:text-slate-900 transition-colors">
              <Github size={20} />
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-8 flex flex-col lg:flex-row gap-8">
        {/* Left Sidebar - File Upload */}
        <div className="w-full lg:w-1/3 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center space-x-2 mb-6">
              <FileText size={20} className="text-blue-600" />
              <h2 className="text-lg font-semibold text-slate-900">Knowledge Base</h2>
            </div>
            
            <FileUploader 
              onFilesSelected={handleFilesSelected} 
              selectedFiles={selectedFiles}
              onRemoveFile={removeFile}
            />

            <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-100">
              <div className="flex items-start space-x-3">
                <Info size={18} className="text-blue-600 mt-0.5" />
                <p className="text-xs text-blue-800 leading-relaxed">
                  Upload documents or images. Gemini will analyze them to provide context-aware answers to your questions.
                </p>
              </div>
            </div>
          </div>
          
          <div className="hidden lg:block p-6 bg-slate-900 rounded-2xl text-white overflow-hidden relative group">
            <div className="relative z-10">
              <h3 className="font-semibold text-lg mb-2">Pro Tip</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                You can upload multiple files at once. Ask specific questions like "Summarize the third page" or "What is the total amount in the invoice image?"
              </p>
            </div>
            <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-blue-600/20 rounded-full blur-2xl group-hover:bg-blue-600/40 transition-all duration-500"></div>
          </div>
        </div>

        {/* Right Content - Chat */}
        <div className="w-full lg:w-2/3 flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden min-h-[600px]">
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50/30">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8">
                <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mb-6 animate-pulse">
                  <Bot size={32} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">Ready to analyze</h3>
                <p className="text-slate-500 max-w-md mx-auto">
                  Upload your files on the left and start asking questions. I can help you summarize, extract data, or explain complex documents.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex justify-end mb-4">
                  <button 
                    onClick={() => setMessages([])}
                    className="text-xs font-medium text-slate-400 hover:text-red-500 transition-colors flex items-center space-x-1"
                  >
                    <span>Clear conversation</span>
                  </button>
                </div>
                <ChatWindow messages={messages} isLoading={isLoading} />
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-4 border-t border-slate-200 bg-white">
            <form onSubmit={handleSubmit} className="relative max-w-4xl mx-auto">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={selectedFiles.length > 0 ? "Ask about your files..." : "Upload files first to ask questions..."}
                disabled={isLoading}
                className="w-full pl-4 pr-12 py-4 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all text-slate-900 placeholder:text-slate-500"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className={`
                  absolute right-2 top-2 p-2 rounded-lg transition-all
                  ${!input.trim() || isLoading 
                    ? 'text-slate-400 bg-transparent' 
                    : 'text-white bg-blue-600 shadow-md shadow-blue-200 hover:bg-blue-700 active:scale-95'
                  }
                `}
              >
                <Send size={20} />
              </button>
            </form>
            <p className="text-[10px] text-center text-slate-400 mt-3 uppercase tracking-widest font-semibold">
              Powered by Gemini 3 Flash
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-slate-500">© 2026 File Insight AI. Built for Google AI Studio.</p>
          <div className="flex items-center space-x-6">
            <a href="#" className="text-xs font-medium text-slate-400 hover:text-slate-900 transition-colors">Privacy Policy</a>
            <a href="#" className="text-xs font-medium text-slate-400 hover:text-slate-900 transition-colors">Terms of Service</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

// Helper components that were missing
const Bot = ({ size, className }: { size?: number, className?: string }) => (
  <svg 
    width={size || 24} 
    height={size || 24} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <path d="M12 8V4H8" />
    <rect width="16" height="12" x="4" y="8" rx="2" />
    <path d="M2 14h2" />
    <path d="M20 14h2" />
    <path d="M15 13v2" />
    <path d="M9 13v2" />
  </svg>
);
