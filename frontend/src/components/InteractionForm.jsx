import React from 'react';
import { useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { createInteraction, fetchHCPs } from '../redux/slices/interactionSlice';
import { Save, User, Building, Landmark, Loader2 } from 'lucide-react';

export default function InteractionForm() {
  const dispatch = useDispatch();
  const loading = useSelector((state) => state.interactions.loading);

  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm({
    defaultValues: {
      user_id: 1, // Preselected rep
      doctor_name: '',
      hospital: '',
      specialty: '',
      meeting_type: 'Meeting',
      interaction_date: new Date().toISOString().substring(0, 16),
      duration_minutes: 30,
      priority: 'Medium',
      follow_up_required: false,
      products_discussed: 'OncoBoost'
    }
  });

  const followUpRequired = watch('follow_up_required');

  const onSubmit = (data) => {
    // Format dates to ISO String before submitting
    const payload = {
      ...data,
      interaction_date: new Date(data.interaction_date).toISOString(),
      follow_up_date: data.follow_up_required && data.follow_up_date 
        ? new Date(data.follow_up_date).toISOString() 
        : null
    };

    dispatch(createInteraction(payload)).then((res) => {
      if (res.meta.requestStatus === 'fulfilled') {
        reset();
        dispatch(fetchHCPs());
      }
    });
  };

  return (
    <div className="glass-panel" style={styles.container}>
      <h2 style={styles.title}>Log New Interaction (Structured Form)</h2>
      <form onSubmit={handleSubmit(onSubmit)} style={styles.form}>
        
        {/* Row 1: Doctor & Hospital */}
        <div style={styles.row}>
          <div className="form-group" style={styles.flexItem}>
            <label className="form-label">HCP (Doctor) Name *</label>
            <input 
              type="text" 
              className="form-input" 
              placeholder="e.g. Dr. Amit Sharma"
              {...register('doctor_name', { required: true, minLength: 3 })}
            />
            {errors.doctor_name && <span className="form-error">Doctor name must be at least 3 characters.</span>}
          </div>

          <div className="form-group" style={styles.flexItem}>
            <label className="form-label">Hospital Name *</label>
            <input 
              type="text" 
              className="form-input" 
              placeholder="e.g. Apollo Hospital"
              {...register('hospital', { required: true, minLength: 3 })}
            />
            {errors.hospital && <span className="form-error">Hospital name must be at least 3 characters.</span>}
          </div>
        </div>

        {/* Row 2: Specialty & Representative */}
        <div style={styles.row}>
          <div className="form-group" style={styles.flexItem}>
            <label className="form-label">Specialty *</label>
            <input 
              type="text" 
              className="form-input" 
              placeholder="e.g. Cardiology"
              {...register('specialty', { required: true })}
            />
            {errors.specialty && <span className="form-error">Specialty is required.</span>}
          </div>

          <div className="form-group" style={styles.flexItem}>
            <label className="form-label">Representative Name</label>
            <input 
              type="text" 
              className="form-input" 
              value="Anushika Jha" 
              disabled 
              readOnly 
            />
            <input type="hidden" value="1" {...register('user_id')} />
          </div>
        </div>

        {/* Row 3: Interaction settings */}
        <div style={styles.row}>
          <div className="form-group" style={styles.flexItem}>
            <label className="form-label">Meeting Type *</label>
            <select className="form-select" {...register('meeting_type', { required: true })}>
              <option value="Meeting">Meeting (In-Person)</option>
              <option value="Call">Call</option>
              <option value="Email">Email</option>
              <option value="Seminar">Seminar</option>
            </select>
          </div>

          <div className="form-group" style={styles.flexItem}>
            <label className="form-label">Interaction Date & Time *</label>
            <input 
              type="datetime-local" 
              className="form-input" 
              {...register('interaction_date', { required: true })} 
            />
          </div>
        </div>

        {/* Row 4: Parameters */}
        <div style={styles.row}>
          <div className="form-group" style={styles.flexItem}>
            <label className="form-label">Duration (Minutes)</label>
            <input 
              type="number" 
              className="form-input" 
              {...register('duration_minutes', { valueAsNumber: true })} 
            />
          </div>

          <div className="form-group" style={styles.flexItem}>
            <label className="form-label">Products Discussed</label>
            <select className="form-select" {...register('products_discussed')}>
              <option value="OncoBoost">OncoBoost (Oncology)</option>
              <option value="CardiaProtect">CardiaProtect (Cardiology)</option>
              <option value="DiabeStay">DiabeStay (Diabetes)</option>
              <option value="NeuroShield">NeuroShield (Neurology)</option>
            </select>
          </div>

          <div className="form-group" style={styles.flexItem}>
            <label className="form-label">Priority</label>
            <select className="form-select" {...register('priority')}>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>
        </div>

        {/* Notes */}
        <div className="form-group">
          <label className="form-label">Discussion Notes *</label>
          <textarea 
            className="form-textarea" 
            rows={4} 
            placeholder="Type key discussion points here (e.g. Doctor showed interest, requested clinical trials brochures, positive feedback)..."
            {...register('discussion_notes', { required: true, minLength: 10 })}
          />
          {errors.discussion_notes && <span className="form-error">Notes must be at least 10 characters long.</span>}
        </div>

        {/* Row 5: Follow Up */}
        <div style={styles.followupSection}>
          <label style={styles.checkboxLabel}>
            <input 
              type="checkbox" 
              style={styles.checkbox}
              {...register('follow_up_required')} 
            />
            <span>Follow-up Required?</span>
          </label>

          {followUpRequired && (
            <div className="form-group" style={{ marginTop: '12px' }}>
              <label className="form-label">Follow-up Date & Time *</label>
              <input 
                type="datetime-local" 
                className="form-input" 
                {...register('follow_up_date', { required: true })} 
              />
            </div>
          )}
        </div>

        {/* Actions */}
        <button 
          type="submit" 
          className="btn btn-primary" 
          disabled={loading}
          style={styles.submitBtn}
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          <span>{loading ? 'Logging Interaction...' : 'Save & Log Interaction'}</span>
        </button>

      </form>
    </div>
  );
}

const styles = {
  container: {
    maxWidth: '800px',
    margin: '0 auto'
  },
  title: {
    fontSize: '20px',
    fontWeight: 600,
    marginBottom: '20px',
    color: '#0f172a'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  row: {
    display: 'flex',
    gap: '20px',
    flexWrap: 'wrap'
  },
  flexItem: {
    flex: '1 1 240px'
  },
  cardInfo: {
    display: 'flex',
    gap: '24px',
    padding: '12px 16px',
    backgroundColor: '#f8fafc',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    marginBottom: '20px'
  },
  cardItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '14px',
    color: '#334155'
  },
  followupSection: {
    padding: '16px',
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    marginBottom: '24px'
  },
  checkboxLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 500,
    color: '#334155'
  },
  checkbox: {
    width: '16px',
    height: '16px',
    cursor: 'pointer'
  },
  submitBtn: {
    alignSelf: 'flex-start',
    minWidth: '200px'
  }
};
