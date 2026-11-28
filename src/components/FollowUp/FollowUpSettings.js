import React, { useState, useEffect } from 'react';
import { followUpApi } from '../APIcalls';
import { Save, Calendar, Clock, Plane, Info, Zap } from 'lucide-react';

const FollowUpSettings = () => {
  const [settings, setSettings] = useState({
    is_holiday_mode_active: false,
    business_hours_start: '08:00:00',
    business_hours_end: '20:00:00',
    interval_minutes: 180,
    active_days: '0,1,2,3,4'
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const data = await followUpApi.getSettings();
      setSettings(data);
    } catch (error) {
      console.error('Failed to fetch settings:', error);
      setMessage({ text: 'Failed to load settings', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setSettings(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const setIntervalPreset = (minutes) => {
    setSettings(prev => ({ ...prev, interval_minutes: minutes }));
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage({ text: '', type: '' });
    try {
      await followUpApi.updateSettings(settings);
      setMessage({ text: 'Settings updated successfully!', type: 'success' });
      setTimeout(() => setMessage({ text: '', type: '' }), 3000);
    } catch (error) {
      console.error('Failed to update settings:', error);
      setMessage({ text: 'Failed to update settings', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-center p-6 text-gray-500 font-medium">Loading settings...</div>;

  return (
    <div className="settings-card">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-[#f9bb2b]/10 rounded-xl">
          <Plane className="text-[#f9bb2b]" size={24} />
        </div>
        <div>
          <h2 className="text-xl font-bold text-[#07455c]">Global Automation Settings</h2>
          <p className="text-sm text-gray-500">Configure business hours, active days, and default follow-up retry intervals</p>
        </div>
      </div>

      <div className="settings-grid">
        {/* Holiday Mode */}
        <div className="setting-group">
          <label className="setting-label flex items-center gap-2">
            <Plane size={16} /> Holiday Mode
          </label>
          <div className="toggle-container" onClick={() => handleChange({ target: { name: 'is_holiday_mode_active', type: 'checkbox', checked: !settings.is_holiday_mode_active } })}>
            <label className="toggle-switch">
              <input 
                type="checkbox" 
                name="is_holiday_mode_active"
                checked={settings.is_holiday_mode_active}
                onChange={handleChange}
              />
              <span className="slider"></span>
            </label>
            <span className="font-medium text-[#07455c]">
              {settings.is_holiday_mode_active ? 'Active (All calls paused)' : 'Inactive'}
            </span>
          </div>
          <p className="israeli-time-hint">When active, no automated calls will be placed by the bot.</p>
        </div>

        {/* Business Hours Start */}
        <div className="setting-group">
          <label className="setting-label flex items-center gap-2">
            <Clock size={16} /> Start Time (Israel Time)
          </label>
          <input 
            type="time" 
            name="business_hours_start"
            value={settings.business_hours_start ? settings.business_hours_start.substring(0, 5) : '08:00'}
            onChange={handleChange}
            className="setting-input"
            step="60"
          />
          <p className="israeli-time-hint">Default: 08:00</p>
        </div>

        {/* Business Hours End */}
        <div className="setting-group">
          <label className="setting-label flex items-center gap-2">
            <Clock size={16} /> End Time (Israel Time)
          </label>
          <input 
            type="time" 
            name="business_hours_end"
            value={settings.business_hours_end ? settings.business_hours_end.substring(0, 5) : '20:00'}
            onChange={handleChange}
            className="setting-input"
            step="60"
          />
          <p className="israeli-time-hint">Default: 20:00</p>
        </div>

        {/* Interval Minutes */}
        <div className="setting-group col-span-full">
          <label className="setting-label flex items-center gap-2 mb-2">
            <Zap size={16} className="text-[#f9bb2b]" /> Default Retry Interval
          </label>
          
          <div className="flex items-center gap-3 flex-wrap mb-3">
            <input 
              type="number" 
              name="interval_minutes"
              value={settings.interval_minutes}
              onChange={handleChange}
              className="setting-input w-36"
              min="1"
              step="1"
            />
            <span className="text-sm font-semibold text-[#07455c]">Minutes</span>

            <div className="flex gap-2 items-center ml-auto">
              <span className="text-xs text-gray-500 font-medium">Quick Presets:</span>
              <button 
                type="button"
                className={`shortcut-pill ${settings.interval_minutes === 60 ? 'active-pill' : ''}`}
                onClick={() => setIntervalPreset(60)}
              >
                1 Hour (60 min)
              </button>
              <button 
                type="button"
                className={`shortcut-pill ${settings.interval_minutes === 120 ? 'active-pill' : ''}`}
                onClick={() => setIntervalPreset(120)}
              >
                2 Hours (120 min)
              </button>
              <button 
                type="button"
                className={`shortcut-pill ${settings.interval_minutes === 180 ? 'active-pill' : ''}`}
                onClick={() => setIntervalPreset(180)}
              >
                3 Hours (180 min)
              </button>
              <button 
                type="button"
                className={`shortcut-pill ${settings.interval_minutes === 300 ? 'active-pill' : ''}`}
                onClick={() => setIntervalPreset(300)}
              >
                5 Hours (300 min)
              </button>
            </div>
          </div>
          <p className="israeli-time-hint">Default waiting time between call attempts (can be overridden per lead in the table below).</p>
        </div>

        {/* Active Days */}
        <div className="setting-group col-span-full">
          <div className="flex flex-col gap-4">
            <div className="flex justify-between items-center flex-wrap gap-2">
              <label className="setting-label">
                <Calendar size={18} className="text-[#f9bb2b]" /> Automation Schedule
              </label>
              <div className="days-shortcuts">
                <button 
                  className="shortcut-pill"
                  onClick={() => setSettings(prev => ({ ...prev, active_days: '0,1,2,3,4' }))}
                >
                  Israel Work Week (Sun - Thu)
                </button>
                <button 
                  className="shortcut-pill"
                  onClick={() => setSettings(prev => ({ ...prev, active_days: '0,1,2,3,4,5,6' }))}
                >
                  Full Week (Sun - Sat)
                </button>
                <button 
                  className="shortcut-pill"
                  onClick={() => setSettings(prev => ({ ...prev, active_days: '' }))}
                >
                  Pause All Days
                </button>
              </div>
            </div>

            <div className="days-grid">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => {
                const isActive = settings.active_days.split(',').includes(index.toString());
                const isWeekend = index === 5 || index === 6; // Friday, Saturday
                const fullNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
                
                return (
                  <div 
                    key={day} 
                    className={`day-chip ${isActive ? 'active' : ''} ${isWeekend ? 'is-weekend' : ''}`}
                    onClick={() => {
                      const currentDays = settings.active_days ? settings.active_days.split(',').filter(d => d !== '') : [];
                      let newDays;
                      if (isActive) {
                        newDays = currentDays.filter(d => d !== index.toString());
                      } else {
                        newDays = [...currentDays, index.toString()].sort();
                      }
                      setSettings(prev => ({ ...prev, active_days: newDays.join(',') }));
                    }}
                  >
                    <span className="day-name">{day}</span>
                    <span className="day-sub">{fullNames[index]}</span>
                    {isActive && <div className="absolute top-2 right-2 w-2 h-2 bg-white rounded-full shadow-glow"></div>}
                  </div>
                );
              })}
            </div>
            
            <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-xl border border-blue-100">
              <Info size={16} className="text-blue-500" />
              <p className="text-xs text-blue-700 font-medium">
                <strong>Pro Tip:</strong> Standard business hours are configured from <strong>08:00 to 20:00</strong> Sunday through Thursday.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between">
        {message.text && (
          <div className={`px-4 py-2 rounded-lg text-sm font-semibold ${message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {message.text}
          </div>
        )}
        <button 
          onClick={handleSave} 
          disabled={saving}
          className="save-btn ml-auto flex items-center gap-2"
        >
          {saving ? 'Saving...' : <><Save size={18} /> Save Settings</>}
        </button>
      </div>
    </div>
  );
};

export default FollowUpSettings;
