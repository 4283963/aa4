import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import TeaBricks from './pages/TeaBricks.jsx';
import BrickDetail from './pages/BrickDetail.jsx';
import Batches from './pages/Batches.jsx';
import BatchDetail from './pages/BatchDetail.jsx';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="tea-bricks" element={<TeaBricks />} />
        <Route path="tea-bricks/:id" element={<BrickDetail />} />
        <Route path="batches" element={<Batches />} />
        <Route path="batches/:batchNumber" element={<BatchDetail />} />
      </Route>
    </Routes>
  );
}

export default App;
