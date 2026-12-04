import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from '@mui/material';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ExchangeRequestModal({ open, onClose, targetStudent, onSuccess }) {
  const { user } = useAuth();
  const [offeredSkillId, setOfferedSkillId] = useState('');
  const [requestedSkillId, setRequestedSkillId] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const myTeachSkills = user?.teachSkills || [];
  const theirTeachSkills = targetStudent?.teachSkills || [];

  useEffect(() => {
    if (open && targetStudent) {
      setError('');
      const bestOffer =
        targetStudent.match?.theyCanLearnFromYou?.[0]?.id ||
        myTeachSkills[0]?.skill_id ||
        '';
      const bestRequest =
        targetStudent.match?.youCanLearnFromThem?.[0]?.id ||
        theirTeachSkills[0]?.skill_id ||
        '';
      setOfferedSkillId(bestOffer);
      setRequestedSkillId(bestRequest);
      setMessage(
        `Hi ${targetStudent.name}! I'd love to exchange skills with you on SkillSwap.`
      );
    }
  }, [open, targetStudent]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!targetStudent) return;
    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post('/exchanges', {
        recipient_id: targetStudent.id,
        offered_skill_id: offeredSkillId || null,
        requested_skill_id: requestedSkillId || null,
        message,
      });
      onSuccess?.(data.exchange);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit}>
        <DialogTitle className="font-bold">
          Request Skill Exchange with {targetStudent?.name}
        </DialogTitle>
        <DialogContent className="space-y-4 pt-2">
          {error && <Alert severity="error">{error}</Alert>}

          {targetStudent?.match?.compatibilityScore > 0 && (
            <Alert severity="info">
              Compatibility Score: <strong>{targetStudent.match.compatibilityScore}%</strong>{' '}
              {targetStudent.match.isMutualMatch ? '(Mutual Match!)' : '(Partial Match)'}
            </Alert>
          )}

          <FormControl fullWidth size="small" margin="dense">
            <InputLabel>Skill You Will Teach</InputLabel>
            <Select
              label="Skill You Will Teach"
              value={offeredSkillId}
              onChange={(e) => setOfferedSkillId(e.target.value)}
            >
              <MenuItem value="">
                <em>Flexible / Discuss in chat</em>
              </MenuItem>
              {myTeachSkills.map((sk) => (
                <MenuItem key={sk.skill_id} value={sk.skill_id}>
                  {sk.name} ({sk.proficiency})
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth size="small" margin="dense">
            <InputLabel>Skill You Want to Learn</InputLabel>
            <Select
              label="Skill You Want to Learn"
              value={requestedSkillId}
              onChange={(e) => setRequestedSkillId(e.target.value)}
            >
              <MenuItem value="">
                <em>Flexible / Discuss in chat</em>
              </MenuItem>
              {theirTeachSkills.map((sk) => (
                <MenuItem key={sk.skill_id} value={sk.skill_id}>
                  {sk.name} ({sk.proficiency})
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            label="Introductory Message"
            multiline
            rows={3}
            fullWidth
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share your availability and what you'd like to focus on..."
          />
        </DialogContent>
        <DialogActions className="px-6 pb-4">
          <Button onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting}
            sx={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
          >
            {submitting ? 'Sending...' : 'Send Exchange Request'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
