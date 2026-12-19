import React, { useEffect, useState } from 'react';
import {
  Mail,
  Plus,
  Trash2,
  Save,
  Send,
  Search,
  Loader2,
  CheckCircle2,
  AlertCircle,
  X,
  Paperclip,
  Filter,
} from 'lucide-react';
import { callsApi } from './APIcalls';

const DEFAULT_SETTINGS = {
  is_enabled: true,
  default_recipients: [],
  followup_alert_recipients: [],
  attach_recording: true,
  include_transcript: true,
  include_decision_analysis: true,
  send_on_statuses: ['completed'],
  send_on_directions: ['in', 'out'],
  min_duration_sec: 0,
  send_to_default_when_rule_matches: false,
  routing_rules: [],
};

const DEFAULT_CONDITIONS = {
  categories: [],
  sentiments: [],
  min_buying_intent: null,
  max_health_score: null,
  only_angry: false,
  only_escalation: false,
  only_needs_followup: false,
  directions: [],
  statuses: [],
  keywords: [],
};

const parseDelimited = (raw) =>
  String(raw || '')
    .split(/[,;\n\r]+/)
    .map((s) => s.trim())
    .filter(Boolean);

const mergeUnique = (list, items) => {
  const seen = new Set((list || []).map((x) => x.toLowerCase()));
  const next = [...(list || [])];
  items.forEach((item) => {
    const k = item.toLowerCase();
    if (!seen.has(k)) {
      seen.add(k);
      next.push(item);
    }
  });
  return next;
};

const EmailChipInput = ({ label, helper, values, onChange, inputValue, setInputValue, placeholder }) => {
  const handleAdd = () => {
    const parsed = parseDelimited(inputValue);
    if (!parsed.length) return;
    onChange(mergeUnique(values, parsed));
    setInputValue('');
  };

  return (
    <div style={styles.fieldGroup}>
      <label style={styles.label}>{label}</label>
      {helper && <div style={styles.helper}>{helper}</div>}
      <div style={styles.chipRow}>
        {(values || []).map((email) => (
          <span key={email} style={styles.chip}>
            <span>{email}</span>
            <button
              type="button"
              onClick={() => onChange((values || []).filter((e) => e !== email))}
              style={styles.chipRemove}
              title="הסר"
            >
              <X size={12} />
            </button>
          </span>
        ))}
        {(!values || values.length === 0) && (
          <span style={styles.emptyChipHint}>לא הוגדרו כתובות עדיין</span>
        )}
      </div>
      <div style={styles.addRow}>
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={placeholder || 'example@company.com (ניתן להזין כמה מופרדים בפסיק)'}
          style={styles.input}
          dir="ltr"
        />
        <button type="button" onClick={handleAdd} style={styles.secondaryBtn}>
          <Plus size={15} />
          הוסף
        </button>
      </div>
    </div>
  );
};

