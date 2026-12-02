import { useEffect, useState } from 'react';
import { Award, AlertCircle } from 'lucide-react';
import axiosInstance from '../../api/axiosInstance';

export default function MyResults() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const fetchMyResults = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await axiosInstance.get('/results/my-results');
        if (!active) return;

        const rawData = res.data?.data ?? res.data?.results ?? res.data ?? [];
        const list = Array.isArray(rawData)
          ? rawData
          : Array.isArray(rawData?.data)
          ? rawData.data
          : [];
        setResults(list);
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.message || 'تعذر تحميل سجل الدرجات');
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchMyResults();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div style={{ maxWidth: 900, margin: '40px auto', padding: 20 }}>
        <div className="card" style={{ textAlign: 'center' }}>
          جاري تحميل درجاتك...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ maxWidth: 900, margin: '40px auto', padding: 20 }}>
        <div
          className="card"
          style={{
            borderColor: '#fecaca',
            backgroundColor: '#fef2f2',
            color: 'var(--danger)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 900, margin: '30px auto', padding: '0 20px 40px' }}>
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
            <Award size={22} />
          </div>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 700 }}>نتائجي ودرجاتي</h1>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              عرض سجل الامتحانات التي أديتها والدرجات المسجلة
            </p>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
        {results.length === 0 ? (
          <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-secondary)' }}>
            لا توجد نتائج مسجلة لك حتى الآن.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', backgroundColor: '#f8fafc' }}>
                <th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-secondary)' }}>#</th>
                <th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-secondary)' }}>المادة</th>
                <th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-secondary)' }}>الدرجة</th>
                <th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-secondary)' }}>الإجمالي</th>
                <th style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-secondary)' }}>التاريخ</th>
              </tr>
            </thead>
            <tbody>
              {results.map((item, idx) => {
                const subjectName =
                  item.subject?.name ||
                  item.subject_name ||
                  item.subject?.title ||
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
                const dateText = item.created_at
                  ? new Date(item.created_at).toLocaleDateString('ar-EG')
                  : '-';

                return (
                  <tr key={item.id ?? idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '12px 16px', fontSize: 14 }}>{idx + 1}</td>
                    <td style={{ padding: '12px 16px', fontSize: 14, fontWeight: 600 }}>{subjectName}</td>
                    <td style={{ padding: '12px 16px', fontSize: 14, fontWeight: 700, color: 'var(--success)' }}>
                      {score}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 14 }}>{total}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-secondary)' }}>
                      {dateText}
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