import { useEffect, useState } from 'react';
import { Building2, Plus, AlertCircle, CheckCircle2 } from 'lucide-react';
import axiosInstance from '../../api/axiosInstance';
import { useAuth } from '../../context/AuthContext';

export default function DepartmentsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [departments, setDepartments] = useState([]);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchDepartments = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosInstance.get('/departments');
      const list = res.data?.data || res.data?.departments || res.data || [];
      setDepartments(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err.response?.data?.message || 'تعذر تحميل الأقسام الدراسية');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  const handleAddDepartment = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const payload = code.trim() ? { name: name.trim(), code: code.trim() } : { name: name.trim() };
      const res = await axiosInstance.post('/departments', payload);
      const created = res.data?.data || res.data?.department || res.data;

      if (created && (created.id || created.name)) {
        setDepartments((prev) => [...prev, created]);
      } else {
        await fetchDepartments();
      }

      setName('');
      setCode('');
      setSuccess('تم إضافة القسم بنجاح');
    } catch (err) {
      setError(err.response?.data?.message || 'تعذر إضافة القسم');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 950, margin: '30px auto', padding: '0 20px 40px' }}>
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              backgroundColor: '#eff6ff',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Building2 size={22} />
          </div>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 700 }}>الأقسام الأكاديمية</h1>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              عرض الأقسام المتاحة وإضافة أقسام جديدة مثل CS و IS
            </p>
          </div>
        </div>
      </div>

      {isAdmin && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>إضافة قسم جديد</h2>

          <form
            onSubmit={handleAddDepartment}
            style={{ display: 'grid', gridTemplateColumns: '2fr 1fr auto', gap: 12, alignItems: 'end' }}
          >
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                اسم القسم
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="مثال: Computer Science"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                الرمز (اختياري)
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="CS / IS"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={submitting}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Plus size={16} />
              <span>{submitting ? 'جاري الإضافة...' : 'إضافة'}</span>
            </button>
          </form>
        </div>
      )}

      {success && (
        <div
          className="card"
          style={{
            marginBottom: 16,
            padding: '12px 16px',
            borderColor: '#a7f3d0',
            backgroundColor: '#ecfdf5',
            color: 'var(--success)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <CheckCircle2 size={18} />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div
          className="card"
          style={{
            marginBottom: 16,
            padding: '12px 16px',
            borderColor: '#fecaca',
            backgroundColor: '#fef2f2',
            color: 'var(--danger)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
        {loading ? (
          <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-secondary)' }}>
            جاري تحميل الأقسام...
          </div>
        ) : departments.length === 0 ? (
          <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-secondary)' }}>
            لا توجد أقسام مضافة حالياً.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', backgroundColor: '#f8fafc' }}>
                <th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-secondary)' }}>#</th>
                <th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-secondary)' }}>اسم القسم</th>
                <th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-secondary)' }}>الرمز</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((dept, idx) => (
                <tr key={dept.id ?? idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '12px 16px', fontSize: 14 }}>{dept.id ?? idx + 1}</td>
                  <td style={{ padding: '12px 16px', fontSize: 14, fontWeight: 600 }}>{dept.name}</td>
                  <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-secondary)' }}>
                    {dept.code || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}