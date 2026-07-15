import React, { useState } from 'react';
import InteractionForm from '../components/InteractionForm';
import ChatInterface from '../components/ChatInterface';
import { PenTool, MessageSquare } from 'lucide-react';

export default function LogInteraction() {
  const [activeTab, setActiveTab] = useState('form');

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Log Interaction</h1>
          <p style={styles.subtitle}>Log meetings and interactions with Healthcare Professionals.</p>
        </div>
        
        {/* Tab Selection Switches */}
        <div style={styles.tabContainer}>
          <button 
            style={{
              ...styles.tabButton,
              backgroundColor: activeTab === 'form' ? '#ffffff' : 'transparent',
              color: activeTab === 'form' ? '#2563eb' : '#64748b',
              boxShadow: activeTab === 'form' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
            }}
            onClick={() => setActiveTab('form')}
          >
            <PenTool size={16} />
            <span>Structured Form</span>
          </button>
          <button 
            style={{
              ...styles.tabButton,
              backgroundColor: activeTab === 'chat' ? '#ffffff' : 'transparent',
              color: activeTab === 'chat' ? '#2563eb' : '#64748b',
              boxShadow: activeTab === 'chat' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
            }}
            onClick={() => setActiveTab('chat')}
          >
            <MessageSquare size={16} />
            <span>AI Chat Assistant</span>
          </button>
        </div>
      </div>

      {/* Tab Panels */}
      <div style={styles.tabContent}>
        {activeTab === 'form' ? <InteractionForm /> : <ChatInterface />}
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '16px'
  },
  title: {
    fontSize: '24px',
    fontWeight: 700,
    color: '#0f172a',
    marginBottom: '6px'
  },
  subtitle: {
    fontSize: '14px',
    color: '#64748b'
  },
  tabContainer: {
    display: 'flex',
    backgroundColor: '#e2e8f0',
    padding: '4px',
    borderRadius: '10px',
    gap: '4px'
  },
  tabButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 16px',
    borderRadius: '8px',
    border: 'none',
    fontSize: '14px',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s ease-in-out'
  },
  tabContent: {
    width: '100%'
  }
};
