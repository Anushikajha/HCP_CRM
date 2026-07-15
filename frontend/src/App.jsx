import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import LogInteraction from './pages/LogInteraction';

export default function App() {
  return (
    <Router>
      <div className="app-container">
        {/* Navigation Sidebar */}
        <Sidebar />

        {/* Core Layout Content */}
        <div className="main-content">
          <Navbar />
          <div style={styles.pageWrapper}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/log" element={<LogInteraction />} />
            </Routes>
          </div>
        </div>
      </div>
    </Router>
  );
}

const styles = {
  pageWrapper: {
    padding: '24px 0',
    flex: 1
  }
};
