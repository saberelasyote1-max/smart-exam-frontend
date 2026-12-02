import { useEffect, useState, useCallback } from 'react';
import { Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import axiosInstance from '../../api/axiosInstance';

export default function TakeExam({ subjectId = 1 }) {
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(null); // بالثواني
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleSubmit = useCallback(
    async (isAuto = false) => {
      if (submitting || result) return;
      setSubmitting(true);
      setError('');

      try {
        const res = await axiosInstance.post(`/exam/submit/${subjectId}`, {
          answers,
          auto_submitted: isAuto,
        });
        setResult(res.data);
      } catch (err) {
        setError(err.response?.data?.message || 'حدث خطأ أثناء تسليم الامتحان');
      } finally {
        setSubmitting(false);
      }
    },
    [answers, result, subjectId, submitting]
  );

  useEffect(() => {
    let active = true;

    const startExam = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await axiosInstance.get(`/exam/start/${subjectId}`);
        if (!active) return;

        const examData = res.data?.data || res.data;
        const fetchedQuestions = examData?.questions || [];
        const durationMinutes = examData?.duration_minutes ?? examData?.duration ?? 15;

        setQuestions(fetchedQuestions);
        setTimeLeft(durationMinutes * 60);
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.message || 'تعذر بدء الامتحان أو قد تكون أديته مسبقاً');
      } finally {
        if (active) setLoading(false);
      }
    };

    startExam();
    return () => {
      active = false;
    };
  }, [subjectId]);

  useEffect(() => {
    if (loading || result || timeLeft === null) return;
    if (timeLeft <= 0) {
      handleSubmit(true);
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [loading, result, timeLeft, handleSubmit]);

  const selectOption = (questionId, optionValue) => {
    if (result) return;
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionValue,
    }));
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div style={{ maxWidth: 800, margin: '40px auto', padding: 20 }}>
        <div className="card" style={{ textAlign: 'center' }}>
          جاري تجهيز الامتحان وسحب الأسئلة...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ maxWidth: 800, margin: '40px auto', padding: 20 }}>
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

  if (result) {
    const score = result.score ?? result.data?.score ?? '-';
    const total = result.total ?? result.data?.total ?? questions.length;

    return (
      <div style={{ maxWidth: 700, margin: '40px auto', padding: 20 }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <CheckCircle2 size={44} color="#059669" style={{ marginBottom: 12 }} />
          <h2 style={{ fontSize: 22, marginBottom: 8 }}>تم تسليم الامتحان بنجاح</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 16 }}>
            درجتك النهائية: <strong style={{ color: 'var(--text-primary)' }}>{score}</strong> من{' '}
            <strong style={{ color: 'var(--text-primary)' }}>{total}</strong>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 850, margin: '30px auto', padding: '0 20px 40px' }}>
      <div
        className="card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 20,
          position: 'sticky',
          top: 12,
          zIndex: 10,
        }}
      >
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700 }}>الامتحان</h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            تمت الإجابة على {Object.keys(answers).length} من {questions.length} سؤال
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 14px',
            borderRadius: 8,
            backgroundColor: timeLeft <= 60 ? '#fef2f2' : '#eff6ff',
            color: timeLeft <= 60 ? 'var(--danger)' : 'var(--primary)',
            fontWeight: 700,
          }}
        >
          <Clock size={18} />
          <span>{timeLeft !== null ? formatTime(timeLeft) : '--:--'}</span>
        </div>
      </div>

      {questions.map((q, index) => {
        const qId = q.id ?? q._id ?? index;
        const options = q.options || [];

        return (
          <div key={qId} className="card" style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>
              {index + 1}. {q.question_text || q.title || q.question}
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {options.map((opt, optIdx) => {
                const optionValue = typeof opt === 'string' ? opt : opt.value ?? opt.text ?? opt.id;
                const optionLabel = typeof opt === 'string' ? opt : opt.text ?? opt.label ?? opt.value;
                const isSelected = answers[qId] === optionValue;

                return (
                  <label
                    key={optIdx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '10px 14px',
                      borderRadius: 8,
                      border: `1px solid ${isSelected ? 'var(--primary)' : 'var(--border-color)'}`,
                      backgroundColor: isSelected ? '#eff6ff' : '#ffffff',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="radio"
                      name={`question-${qId}`}
                      checked={isSelected}
                      onChange={() => selectOption(qId, optionValue)}
                    />
                    <span>{optionLabel}</span>
                  </label>
                );
              })}
            </div>
          </div>
        );
      })}

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
        <button
          type="button"
          className="btn-primary"
          disabled={submitting}
          onClick={() => handleSubmit(false)}
        >
          {submitting ? 'جاري التسليم...' : 'تسليم الامتحان'}
        </button>
      </div>
    </div>
  );
}