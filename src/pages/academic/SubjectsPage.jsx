import { useEffect, useState } from 'react';
import { BookOpen, Plus, Clock, HelpCircle, AlertCircle, CheckCircle2 } from 'lucide-react';
import axiosInstance from '../../api/axiosInstance';
import { useAuth } from '../../context/AuthContext';

export default function SubjectsPage({ onStartExam }) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [subjects, setSubjects] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    department_id: '',
    level: '1',
    duration_minutes: '30',
    questions_count: '10',
  });

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [subjectsRes, deptsRes] = await Promise.allSettled([
        axiosInstance.get('/subjects'),
        axiosInstance.get('/departments'),
      ]);

      if (subjectsRes.status === 'fulfilled') {
        const list =
          subjectsRes.value.data?.data ||
          subjectsRes.value.data?.subjects ||
          subjectsRes.value.data ||
          [];
        setSubjects(Array.isArray(list) ? list : []);
      } else {
        setError(subjectsRes.reason?.response?.data?.message || 'تعذر تحميل المواد الدراسية');
      }

      if (deptsRes.status === 'fulfilled') {
        const deptList =
          deptsRes.value.data?.data ||
          deptsRes.value.data?.departments ||
          deptsRes.value.data ||
          [];
        const cleanDepts = Array.isArray(deptList) ? deptList : [];
        setDepartments(cleanDepts);
        if (cleanDepts.length > 0) {
          setFormData((prev) => ({
            ...prev,
            department_id: prev.department_id || String(cleanDepts[0].id),
          }));
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const payload = {
        name: formData.name.trim(),
        department_id: Number(formData.department_id),
        level: Number(formData.level),
        duration_minutes: Number(formData.duration_minutes),
        questions_count: Number(formData.questions_count),
      };

      const res = await axiosInstance.post('/subjects', payload);
      const created = res.data?.data || res.data?.subject || res.data;

      if (created && (created.id || created.name)) {
        setSubjects((prev) => [...prev, created]);
      } else {
        await loadData();
      }

      setFormData((prev) => ({
        ...prev,
        name: '',
      }));
      setSuccess('تم إضافة المادة وإعدادات الامتحان بنجاح');
    } catch (err) {
      setError(err.response?.data?.message || 'تعذر إضافة المادة');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 1050, margin: '30px auto', padding: '0 20px 40px' }}>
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
            <BookOpen size={22} />
          </div>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 700 }}>المواد الدراسية</h1>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              {isAdmin
                ? 'إدارة جميع المواد وتحديد القسم والسنة الدراسية ومدة وعدد أسئلة الامتحان'
                : 'المواد المقررة على قسمك وسنتك الدراسية'}
            </p>
          </div>
        </div>
      </div>

      {isAdmin && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>إضافة مادة جديدة</h2>

          <form
            onSubmit={handleCreateSubject}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: 12,
              alignItems: 'end',
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                اسم المادة
              </label>
              <input
                type="text"
                name="name"
                className="input-field"
                placeholder="مثال: Operating Systems"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                القسم
              </label>
              {departments.length > 0 ? (
                <select
                  name="department_id"
                  className="input-field"
                  value={formData.department_id}
                  onChange={handleChange}
                  required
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
                  placeholder="رقم القسم"
                  value={formData.department_id}
                  onChange={handleChange}
                  required
                />
              )}
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                السنة الدراسية
              </label>
              <select
                name="level"
                className="input-field"
                value={formData.level}
                onChange={handleChange}
              >
                <option value="1">السنة الأولى</option>
                <option value="2">السنة الثانية</option>
                <option value="3">السنة الثالثة</option>
                <option value="4">السنة الرابعة</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                مدة الامتحان (دقيقة)
              </label>
              <input
                type="number"
                min="1"
                name="duration_minutes"
                className="input-field"
                value={formData.duration_minutes}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                عدد الأسئلة
              </label>
              <input
                type="number"
                min="1"
                name="questions_count"
                className="input-field"
                value={formData.questions_count}
                onChange={handleChange}
                required
              />
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={submitting}
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
            >
              <Plus size={16} />
              <span>{submitting ? 'جاري الحفظ...' : 'حفظ المادة'}</span>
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

      {loading ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
          جاري تحميل المواد...
        </div>
      ) : subjects.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
          لا توجد مواد متاحة حالياً.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 16,
          }}
        >
          {subjects.map((subj, idx) => {
            const deptName =
              subj.department?.name ||
              subj.department?.code ||
              departments.find((d) => String(d.id) === String(subj.department_id))?.name ||
              `قسم #${subj.department_id ?? '-'}`;
            const duration = subj.duration_minutes ?? subj.duration ?? '-';
            const qCount = subj.questions_count ?? subj.total_questions ?? '-';

            return (
              <div key={subj.id ?? idx} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      backgroundColor: '#eff6ff',
                      color: 'var(--primary)',
                      padding: '3px 10px',
                      borderRadius: 999,
                    }}
                  >
                    {deptName}
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    سنة {subj.level ?? '-'}
                  </span>
                </div>

                <h3 style={{ fontSize: 17, fontWeight: 700 }}>{subj.name}</h3>

                <div style={{ display: 'flex', gap: 14, fontSize: 13, color: 'var(--text-secondary)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={15} /> {duration} دقيقة
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <HelpCircle size={15} /> {qCount} سؤال
                  </span>
                </div>

                {!isAdmin && onStartExam && (
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ marginTop: 'auto', width: '100%' }}
                    onClick={() => onStartExam(subj.id)}
                  >
                    بدء الامتحان
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}