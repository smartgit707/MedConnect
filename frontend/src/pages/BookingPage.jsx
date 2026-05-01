import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import Skeleton from '../components/Skeleton';
import { useNavigate } from 'react-router-dom';

const BookingPage = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [bookingSlot, setBookingSlot] = useState(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  
  const navigate = useNavigate();

  const fetchDoctors = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get('/doctors');
      setDoctors(res.data || []);
    } catch (err) {
      setError('Failed to load doctors.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors();
  }, []);

  const handleBook = async () => {
    setIsConfirming(true);
    try {
      const scheduledAt = new Date(bookingSlot.date);
      if (bookingSlot.time.includes('PM')) {
        scheduledAt.setHours(14, 0, 0, 0);
      } else {
        scheduledAt.setHours(9, 0, 0, 0);
      }

      const res = await axios.post('/appointments/book', { 
        doctorId: selectedDoctor._id, 
        scheduledAt: scheduledAt.toISOString(),
        notes: "Booked via UI"
      });
      
      if (res.data.waitlist) {
        alert('Doctor is fully booked. You have been added to the waitlist!');
        navigate('/dashboard');
      } else {
        setShowSuccessModal(true);
        setTimeout(() => {
          navigate('/dashboard');
        }, 2000);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Conflict detected. Slot might be taken.');
    } finally {
      setIsConfirming(false);
    }
  };

  const handleWaitlist = async () => {
    setIsConfirming(true);
    try {
      const res = await axios.post('/appointments/book', { 
        doctorId: selectedDoctor._id, 
        scheduledAt: new Date().toISOString(), // Fallback time for waitlist
        notes: "Waitlist request"
      });
      
      if (res.data.waitlist) {
        alert('You have successfully joined the waitlist!');
      }
      navigate('/dashboard');
    } catch (err) {
      alert(err.response?.data?.message || 'Error joining waitlist.');
    } finally {
      setIsConfirming(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 pt-24 max-w-6xl mx-auto text-dark-text min-h-screen">
        <h1 className="text-3xl font-bold mb-8">Book an Appointment</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 pt-24 max-w-6xl mx-auto text-dark-text min-h-screen flex flex-col items-center justify-center">
        <p className="text-red-400 mb-4">{error}</p>
        <button onClick={fetchDoctors} className="px-6 py-2 bg-primary text-white rounded-xl font-bold">Retry</button>
      </div>
    );
  }

  return (
    <div className="p-6 pt-24 max-w-6xl mx-auto text-dark-text min-h-screen relative z-10">
      <h1 className="text-3xl md:text-4xl font-bold mb-2">Book an Appointment</h1>
      <p className="text-dark-muted mb-8">Select a doctor to view their available slots.</p>

      {/* Smart Recommendation Banner */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
        className="glass-dark bg-secondary/10 border-secondary/30 p-6 rounded-2xl mb-10 flex items-center gap-4"
      >
        <div className="bg-secondary/20 p-3 rounded-full text-secondary">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <div>
          <h3 className="text-white font-bold text-lg">Smart Recommendation</h3>
          <p className="text-dark-muted text-sm">Booking slots within the next 24 hours reduces your no-show risk score.</p>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {doctors.map(doc => (
          <motion.div 
            key={doc._id}
            whileHover={{ scale: 1.02, y: -5 }}
            onClick={() => { setSelectedDoctor(doc); setBookingSlot(null); }}
            className={`cursor-pointer glass-dark p-6 rounded-2xl border transition-colors ${selectedDoctor?._id === doc._id ? 'border-primary bg-primary/5' : 'border-dark-border/50 hover:border-dark-border'}`}
          >
            <div className="w-16 h-16 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center text-white text-xl font-bold mb-4">
              {doc.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
            </div>
            <h3 className="text-xl font-bold text-white">{doc.name}</h3>
            <p className="text-primary font-medium text-sm mb-4">{doc.specialization}</p>
            <p className="text-dark-muted text-xs">
              {(doc.availableSlots?.filter(s => !s.isBooked).length || 0) > 0 
                ? `${doc.availableSlots.filter(s => !s.isBooked).length} slots available`
                : 'Waitlist Open'}
            </p>
          </motion.div>
        ))}
      </div>

      <AnimatePresence>
        {selectedDoctor && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }} 
            animate={{ opacity: 1, height: 'auto' }} 
            exit={{ opacity: 0, height: 0 }}
            className="mt-10 overflow-hidden"
          >
            {selectedDoctor.availableSlots?.filter(s => !s.isBooked).length === 0 ? (
               <div className="text-center p-8 glass-dark rounded-2xl border border-orange-500/30">
                 <h3 className="text-2xl font-bold text-orange-400 mb-2">Doctor Fully Booked</h3>
                 <p className="text-dark-muted mb-6">There are no available slots for {selectedDoctor.name}. Would you like to join the waitlist? You will be automatically booked if a slot opens up.</p>
                 <motion.button 
                   disabled={isConfirming}
                   whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                   onClick={handleWaitlist} 
                   className="px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold shadow-[0_0_15px_rgba(249,115,22,0.4)]"
                 >
                   {isConfirming ? 'Processing...' : 'Join Waitlist'}
                 </motion.button>
               </div>
            ) : (
              <>
                <h2 className="text-2xl font-bold mb-6">Available Slots for {selectedDoctor.name}</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {selectedDoctor.availableSlots?.filter(s => !s.isBooked).map((slot, i) => (
                    <motion.button
                      key={i}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setBookingSlot(slot)}
                      className={`p-4 rounded-xl border font-medium text-sm flex flex-col items-center justify-center transition-all ${bookingSlot === slot ? 'bg-primary border-primary text-white shadow-[0_0_15px_rgba(14,165,233,0.4)]' : 'glass-dark border-dark-border hover:bg-white/5'}`}
                    >
                      <span className={bookingSlot === slot ? 'text-white' : 'text-dark-muted'}>
                        {new Date(slot.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>
                      <span className={`text-lg font-bold ${bookingSlot === slot ? 'text-white' : 'text-primary'}`}>{slot.time}</span>
                    </motion.button>
                  ))}
                </div>

                {bookingSlot && (
                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-8 flex justify-end">
                    <motion.button 
                      whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                      disabled={isConfirming}
                      onClick={handleBook}
                      className="px-8 py-4 bg-secondary hover:bg-secondary-dark text-white rounded-xl font-bold text-lg shadow-[0_0_20px_rgba(16,185,129,0.3)] flex items-center gap-2"
                    >
                      {isConfirming ? 'Confirming...' : `Confirm Booking for ${bookingSlot.time}`}
                    </motion.button>
                  </motion.div>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSuccessModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-bg/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.8 }} 
              animate={{ opacity: 1, scale: 1 }} 
              exit={{ opacity: 0, scale: 0.8 }}
              className="glass-dark p-10 rounded-3xl max-w-sm w-full text-center border border-primary/30"
            >
              <motion.div 
                initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: 'spring' }}
                className="w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-[0_0_30px_rgba(16,185,129,0.4)]"
              >
                <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              </motion.div>
              <h2 className="text-2xl font-bold text-white mb-2">Booking Confirmed!</h2>
              <p className="text-dark-muted">Redirecting to dashboard...</p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default BookingPage;
