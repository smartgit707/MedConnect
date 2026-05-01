import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import Skeleton from '../components/Skeleton';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const AnalyticsPage = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);

  const fetchAnalytics = async () => {
    setLoading(true);
    setError('');
    try {
      // Mock data for display, in real scenario fetch from /analytics/noshow
      await new Promise(r => setTimeout(r, 800));
      setData({
        trend: { labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8'], data: [4, 3, 5, 2, 1, 2, 0, 1] },
        peaks: { labels: ['9 AM', '11 AM', '1 PM', '3 PM', '5 PM'], data: [15, 25, 10, 30, 20] },
        status: { booked: 12, completed: 45, missed: 5, cancelled: 8 }
      });
    } catch (err) {
      setError('Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) return (
    <div className="p-6 pt-24 max-w-6xl mx-auto text-dark-text min-h-screen">
      <Skeleton className="h-10 w-64 mb-8" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Skeleton className="h-80 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full md:col-span-2 rounded-2xl" />
      </div>
    </div>
  );

  if (error) return (
    <div className="p-6 pt-24 flex justify-center text-center text-red-400">
      <div><p className="mb-4">{error}</p><button onClick={fetchAnalytics} className="px-4 py-2 bg-primary text-white rounded">Retry</button></div>
    </div>
  );

  const lineData = {
    labels: data.trend.labels,
    datasets: [{
      label: 'Missed Appointments',
      data: data.trend.data,
      borderColor: '#0ea5e9',
      backgroundColor: 'rgba(14, 165, 233, 0.2)',
      fill: true,
      tension: 0.4
    }]
  };

  const barData = {
    labels: data.peaks.labels,
    datasets: [{
      label: 'Bookings',
      data: data.peaks.data,
      backgroundColor: '#10b981',
      borderRadius: 6
    }]
  };

  const donutData = {
    labels: ['Booked', 'Completed', 'Missed', 'Cancelled'],
    datasets: [{
      data: [data.status.booked, data.status.completed, data.status.missed, data.status.cancelled],
      backgroundColor: ['#0ea5e9', '#10b981', '#ef4444', '#f59e0b'],
      borderWidth: 0,
      hoverOffset: 4
    }]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: '#94a3b8' } } },
    scales: {
      x: { grid: { color: 'rgba(51, 65, 85, 0.5)' }, ticks: { color: '#94a3b8' } },
      y: { grid: { color: 'rgba(51, 65, 85, 0.5)' }, ticks: { color: '#94a3b8' } }
    }
  };

  const donutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'right', labels: { color: '#94a3b8' } } }
  };

  return (
    <div className="p-6 pt-24 max-w-6xl mx-auto text-dark-text min-h-screen relative z-10">
      <h1 className="text-3xl font-bold mb-8">Your Analytics</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="glass-dark p-6 rounded-2xl h-80">
          <h3 className="text-lg font-bold mb-4">No-Show Trend (8 Weeks)</h3>
          <div className="h-64"><Line data={lineData} options={chartOptions} /></div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="glass-dark p-6 rounded-2xl h-80">
          <h3 className="text-lg font-bold mb-4">Status Breakdown</h3>
          <div className="h-64"><Doughnut data={donutData} options={donutOptions} /></div>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="glass-dark p-6 rounded-2xl h-96">
        <h3 className="text-lg font-bold mb-4">Peak Appointment Hours</h3>
        <div className="h-72"><Bar data={barData} options={chartOptions} /></div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 pb-10">
        <div className="glass-dark p-6 rounded-2xl border-l-4 border-l-primary">
          <h4 className="font-bold text-white mb-2">Insight</h4>
          <p className="text-dark-muted">You tend to miss Monday morning appointments. Consider scheduling for afternoons.</p>
        </div>
        <div className="glass-dark p-6 rounded-2xl border-l-4 border-l-secondary">
          <h4 className="font-bold text-white mb-2">Insight</h4>
          <p className="text-dark-muted">Your best attendance is on Wednesday afternoons. Great job!</p>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;
