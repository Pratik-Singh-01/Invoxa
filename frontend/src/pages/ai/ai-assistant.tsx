import { useState, useRef, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  IDSButton,
  IDSInput,
  IDSCard,
  IDSCardContent,
  IDSPageHeader
} from '@invoxa/ui';
import { useAuthStore } from '../../store/auth/useAuthStore';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

const PRESET_PROMPTS = [
  { label: 'Suggest Product Description', text: 'Draft a short, engaging marketing description for organic green tea bags.' },
  { label: 'Explain GST Slabs', text: 'Explain the different GST rates (slabs) in India and how CGST/SGST/IGST work.' },
  { label: 'Void Invoice Rule', text: 'Can I void a paid invoice? What is the rule?' }
];

export default function AiAssistant() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: 'Hello! I am your Invoxa AI Assistant. How can I help you manage your business today? I can help write product descriptions, explain GST topics, or answer ERP usage questions.' }
  ]);
  const [inputValue, setInputValue] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  const scrollChat = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollChat();
  }, [messages]);

  // Chat Mutation
  const chatMutation = useMutation({
    mutationFn: async (payload: { message: string; history: ChatMessage[] }) => {
      const res = await fetch('/api/v1/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Failed to get response');
      return body;
    },
    onSuccess: (data) => {
      setMessages((prev) => [...prev, { role: 'model', text: data.reply }]);
    },
    onError: (err: any) => {
      toast.error(err.message);
      setMessages((prev) => [
        ...prev,
        { role: 'model', text: 'Sorry, I encountered an error communicating with the model. Please verify GEMINI_API_KEY is configured correctly.' }
      ]);
    }
  });

  const handleSend = (text: string) => {
    if (!text.trim() || chatMutation.isPending) return;

    const newMsg: ChatMessage = { role: 'user', text };
    setMessages((prev) => [...prev, newMsg]);
    setInputValue('');

    const history = messages.map(m => ({ role: m.role, text: m.text }));

    chatMutation.mutate({ message: text, history });
  };

  return (
    <div className="space-y-8 p-6 flex flex-col h-[calc(100vh-4rem)] max-w-5xl mx-auto animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex-shrink-0">
        <IDSPageHeader
          title="AI Business Assistant"
          breadcrumbs={['Systems', 'AI Assistant']}
          actions={
            <IDSButton variant="outline" onClick={() => window.history.back()}>
              Back to Dashboard
            </IDSButton>
          }
        />
      </div>

      {/* Preset Prompts / Quick actions */}
      {messages.length <= 1 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-shrink-0">
          {PRESET_PROMPTS.map((preset, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(preset.text)}
              className="text-left p-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <h4 className="text-sm font-semibold text-slate-800 mb-1">{preset.label}</h4>
              <p className="text-xs text-slate-500 line-clamp-2">{preset.text}</p>
            </button>
          ))}
        </div>
      )}

      {/* Chat Area */}
      <IDSCard className="flex-1 min-h-0 bg-white flex flex-col border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <IDSCardContent className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((msg, index) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={index}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                    isUser
                      ? 'bg-blue-600 text-white rounded-tr-none'
                      : 'bg-slate-100 text-slate-800 rounded-tl-none border border-slate-200'
                  }`}
                  style={{ whiteSpace: 'pre-wrap' }}
                >
                  {!isUser && (
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Invoxa AI
                    </span>
                  )}
                  {msg.text}
                </div>
              </div>
            );
          })}
          {chatMutation.isPending && (
            <div className="flex justify-start">
              <div className="bg-slate-100 border border-slate-200 rounded-2xl rounded-tl-none px-4 py-3 text-sm text-slate-500 shadow-sm flex items-center space-x-2">
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                <span className="text-xs text-slate-400 pl-1">Thinking...</span>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </IDSCardContent>

        {/* Input Bar */}
        <div className="border-t border-slate-100 p-4 bg-slate-50 flex items-center space-x-3">
          <div className="flex-1">
            <IDSInput
              placeholder="Ask the AI Assistant a question..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSend(inputValue);
              }}
              disabled={chatMutation.isPending}
            />
          </div>
          <IDSButton
            onClick={() => handleSend(inputValue)}
            isLoading={chatMutation.isPending}
            disabled={!inputValue.trim()}
          >
            Send
          </IDSButton>
        </div>
      </IDSCard>
    </div>
  );
}
