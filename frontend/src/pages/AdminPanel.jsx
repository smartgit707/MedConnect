import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Skeleton from '../components/Skeleton';
import SearchBar from '../components/SearchBar';
import { useSocket } from '../context/SocketContext';
import { Download } from 'lucide-react';
import axios from 'axios';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend);

const AdminPanel = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);
  const [appointments, setAppointments] = useState([]);
  
  const [page, setPage] = useState(1);
  const rowsPerPage = 10;

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, apptsRes] = await import('axios').then(m => Promise.all([
        m.default.get('/analytics/admin'),
        m.default.get('/appointments/all')
      ]));

      const peakHourMatrix = statsRes.data.peakHourMatrix || {};
      let maxHour = null;
      let maxCount = -1;
      for (const [key, count] of Object.entries(peakHourMatrix)) {
        if (count > maxCount) {
          maxCount = count;
          maxHour = key.split('-')[0];
        }
      }
      
      const mostMissedHour = maxHour !== null 
        ? new Date(0,0,0, parseInt(maxHour)).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) 
        : 'N/A';

      setStats({
        totalUsers: statsRes.data.totalUsers,
        totalAppointments: statsRes.data.totalAppointments,
        noShowRate: statsRes.data.overallNoShowRate,
        mostMissedHour
      });
      setAppointments(apptsRes.data);
    } catch (err) {
      setError('Failed to fetch admin data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const { socket, lastMessage } = useSocket();

  useEffect(() => {
    if (lastMessage) {
      fetchAdminData();
    }
  }, [lastMessage]);

  const handlePDFDownload = async (id) => {
    try {
      const response = await axios.get(`/appointments/${id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `admin-prescription-${id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (error) {
      console.error('Error downloading PDF', error);
      alert('Could not download PDF. Please try again.');
    }
  };

  const exportCSV = () => {
    const headers = ['Student', 'Doctor', 'Date', 'Status', 'Risk Score'];
    const rows = appointments.map(a => [a.student, a.doctor, a.date, a.status, a.riskScore]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'appointments_export.csv');
    document.body.appendChild(link);
    link.click();
  };

  if (loading) return <div className="p-6 pt-24 max-w-7xl mx-auto"><Skeleton className="h-32 w-full rounded-2xl mb-6" /><Skeleton className="h-96 w-full rounded-2xl" /></div>;
  if (error) return <div className="p-6 pt-24 text-center text-red-400"><p>{error}</p></div>;

  const paginatedAppts = appointments.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  return (
    <div className="p-6 pt-24 max-w-7xl mx-auto text-dark-text min-h-screen relative z-10 pb-10">
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        
        <div className="flex-1 w-full md:max-w-md px-4">
          <SearchBar 
            data={appointments} 
            searchKeys={['student', 'doctor', 'status']} 
            placeholder="Search students or doctors..." 
            onSelect={(item) => console.log('Selected from admin search:', item)}
          />
        </div>

        <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={exportCSV} className="px-4 py-2 bg-dark-surface border border-dark-border text-white rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-white/5 transition-colors whitespace-nowrap">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
          Export CSV
        </motion.button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Users', value: stats.totalUsers, color: 'text-primary' },
          { label: 'Appointments', value: stats.totalAppointments, color: 'text-secondary' },
          { label: 'No-Show Rate', value: stats.noShowRate, color: 'text-red-400' },
          { label: 'Most Missed', value: stats.mostMissedHour, color: 'text-orange-400' }
        ].map((s, i) => (
          <div key={i} className="glass-dark p-6 rounded-2xl text-center">
            <p className="text-dark-muted text-sm mb-1">{s.label}</p>
            <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="glass-dark rounded-2xl overflow-hidden mb-8 border border-dark-border">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-dark-surface/50 text-dark-muted text-sm uppercase tracking-wider border-b border-dark-border">
                <th className="p-4 font-medium">Student</th>
                <th className="p-4 font-medium">Doctor</th>
                <th className="p-4 font-medium">Date</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium">Risk Score</th>
                <th className="p-4 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {paginatedAppts.map((a) => (
                <tr key={a.id} className="border-b border-dark-border/50 hover:bg-white/5 transition-colors">
                  <td className="p-4 text-white font-medium">{a.student}</td>
                  <td className="p-4 text-dark-muted">{a.doctor}</td>
                  <td className="p-4 text-dark-muted">{a.date}</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${a.status === 'booked' ? 'bg-primary/20 text-primary' : 'bg-red-500/20 text-red-400'}`}>
                      {a.status}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${a.riskScore === 'low' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                      {a.riskScore}
                    </span>
                  </td>
                  <td className="p-4">
                    <button 
                      onClick={() => handlePDFDownload(a.id)}
                      className="text-primary hover:text-white flex items-center gap-1 text-xs"
                    >
                      <Download size={14} /> PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="p-4 flex justify-between items-center bg-dark-surface/30">
          <span className="text-sm text-dark-muted">Page {page} of {Math.ceil(appointments.length / rowsPerPage)}</span>
          <div className="flex gap-2">
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1 bg-dark-surface border border-dark-border rounded disabled:opacity-50 hover:bg-white/5 transition-colors">Prev</button>
            <button disabled={page === Math.ceil(appointments.length / rowsPerPage)} onClick={() => setPage(p => p + 1)} className="px-3 py-1 bg-dark-surface border border-dark-border rounded disabled:opacity-50 hover:bg-white/5 transition-colors">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
