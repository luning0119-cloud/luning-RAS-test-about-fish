
import React, { useState, useRef, useEffect } from 'react';
import { Message, WaterQualityData, SystemStatus, LogEntry } from '../types';
import { generateRasAdvice } from '../services/geminiService';
import { PARAM_THRESHOLDS } from '../constants';
import { Send, Bot, User, Loader2 } from 'lucide-react';

interface AiAdvisorProps {
  waterData: WaterQualityData;
  logs: LogEntry[];
  systemName?: string;
  biomass?: number;
  avgWeight?: number;
}

const AiAdvisor: React.FC<AiAdvisorProps> = ({ waterData, logs, systemName, biomass, avgWeight }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      role: 'model',
      text: `你好！我是 AquaBrain。我正在为您监控 ${systemName || '当前系统'}。有什么我可以帮您的吗？`,
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  // Reset chat when system changes
  useEffect(() => {
    setMessages([
        {
            id: Date.now().toString(),
            role: 'model',
            text: `已切换至 ${systemName || '新系统'}。数据已加载，请问有什么异常需要分析吗？`,
            timestamp: new Date()
        }
    ]);
  }, [systemName]);

  // Calculate system status locally for context
  const getSystemStatus = (): SystemStatus => {
    const { temperature, do: doVal, ammonia, nitrite } = waterData;
    const t = PARAM_THRESHOLDS;
    
    // Check Critical
    if (ammonia > t.ammonia.max || nitrite > t.nitrite.max || doVal < 3.0) {
      return SystemStatus.CRITICAL;
    }
    // Check Warning
    if (
      temperature < t.temperature.min || 
      temperature > t.temperature.max || 
      doVal < t.do.min
    ) {
      return SystemStatus.WARNING;
    }
    return SystemStatus.OPTIMAL;
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsThinking(true);

    const currentStatus = getSystemStatus();
    // Use passed props for logs. Pass all logs to service so it can prioritize relevant entries.
    const recentLogs = logs;

    const responseText = await generateRasAdvice(userMsg.text, {
      waterData,
      logs: recentLogs,
      status: currentStatus,
      systemName,
      biomass,
      avgWeight
    });

    const aiMsg: Message = {
      id: (Date.now() + 1).toString(),
      role: 'model',
      text: responseText,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, aiMsg]);
    setIsThinking(false);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] bg-slate-900 rounded-xl overflow-hidden border border-slate-700">
      <div className="p-4 border-b border-slate-700 bg-slate-800 flex items-center gap-2">
        <Bot className="text-ocean-400" />
        <div>
          <h3 className="font-bold text-white">AquaBrain 智能顾问</h3>
          <p className="text-xs text-slate-400">监控对象: {systemName}</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div 
              className={`max-w-[80%] p-4 rounded-2xl ${
                msg.role === 'user' 
                  ? 'bg-ocean-600 text-white rounded-br-none' 
                  : 'bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700'
              }`}
            >
              <div className="flex items-center gap-2 mb-1 text-xs opacity-50">
                {msg.role === 'user' ? <User size={12}/> : <Bot size={12}/>}
                <span>{msg.role === 'user' ? 'You' : 'AquaBrain'}</span>
              </div>
              <p className="whitespace-pre-wrap leading-relaxed text-sm">{msg.text}</p>
            </div>
          </div>
        ))}
        {isThinking && (
            <div className="flex justify-start">
                 <div className="bg-slate-800 p-4 rounded-2xl rounded-bl-none border border-slate-700 flex items-center gap-2 text-ocean-400">
                    <Loader2 size={16} className="animate-spin" />
                    <span className="text-sm">正在分析 {systemName} 数据...</span>
                 </div>
            </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="p-4 bg-slate-800 border-t border-slate-700">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder={`咨询关于 ${systemName} 的问题...`}
            className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-ocean-500 focus:ring-1 focus:ring-ocean-500 transition-all"
          />
          <button 
            onClick={handleSend}
            disabled={isThinking || !input.trim()}
            className="bg-ocean-600 hover:bg-ocean-500 disabled:bg-slate-700 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg transition-colors flex items-center justify-center"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AiAdvisor;
