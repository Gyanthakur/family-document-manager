import ActivityLog from '../models/ActivityLog.js';

export function logActivity({ userId, familyId, documentId, action, description }) {
  return ActivityLog.create({ userId, familyId, documentId, action, description });
}
