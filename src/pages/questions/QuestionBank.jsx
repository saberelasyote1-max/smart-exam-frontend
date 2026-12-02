import { useEffect, useState } from 'react';
import { HelpCircle, Plus, Trash2, Edit3, Save, AlertCircle, CheckCircle2 } from 'lucide-react';
import axiosInstance from '../../api/axiosInstance';

const emptyOptions = ['', '', '', ''];

export default function QuestionBank({ initialSubjectId = 1 }) {
  const [subjectId, setSubjectId] = useState(initialSubjectId);
  const [subjects, setSubjects] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // حالة إضافة أو تعديل سؤال فردي
  const [editingId, setEditingId] = useState(null);
  const [questionText, setQuestionText] = useState('');
  const [options, setOptions] = useState([...emptyOptions]);
  const [correctIndex, setCorrectIndex] = useState(0);

  // مسودة أسئلة جاهزة للحفظ الجماعي (Bulk Save)
  const [draftQueue, setDraftQueue] = useState([]);

  const fetchSubjects = async () => {
    try {
      const res = await axiosInstance.get('/subjects');
      const list = res.data?.data || res.data?.subjects || res.data || [];
      if (Array.isArray(list) && list.length > 0) {
        setSubjects(list);
      }
    } catch {
      // لو المواد مش متاحة دلوقتي، يقدر يكتب رقم المادة يدوياً
    }
  };

  const fetchQuestions = async (targetSubjectId) => {
    if (!targetSubjectId) return;
    setLoading(true);
    setError('');
    try {
      const res = await axiosInstance.get(`/subjects/${targetSubjectId}/questions`);
      const rawData =
        res.data?.questions ??
        res.data?.data?.questions ??
        res.data?.data ??
        res.data ??
        [];
      const list = Array.isArray(rawData)
        ? rawData
        : Array.isArray(rawData?.data)
        ? rawData.data
        : [];
      setQuestions(list);
    } catch (err) {
      setError(err.response?.data?.message || 'تعذر تحميل أسئلة المادة');
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubjects();
  }, []);

  useEffect(() => {
    fetchQuestions(subjectId);
  }, [subjectId]);

  const resetForm = () => {
    setEditingId(null);
    setQuestionText('');
    setOptions([...emptyOptions]);
    setCorrectIndex(0);
  };

  const handleOptionChange = (idx, value) => {
    setOptions((prev) => prev.map((opt, i) => (i === idx ? value : opt)));
  };

  const buildQuestionPayload = () => {
    const formattedOptions = options
      .map((o, idx) => ({
        text: o.trim(),
        is_correct: idx === correctIndex,
      }))
      .filter((opt) => opt.text.length > 0);

    const correctAnswerText =
      options[correctIndex]?.trim() || formattedOptions[0]?.text || '';

    return {
      subject_id: Number(subjectId),
      question_text: questionText.trim(),
      options: formattedOptions,
      correct_answer: correctAnswerText,
      correct_option_index: correctIndex,
    };
  };

  const handleSaveSingleQuestion = async (e) => {
    e.preventDefault();
    if (!questionText.trim()) return;

    setSaving(true);
    setError('');
    setSuccess('');

    const payload = buildQuestionPayload();

    try {
      if (editingId) {
        try {
          await axiosInstance.put(`/questions/${editingId}`, payload);
        } catch {
          await axiosInstance.patch(`/questions/${editingId}`, payload);
        }
        setSuccess('تم تعديل السؤال بنجاح');
      } else {
        await axiosInstance.post('/questions', payload);
        setSuccess('تم إضافة السؤال إلى بنك الأسئلة بنجاح');
      }

      resetForm();
      await fetchQuestions(subjectId);
    } catch (err) {
      setError(err.response?.data?.message || 'تعذر حفظ السؤال');
    } finally {
      setSaving(false);
    }
  };

  const handleAddToDraftQueue = () => {
    if (!questionText.trim()) {
      setError('اكتب نص السؤال أولاً لإضافته إلى قائمة الحفظ الجماعي');
      return;
    }
    setError('');
    const payload = buildQuestionPayload();
    setDraftQueue((prev) => [...prev, payload]);
    resetForm();
    setSuccess('تمت إضافة السؤال إلى قائمة الانتظار (Bulk Draft)');
  };

  const handleBulkSave = async () => {
    if (draftQueue.length === 0) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await axiosInstance.post('/questions/bulk', {
        subject_id: Number(subjectId),
        questions: draftQueue,
      });
      setDraftQueue([]);
      setSuccess('تم حفظ مجموعة الأسئلة بالكامل في قاعدة البيانات بنجاح');
      await fetchQuestions(subjectId);
    } catch (err) {
      setError(err.response?.data?.message || 'تعذر حفظ المجموعة دفعة واحدة');
    } finally {
      setSaving(false);
    }
  };

  const handleEditClick = (q) => {
    const qId = q.id ?? q._id;
    const rawOpts = Array.isArray(q.options) ? q.options : [];
    const normalizedOpts = [0, 1, 2, 3].map((i) => {
      const item = rawOpts[i];
      if (!item) return '';
      return typeof item === 'string' ? item : item.text ?? item.label ?? item.value ?? '';
    });

    const correctOptIdx = rawOpts.findIndex(
      (opt) => opt && typeof opt === 'object' && (opt.is_correct || opt.isCorrect)
    );
    const correctText = q.correct_answer ?? q.answer ?? '';
    const foundByTextIdx = normalizedOpts.findIndex(
      (opt) => opt && correctText && opt.toLowerCase() === String(correctText).toLowerCase()
    );

    setEditingId(qId);
    setQuestionText(q.question_text || q.question || q.title || '');
    setOptions(normalizedOpts);
    setCorrectIndex(
      correctOptIdx >= 0
        ? correctOptIdx
        : foundByTextIdx >= 0
        ? foundByTextIdx
        : Number(q.correct_option_index ?? 0) || 0
    );
  };

  const handleDeleteQuestion = async (qId) => {
    setError('');
    setSuccess('');
    try {
      await axiosInstance.delete(`/questions/${qId}`);
      setQuestions((prev) => prev.filter((q) => (q.id ?? q._id) !== qId));
      setSuccess('تم حذف السؤال بنجاح');
    } catch (err) {
      setError(err.response?.data?.message || 'تعذر حذف السؤال');
    }
  };

  return (
    <div style={{ maxWidth: 1050, margin: '30px auto', padding: '0 20px 40px' }}>
      <div className="card" style={{ marginBottom: 20 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
          }}
        >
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
              <HelpCircle size={22} />
            </div>
            <div>
              <h1 style={{ fontSize: 20, fontWeight: 700 }}>بنك الأسئلة (Questions CRUD & Bulk)</h1>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                إضافة وتعديل وحذف الأسئلة أو حفظ مجموعة أسئلة دفعة واحدة للمادة
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label style={{ fontSize: 13, fontWeight: 600 }}>المادة:</label>
            {subjects.length > 0 ? (
              <select
                className="input-field"
                style={{ width: 210 }}
                value={subjectId}
                onChange={(e) => setSubjectId(Number(e.target.value))}
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} (#{s.id})
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="number"
                min="1"
                className="input-field"
                style={{ width: 95 }}
                value={subjectId}
                onChange={(e) => setSubjectId(Number(e.target.value) || 1)}
              />
            )}
          </div>
        </div>
      </div>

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

      {/* نموذج إضافة / تعديل سؤال */}
      <div className="card" style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
          {editingId ? `تعديل السؤال #${editingId}` : 'إضافة سؤال جديد'}
        </h2>

        <form onSubmit={handleSaveSingleQuestion}>
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
              نص السؤال
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="اكتب نص السؤال هنا..."
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              required
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 12,
              marginBottom: 16,
            }}
          >
            {options.map((opt, idx) => (
              <div
                key={idx}
                style={{
                  border: `1px solid ${correctIndex === idx ? 'var(--success)' : 'var(--border-color)'}`,
                  backgroundColor: correctIndex === idx ? '#ecfdf5' : '#ffffff',
                  borderRadius: 8,
                  padding: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 600 }}>اختيار {idx + 1}</span>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="correctOption"
                      checked={correctIndex === idx}
                      onChange={() => setCorrectIndex(idx)}
                    />
                    <span style={{ color: 'var(--success)', fontWeight: 600 }}>الإجابة الصحيحة</span>
                  </label>
                </div>

                <input
                  type="text"
                  className="input-field"
                  placeholder={`نص الاختيار ${idx + 1}`}
                  value={opt}
                  onChange={(e) => handleOptionChange(idx, e.target.value)}
                  required={idx < 2}
                />
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button
              type="submit"
              className="btn-primary"
              disabled={saving}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Plus size={16} />
              <span>{saving ? 'جاري الحفظ...' : editingId ? 'حفظ التعديل' : 'حفظ السؤال مباشرة'}</span>
            </button>

            {!editingId && (
              <button
                type="button"
                onClick={handleAddToDraftQueue}
                style={{
                  padding: '10px 16px',
                  borderRadius: 8,
                  border: '1px solid var(--primary)',
                  backgroundColor: '#eff6ff',
                  color: 'var(--primary)',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                إضافة لقائمة الحفظ الجماعي
              </button>
            )}

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                style={{
                  padding: '10px 14px',
                  borderRadius: 8,
                  border: '1px solid var(--border-color)',
                  backgroundColor: '#ffffff',
                  color: 'var(--text-secondary)',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                إلغاء التعديل
              </button>
            )}
          </div>
        </form>
      </div>

      {/* صندوق الحفظ الجماعي Bulk Save */}
      {draftQueue.length > 0 && (
        <div
          className="card"
          style={{
            marginBottom: 20,
            borderColor: '#bfdbfe',
            backgroundColor: '#eff6ff',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--primary)' }}>
                قائمة الحفظ الجماعي ({draftQueue.length} سؤال جاهز)
              </h3>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                سيتم إرسال هذه الأسئلة دفعة واحدة عبر Bulk Save
              </p>
            </div>

            <button
              type="button"
              className="btn-primary"
              disabled={saving}
              onClick={handleBulkSave}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Save size={16} />
              <span>{saving ? 'جاري الحفظ...' : 'Bulk Save الكل'}</span>
            </button>
          </div>
        </div>
      )}

      {/* قائمة أسئلة المادة الحالية */}
      <div className="card">
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
          أسئلة المادة الحالية ({questions.length})
        </h2>

        {loading ? (
          <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: 20 }}>
            جاري تحميل الأسئلة...
          </p>
        ) : questions.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: 20 }}>
            لا توجد أسئلة مسجلة لهذه المادة حتى الآن.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {questions.map((q, idx) => {
              const qId = q.id ?? q._id ?? idx;
              const qText = q.question_text || q.question || q.title || '';
              const qOpts = Array.isArray(q.options) ? q.options : [];

              return (
                <div
                  key={qId}
                  style={{
                    border: '1px solid var(--border-color)',
                    borderRadius: 10,
                    padding: 14,
                    backgroundColor: '#f8fafc',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                    <h3 style={{ fontSize: 15, fontWeight: 600 }}>
                      {idx + 1}. {qText}
                    </h3>

                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => handleEditClick(q)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '5px 10px',
                          borderRadius: 7,
                          border: '1px solid var(--border-color)',
                          backgroundColor: '#ffffff',
                          color: 'var(--primary)',
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <Edit3 size={14} />
                        <span>تعديل</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(qId)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '5px 10px',
                          borderRadius: 7,
                          border: '1px solid #fecaca',
                          backgroundColor: '#fef2f2',
                          color: 'var(--danger)',
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <Trash2 size={14} />
                        <span>حذف</span>
                      </button>
                    </div>
                  </div>

                  {qOpts.length > 0 && (
                    <ul
                      style={{
                        marginTop: 8,
                        paddingRight: 18,
                        fontSize: 13,
                        color: 'var(--text-secondary)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                      }}
                    >
                      {qOpts.map((opt, oIdx) => {
                        const label =
                          typeof opt === 'string' ? opt : opt.text ?? opt.label ?? opt.value;
                        const correctText = q.correct_answer ?? q.answer ?? '';
                        const isCorrect =
                          Boolean(opt?.is_correct) ||
                          Boolean(opt?.isCorrect) ||
                          (correctText &&
                            label &&
                            String(label).trim().toLowerCase() ===
                              String(correctText).trim().toLowerCase());

                        return (
                          <li
                            key={oIdx}
                            style={{
                              color: isCorrect ? 'var(--success)' : 'var(--text-secondary)',
                              fontWeight: isCorrect ? 700 : 400,
                            }}
                          >
                            <span>{label}</span>
                            {isCorrect && <span style={{ marginRight: 6 }}>✓ (الإجابة الصحيحة)</span>}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}