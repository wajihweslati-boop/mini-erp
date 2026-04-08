// Diagnostic page - Ajouter cette URL pour tester: http://localhost:3000/debug
import React, { useState } from 'react';

const DebugPage = () => {
  const [logs, setLogs] = useState([]);

  React.useEffect(() => {
    const addLog = (message) => {
      setLogs(prev => [...prev, `${new Date().toLocaleTimeString()} - ${message}`]);
    };

    addLog('📱 Diagnostic page chargée');
    addLog('🌐 URL: ' + window.location.href);
    addLog('📍 Identifier: ' + new URLSearchParams(window.location.search).get('identifier'));
    addLog('🔧 ReactVersion: ' + React.version);
    
    // Vérifier les imports
    try {
      const url = new URLSearchParams(window.location.search);
      addLog('✅ URLSearchParams fonctionne');
    } catch (e) {
      addLog('❌ URLSearchParams erreur: ' + e.message);
    }

  }, []);

  return (
    <div style={{ padding: '2rem', background: '#1a1a1a', color: '#fff', minHeight: '100vh' }}>
      <h1>🔧 Page de diagnostic</h1>
      <div style={{
        background: '#222',
        padding: '1rem',
        borderRadius: '8px',
        marginTop: '1rem',
        maxHeight: '400px',
        overflow: 'auto',
        fontFamily: 'monospace',
        fontSize: '12px'
      }}>
        {logs.map((log, i) => (
          <div key={i}>{log}</div>
        ))}
      </div>
    </div>
  );
};

export default DebugPage;
