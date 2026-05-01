/**
 * Calculates the no-show risk score for an appointment.
 * This is a pure function with no DB calls.
 * 
 * @param {Object} user - The user object containing missedCount.
 * @param {Date|String} scheduledAt - The datetime of the appointment.
 * @param {number} recentCancels - Number of cancelled appointments by the user in the last 7 days.
 * @returns {Object} { score: 'low'|'medium'|'high', reason: String }
 */
export const calculateRisk = (user, scheduledAt, recentCancels = 0) => {
  const missedCount = user?.missedCount || 0;
  
  // HIGH RISK CONDITIONS
  if (missedCount >= 2) {
    return { score: 'high', reason: 'User has missed 2 or more previous appointments.' };
  }
  
  if (recentCancels > 0) {
    return { score: 'high', reason: 'User has cancelled an appointment in the last 7 days.' };
  }

  // MEDIUM RISK CONDITIONS
  if (missedCount === 1) {
    return { score: 'medium', reason: 'User has missed 1 previous appointment.' };
  }

  const apptDate = new Date(scheduledAt);
  const now = new Date();
  const diffTime = apptDate.getTime() - now.getTime();
  const diffDays = diffTime / (1000 * 60 * 60 * 24); 

  if (diffDays > 3) {
    return { score: 'medium', reason: 'Appointment is scheduled more than 3 days in advance.' };
  }

  // LOW RISK CONDITION
  return { score: 'low', reason: 'User has good attendance history and short lead time.' };
};
