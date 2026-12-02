import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, allowedRoles = [], fallback = null }) {
  const { user, token } = useAuth();
  const activeToken = token || localStorage.getItem('token');

  if (!activeToken) {
    if (fallback) return fallback;
    return (
      <div style={{ maxWidth: 600, margin: '50px auto', padding: 20 }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <ShieldAlert size={36} color="#dc2626" style={{ marginBottom: 10 }} />
          <h2 style={{ fontSize: 18, marginBottom: 6 }}>يجب تسجيل الدخول أولاً</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            هذه الصفحة محمية وتتطلب حساباً مسجلاً على المنصة.
          </p>
        </div>
      </div>
    );
  }

  if (allowedRoles.length > 0 && user?.role && !allowedRoles.includes(user.role)) {
    return (
      <div style={{ maxWidth: 600, margin: '50px auto', padding: 20 }}>
        <div
          className="card"
          style={{
            textAlign: 'center',
            borderColor: '#fecaca',
            backgroundColor: '#fef2f2',
            color: 'var(--danger)',
          }}
        >
          <ShieldAlert size={36} style={{ marginBottom: 10 }} />
          <h2 style={{ fontSize: 18, marginBottom: 6 }}>غير مصرح لك بالدخول</h2>
          <p style={{ fontSize: 14 }}>
            صلاحيات حسابك الحالية ({user.role}) لا تسمح بفتح هذه الصفحة.
          </p>
        </div>
      </div>
    );
  }

  return children;
}