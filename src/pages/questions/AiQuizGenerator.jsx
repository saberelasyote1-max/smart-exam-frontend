import { useEffect, useState } from 'react';
import { Sparkles, Upload, Save, Trash2, AlertCircle, CheckCircle2 } from 'lucide-react';
import axiosInstance from '../../api/axiosInstance';

export default function AiQuizGenerator({ initialSubjectId = 1 }) {
  const [subjectId, setSubjectId] = useState(initialSubjectId);
  const [subjects, setSubjects] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [generatedQuestions, setGeneratedQuestions] = useState([]);

  const [generating, setGenerating] = useState(false);
  const [savingBulk, setSavingBulk] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const loadSubjects = async () => {
      try {
        const res = await axiosInstance.get('/subjects');
        const list = res.data?.data || res.data?.subjects || res.data || [];
        if (Array.isArray(list) && list.length > 0) {
          setSubjects(list);
        }
      } catch {
        // لو المواد مش محملة، يقدر يختار رقم المادة مباشرة
      }
    };
    loadSubjects();
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setError('');
    setSuccess('');

    if (previewUrl) URL.revokeObjectURL(previewUrl);

    if (file) {
      setImageFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setImageFile(null);
      setPreviewUrl('');
    }
  };

  const normalizeAiQuestions = (rawList) => {
    if (!Array.isArray(rawList)) return [];

    return rawList.map((item, idx) => {
      const rawOptions = Array.isArray(item.options) ? item.options : [];
      const opts = rawOptions.map((opt) =>
        typeof opt === 'string'
          ? opt
          : opt?.option_text ?? opt?.text ?? opt?.label ?? opt?.value ?? ''
      );

      let foundCorrectIdx = rawOptions.findIndex(
        (opt) => opt && typeof opt === 'object' && Boolean(opt.is_correct)
      );

      if (foundCorrectIdx < 0) {
        const answerCandidate = item.correct_answer ?? item.answer ?? item.correct_option ?? '';
        const answerStr =
          typeof answerCandidate === 'string'
            ? answerCandidate.trim().toLowerCase()
            : String(answerCandidate?.text ?? answerCandidate?.option_text ?? '')
                .trim()
                .toLowerCase();

        if (answerStr) {
          foundCorrectIdx = opts.findIndex((o) => o.trim().toLowerCase() === answerStr);
        }
      }

      const normalizedOpts = opts.length > 0 ? opts : ['', '', '', ''];

      return {
        tempId: `${Date.now()}-${idx}`,
        question_text: item.question_text || item.question || item.title || '',
        options: normalizedOpts,
        correctIndex: foundCorrectIdx >= 0 ? foundCorrectIdx : 0,
      };
    });
  };

  const formatApiError = (err, fallback) => {
    const data = err?.response?.data;
    if (!data) return err?.message || fallback;

    const baseMsg = data.message || fallback;
    if (data.details) {
      return `${baseMsg} — ${JSON.stringify(data.details)}`;
    }
    if (data.error) {
      return `${baseMsg} — ${typeof data.error === 'string' ? data.error : JSON.stringify(data.error)}`;
    }
    return baseMsg;
  };

  const handleGenerateFromImage = async (e) => {
    e.preventDefault();
    if (!imageFile) {
      setError('اختر صورة ورقة الأسئلة أولاً');
      return;
    }

    setGenerating(true);
    setError('');
    setSuccess('');

    try {
      const formData = new FormData();
      formData.append('image', imageFile);
      formData.append('subject_id', String(subjectId));

      const res = await axiosInstance.post('/ai/generate-quiz', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const rawQuestions =
        res.data?.data?.questions ||
        res.data?.questions ||
        res.data?.data ||
        res.data ||
        [];

      const parsed = normalizeAiQuestions(rawQuestions);
      setGeneratedQuestions(parsed);

      if (parsed.length === 0) {
        setError('لم يتم استخراج أسئلة واضحة من الصورة، جرّب صورة أوضح');
      } else {
        setSuccess(`تم استخراج ${parsed.length} سؤال وحلهم بنجاح، راجعهم قبل الحفظ.`);
      }
    } catch (err) {
      setError(formatApiError(err, 'تعذر معالجة الصورة بالذكاء الاصطناعي'));
    } finally {
      setGenerating(false);
    }
  };

  const updateQuestionText = (tempId, value) => {
    setGeneratedQuestions((prev) =>
      prev.map((q) => (q.tempId === tempId ? { ...q, question_text: value } : q))
    );
  };

  const updateOptionText = (tempId, optIdx, value) => {
    setGeneratedQuestions((prev) =>
      prev.map((q) => {
        if (q.tempId !== tempId) return q;
        const nextOpts = q.options.map((o, i) => (i === optIdx ? value : o));
        return { ...q, options: nextOpts };
      })
    );
  };

  const updateCorrectIndex = (tempId, idx) => {
    setGeneratedQuestions((prev) =>
      prev.map((q) => (q.tempId === tempId ? { ...q, correctIndex: idx } : q))
    );
  };

  const removeQuestionFromReview = (tempId) => {
    setGeneratedQuestions((prev) => prev.filter((q) => q.tempId !== tempId));
  };

  const handleSaveReviewedBulk = async () => {
    if (generatedQuestions.length === 0) return;

    setSavingBulk(true);
    setError('');
    setSuccess('');

    const payloadQuestions = generatedQuestions
      .filter((q) => q.question_text.trim())
      .map((q) => {
        const nonEmptyEntries = q.options
          .map((text, idx) => ({
            text: text.trim(),
            wasCorrect: idx === q.correctIndex,
          }))
          .filter((entry) => entry.text.length > 0);

        let chosenCorrectIdx = nonEmptyEntries.findIndex((entry) => entry.wasCorrect);
        if (chosenCorrectIdx < 0 && nonEmptyEntries.length > 0) {
          chosenCorrectIdx = 0;
        }

        const formattedOptions = nonEmptyEntries.map((entry, idx) => ({
          text: entry.text,
          is_correct: idx === chosenCorrectIdx,
        }));

        return {
          question_text: q.question_text.trim(),
          options: formattedOptions,
        };
      })
      .filter((q) => q.options.length >= 2);

    if (payloadQuestions.length === 0) {
      setError('تأكد من وجود نص سؤال واختيارين على الأقل لكل سؤال قبل الحفظ');
      setSavingBulk(false);
      return;
    }

    try {
      await axiosInstance.post('/questions/bulk', {
        subject_id: Number(subjectId),
        questions: payloadQuestions,
      });

      setGeneratedQuestions([]);
      setSuccess('تم اعتماد وحفظ جميع الأسئلة المراجعة في بنك الأسئلة بنجاح!');
    } catch (err) {
      setError(formatApiError(err, 'تعذر حفظ الأسئلة المراجعة في قاعدة البيانات'));
    } finally {
      setSavingBulk(false);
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
            <Sparkles size={22} />
          </div>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 700 }}>توليد الأسئلة من الصور بالـ AI</h1>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              ارفع صورة ورقة الأسئلة ليقرأها الذكاء الاصطناعي ويحلها، ثم راجعها قبل حفظها في البنك
            </p>
          </div>
        </div>
      </div>

      {/* نموذج رفع الصورة */}
      <div className="card" style={{ marginBottom: 20 }}>
        <form onSubmit={handleGenerateFromImage}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 14,
              alignItems: 'end',
              marginBottom: 16,
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                المادة المستهدفة
              </label>
              {subjects.length > 0 ? (
                <select
                  className="input-field"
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
                  value={subjectId}
                  onChange={(e) => setSubjectId(Number(e.target.value) || 1)}
                />
              )}
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                صورة ورقة الأسئلة
              </label>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '10px 12px',
                  borderRadius: 8,
                  border: '1px dashed var(--primary)',
                  backgroundColor: '#f8fafc',
                  cursor: 'pointer',
                  fontSize: 13,
                }}
              >
                <Upload size={16} color="#2563eb" />
                <span>{imageFile ? imageFile.name : 'اختر صورة (JPG / PNG)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
              </label>
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={generating}
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
            >
              <Sparkles size={16} />
              <span>{generating ? 'جاري تحليل الصورة...' : 'استخراج وحل الأسئلة'}</span>
            </button>
          </div>

          {previewUrl && (
            <div style={{ marginTop: 12 }}>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 }}>
                معاينة الصورة المختارة:
              </p>
              <img
                src={previewUrl}
                alt="معاينة ورقة الأسئلة"
                style={{
                  maxHeight: 240,
                  borderRadius: 10,
                  border: '1px solid var(--border-color)',
                  objectFit: 'contain',
                }}
              />
            </div>
          )}
        </form>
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
            wordBreak: 'break-word',
          }}
        >
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      {/* مراجعة وتعديل الأسئلة الناتجة من الـ AI قبل الحفظ الجماعي */}
      {generatedQuestions.length > 0 && (
        <div className="card">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              marginBottom: 16,
            }}
          >
            <div>
              <h2 style={{ fontSize: 17, fontWeight: 700 }}>
                مراجعة الأسئلة المستخرجة ({generatedQuestions.length})
              </h2>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                عدّل أي نص أو حدد الإجابة الصحيحة ثم اضغط حفظ الكل لإضافتها إلى بنك الأسئلة
              </p>
            </div>

            <button
              type="button"
              className="btn-primary"
              disabled={savingBulk}
              onClick={handleSaveReviewedBulk}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Save size={16} />
              <span>{savingBulk ? 'جاري الحفظ...' : 'حفظ الكل في بنك الأسئلة'}</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {generatedQuestions.map((q, idx) => (
              <div
                key={q.tempId}
                style={{
                  border: '1px solid var(--border-color)',
                  borderRadius: 10,
                  padding: 14,
                  backgroundColor: '#f8fafc',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)' }}>
                    سؤال #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeQuestionFromReview(q.tempId)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '4px 10px',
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
                    <span>استبعاد</span>
                  </button>
                </div>

                <input
                  type="text"
                  className="input-field"
                  value={q.question_text}
                  onChange={(e) => updateQuestionText(q.tempId, e.target.value)}
                  style={{ marginBottom: 10 }}
                />

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: 10,
                  }}
                >
                  {q.options.map((opt, oIdx) => {
                    const isSelected = q.correctIndex === oIdx;
                    return (
                      <div
                        key={oIdx}
                        style={{
                          border: `1px solid ${isSelected ? 'var(--success)' : 'var(--border-color)'}`,
                          backgroundColor: isSelected ? '#ecfdf5' : '#ffffff',
                          borderRadius: 8,
                          padding: 10,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                          <span style={{ fontSize: 12, fontWeight: 600 }}>اختيار {oIdx + 1}</span>
                          <label
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: 12,
                              cursor: 'pointer',
                            }}
                          >
                            <input
                              type="radio"
                              name={`ai-correct-${q.tempId}`}
                              checked={isSelected}
                              onChange={() => updateCorrectIndex(q.tempId, oIdx)}
                            />
                            <span style={{ color: 'var(--success)', fontWeight: 600 }}>
                              الإجابة الصحيحة
                            </span>
                          </label>
                        </div>

                        <input
                          type="text"
                          className="input-field"
                          placeholder={`اختيار ${oIdx + 1}`}
                          value={opt}
                          onChange={(e) => updateOptionText(q.tempId, oIdx, e.target.value)}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}