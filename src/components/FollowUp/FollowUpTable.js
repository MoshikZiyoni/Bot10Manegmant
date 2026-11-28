import React, { useState, useEffect } from 'react';
import { followUpApi } from '../APIcalls';
import { Phone, User, RefreshCw, XCircle, CheckCircle, Trash2, CalendarClock, Clock, Plus, AlertCircle } from 'lucide-react';

const FollowUpTable = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Modal states
  const [selectedLead, setSelectedLead] = useState(null);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form states for Scheduling modal
  const [scheduleMode, setScheduleMode] = useState('specific'); // 'specific' | 'interval'
  const [targetDate, setTargetDate] = useState('');
  const [targetTime, setTargetTime] = useState('10:00');
  const [quickIntervalHours, setQuickIntervalHours] = useState(2);
  const [customIntervalMinutes, setCustomIntervalMinutes] = useState('');

  // Form state for Adding lead modal
  const [newLead, setNewLead] = useState({
    phone_number: '',
    customer_name: '',
    interval_hours: 3,
    specific_time: ''
  });

  const fetchLeads = async () => {
    setRefreshing(true);
    try {
      const data = await followUpApi.getFollowUps();
      const leadsList = data.results || data;
      setLeads(leadsList);
    } catch (error) {
      console.error('Failed to fetch leads:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLeads();
    const interval = setInterval(fetchLeads, 180000);
    return () => clearInterval(interval);
  }, []);

  const handleToggleActive = async (phoneNumber, currentStatus) => {
    const action = currentStatus ? 'pause' : 'activate';
    if (!window.confirm(`Are you sure you want to ${action} follow-ups for this customer?`)) return;

    try {
      if (currentStatus) {
        await followUpApi.stopFollowUp(phoneNumber);
      } else {
        await followUpApi.updateLead(phoneNumber, { is_active: true, status: 'pending' });
      }
      await fetchLeads();
    } catch (error) {
      console.error(`Failed to ${action} follow-up:`, error);
      alert(`Failed to ${action} follow-up.`);
    }
  };

  const handleDelete = async (phoneNumber) => {
    if (!window.confirm(`Permanently delete lead ${phoneNumber} from queue?`)) return;

    try {
      await followUpApi.deleteFollowUp(phoneNumber);
      await fetchLeads();
    } catch (error) {
      console.error('Failed to delete lead:', error);
      alert('Failed to delete lead.');
    }
  };

  // Open Schedule Modal for a lead
  const openScheduleModal = (lead) => {
    setSelectedLead(lead);

    if (lead.next_attempt_time) {
      const d = new Date(lead.next_attempt_time);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const hh = String(d.getHours()).padStart(2, '0');
      const min = String(d.getMinutes()).padStart(2, '0');

      setTargetDate(`${yyyy}-${mm}-${dd}`);
      setTargetTime(`${hh}:${min}`);
    } else {
      const d = new Date();
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      setTargetDate(`${yyyy}-${mm}-${dd}`);
      setTargetTime('10:00');
    }

    setCustomIntervalMinutes(lead.custom_interval_minutes || '');
    setScheduleMode('specific');
    setIsScheduleModalOpen(true);
  };

  // Save Schedule updates for lead
  const handleSaveSchedule = async () => {
    if (!selectedLead) return;
    setSaving(true);

    try {
      let nextAttemptIso = null;

      if (scheduleMode === 'specific') {
        if (!targetDate || !targetTime) {
          alert('Please select a specific date and time.');
          setSaving(false);
          return;
        }
        const dtString = `${targetDate}T${targetTime}:00`;
        const localDt = new Date(dtString);
        nextAttemptIso = localDt.toISOString();
      } else {
        const now = new Date();
        now.setHours(now.getHours() + parseFloat(quickIntervalHours));
        nextAttemptIso = now.toISOString();
      }

      const payload = {
        next_attempt_time: nextAttemptIso,
        status: 'pending',
        is_active: true
      };

      if (customIntervalMinutes !== '' && !isNaN(customIntervalMinutes)) {
        payload.custom_interval_minutes = parseInt(customIntervalMinutes, 10);
      } else if (customIntervalMinutes === '') {
        payload.custom_interval_minutes = null;
      }

      await followUpApi.updateLead(selectedLead.phone_number, payload);
      setIsScheduleModalOpen(false);
      await fetchLeads();
    } catch (error) {
      console.error('Failed to update schedule:', error);
      alert('Failed to update call schedule.');
    } finally {
      setSaving(false);
    }
  };

  // Handle Manual Add Lead
  const handleAddLead = async (e) => {
    e.preventDefault();
    if (!newLead.phone_number) {
      alert('Please enter a phone number.');
      return;
    }

    setSaving(true);
    try {
      let initialNextTime = new Date();
      if (newLead.specific_time) {
        initialNextTime = new Date(newLead.specific_time);
      } else {
        initialNextTime.setHours(initialNextTime.getHours() + parseFloat(newLead.interval_hours || 3));
      }

      const payload = {
        phone_number: newLead.phone_number,
        customer_name: newLead.customer_name || 'New Customer',
        next_attempt_time: initialNextTime.toISOString(),
        is_active: true,
        status: 'pending'
      };

      await followUpApi.addFollowUp(payload);
      setIsAddModalOpen(false);
      setNewLead({ phone_number: '', customer_name: '', interval_hours: 3, specific_time: '' });
      await fetchLeads();
    } catch (error) {
      console.error('Failed to add lead:', error);
      alert('Failed to add lead to queue.');
    } finally {
      setSaving(false);
    }
  };

  // Helpers for 24-hour time picker
  const [targetHour, targetMinute] = (targetTime || '10:00').split(':');

  const handleHourChange = (newHour) => {
    setTargetTime(`${newHour}:${targetMinute || '00'}`);
  };

  const handleMinuteChange = (newMinute) => {
    setTargetTime(`${targetHour || '10'}:${newMinute}`);
  };

  const businessHoursList = [
    '08:00', '09:00', '10:00', '11:00', '12:00', '13:00',
    '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'
  ];

  const getStatusBadge = (status) => {
    const className = `status-badge status-${status}`;
    const statusLabels = {
      pending: 'Pending Call',
      in_progress: 'In Progress',
      completed: 'Completed',
      failed: 'Failed (No Answer)',
      cancelled: 'Cancelled'
    };
    return <span className={className}>{statusLabels[status] || status.replace('_', ' ')}</span>;
  };

  const getRelativeTime = (timeStr) => {
    if (!timeStr) return 'N/A';
    const next = new Date(timeStr);
    const now = new Date();
    const diffMs = next - now;

    if (diffMs < 0) {
      const pastMins = Math.abs(Math.round(diffMs / 60000));
      if (pastMins < 60) return `Due now (Overdue by ${pastMins}m)`;
      const pastHours = Math.abs(Math.round(diffMs / 3600000));
      if (pastHours < 24) return `Due now (Overdue by ${pastHours}h)`;
      const pastDays = Math.abs(Math.round(diffMs / 86400000));
      return `Overdue by ${pastDays} day${pastDays > 1 ? 's' : ''}`;
    }

    const diffMins = Math.round(diffMs / 60000);

    // Calculate calendar day difference
    const startOfNow = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfNext = new Date(next.getFullYear(), next.getMonth(), next.getDate());
    const calendarDays = Math.round((startOfNext - startOfNow) / 86400000);

    if (diffMins < 60) return `In ${diffMins} min${diffMins !== 1 ? 's' : ''}`;
    if (calendarDays === 0) return `Today at ${next.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}`;
    if (calendarDays === 1) return `Tomorrow at ${next.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}`;
    if (calendarDays > 1) return `In ${calendarDays} days`;

    return next.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const formatTime = (timeStr) => {
    if (!timeStr) return 'N/A';
    const date = new Date(timeStr);
    return date.toLocaleString('he-IL', {
      timeZone: 'Asia/Jerusalem',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) return <div className="text-center p-8 text-gray-500 font-medium">Loading queue data...</div>;

  return (
    <div className="dashboard-card">
      <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#07455c]">Follow-Up Queue & Schedule Control</h2>
          <p className="text-sm text-gray-500">Live lead monitoring, custom retry intervals, and precise calendar scheduling</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="save-btn flex items-center gap-2 text-sm"
          >
            <Plus size={16} /> Add Lead Manually
          </button>

          <button
            onClick={fetchLeads}
            disabled={refreshing}
            className="refresh-btn"
          >
            <RefreshCw size={18} className={refreshing ? 'loading-spinner' : ''} />
            Refresh
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="followup-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Phone</th>
              <th>Status</th>
              <th>Attempts</th>
              <th>Custom Interval</th>
              <th>Next Attempt</th>
              <th>Actions & Scheduling</th>
            </tr>
          </thead>
          <tbody>
            {leads.length === 0 ? (
              <tr>
                <td colSpan="7" className="text-center py-8 text-gray-400">
                  No active follow-ups in the queue.
                </td>
              </tr>
            ) : (
              leads.map(lead => (
                <tr key={lead.phone_number || lead.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#07455c]/10 flex items-center justify-center text-[#07455c]">
                        <User size={18} />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-bold text-[#07455c]">{lead.customer_name || 'Unnamed Customer'}</span>
                        {/* <span className="text-[10px] text-gray-400">Lead Record</span> */}
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="flex items-center gap-2 text-gray-700 font-mono text-sm">
                      <Phone size={14} className="text-gray-400" />
                      {lead.phone_number}
                    </div>
                  </td>
                  <td>{getStatusBadge(lead.status)}</td>
                  <td>
                    <span className="attempt-pill">
                      {lead.attempt_count} / 5
                    </span>
                  </td>
                  <td>
                    {lead.custom_interval_minutes ? (
                      <span className="px-2 py-1 bg-amber-100 text-amber-800 text-xs font-semibold rounded-lg border border-amber-200">
                        Every {Math.round(lead.custom_interval_minutes / 60 * 10) / 10} hrs ({lead.custom_interval_minutes} m)
                      </span>
                    ) : (
                      <span className="text-xs text-gray-400">System Default</span>
                    )}
                  </td>
                  <td>
                    {lead.is_active ? (
                      <div className="next-attempt-box">
                        <span className="relative-time">
                          {getRelativeTime(lead.next_attempt_time)}
                        </span>
                        <span className="absolute-time">
                          {formatTime(lead.next_attempt_time)}
                        </span>
                      </div>
                    ) : (
                      <span className="text-gray-400 font-medium italic">Paused</span>
                    )}
                  </td>
                  <td>
                    <div className="action-cell flex items-center gap-2">
                      <button
                        onClick={() => openScheduleModal(lead)}
                        className="schedule-btn"
                        title="Set specific calendar hour or custom delay"
                      >
                        <div className="schedule-icon-wrapper">
                          <CalendarClock size={14} />
                        </div>
                        Schedule
                      </button>

                      {lead.is_active ? (
                        <button
                          onClick={() => handleToggleActive(lead.phone_number, true)}
                          className="stop-btn"
                          title="Pause Automation"
                        >
                          <XCircle size={14} />
                          Pause
                        </button>
                      ) : (
                        <button
                          onClick={() => handleToggleActive(lead.phone_number, false)}
                          className="activate-btn"
                          title="Activate Automation"
                        >
                          <CheckCircle size={14} />
                          Activate
                        </button>
                      )}

                      <button
                        onClick={() => handleDelete(lead.phone_number)}
                        className="trash-btn"
                        title="Delete Lead"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: Schedule Modal */}
      {/* ========================================================================= */}
      {isScheduleModalOpen && selectedLead && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <div className="modal-title-group">
                <div className="schedule-modal-badge">
                  <CalendarClock size={24} />
                </div>
                <div>
                  <h3 className="modal-title">Manual Call Scheduling</h3>
                  <p className="modal-subtitle">
                    Customer: <strong>{selectedLead.customer_name || selectedLead.phone_number}</strong>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsScheduleModalOpen(false)}
                className="modal-close-btn"
                title="Close"
              >
                ✕
              </button>
            </div>

            {/* Mode selection tabs */}
            <div className="modal-tab-container">
              <button
                type="button"
                className={`modal-tab-btn ${scheduleMode === 'specific' ? 'active' : ''}`}
                onClick={() => setScheduleMode('specific')}
              >
                📅 Specific Calendar Hour
              </button>
              <button
                type="button"
                className={`modal-tab-btn ${scheduleMode === 'interval' ? 'active' : ''}`}
                onClick={() => setScheduleMode('interval')}
              >
                ⏱️ Quick Delay Interval
              </button>
            </div>

            {scheduleMode === 'specific' ? (
              <div className="modal-body-section">
                <div className="modal-field-group">
                  <label className="modal-label">Target Date:</label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="modal-input"
                  />
                </div>

                {/* 24-Hour Clock Selection */}
                <div className="modal-field-group">
                  <div className="flex justify-between items-center mb-1">
                    <label className="modal-label">Call Time (24-Hour Format):</label>
                    <div className="time-display-badge">
                      <Clock size={14} />
                      <span>{targetTime} (24h)</span>
                    </div>
                  </div>

                  <div className="time-picker-box">
                    <div className="time-select-group">
                      <select
                        value={targetHour}
                        onChange={(e) => handleHourChange(e.target.value)}
                        className="time-select"
                      >
                        {['08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20'].map(h => (
                          <option key={h} value={h}>{h}:00</option>
                        ))}
                      </select>

                      <span className="time-colon">:</span>

                      <select
                        value={targetMinute}
                        onChange={(e) => handleMinuteChange(e.target.value)}
                        className="time-select"
                      >
                        {['00', '15', '30', '45'].map(m => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <span className="text-xs text-gray-500 font-medium block mb-1">Quick 24-Hour Selection:</span>
                      <div className="time-preset-grid">
                        {businessHoursList.map(timeStr => (
                          <button
                            key={timeStr}
                            type="button"
                            className={`time-pill-btn ${targetTime === timeStr ? 'active' : ''}`}
                            onClick={() => setTargetTime(timeStr)}
                          >
                            {timeStr}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="modal-body-section">
                <div className="modal-field-group">
                  <label className="modal-label">Retry Call In:</label>
                  <div className="preset-grid">
                    {[1, 2, 3, 5].map(hrs => (
                      <button
                        key={hrs}
                        type="button"
                        className={`preset-btn ${quickIntervalHours === hrs ? 'active' : ''}`}
                        onClick={() => setQuickIntervalHours(hrs)}
                      >
                        {hrs} Hour{hrs > 1 ? 's' : ''}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="modal-field-group">
                  <label className="modal-label">Or enter custom hours:</label>
                  <input
                    type="number"
                    value={quickIntervalHours}
                    onChange={(e) => setQuickIntervalHours(e.target.value)}
                    className="modal-input"
                    min="0.5"
                    step="0.5"
                  />
                </div>
              </div>
            )}

            {/* Custom per-lead retry interval override */}
            <div className="modal-divider">
              <div className="modal-field-group">
                <label className="modal-label">
                  Fixed retry interval for subsequent calls of this lead (minutes):
                </label>
                <div className="modal-flex-row">
                  <input
                    type="number"
                    placeholder="e.g., 120 (2 hrs) or 300 (5 hrs)"
                    value={customIntervalMinutes}
                    onChange={(e) => setCustomIntervalMinutes(e.target.value)}
                    className="modal-input"
                    min="10"
                  />
                  <button
                    type="button"
                    onClick={() => setCustomIntervalMinutes('')}
                    className="modal-link-btn"
                  >
                    Reset to Default
                  </button>
                </div>
                <p className="modal-hint-text">
                  Leave empty to use the global system interval.
                </p>
              </div>
            </div>

            <div className="modal-alert-box">
              <AlertCircle size={16} />
              <span>Calls are strictly initiated during active business hours (08:00 - 20:00).</span>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(false)}
                className="modal-cancel-btn"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSchedule}
                disabled={saving}
                className="modal-submit-btn"
              >
                {saving ? 'Scheduling...' : 'Confirm & Schedule Call'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: Add New Lead Modal */}
      {/* ========================================================================= */}
      {isAddModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <div className="modal-title-group">
                <div className="schedule-modal-badge">
                  <Plus size={24} />
                </div>
                <div>
                  <h3 className="modal-title">Add New Lead to Queue</h3>
                  <p className="modal-subtitle">Enter customer details and initial call schedule for the bot</p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="modal-close-btn"
                title="Close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddLead} className="modal-body-section">
              <div className="modal-field-group">
                <label className="modal-label">Phone Number (Required):</label>
                <input
                  type="text"
                  placeholder="+972501234567"
                  value={newLead.phone_number}
                  onChange={(e) => setNewLead({ ...newLead, phone_number: e.target.value })}
                  className="modal-input"
                  required
                />
              </div>

              <div className="modal-field-group">
                <label className="modal-label">Customer Name:</label>
                <input
                  type="text"
                  placeholder="John Doe"
                  value={newLead.customer_name}
                  onChange={(e) => setNewLead({ ...newLead, customer_name: e.target.value })}
                  className="modal-input"
                />
              </div>

              <div className="modal-field-group">
                <label className="modal-label">First Call Schedule:</label>
                <input
                  type="datetime-local"
                  value={newLead.specific_time}
                  onChange={(e) => setNewLead({ ...newLead, specific_time: e.target.value })}
                  className="modal-input"
                />
                <p className="modal-hint-text">Leave empty to schedule in 3 hours by default.</p>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="modal-cancel-btn"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="modal-submit-btn"
                >
                  {saving ? 'Adding Lead...' : 'Add to Queue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FollowUpTable;
