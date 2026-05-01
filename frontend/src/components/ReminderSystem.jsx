import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const ReminderSystem = ({ appointments = [] }) => {
  const [toasts, setToasts] = useState([]);
  const intervalRef = useRef(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      const now = new Date();
      const next24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      
      const upcoming = appointments.filter(a => {
        const apptDate = new Date(a.scheduledAt);
        return a.status === 'booked' && a.reminderEnabled && apptDate > now && apptDate < next24h;
      });

      if (upcoming.length > 0) {
        const target = upcoming[0];
        const newToast = {
          id: Date.now(),
          message: `Reminder: Appointment with Dr. ${target.doctorId?.name || 'Unknown'} soon!`,
        };
        
        setToasts(prev => [...prev, newToast]);
        
        setTimeout(() => {
          setToasts(prev => prev.filter(t => t.id !== newToast.id));
        }, 5000);
      }
    }, 30000); // 30 seconds

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [appointments]);

  const dismissToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 pointer-events-none">
      <AnimatePresence>
        {toasts.map(toast => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, x: 100, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 100, scale: 0.9 }}
            className="glass-dark bg-dark-surface/90 border-primary/30 p-4 rounded-xl shadow-2xl pointer-events-auto flex items-start gap-4 min-w-[300px]"
          >
            <div className="bg-primary/20 text-primary p-2 rounded-full">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </div>
            <div className="flex-1">
              <h4 className="text-white font-bold text-sm mb-1">Upcoming Session</h4>
              <p className="text-dark-muted text-xs">{toast.message}</p>
            </div>
            <button onClick={() => dismissToast(toast.id)} className="text-dark-muted hover:text-white transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default ReminderSystem;
