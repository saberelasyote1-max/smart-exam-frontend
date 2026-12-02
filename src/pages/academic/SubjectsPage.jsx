import { useEffect, useState } from 'react';
import {
  BookOpen,
  Plus,
  Pencil,
  Trash2,
  Clock,
  HelpCircle,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import axiosInstance from '../../api/axiosInstance';
import { useAuth } from '../../context/AuthContext';

const INITIAL_FORM = {
  name: '',
  department_id: '',
  level: '1',
  duration_minutes: '30',
  exam_questions_count: '5',
};

const getExamQuestionsCount = (subj) =>
  subj?.exam_questions_count ?? subj?.questions_count ?? 5;

const getBankQuestionsCount = (subj) => {
  if (typeof subj?.bank_questions_count === 'number') return subj.bank_questions_count;
  if (typeof subj?.questions_count === 'number' && subj?.exam_questions_count !== undefined) {
    return subj.questions_count;
  }
  return null;
};

export default function SubjectsPage({ onStartExam }) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [subjects, setSubjects] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [actionBusyId, setActionBusyId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [editFormData, setEditFormData] = useState(INITIAL_FORM);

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

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    const examCount = Number(formData.exam_questions_count);
    if (!Number.isInteger(examCount) || examCount < 1) {
      setError('عدد أسئلة الامتحان يجب أن يكون رقماً صحيحاً أكبر من 0');
      setSubmitting(false);
      return;
    }

    try {
      const payload = {
        name: formData.name.trim(),
        department_id: Number(formData.department_id),
        level: Number(formData.level),
        duration_minutes: Number(formData.duration_minutes),
        exam_questions_count: examCount,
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

  const startEdit = (subj) => {
    setEditingId(subj.id);
    setEditFormData({
      name: subj.name || '',
      department_id: String(
        subj.department_id ?? subj.department?.id ?? departments[0]?.id ?? ''
      ),
      level: String(subj.level ?? '1'),
      duration_minutes: String(subj.duration_minutes ?? subj.duration ?? '30'),
      exam_questions_count: String(getExamQuestionsCount(subj)),
    });
    setError('');
    setSuccess('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditFormData(INITIAL_FORM);
  };

  const handleUpdateSubject = async (e, subjectId) => {
    e.preventDefault();
    if (!editFormData.name.trim()) {
      setError('اسم المادة مطلوب');
      return;
    }

    const currentSubj = subjects.find((s) => s.id === subjectId);
    const bankCount = getBankQuestionsCount(currentSubj);
    const examCount = Number(editFormData.exam_questions_count);

    if (!Number.isInteger(examCount) || examCount < 1) {
      setError('عدد أسئلة الامتحان يجب أن يكون رقماً صحيحاً أكبر من 0');
      return;
    }

    if (bankCount !== null && examCount > bankCount) {
      setError(
        `لا يمكن تحديد ${examCount} أسئلة للامتحان لأن المتاح في بنك الأسئلة لهذه المادة ${bankCount} سؤال فقط.`
      );
      return;
    }

    setActionBusyId(subjectId);
    setError('');
    setSuccess('');

    try {
      const payload = {
        name: editFormData.name.trim(),
        department_id: Number(editFormData.department_id),
        level: Number(editFormData.level),
        duration_minutes: Number(editFormData.duration_minutes),
        exam_questions_count: examCount,
      };

      const res = await axiosInstance.put(`/subjects/${subjectId}`, payload);
      const updated = res.data?.data || res.data?.subject || res.data;

      setSubjects((prev) =>
        prev.map((item) => {
          if (item.id !== subjectId) return item;
          const nextExamCount =
            updated?.exam_questions_count ?? payload.exam_questions_count;
          return {
            ...item,
            ...(updated && typeof updated === 'object' ? updated : {}),
            name: updated?.name ?? payload.name,
            department_id: updated?.department_id ?? payload.department_id,
            level: updated?.level ?? payload.level,
            duration_minutes: updated?.duration_minutes ?? payload.duration_minutes,
            exam_questions_count: nextExamCount,
            questions_count:
              typeof item.questions_count === 'number' && item.exam_questions_count !== undefined
                ? item.questions_count
                : nextExamCount,
          };
        })
      );

      cancelEdit();
      setSuccess('تم تعديل بيانات المادة وعدد أسئلة الامتحان بنجاح');
    } catch (err) {
      setError(err.response?.data?.message || 'تعذر تعديل بيانات المادة');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteSubject = async (subj) => {
    const confirmed = window.confirm(`هل أنت متأكد من حذف مادة "${subj.name}"؟`);
    if (!confirmed) return;

    setActionBusyId(subj.id);
    setError('');
    setSuccess('');

    try {
      await axiosInstance.delete(`/subjects/${subj.id}`);
      setSubjects((prev) => prev.filter((item) => item.id !== subj.id));
      if (editingId === subj.id) cancelEdit();
      setSuccess('تم حذف المادة بنجاح');
    } catch (err) {
      setError(err.response?.data?.message || 'تعذر حذف المادة');
    } finally {
      setActionBusyId(null);
    }
  };

  const renderDepartmentInput = (value, onChange, disabled = false) =>
    departments.length > 0 ? (
      <select
        name="department_id"
        className="input-field"
        value={value}
        onChange={onChange}
        disabled={disabled}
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
        value={value}
        onChange={onChange}
        disabled={disabled}
        required
      />
    );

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
              {renderDepartmentInput(formData.department_id, handleChange)}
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
                عدد أسئلة الامتحان
              </label>
              <input
                type="number"
                min="1"
                name="exam_questions_count"
                className="input-field"
                value={formData.exam_questions_count}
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
            const examQuestionsCount = getExamQuestionsCount(subj);
            const bankQuestionsCount = getBankQuestionsCount(subj);
            const isEditing = editingId === subj.id;
            const isBusy = actionBusyId === subj.id;

            return (
              <div
                key={subj.id ?? idx}
                className="card"
                style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
              >
                {isEditing ? (
                  <form
                    onSubmit={(e) => handleUpdateSubject(e, subj.id)}
                    style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
                  >
                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                        اسم المادة
                      </label>
                      <input
                        type="text"
                        name="name"
                        className="input-field"
                        value={editFormData.name}
                        onChange={handleEditChange}
                        disabled={isBusy}
                        required
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                        القسم
                      </label>
                      {renderDepartmentInput(editFormData.department_id, handleEditChange, isBusy)}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <div>
                        <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                          السنة الدراسية
                        </label>
                        <select
                          name="level"
                          className="input-field"
                          value={editFormData.level}
                          onChange={handleEditChange}
                          disabled={isBusy}
                        >
                          <option value="1">السنة الأولى</option>
                          <option value="2">السنة الثانية</option>
                          <option value="3">السنة الثالثة</option>
                          <option value="4">السنة الرابعة</option>
                        </select>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                          المدة (دقيقة)
                        </label>
                        <input
                          type="number"
                          min="1"
                          name="duration_minutes"
                          className="input-field"
                          value={editFormData.duration_minutes}
                          onChange={handleEditChange}
                          disabled={isBusy}
                          required
                        />
                      </div>
                    </div>

                    <div
                      style={{
                        padding: 10,
                        borderRadius: 8,
                        border: '1px solid #bfdbfe',
                        backgroundColor: '#f8fafc',
                      }}
                    >
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                        عدد الأسئلة التي تظهر للطالب في الامتحان
                      </label>
                      <input
                        type="number"
                        min="1"
                        max={bankQuestionsCount ?? undefined}
                        name="exam_questions_count"
                        className="input-field"
                        value={editFormData.exam_questions_count}
                        onChange={handleEditChange}
                        disabled={isBusy}
                        required
                      />
                      {bankQuestionsCount !== null && (
                        <small style={{ display: 'block', marginTop: 4, fontSize: 11, color: 'var(--text-secondary)' }}>
                          المتاح في بنك الأسئلة: {bankQuestionsCount} سؤال (الحد الأقصى {bankQuestionsCount})
                        </small>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                      <button
                        type="submit"
                        className="btn-primary"
                        disabled={isBusy}
                        style={{ flex: 1 }}
                      >
                        {isBusy ? 'جاري الحفظ...' : 'حفظ التعديل'}
                      </button>
                      <button
                        type="button"
                        onClick={cancelEdit}
                        disabled={isBusy}
                        style={{
                          padding: '8px 12px',
                          borderRadius: 8,
                          border: '1px solid var(--border-color)',
                          backgroundColor: '#ffffff',
                          color: 'var(--text-secondary)',
                          cursor: 'pointer',
                        }}
                      >
                        إلغاء
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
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

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: 13, color: 'var(--text-secondary)' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={15} /> {duration} دقيقة
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <HelpCircle size={15} /> امتحان: {examQuestionsCount} سؤال
                      </span>
                      {bankQuestionsCount !== null && (
                        <span style={{ fontSize: 12 }}>
                          (البنك: {bankQuestionsCount})
                        </span>
                      )}
                    </div>

                    {isAdmin && (
                      <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 6 }}>
                        <button
                          type="button"
                          onClick={() => startEdit(subj)}
                          disabled={isBusy || editingId !== null}
                          style={{
                            flex: 1,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 5,
                            padding: '7px 10px',
                            borderRadius: 8,
                            border: '1px solid #bfdbfe',
                            backgroundColor: '#eff6ff',
                            color: 'var(--primary)',
                            fontSize: 13,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          <Pencil size={14} />
                          <span>تعديل</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteSubject(subj)}
                          disabled={isBusy}
                          style={{
                            flex: 1,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 5,
                            padding: '7px 10px',
                            borderRadius: 8,
                            border: '1px solid #fecaca',
                            backgroundColor: '#fef2f2',
                            color: 'var(--danger)',
                            fontSize: 13,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={14} />
                          <span>{isBusy ? 'جاري الحذف...' : 'حذف'}</span>
                        </button>
                      </div>
                    )}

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
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}