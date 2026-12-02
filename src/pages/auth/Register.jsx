import { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import axiosInstance from '../../api/axiosInstance';

export default function Register({ onSwitchToLogin }) {
  const { register } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
    department_id: '',
    level: '1',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    const loadDepartments = async () => {
      try {
        const res = await axiosInstance.get('/departments');
        if (!active) return;
        const list = res.data?.data || res.data?.departments || res.data || [];
        setDepartments(Array.isArray(list) ? list : []);
        if (Array.isArray(list) && list.length > 0) {
          setFormData((prev) => ({ ...prev, department_id: list[0].id }));
        }
      } catch {
        // لو الأقسام لسه مش مرفوعة، يقدر يدخل رقم القسم يدوياً
      }
    };

    loadDepartments();
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.password_confirmation) {
      setError('كلمة المرور وتأكيد كلمة المرور غير متطابقين');
      return;
    }

    setLoading(true);

    try {
      await register({
        ...formData,
        department_id: formData.department_id ? Number(formData.department_id) : null,
        level: Number(formData.level),
      });
      alert('تم إنشاء الحساب بنجاح!');
    } catch (err) {
      const validationErrors = err.response?.data?.errors;
      const firstValidationMsg = validationErrors
        ? Object.values(validationErrors).flat()[0]
        : null;
      setError(
        firstValidationMsg ||
          err.response?.data?.message ||
          'تعذر إنشاء الحساب، تأكد من البيانات المدخلة'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div className="card" style={{ width: '100%', maxWidth: '450px' }}>
        <div style={{ textAlign: 'center', marginBottom: '22px' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              backgroundColor: '#eff6ff',
              color: 'var(--primary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '10px',
            }}
          >
            <UserPlus size={24} />
          </div>
          <h1 style={{ fontSize: '22px', fontWeight: 700 }}>إنشاء حساب جديد</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>
            سجّل بياناتك الأكاديمية للانضمام إلى Smart Exam
          </p>
        </div>

        {error && (
          <div
            style={{
              backgroundColor: '#fef2f2',
              color: 'var(--danger)',
              border: '1px solid #fecaca',
              borderRadius: '8px',
              padding: '10px 12px',
              fontSize: '13px',
              marginBottom: '14px',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>
              الاسم الكامل
            </label>
            <input
              type="text"
              name="name"
              className="input-field"
              placeholder="اكتب اسمك الكامل"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>

          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>
              البريد الإلكتروني
            </label>
            <input
              type="email"
              name="email"
              className="input-field"
              placeholder="student@example.com"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>
                كلمة المرور
              </label>
              <input
                type="password"
                name="password"
                className="input-field"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>
                تأكيد كلمة المرور
              </label>
              <input
                type="password"
                name="password_confirmation"
                className="input-field"
                placeholder="••••••••"
                value={formData.password_confirmation}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '18px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>
                القسم
              </label>
              {departments.length > 0 ? (
                <select
                  name="department_id"
                  className="input-field"
                  value={formData.department_id}
                  onChange={handleChange}
                >
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name || dept.code}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="number"
                  min="1"
                  name="department_id"
                  className="input-field"
                  placeholder="رقم القسم (ID)"
                  value={formData.department_id}
                  onChange={handleChange}
                />
              )}
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>
                السنة / المستوى
              </label>
              <select
                name="level"
                className="input-field"
                value={formData.level}
                onChange={handleChange}
              >
                <option value="1">المستوى الأول</option>
                <option value="2">المستوى الثاني</option>
                <option value="3">المستوى الثالث</option>
                <option value="4">المستوى الرابع</option>
              </select>
            </div>
          </div>

          <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'جاري إنشاء الحساب...' : 'إنشاء الحساب'}
          </button>
        </form>

        {onSwitchToLogin && (
          <p style={{ textAlign: 'center', marginTop: '14px', fontSize: '13px', color: 'var(--text-secondary)' }}>
            لديك حساب بالفعل؟{' '}
            <button
              type="button"
              onClick={onSwitchToLogin}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--primary)',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              تسجيل الدخول
            </button>
          </p>
        )}
      </div>
    </div>
  );
}