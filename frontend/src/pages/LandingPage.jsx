import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

const LandingPage = () => {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-dark-text pt-20">
      <motion.div
        className="max-w-5xl w-full"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Hero Section */}
        <motion.div className="text-center mb-16" variants={itemVariants}>
          <h1 className="text-5xl md:text-7xl font-extrabold mb-6 bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary">
            Smarter Healthcare Scheduling
          </h1>
          <p className="text-xl md:text-2xl text-dark-muted max-w-3xl mx-auto mb-10">
            Eliminate no-shows and optimize your clinical hours with AI-driven predictive scheduling and gamified patient engagement.
          </p>
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
            <Link 
              to="/register" 
              className="inline-block px-8 py-4 bg-primary hover:bg-primary-dark text-white rounded-full font-bold text-lg shadow-[0_0_20px_rgba(14,165,233,0.4)] transition-all"
            >
              Get Started Now
            </Link>
          </motion.div>
        </motion.div>

        {/* Stats Section (Glassmorphism) */}
        <motion.div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-20" variants={itemVariants}>
          <div className="glass-dark p-8 rounded-3xl text-center">
            <h3 className="text-4xl font-bold text-secondary mb-2">47%</h3>
            <p className="text-dark-muted font-medium">Avg. Reduction in No-Show Rate</p>
          </div>
          <div className="glass-dark p-8 rounded-3xl text-center">
            <h3 className="text-4xl font-bold text-primary mb-2">2x</h3>
            <p className="text-dark-muted font-medium">Faster Booking Process</p>
          </div>
          <div className="glass-dark p-8 rounded-3xl text-center">
            <h3 className="text-4xl font-bold text-emerald-400 mb-2">98%</h3>
            <p className="text-dark-muted font-medium">Reminder Delivery Success</p>
          </div>
        </motion.div>

        {/* Problem/Solution Narrative */}
        <motion.div className="grid grid-cols-1 md:grid-cols-2 gap-10 pb-10" variants={itemVariants}>
          <div className="glass-dark p-8 rounded-3xl">
            <h2 className="text-2xl font-bold mb-4 text-white">The Problem</h2>
            <p className="text-dark-muted leading-relaxed">
              Missed appointments cost healthcare providers billions annually and disrupt patient care. Traditional scheduling systems fail to predict which patients are likely to no-show, offering no proactive interventions.
            </p>
          </div>
          <div className="glass-dark p-8 rounded-3xl">
            <h2 className="text-2xl font-bold mb-4 text-white">Our Solution</h2>
            <p className="text-dark-muted leading-relaxed">
              We use intelligent risk scoring to identify high-risk bookings. Through automated reminders and a gamified reward system, we actively encourage patients to attend their sessions, turning a loss into a win.
            </p>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default LandingPage;
