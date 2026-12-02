import { useState } from 'react';
import TakeExam from './pages/exam/TakeExam';
import MyResults from './pages/results/MyResults';
import AdminResults from './pages/results/AdminResults';

export default function App() {
  const [activeTab, setActiveTab] = useState('exam');
  const [subjectId, setSubjectId] = useState(1);
  const [tokenInput, setTokenInput] = useState(() => localStorage.getItem('token') || '');

  const saveToken = () => {
    const clean = tokenInput.trim();
    if (clean) {
      localStorage.setItem('token', clean);
    } else {
      localStorage.removeItem('token');
    }
    window.location.reload();
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc' }}>
      <div
        style={{
          backgroundColor: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
          padding: '12px 20px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-primary"
            style={{
              backgroundColor: activeTab === 'exam' ? 'var(--primary)' : '#eff6ff',
              color: activeTab === 'exam' ? '#ffffff' : 'var(--primary)',
            }}
            onClick={() => setActiveTab('exam')}
          >
            محرك الامتحان (TakeExam)
          </button>

          <button
            type="button"
            className="btn-primary"
            style={{
              backgroundColor: activeTab === 'my-results' ? 'var(--primary)' : '#eff6ff',
              color: activeTab === 'my-results' ? '#ffffff' : 'var(--primary)',
            }}
            onClick={() => setActiveTab('my-results')}
          >
            نتائجي (MyResults)
          </button>

          <button
            type="button"
            className="btn-primary"
            style={{
              backgroundColor: activeTab === 'admin-results' ? 'var(--primary)' : '#eff6ff',
              color: activeTab === 'admin-results' ? '#ffffff' : 'var(--primary)',
            }}
            onClick={() => setActiveTab('admin-results')}
          >
            نتائج الطلاب + Reset (AdminResults)
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {activeTab === 'exam' && (
            <>
              <label style={{ fontSize: 13, fontWeight: 600 }}>Subject ID:</label>
              <input
                type="number"
                min="1"
                value={subjectId}
                onChange={(e) => setSubjectId(Number(e.target.value) || 1)}
                className="input-field"
                style={{ width: 75, padding: '6px 10px' }}
              />
            </>
          )}

          <input
            type="text"
            placeholder="الصق التوكن هنا..."
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            className="input-field"
            style={{ width: 190, padding: '6px 10px' }}
          />
          <button
            type="button"
            className="btn-primary"
            style={{ padding: '7px 12px', fontSize: 13 }}
            onClick={saveToken}
          >
            حفظ التوكن
          </button>
        </div>
      </div>

      {activeTab === 'exam' && <TakeExam subjectId={subjectId} />}
      {activeTab === 'my-results' && <MyResults />}
      {activeTab === 'admin-results' && <AdminResults />}
    </div>
  );
}