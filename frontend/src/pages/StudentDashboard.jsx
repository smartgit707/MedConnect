import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import Skeleton from '../components/Skeleton';
import ReminderSystem from '../components/ReminderSystem';
import SearchBar from '../components/SearchBar';
import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';

const StudentDashboard = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [nextAppt, setNextAppt] = useState(null);
  const [timeLeft, setTimeLeft] = useState('');

  const fetchAppointments = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get('/appointments/my');
      setAppointments(res.data || []);
    } catch (err) {
      setError('Failed to fetch appointments. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  useEffect(() => {
    if (!appointments.length) return;
    
    const upcoming = appointments
      .filter(a => new Date(a.scheduledAt) > new Date() && a.status === 'booked')
      .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))[0];
    
    setNextAppt(upcoming);

    if (!upcoming) return;

    const interval = setInterval(() => {
      const now = new Date().getTime();
      const target = new Date(upcoming.scheduledAt).getTime();
      const difference = target - now;

      if (difference <= 0) {
        setTimeLeft('Happening now!');
        clearInterval(interval);
      } else {
        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((difference % (1000 * 60)) / 1000);
        
        setTimeLeft(`${days}d ${hours}h ${minutes}m ${seconds}s`);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [appointments]);

  const toggleReminder = async (id, currentStatus) => {
    try {
      setAppointments(appointments.map(a => 
        a._id === id ? { ...a, reminderEnabled: !currentStatus } : a
      ));
    } catch (err) {
      console.error(err);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel? This may affect your streak.')) return;
    try {
      await axios.put(`/appointments/${id}/cancel`);
      fetchAppointments();
    } catch (err) {
      console.error(err);
    }
  };

  const { socket, lastMessage } = useSocket();

  useEffect(() => {
    if (lastMessage) {
      // Re-fetch appointments when an event occurs
      fetchAppointments();
    }
  }, [lastMessage]);

  const handlePDFDownload = async (id) => {
    try {
      const response = await axios.get(`/appointments/${id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `prescription-${id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (error) {
      console.error('Error downloading PDF', error);
      alert('Could not download PDF. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="p-6 pt-24 max-w-6xl mx-auto text-dark-text min-h-screen">
        <h1 className="text-3xl font-bold mb-8">My Dashboard</h1>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-32 w-full rounded-2xl" />
            <Skeleton className="h-32 w-full rounded-2xl" />
          </div>
          <div>
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 pt-24 max-w-6xl mx-auto text-dark-text min-h-screen flex flex-col items-center justify-center">
        <p className="text-red-400 mb-4">{error}</p>
        <button onClick={fetchAppointments} className="px-6 py-2 bg-primary text-white rounded-xl font-bold">Retry</button>
      </div>
    );
  }

  return (
    <div className="p-6 pt-24 max-w-6xl mx-auto text-dark-text min-h-screen relative z-10">
      <ReminderSystem appointments={appointments} />
      
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <h1 className="text-3xl md:text-4xl font-bold">Welcome, {user?.name || 'Student'}</h1>
        
        <div className="flex-1 w-full md:max-w-md px-4">
          <SearchBar 
            data={appointments} 
            searchKeys={['doctorId', 'status']} 
            placeholder="Search appointments..." 
            onSelect={(item) => console.log('Selected:', item)}
          />
        </div>

        <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
          <Link to="/book" className="px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-xl font-bold shadow-[0_0_15px_rgba(14,165,233,0.3)] whitespace-nowrap">
            Book Appointment
          </Link>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Appointments */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-2xl font-bold mb-4">Upcoming Appointments</h2>
          
          <AnimatePresence>
            {appointments.filter(a => a.status === 'booked').length === 0 ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-dark p-8 rounded-2xl text-center border border-dark-border/50">
                <p className="text-dark-muted mb-4">You have no upcoming appointments.</p>
                <Link to="/book" className="text-primary font-bold hover:underline">Book one now</Link>
              </motion.div>
            ) : (
              appointments.filter(a => a.status === 'booked').map(appt => (
                <motion.div 
                  key={appt._id}
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }}
                  whileHover={{ scale: 1.01, boxShadow: '0 10px 30px -10px rgba(0,0,0,0.5)' }}
                  className="glass-dark p-6 rounded-2xl relative overflow-hidden group"
                >
                  {appt.noShowRiskScore === 'high' && (
                    <motion.div 
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      className="absolute top-0 left-0 w-full bg-red-500/20 text-red-200 text-xs font-bold px-4 py-1 flex items-center justify-between border-b border-red-500/30"
                    >
                      <span>⚠ You're likely to miss this. Want a reminder?</span>
                    </motion.div>
                  )}
                  
                  <div className={`mt-${appt.noShowRiskScore === 'high' ? '6' : '0'} flex flex-col md:flex-row justify-between items-start md:items-center gap-4`}>
                    <div>
                      <h3 className="text-xl font-bold text-white mb-1">Dr. {appt.doctorId?.name || 'Unknown'}</h3>
                      <p className="text-primary text-sm font-medium">{new Date(appt.scheduledAt).toLocaleString()}</p>
                      <div className="mt-2 flex gap-2 items-center">
                        <span className={`text-xs px-2 py-1 rounded border font-bold uppercase
                          ${appt.noShowRiskScore === 'low' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400' : 
                            appt.noShowRiskScore === 'medium' ? 'bg-yellow-500/10 border-yellow-500/50 text-yellow-400' : 
                            'bg-red-500/10 border-red-500/50 text-red-400'}`}
                        >
                          {appt.noShowRiskScore} Risk
                        </span>
                      </div>
                    </div>

                      <div className="flex items-center gap-3 w-full md:w-auto">
                        {appt.status === 'booked' && (
                          <>
                            <div className="flex flex-col items-center mr-4">
                              <label className="text-xs text-dark-muted mb-1">Reminder</label>
                              <button 
                                onClick={() => toggleReminder(appt._id, appt.reminderEnabled)}
                                className={`w-12 h-6 rounded-full relative transition-colors ${appt.reminderEnabled ? 'bg-primary' : 'bg-dark-surface'}`}
                              >
                                <motion.div 
                                  className="w-4 h-4 bg-white rounded-full absolute top-1"
                                  animate={{ left: appt.reminderEnabled ? '1.75rem' : '0.25rem' }}
                                />
                              </button>
                            </div>
                            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => handleCancel(appt._id)} className="px-4 py-2 bg-dark-surface border border-dark-border text-red-400 hover:bg-red-500/10 rounded-lg text-sm font-bold text-center">Cancel</motion.button>
                            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="px-4 py-2 bg-dark-surface border border-dark-border hover:bg-white/5 rounded-lg text-sm font-bold text-center">Reschedule</motion.button>
                          </>
                        )}
                        <motion.button 
                          whileHover={{ scale: 1.05 }} 
                          whileTap={{ scale: 0.95 }} 
                          onClick={() => handlePDFDownload(appt._id)}
                          className="px-4 py-2 bg-dark-surface border border-dark-border hover:bg-white/5 rounded-lg text-sm font-bold flex items-center gap-2 text-primary"
                        >
                          <Download size={16} /> PDF
                        </motion.button>
                      </div>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>

        {/* Widgets */}
        <div className="space-y-6">
          <div className="glass-dark p-6 rounded-3xl border border-dark-border/50 bg-gradient-to-br from-dark-surface to-dark-bg relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 blur-[50px] rounded-full" />
            <h3 className="text-lg font-bold text-white mb-4">Your Progress</h3>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-dark-bg/50 p-4 rounded-xl text-center border border-dark-border/30">
                <p className="text-xs text-dark-muted mb-1 font-medium uppercase tracking-wider">XP Points</p>
                <p className="text-2xl font-bold text-emerald-400">{user?.rewardPoints || 0}</p>
              </div>
              <div className="bg-dark-bg/50 p-4 rounded-xl text-center border border-dark-border/30">
                <p className="text-xs text-dark-muted mb-1 font-medium uppercase tracking-wider">Streak</p>
                <p className="text-2xl font-bold text-orange-400">{user?.streak || 0} 🔥</p>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-dark-muted">Next Reward</span>
                <span className="text-primary font-bold">100 XP</span>
              </div>
              <div className="w-full bg-dark-bg/50 h-3 rounded-full overflow-hidden border border-dark-border/30">
                <motion.div 
                  initial={{ width: 0 }} animate={{ width: `${Math.min(((user?.rewardPoints || 0) / 100) * 100, 100)}%` }}
                  transition={{ duration: 1, ease: "easeOut" }} className="h-full bg-gradient-to-r from-primary to-secondary rounded-full"
                />
              </div>
            </div>
          </div>

          {nextAppt && (
            <div className="glass-dark p-6 rounded-3xl border border-secondary/20 bg-gradient-to-br from-secondary/10 to-transparent">
              <h3 className="text-sm font-bold text-secondary mb-2 uppercase tracking-wide">Next Appointment In</h3>
              <div className="text-3xl font-extrabold text-white tracking-tight">{timeLeft}</div>
              <p className="text-sm text-dark-muted mt-2">Dr. {nextAppt.doctorId?.name} • {new Date(nextAppt.scheduledAt).toLocaleDateString()}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
