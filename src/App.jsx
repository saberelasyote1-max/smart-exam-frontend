import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import DepartmentsPage from './pages/academic/DepartmentsPage';
import SubjectsPage from './pages/academic/SubjectsPage';
import QuestionBank from './pages/questions/QuestionBank';
import AiQuizGenerator from './pages/questions/AiQuizGenerator';
import TakeExam from './pages/exam/TakeExam';
import MyResults from './pages/results/MyResults';
import AdminResults from './pages/results/AdminResults';

function Workspace() {
  const { user, token } = useAuth();
  const isAuthenticated = Boolean(token || localStorage.getItem('token'));
  const isAdmin = user?.role === 'admin';

  const [authView, setAuthView] = useState('login'); // 'login' | 'register'
  const [activeTab, setActiveTab] = useState('subjects');
  const [selectedSubjectId, setSelectedSubjectId] = useState(1);

  if (!isAuthenticated) {
    return authView === 'login' ? (
      <div>
        <Login />
        <div style={{ textAlign: 'center', marginTop: '-24px', paddingBottom: '28px' }}>
          <button
            type="button"
            onClick={() => setAuthView('register')}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--primary)',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: '14px',
            }}
          >
            ليس لديك حساب؟ إنشاء حساب جديد
          </button>
        </div>
      </div>
    ) : (
      <Register onSwitchToLogin={() => setAuthView('login')} />
    );
  }

  const handleStartExamFromSubject = (subjectId) => {
    setSelectedSubjectId(Number(subjectId) || 1);
    setActiveTab('take-exam');
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-page)' }}>
      <Navbar />

      {/* شريط تنقل الشاشات الموحدة */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderBottom: '1px solid var(--border-color)',
          padding: '10px 24px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <button
          type="button"
          className="btn-primary"
          style={{
            backgroundColor: activeTab === 'subjects' ? 'var(--primary)' : '#eff6ff',
            color: activeTab === 'subjects' ? '#ffffff' : 'var(--primary)',
            padding: '7px 14px',
            fontSize: 13,
          }}
          onClick={() => setActiveTab('subjects')}
        >
          المواد الدراسية
        </button>

        {isAdmin && (
          <>
            <button
              type="button"
              className="btn-primary"
              style={{
                backgroundColor: activeTab === 'departments' ? 'var(--primary)' : '#eff6ff',
                color: activeTab === 'departments' ? '#ffffff' : 'var(--primary)',
                padding: '7px 14px',
                fontSize: 13,
              }}
              onClick={() => setActiveTab('departments')}
            >
              الأقسام
            </button>

            <button
              type="button"
              className="btn-primary"
              style={{
                backgroundColor: activeTab === 'questions' ? 'var(--primary)' : '#eff6ff',
                color: activeTab === 'questions' ? '#ffffff' : 'var(--primary)',
                padding: '7px 14px',
                fontSize: 13,
              }}
              onClick={() => setActiveTab('questions')}
            >
              بنك الأسئلة
            </button>

            <button
              type="button"
              className="btn-primary"
              style={{
                backgroundColor: activeTab === 'ai-quiz' ? 'var(--primary)' : '#eff6ff',
                color: activeTab === 'ai-quiz' ? '#ffffff' : 'var(--primary)',
                padding: '7px 14px',
                fontSize: 13,
              }}
              onClick={() => setActiveTab('ai-quiz')}
            >
              توليد بالـ AI
            </button>

            <button
              type="button"
              className="btn-primary"
              style={{
                backgroundColor: activeTab === 'admin-results' ? 'var(--primary)' : '#eff6ff',
                color: activeTab === 'admin-results' ? '#ffffff' : 'var(--primary)',
                padding: '7px 14px',
                fontSize: 13,
              }}
              onClick={() => setActiveTab('admin-results')}
            >
              نتائج الطلاب
            </button>
          </>
        )}

        {!isAdmin && (
          <>
            <button
              type="button"
              className="btn-primary"
              style={{
                backgroundColor: activeTab === 'take-exam' ? 'var(--primary)' : '#eff6ff',
                color: activeTab === 'take-exam' ? '#ffffff' : 'var(--primary)',
                padding: '7px 14px',
                fontSize: 13,
              }}
              onClick={() => setActiveTab('take-exam')}
            >
              أداء امتحان
            </button>

            <button
              type="button"
              className="btn-primary"
              style={{
                backgroundColor: activeTab === 'my-results' ? 'var(--primary)' : '#eff6ff',
                color: activeTab === 'my-results' ? '#ffffff' : 'var(--primary)',
                padding: '7px 14px',
                fontSize: 13,
              }}
              onClick={() => setActiveTab('my-results')}
            >
              نتائجي
            </button>
          </>
        )}
      </div>

      {/* عرض الشاشة حسب الدور والاختيار */}
      {activeTab === 'subjects' && (
        <ProtectedRoute>
          <SubjectsPage onStartExam={handleStartExamFromSubject} />
        </ProtectedRoute>
      )}

      {activeTab === 'departments' && (
        <ProtectedRoute allowedRoles={['admin']}>
          <DepartmentsPage />
        </ProtectedRoute>
      )}

      {activeTab === 'questions' && (
        <ProtectedRoute allowedRoles={['admin']}>
          <QuestionBank initialSubjectId={selectedSubjectId} />
        </ProtectedRoute>
      )}

      {activeTab === 'ai-quiz' && (
        <ProtectedRoute allowedRoles={['admin']}>
          <AiQuizGenerator initialSubjectId={selectedSubjectId} />
        </ProtectedRoute>
      )}

      {activeTab === 'admin-results' && (
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminResults />
        </ProtectedRoute>
      )}

      {activeTab === 'take-exam' && (
        <ProtectedRoute>
          <TakeExam subjectId={selectedSubjectId} />
        </ProtectedRoute>
      )}

      {activeTab === 'my-results' && (
        <ProtectedRoute>
          <MyResults />
        </ProtectedRoute>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Workspace />
    </AuthProvider>
  );
}