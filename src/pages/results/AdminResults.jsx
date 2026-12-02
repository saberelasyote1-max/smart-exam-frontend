import { useEffect, useState } from 'react';
import { Users, RotateCcw, AlertCircle, CheckCircle2 } from 'lucide-react';
import axiosInstance from '../../api/axiosInstance';

export default function AdminResults() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resettingId, setResettingId] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const fetchAllResults = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosInstance.get('/results/all');
      const rawData = res.data?.data ?? res.data?.results ?? res.data ?? [];
      const list = Array.isArray(rawData)
        ? rawData
        : Array.isArray(rawData?.data)
        ? rawData.data
        : [];
      setResults(list);
    } catch (err) {
      setError(err.response?.data?.message || 'تعذر تحميل نتائج الطلاب');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllResults();
  }, []);

  const handleResetAttempt = async (item) => {
  const attemptKey = item.id ?? `${item.student_id ?? item.user_id}-${item.subject_id}`;
  const studentId = item.student_id ?? item.user_id ?? item.student?.id ?? item.user?.id;
  const subjectId = item.subject_id ?? item.subject?.id;

  setResettingId(attemptKey);
  setError('');
  setFeedback('');

  try {
    await axiosInstance.delete('/results/reset', {
      data: {
        student_id: studentId ? Number(studentId) : null,
        subject_id: subjectId ? Number(subjectId) : null,
        result_id: item.id,
      },
    });

    setFeedback('تم إعادة تعيين المحاولة بنجاح، ويمكن للطالب أداء الامتحان مرة أخرى.');
    setResults((prev) =>
      prev.filter((row) => (row.id ?? `${row.student_id ?? row.user_id}-${row.subject_id}`) !== attemptKey)
    );
  } catch (err) {
    setError(err.response?.data?.message || 'تعذر إعادة تعيين المحاولة');
  } finally {
    setResettingId(null);
  }
};

  if (loading) {
    return (
      <div style={{ maxWidth: 1050, margin: '40px auto', padding: 20 }}>
        <div className="card" style={{ textAlign: 'center' }}>
          جاري تحميل نتائج جميع الطلاب...
        </div>
      </div>
    );
  }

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
            <Users size={22} />
          </div>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 700 }}>نتائج الطلاب وإدارة المحاولات</h1>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              متابعة درجات الطلاب وإعادة فتح المحاولة عند انقطاع الإنترنت أو وجود مشكلة تقنية
            </p>
          </div>
        </div>
      </div>

      {feedback && (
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
          <span>{feedback}</span>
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
        {results.length === 0 ? (
          <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-secondary)' }}>
            لا توجد نتائج مسجلة للطلاب حالياً.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', backgroundColor: '#f8fafc' }}>
                <th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-secondary)' }}>#</th>
                <th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-secondary)' }}>الطالب</th>
                <th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-secondary)' }}>المادة</th>
                <th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-secondary)' }}>الدرجة</th>
                <th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-secondary)' }}>إعادة المحاولة</th>
              </tr>
            </thead>
            <tbody>
              {results.map((item, idx) => {
                const attemptKey = item.id ?? `${item.user_id}-${item.subject_id}`;
                const studentName =
                  item.user?.name ||
                  item.student?.name ||
                  item.student_name ||
                  `طالب #${item.user_id || idx + 1}`;
                const subjectName =
                  item.subject?.name ||
                  item.subject_name ||
                  `مادة #${item.subject_id || idx + 1}`;
                const score = item.score ?? item.obtained_score ?? '-';
                const total =
                  item.total_questions ??
                  item.total_score ??
                  item.total ??
                  item.total_marks ??
                  item.max_score ??
                  item.subject?.questions_count ??
                  '-';
                const isBusy = resettingId === attemptKey;

                return (
                  <tr key={attemptKey} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '12px 16px', fontSize: 14 }}>{idx + 1}</td>
                    <td style={{ padding: '12px 16px', fontSize: 14, fontWeight: 600 }}>{studentName}</td>
                    <td style={{ padding: '12px 16px', fontSize: 14 }}>{subjectName}</td>
                    <td style={{ padding: '12px 16px', fontSize: 14, fontWeight: 700, color: 'var(--primary)' }}>
                      {score} / {total}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleResetAttempt(item)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '7px 12px',
                          borderRadius: 8,
                          border: '1px solid #fecaca',
                          backgroundColor: '#fef2f2',
                          color: 'var(--danger)',
                          fontSize: 13,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <RotateCcw size={15} />
                        <span>{isBusy ? 'جاري الإعادة...' : 'Reset'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}