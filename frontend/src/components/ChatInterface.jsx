import React, { useState, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { sendChatMessage, addMessage } from '../redux/slices/chatSlice';
import { Send, Sparkles, Loader2, RefreshCw, User, Cpu, Info, CheckCircle2 } from 'lucide-react';

export default function ChatInterface() {
  const [input, setInput] = useState('');
  const dispatch = useDispatch();
  
  const { messages, loading, extractedData, actionPerformed, threadId } = useSelector(
    (state) => state.chat
  );

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = (textToSend) => {
    const messageText = textToSend || input;
    if (!messageText.trim()) return;

    // Add User Message
    dispatch(addMessage({ sender: 'user', text: messageText }));
    if (!textToSend) setInput('');

    // Dispatch API message to LangGraph Agent
    dispatch(sendChatMessage({ message: messageText, threadId }));
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const suggestedPrompts = [
    {
      title: "Log In-Person Meeting",
      prompt: "Met Dr. Amit Sharma at Apollo Hospital, discussed OncoBoost. Sentiment was positive, and doctor showed high interest."
    },
    {
      title: "Log meeting & Schedule followup",
      prompt: "Log a meeting with Dr. Priya Verma at Max Healthcare, we talked about DiabeStay, doctor liked it, schedule a follow-up in 10 days."
    },
    {
      title: "Schedule Follow-up",
      prompt: "Schedule a follow-up for Dr. Priya Verma in 10 days with note: discuss next phase of treatment plan."
    },
    {
      title: "Search Doctor History",
      prompt: "Search HCP records for Priya Verma"
    }
  ];

  return (
    <div style={styles.container}>
      {/* Chat History Panel */}
      <div className="glass-panel" style={styles.chatArea}>
        <div style={styles.messagesContainer}>
          {messages.map((msg, i) => (
            <div
              key={i}
              style={{
                ...styles.messageRow,
                justifyContent: msg.sender === 'user' ? 'flex-end' : 'flex-start'
              }}
            >
              {msg.sender === 'ai' && (
                <div style={styles.aiAvatar}>
                  <Cpu size={16} color="white" />
                </div>
              )}
              <div
                style={{
                  ...styles.bubble,
                  backgroundColor: msg.sender === 'user' ? '#2563eb' : '#ffffff',
                  color: msg.sender === 'user' ? '#ffffff' : '#1e293b',
                  border: msg.sender === 'user' ? 'none' : '1px solid #e2e8f0',
                  borderTopRightRadius: msg.sender === 'user' ? '4px' : '12px',
                  borderTopLeftRadius: msg.sender === 'user' ? '12px' : '4px'
                }}
              >
                <div style={{ whiteSpace: 'pre-wrap' }}>
                  {msg.text}
                </div>
              </div>
              {msg.sender === 'user' && (
                <div style={styles.userAvatar}>
                  <User size={16} color="white" />
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div style={styles.messageRow}>
              <div style={styles.aiAvatar}>
                <Cpu size={16} color="white" />
              </div>
              <div style={{ ...styles.bubble, backgroundColor: '#ffffff', border: '1px solid #e2e8f0' }}>
                <div style={styles.typingContainer}>
                  <Loader2 size={16} className="animate-spin" style={{ color: '#2563eb' }} />
                  <span style={styles.typingText}>Agent analyzing input & accessing database tools...</span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Prompts on Empty Input */}
        {!input && messages.length <= 1 && (
          <div style={styles.promptList}>
            <div style={styles.promptHeader}>
              <Sparkles size={14} color="#2563eb" />
              <span>Suggested quick actions:</span>
            </div>
            <div style={styles.promptGrid}>
              {suggestedPrompts.map((p, idx) => (
                <button
                  key={idx}
                  className="prompt-card"
                  onClick={() => handleSend(p.prompt)}
                >
                  <strong style={styles.promptTitle}>{p.title}</strong>
                  <span style={styles.promptSnippet}>"{p.prompt.slice(0, 70)}..."</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input Bar */}
        <div style={styles.inputBar}>
          <textarea
            className="chat-textbox"
            rows={2}
            placeholder="Log interaction via chat (e.g. 'Met Dr. Priya at Max, discussed CardiaProtect, she is interested. Set reminder for next week')..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyPress}
          />
          <button
            className="chat-send-btn"
            onClick={() => handleSend()}
            disabled={loading || !input.trim()}
          >
            <Send size={18} />
          </button>
        </div>
      </div>

      {/* Side Intelligence Panel (Extracted Entities Live View) */}
      {extractedData && (
        <div className="glass-panel" style={styles.intelPanel}>
          <div style={styles.intelHeader}>
            <Sparkles size={18} color="#2563eb" />
            <span style={styles.intelTitle}>AI Agent Reasoning</span>
          </div>
          
          <div style={styles.intelSection}>
            <span style={styles.label}>Action Performed:</span>
            <div style={styles.actionBadge}>
              <CheckCircle2 size={14} color="#22c55e" />
              <span style={{ fontSize: '13px', fontWeight: 600 }}>{actionPerformed || 'No Action'}</span>
            </div>
          </div>

          <div style={styles.divider} />

          <div style={styles.entityList}>
            <span style={styles.label}>Extracted Entities:</span>
            
            <div style={styles.entityRow}>
              <span style={styles.entityLabel}>Doctor:</span>
              <span style={styles.entityVal}>{extractedData.doctor_name || 'Not extracted'}</span>
            </div>
            
            <div style={styles.entityRow}>
              <span style={styles.entityLabel}>Hospital:</span>
              <span style={styles.entityVal}>{extractedData.hospital || 'Not extracted'}</span>
            </div>

            <div style={styles.entityRow}>
              <span style={styles.entityLabel}>Product:</span>
              <span style={styles.entityVal}>{extractedData.product_discussed || 'Not extracted'}</span>
            </div>

            <div style={styles.entityRow}>
              <span style={styles.entityLabel}>Sentiment:</span>
              <span style={{
                ...styles.entityVal,
                color: extractedData.sentiment === 'Positive' ? '#22c55e' : 
                       extractedData.sentiment === 'Negative' ? '#ef4444' : '#64748b',
                fontWeight: 600
              }}>{extractedData.sentiment || 'Neutral'}</span>
            </div>

            <div style={styles.entityRow}>
              <span style={styles.entityLabel}>Follow-up:</span>
              <span style={styles.entityVal}>
                {extractedData.follow_up_required ? `Yes (${extractedData.follow_up_days || 0} days)` : 'No'}
              </span>
            </div>
          </div>

          <div style={styles.intelFooter}>
            <Info size={14} color="#64748b" />
            <span>Entities are automatically matched to the Database and recorded.</span>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    gap: '20px',
    height: 'calc(100vh - 160px)',
    alignItems: 'stretch'
  },
  chatArea: {
    flex: 2,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    padding: '20px',
    height: '100%',
    overflow: 'hidden'
  },
  messagesContainer: {
    flex: 1,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    paddingRight: '8px',
    marginBottom: '20px'
  },
  messageRow: {
    display: 'flex',
    gap: '12px',
    alignItems: 'flex-start',
    maxWidth: '85%'
  },
  aiAvatar: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    backgroundColor: '#3b82f6',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  userAvatar: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    backgroundColor: '#64748b',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  bubble: {
    padding: '12px 18px',
    borderRadius: '12px',
    fontSize: '14px',
    lineHeight: '1.5',
    boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
  },
  typingContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  typingText: {
    fontSize: '12px',
    color: '#64748b',
    fontStyle: 'italic'
  },
  inputBar: {
    display: 'flex',
    gap: '12px',
    borderTop: '1px solid #e2e8f0',
    paddingTop: '16px',
    alignItems: 'center'
  },

  promptList: {
    marginBottom: '20px'
  },
  promptHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13px',
    color: '#64748b',
    marginBottom: '10px'
  },
  promptGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },

  promptTitle: {
    fontSize: '13px',
    color: '#1e293b'
  },
  promptSnippet: {
    fontSize: '12px',
    color: '#64748b',
    fontStyle: 'italic'
  },
  intelPanel: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    height: '100%',
    overflowY: 'auto'
  },
  intelHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  intelTitle: {
    fontSize: '16px',
    fontWeight: 600,
    color: '#0f172a'
  },
  intelSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  label: {
    fontSize: '12px',
    color: '#64748b',
    fontWeight: 500,
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  actionBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#dcfce7',
    color: '#15803d',
    padding: '6px 12px',
    borderRadius: '12px',
    alignSelf: 'flex-start'
  },
  divider: {
    height: '1px',
    backgroundColor: '#e2e8f0'
  },
  entityList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  entityRow: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '8px 12px',
    backgroundColor: '#f8fafc',
    borderRadius: '6px',
    fontSize: '13px'
  },
  entityLabel: {
    color: '#64748b',
    fontWeight: 500
  },
  entityVal: {
    color: '#1e293b',
    fontWeight: 500
  },
  intelFooter: {
    display: 'flex',
    gap: '8px',
    fontSize: '11px',
    color: '#64748b',
    marginTop: 'auto',
    alignItems: 'flex-start'
  }
};