const EmailSettingsManager = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [testingDryRun, setTestingDryRun] = useState(false);

  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [metadata, setMetadata] = useState({
    categories: [],
    sentiments: [],
    statuses: [],
    directions: [],
    buying_intent_levels: [],
    rule_presets: [],
  });

  const [defaultDraft, setDefaultDraft] = useState('');
  const [followupDraft, setFollowupDraft] = useState('');
  const [ruleDrafts, setRuleDrafts] = useState({});

  const [testEmail, setTestEmail] = useState('');
  const [dryRunCallId, setDryRunCallId] = useState('');
  const [dryRunResult, setDryRunResult] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const data = await callsApi.getEmailNotificationSettings();
        if (!active) return;
        setSettings({ ...DEFAULT_SETTINGS, ...(data?.settings || {}) });
        if (data?.metadata) setMetadata(data.metadata);
      } catch (err) {
        if (!active) return;
        setFeedback({ type: 'error', text: 'שגיאה בטעינת הגדרות המיילים מהשרת.' });
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const toggleInList = (list, item) => {
    const arr = Array.isArray(list) ? list : [];
    return arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];
  };

  const addRule = (preset = null) => {
    const id = `rule_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const newRule = {
      id,
      name: preset?.name || `כלל ניתוב ${(settings.routing_rules || []).length + 1}`,
      enabled: true,
      recipients: [],
      attach_recording: preset?.attach_recording !== undefined ? preset.attach_recording : null,
      match_mode: preset?.match_mode || 'all',
      conditions: { ...DEFAULT_CONDITIONS, ...(preset?.conditions || {}) },
    };
    setSettings((prev) => ({
      ...prev,
      routing_rules: [...(prev.routing_rules || []), newRule],
    }));
    setFeedback(null);
  };

  const updateRule = (ruleId, patch) => {
    setSettings((prev) => ({
      ...prev,
      routing_rules: (prev.routing_rules || []).map((r) =>
        r.id === ruleId ? { ...r, ...patch } : r
      ),
    }));
  };

  const updateRuleConditions = (ruleId, condPatch) => {
    setSettings((prev) => ({
      ...prev,
      routing_rules: (prev.routing_rules || []).map((r) =>
        r.id === ruleId
          ? { ...r, conditions: { ...DEFAULT_CONDITIONS, ...(r.conditions || {}), ...condPatch } }
          : r
      ),
    }));
  };

  const deleteRule = (ruleId) => {
    setSettings((prev) => ({
      ...prev,
      routing_rules: (prev.routing_rules || []).filter((r) => r.id !== ruleId),
    }));
  };

  const buildPayloadWithDrafts = () => {
    const defaultRecipients = mergeUnique(settings.default_recipients, parseDelimited(defaultDraft));
    const followupRecipients = mergeUnique(
      settings.followup_alert_recipients,
      parseDelimited(followupDraft)
    );
    const rules = (settings.routing_rules || []).map((rule) => {
      const pending = parseDelimited(ruleDrafts[rule.id] || '');
      return pending.length
        ? { ...rule, recipients: mergeUnique(rule.recipients, pending) }
        : rule;
    });
    return {
      ...settings,
      default_recipients: defaultRecipients,
      followup_alert_recipients: followupRecipients,
      min_duration_sec: Math.max(0, Number(settings.min_duration_sec) || 0),
      routing_rules: rules,
    };
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const payload = buildPayloadWithDrafts();
      const res = await callsApi.updateEmailNotificationSettings(payload);
      setSettings({ ...DEFAULT_SETTINGS, ...(res?.settings || payload) });
      setDefaultDraft('');
      setFollowupDraft('');
      setRuleDrafts({});
      setFeedback({ type: 'success', text: 'הגדרות המיילים וכללי הניתוב נשמרו במסד הנתונים!' });
    } catch (err) {
      const msg = err?.response?.data?.error || 'שגיאה בשמירת הגדרות המיילים.';
      setFeedback({ type: 'error', text: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    setTestingEmail(true);
    setFeedback(null);
    try {
      const res = await callsApi.testEmailNotificationSettings({
        mode: 'send_test',
        recipient_email: testEmail.trim() || undefined,
      });
      const sentTo = Array.isArray(res?.sent_to) ? res.sent_to.join(', ') : '';
      setFeedback({ type: 'success', text: `מייל בדיקה נשלח בהצלחה אל: ${sentTo}` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.error || 'שליחת מייל הבדיקה נכשלה.',
      });
    } finally {
      setTestingEmail(false);
    }
  };

  const handleDryRun = async () => {
    const cid = Number(dryRunCallId);
    if (!cid) {
      setFeedback({ type: 'error', text: 'יש להזין מזהה שיחה (Call ID) מספרי תקין.' });
      return;
    }
    setTestingDryRun(true);
    setDryRunResult(null);
    setFeedback(null);
    try {
      const res = await callsApi.testEmailNotificationSettings({
        mode: 'dry_run',
        call_id: cid,
        settings: buildPayloadWithDrafts(),
      });
      setDryRunResult(res);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.error || 'בדיקת הניתוב נכשלה.',
      });
    } finally {
      setTestingDryRun(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.loadingWrap} dir="rtl">
        <Loader2 size={24} className="spin" />
        <span>טוען הגדרות מיילים וניתוב...</span>
      </div>
    );
  }

  return (
    <div style={styles.container} dir="rtl">
      <div style={styles.topHeader}>
        <div>
          <h2 style={styles.title}>
            <Mail size={24} color="#2563eb" />
            ניהול מיילים וניתוב לפי סיווג (DB)
          </h2>
          <p style={styles.subtitle}>
            שליטה מלאה מהממשק: למי לשלוח מייל, באילו סיווגים/תנאים, והאם לצרף הקלטת MP3 — בלי לגעת ב-ENV.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          style={{ ...styles.primaryBtn, opacity: saving ? 0.7 : 1 }}
        >
          {saving ? <Loader2 size={16} /> : <Save size={16} />}
          {saving ? 'שומר...' : 'שמור הגדרות מיילים'}
        </button>
      </div>

      {feedback && (
        <div
          style={{
            ...styles.banner,
            backgroundColor: feedback.type === 'success' ? '#ecfdf5' : '#fef2f2',
            borderColor: feedback.type === 'success' ? '#10b981' : '#ef4444',
            color: feedback.type === 'success' ? '#065f46' : '#991b1b',
          }}
        >
          {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* General Settings */}
      <div style={styles.card}>
        <h3 style={styles.cardTitle}>הגדרות כלליות ונמעני ברירת מחדל</h3>

        <div style={styles.toggleGrid}>
          <label style={styles.toggleCard}>
            <input
              type="checkbox"
              checked={Boolean(settings.is_enabled)}
              onChange={(e) => setSettings((p) => ({ ...p, is_enabled: e.target.checked }))}
            />
            <div>
              <div style={styles.toggleTitle}>הפעל שליחת מיילי סיכום שיחה</div>
              <div style={styles.toggleDesc}>מתג ראשי לכל התראות הסיכום בסיום שיחה.</div>
            </div>
          </label>

          <label style={styles.toggleCard}>
            <input
              type="checkbox"
              checked={Boolean(settings.attach_recording)}
              onChange={(e) => setSettings((p) => ({ ...p, attach_recording: e.target.checked }))}
            />
            <div>
              <div style={styles.toggleTitle}>
                <Paperclip size={14} style={{ marginLeft: 4, verticalAlign: 'middle' }} />
                צרף הקלטת MP3 למייל (ברירת מחדל)
              </div>
              <div style={styles.toggleDesc}>ניתן לדרוס הגדרה זו בנפרד בכל כלל ניתוב.</div>
            </div>
          </label>

          <label style={styles.toggleCard}>
            <input
              type="checkbox"
              checked={Boolean(settings.include_transcript)}
              onChange={(e) => setSettings((p) => ({ ...p, include_transcript: e.target.checked }))}
            />
            <div>
              <div style={styles.toggleTitle}>כלול תמלול שיחה מלא</div>
              <div style={styles.toggleDesc}>מציג את כל מהלך השיחה בתוך גוף המייל.</div>
            </div>
          </label>

          <label style={styles.toggleCard}>
            <input
              type="checkbox"
              checked={Boolean(settings.include_decision_analysis)}
              onChange={(e) =>
                setSettings((p) => ({ ...p, include_decision_analysis: e.target.checked }))
              }
            />
            <div>
              <div style={styles.toggleTitle}>כלול סיווג וניתוח AI</div>
              <div style={styles.toggleDesc}>ציון בריאות, סנטימנט, קטגוריה, כוונת רכישה ודגלים.</div>
            </div>
          </label>

          <label style={styles.toggleCard}>
            <input
              type="checkbox"
              checked={Boolean(settings.send_to_default_when_rule_matches)}
              onChange={(e) =>
                setSettings((p) => ({
                  ...p,
                  send_to_default_when_rule_matches: e.target.checked,
                }))
              }
            />
            <div>
              <div style={styles.toggleTitle}>שלח גם לברירת מחדל כשכלל תופס</div>
              <div style={styles.toggleDesc}>
                אם כבוי, כשכלל סיווג מתאים המייל נשלח רק לנמענים של הכלל.
              </div>
            </div>
          </label>
        </div>

        <div style={styles.grid2}>
          <EmailChipInput
            label="נמעני ברירת מחדל (לסיכומי שיחה)"
            helper="יקבלו מייל כשאף כלל ניתוב לא תפס (או תמיד אם המתג למעלה דלוק)."
            values={settings.default_recipients}
            onChange={(vals) => setSettings((p) => ({ ...p, default_recipients: vals }))}
            inputValue={defaultDraft}
            setInputValue={setDefaultDraft}
          />
          <EmailChipInput
            label="נמענים להתראות כישלון פולואפ"
            helper="נשלח לאחר 5 ניסיונות כושלים. אם ריק — יישלח לנמעני ברירת המחדל."
            values={settings.followup_alert_recipients}
            onChange={(vals) => setSettings((p) => ({ ...p, followup_alert_recipients: vals }))}
            inputValue={followupDraft}
            setInputValue={setFollowupDraft}
          />
        </div>

        <div style={styles.grid3}>
          <div style={styles.fieldGroup}>
            <label style={styles.label}>משך שיחה מינימלי לשליחה (שניות)</label>
            <input
              type="number"
              min="0"
              value={settings.min_duration_sec}
              onChange={(e) => setSettings((p) => ({ ...p, min_duration_sec: e.target.value }))}
              style={styles.input}
            />
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>כיווני שיחה לשליחה</label>
            <div style={styles.pillWrap}>
              {(metadata.directions || []).map((d) => {
                const active = (settings.send_on_directions || []).includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() =>
                      setSettings((p) => ({
                        ...p,
                        send_on_directions: toggleInList(p.send_on_directions, d.id),
                      }))
                    }
                    style={styles.pill(active)}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>סטטוסים לשליחה</label>
            <div style={styles.pillWrap}>
              {(metadata.statuses || []).map((s) => {
                const active = (settings.send_on_statuses || []).includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() =>
                      setSettings((p) => ({
                        ...p,
                        send_on_statuses: toggleInList(p.send_on_statuses, s.id),
                      }))
                    }
                    style={styles.pill(active)}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Classification Routing Rules */}
      <div style={styles.card}>
        <div style={styles.cardHeaderRow}>
          <div>
            <h3 style={{ ...styles.cardTitle, marginBottom: 4 }}>
              <Filter size={18} style={{ marginLeft: 6, verticalAlign: 'middle' }} />
              כללי ניתוב מיילים לפי סיווג ותוכן
            </h3>
            <p style={styles.helper}>
              לדוגמה: שלח לידים חמים למכירות עם הקלטה, ופניות תמיכה למוקד השירות ללא הקלטה.
            </p>
          </div>
          <button type="button" onClick={() => addRule(null)} style={styles.secondaryBtn}>
            <Plus size={15} />
            הוסף כלל חדש
          </button>
        </div>

        {Array.isArray(metadata.rule_presets) && metadata.rule_presets.length > 0 && (
          <div style={styles.presetRow}>
            <span style={styles.helper}>תבניות מהירות:</span>
            {metadata.rule_presets.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => addRule(preset)}
                style={styles.presetBtn}
              >
                + {preset.name}
              </button>
            ))}
          </div>
        )}

        {(settings.routing_rules || []).length === 0 ? (
          <div style={styles.emptyState}>
            אין כרגע כללי ניתוב מותאמים. כל המיילים יישלחו לנמעני ברירת המחדל.
          </div>
        ) : (
          <div style={styles.rulesList}>
            {(settings.routing_rules || []).map((rule) => {
              const cond = { ...DEFAULT_CONDITIONS, ...(rule.conditions || {}) };
              return (
                <div key={rule.id} style={styles.ruleCard(rule.enabled)}>
                  <div style={styles.ruleHeader}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
                      <input
                        type="checkbox"
                        checked={Boolean(rule.enabled)}
                        onChange={(e) => updateRule(rule.id, { enabled: e.target.checked })}
                      />
                      <input
                        type="text"
                        value={rule.name}
                        onChange={(e) => updateRule(rule.id, { name: e.target.value })}
                        style={{ ...styles.input, fontWeight: 700, maxWidth: 280 }}
                        placeholder="שם הכלל"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteRule(rule.id)}
                      style={styles.dangerBtn}
                      title="מחק כלל"
                    >
                      <Trash2 size={15} />
                      מחק
                    </button>
                  </div>

                  <div style={styles.grid2}>
                    <EmailChipInput
                      label="נמענים לכלל זה"
                      values={rule.recipients}
                      onChange={(vals) => updateRule(rule.id, { recipients: vals })}
                      inputValue={ruleDrafts[rule.id] || ''}
                      setInputValue={(v) =>
                        setRuleDrafts((prev) => ({ ...prev, [rule.id]: v }))
                      }
                    />

                    <div style={styles.grid2}>
                      <div style={styles.fieldGroup}>
                        <label style={styles.label}>צירוף הקלטה לכלל</label>
                        <select
                          value={
                            rule.attach_recording === null || rule.attach_recording === undefined
                              ? 'default'
                              : rule.attach_recording
                              ? 'yes'
                              : 'no'
                          }
                          onChange={(e) => {
                            const val =
                              e.target.value === 'default'
                                ? null
                                : e.target.value === 'yes';
                            updateRule(rule.id, { attach_recording: val });
                          }}
                          style={styles.input}
                        >
                          <option value="default">כמו ברירת המחדל</option>
                          <option value="yes">כן — צרף הקלטה</option>
                          <option value="no">לא — ללא הקלטה</option>
                        </select>
                      </div>

                      <div style={styles.fieldGroup}>
                        <label style={styles.label}>לוגיקת התאמה</label>
                        <select
                          value={rule.match_mode || 'all'}
                          onChange={(e) => updateRule(rule.id, { match_mode: e.target.value })}
                          style={styles.input}
                        >
                          <option value="all">כל התנאים (AND)</option>
                          <option value="any">לפחות תנאי אחד (OR)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div style={styles.grid2}>
                    <div style={styles.fieldGroup}>
                      <label style={styles.label}>קטגוריות שיחה (סיווג AI)</label>
                      <div style={styles.pillWrap}>
                        {(metadata.categories || []).map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() =>
                              updateRuleConditions(rule.id, {
                                categories: toggleInList(cond.categories, c.id),
                              })
                            }
                            style={styles.pill(cond.categories.includes(c.id))}
                          >
                            {c.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div style={styles.fieldGroup}>
                      <label style={styles.label}>סנטימנט</label>
                      <div style={styles.pillWrap}>
                        {(metadata.sentiments || []).map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() =>
                              updateRuleConditions(rule.id, {
                                sentiments: toggleInList(cond.sentiments, s.id),
                              })
                            }
                            style={styles.pill(cond.sentiments.includes(s.id))}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div style={styles.grid3}>
                    <div style={styles.fieldGroup}>
                      <label style={styles.label}>רמת עניין מינימלית (0–3)</label>
                      <select
                        value={
                          cond.min_buying_intent === null || cond.min_buying_intent === undefined
                            ? ''
                            : String(cond.min_buying_intent)
                        }
                        onChange={(e) =>
                          updateRuleConditions(rule.id, {
                            min_buying_intent:
                              e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        style={styles.input}
                      >
                        <option value="">ללא הגבלה</option>
                        {(metadata.buying_intent_levels || []).map((lvl) => (
                          <option key={lvl.value} value={String(lvl.value)}>
                            {lvl.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div style={styles.fieldGroup}>
                      <label style={styles.label}>ציון בריאות מקסימלי (0–100)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder="אופציונלי (למשל 50)"
                        value={
                          cond.max_health_score === null || cond.max_health_score === undefined
                            ? ''
                            : cond.max_health_score
                        }
                        onChange={(e) =>
                          updateRuleConditions(rule.id, {
                            max_health_score:
                              e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        style={styles.input}
                      />
                    </div>

                    <div style={styles.fieldGroup}>
                      <label style={styles.label}>מילות מפתח (מופרדות בפסיק)</label>
                      <input
                        type="text"
                        placeholder="תביעה, הצעת מחיר, מנהל"
                        value={(cond.keywords || []).join(', ')}
                        onChange={(e) =>
                          updateRuleConditions(rule.id, {
                            keywords: parseDelimited(e.target.value),
                          })
                        }
                        style={styles.input}
                      />
                    </div>
                  </div>

                  <div style={styles.flagRow}>
                    <label style={styles.flagLabel}>
                      <input
                        type="checkbox"
                        checked={Boolean(cond.only_angry)}
                        onChange={(e) =>
                          updateRuleConditions(rule.id, { only_angry: e.target.checked })
                        }
                      />
                      רק לקוח כועס
                    </label>
                    <label style={styles.flagLabel}>
                      <input
                        type="checkbox"
                        checked={Boolean(cond.only_escalation)}
                        onChange={(e) =>
                          updateRuleConditions(rule.id, { only_escalation: e.target.checked })
                        }
                      />
                      רק בקשה למנהל
                    </label>
                    <label style={styles.flagLabel}>
                      <input
                        type="checkbox"
                        checked={Boolean(cond.only_needs_followup)}
                        onChange={(e) =>
                          updateRuleConditions(rule.id, { only_needs_followup: e.target.checked })
                        }
                      />
                      רק שיחה שדורשת חזרה
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Testing Panel */}
      <div style={styles.card}>
        <h3 style={styles.cardTitle}>בדיקת שליחה וניתוב</h3>
        <div style={styles.grid2}>
          <div style={styles.fieldGroup}>
            <label style={styles.label}>שליחת מייל בדיקה חי</label>
            <div style={styles.addRow}>
              <input
                type="email"
                placeholder="השאר ריק כדי לשלוח לברירת המחדל"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                style={styles.input}
                dir="ltr"
              />
              <button
                type="button"
                onClick={handleSendTest}
                disabled={testingEmail}
                style={styles.secondaryBtn}
              >
                {testingEmail ? <Loader2 size={15} /> : <Send size={15} />}
                שלח בדיקה
              </button>
            </div>
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>בדיקת ניתוב (Dry Run) לפי Call ID</label>
            <div style={styles.addRow}>
              <input
                type="number"
                placeholder="למשל 123"
                value={dryRunCallId}
                onChange={(e) => setDryRunCallId(e.target.value)}
                style={styles.input}
              />
              <button
                type="button"
                onClick={handleDryRun}
                disabled={testingDryRun}
                style={styles.secondaryBtn}
              >
                {testingDryRun ? <Loader2 size={15} /> : <Search size={15} />}
                בדוק ניתוב
              </button>
            </div>
          </div>
        </div>

        {dryRunResult && (
          <div style={styles.dryRunBox}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>
              תוצאת בדיקה עבור שיחה #{dryRunResult.call_id}:
            </div>
            {(dryRunResult.dispatches || []).length === 0 ? (
              <div>לא יישלח אף מייל לפי ההגדרות והכללים הנוכחיים.</div>
            ) : (
              <ul style={{ margin: 0, paddingRight: 18 }}>
                {dryRunResult.dispatches.map((d, idx) => (
                  <li key={idx} style={{ marginBottom: 4 }}>
                    <strong>נמענים:</strong> {(d.recipients || []).join(', ')} |{' '}
                    <strong>הקלטה מצורפת:</strong> {d.attach_recording ? 'כן' : 'לא'} |{' '}
                    <strong>כללים שתפסו:</strong>{' '}
                    {d.matched_rules && d.matched_rules.length
                      ? d.matched_rules.join(', ')
                      : 'ברירת מחדל'}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: 18,
    padding: '8px 0 24px',
  },
  loadingWrap: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 48,
    color: '#475569',
  },
  topHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  title: {
    margin: 0,
    fontSize: '1.35rem',
    fontWeight: 700,
    color: '#0f172a',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  subtitle: {
    margin: '4px 0 0',
    fontSize: '0.9rem',
    color: '#64748b',
  },
  banner: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '10px 14px',
    borderRadius: 10,
    border: '1px solid',
    fontSize: '0.9rem',
    fontWeight: 600,
  },
  card: {
    border: '1px solid #e2e8f0',
    borderRadius: 14,
    padding: 18,
    backgroundColor: '#ffffff',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
  },
  cardHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: 10,
  },
  cardTitle: {
    margin: 0,
    fontSize: '1.05rem',
    fontWeight: 700,
    color: '#1e293b',
  },
  toggleGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
    gap: 10,
  },
  toggleCard: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 10,
    border: '1px solid #e2e8f0',
    borderRadius: 10,
    padding: 10,
    backgroundColor: '#f8fafc',
    cursor: 'pointer',
  },
  toggleTitle: {
    fontWeight: 700,
    fontSize: '0.88rem',
    color: '#0f172a',
  },
  toggleDesc: {
    fontSize: '0.78rem',
    color: '#64748b',
    marginTop: 2,
  },
  grid2: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
    gap: 14,
  },
  grid3: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: 14,
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  label: {
    fontSize: '0.85rem',
    fontWeight: 700,
    color: '#334155',
  },
  helper: {
    fontSize: '0.78rem',
    color: '#64748b',
  },
  input: {
    width: '100%',
    padding: '8px 10px',
    borderRadius: 8,
    border: '1px solid #cbd5e1',
    fontSize: '0.88rem',
    outline: 'none',
    backgroundColor: '#fff',
    boxSizing: 'border-box',
  },
  addRow: {
    display: 'flex',
    gap: 8,
    alignItems: 'center',
  },
  chipRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
    minHeight: 28,
    alignItems: 'center',
  },
  chip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: '4px 10px',
    borderRadius: 999,
    backgroundColor: '#eff6ff',
    color: '#1d4ed8',
    border: '1px solid #bfdbfe',
    fontSize: '0.8rem',
    fontWeight: 600,
  },
  chipRemove: {
    border: 'none',
    background: 'transparent',
    color: '#1d4ed8',
    cursor: 'pointer',
    padding: 0,
    display: 'inline-flex',
    alignItems: 'center',
  },
  emptyChipHint: {
    fontSize: '0.78rem',
    color: '#94a3b8',
  },
  pillWrap: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
  },
  pill: (active) => ({
    padding: '5px 10px',
    borderRadius: 999,
    border: active ? '1px solid #2563eb' : '1px solid #cbd5e1',
    backgroundColor: active ? '#dbeafe' : '#f8fafc',
    color: active ? '#1e40af' : '#475569',
    fontSize: '0.8rem',
    fontWeight: active ? 700 : 500,
    cursor: 'pointer',
  }),
  presetRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  presetBtn: {
    padding: '5px 10px',
    borderRadius: 8,
    border: '1px dashed #60a5fa',
    backgroundColor: '#eff6ff',
    color: '#1d4ed8',
    fontSize: '0.8rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  rulesList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
  },
  ruleCard: (enabled) => ({
    border: `1px solid ${enabled ? '#cbd5e1' : '#e2e8f0'}`,
    borderRadius: 12,
    padding: 14,
    backgroundColor: enabled ? '#f8fafc' : '#f1f5f9',
    opacity: enabled ? 1 : 0.72,
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  }),
  ruleHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  flagRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 16,
  },
  flagLabel: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    fontSize: '0.84rem',
    fontWeight: 600,
    color: '#334155',
    cursor: 'pointer',
  },
  emptyState: {
    padding: 20,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    border: '1px dashed #cbd5e1',
    textAlign: 'center',
    color: '#64748b',
    fontSize: '0.88rem',
  },
  primaryBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    padding: '10px 18px',
    borderRadius: 10,
    border: 'none',
    backgroundColor: '#2563eb',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '0.9rem',
    cursor: 'pointer',
  },
  secondaryBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: '8px 14px',
    borderRadius: 8,
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#0f172a',
    fontWeight: 600,
    fontSize: '0.84rem',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  dangerBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: '6px 12px',
    borderRadius: 8,
    border: '1px solid #fecaca',
    backgroundColor: '#fef2f2',
    color: '#b91c1c',
    fontWeight: 600,
    fontSize: '0.82rem',
    cursor: 'pointer',
  },
  dryRunBox: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#f0f9ff',
    border: '1px solid #bae6fd',
    color: '#0c4a6e',
    fontSize: '0.86rem',
  },
};

export default EmailSettingsManager;
