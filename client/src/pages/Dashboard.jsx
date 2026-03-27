import React, { useEffect, useState } from 'react';
import { LayoutDashboard, FolderKanban, FileText, Clock, AlertTriangle } from 'lucide-react';
import api from '../api';
import { format } from 'date-fns';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalProjects: 0,
    activePermits: 0,
    pendingApprovals: 0,
    upcomingDeadlines: 0
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [projectsRes, permitsRes, inspecRes] = await Promise.all([
          api.get('/projects'),
          api.get('/permits'),
          api.get('/inspections')
        ]);

        const projects = projectsRes.data;
        const permits = permitsRes.data;
        const inspections = inspecRes.data;

        // Calculate stats
        const activePermits = permits.filter(p => !['Approved', 'Rejected', 'Expired'].includes(p.status));
        const pendingApprovals = permits.filter(p => p.status === 'Submitted' || p.status === 'Under Review');
        
        // Find upcoming deadlines (expiring in next 30 days)
        const now = new Date();
        const thirtyDaysFromNow = new Date();
        thirtyDaysFromNow.setDate(now.getDate() + 30);
        
        const upcomingDeadlines = permits.filter(p => {
          if (!p.expiration_date) return false;
          const expDate = new Date(p.expiration_date);
          return expDate >= now && expDate <= thirtyDaysFromNow;
        });

        // Generate mock recent activity from latest permits and inspections
        const activity = [
          ...permits.slice(0, 3).map(p => ({
            id: `p-${p.id}`,
            text: `Permit "${p.name}" status updated to ${p.status}`,
            date: p.submission_date || new Date().toISOString(),
            type: 'permit'
          })),
          ...inspections.slice(0, 2).map(i => ({
            id: `i-${i.id}`,
            text: `Inspection scheduled for ${i.permit_name} on ${i.date}`,
            date: i.date,
            type: 'inspection'
          }))
        ].sort((a, b) => new Date(b.date) - new Date(a.date));

        setStats({
          totalProjects: projects.length,
          activePermits: activePermits.length,
          pendingApprovals: pendingApprovals.length,
          upcomingDeadlines: upcomingDeadlines.length
        });
        setRecentActivity(activity.slice(0, 5));
        setLoading(false);
      } catch (err) {
        console.error('Failed to load dashboard data', err);
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) return <div className="p-8 text-center text-slate-500">Loading dashboard...</div>;

  const statCards = [
    { title: 'Total Projects', value: stats.totalProjects, icon: FolderKanban, color: 'bg-blue-500' },
    { title: 'Active Permits', value: stats.activePermits, icon: FileText, color: 'bg-amber-500' },
    { title: 'Pending Approvals', value: stats.pendingApprovals, icon: Clock, color: 'bg-purple-500' },
    { title: 'Upcoming Deadlines', value: stats.upcomingDeadlines, icon: AlertTriangle, color: 'bg-rose-500' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <div key={index} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">{stat.title}</p>
                <h3 className="text-3xl font-bold text-slate-800">{stat.value}</h3>
              </div>
              <div className={`${stat.color} p-3 rounded-lg text-white shadow-sm`}>
                <stat.icon size={24} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
            <Clock className="w-5 h-5 mr-2 text-slate-400" />
            Recent Activity
          </h3>
          <div className="space-y-4">
            {recentActivity.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">No recent activity.</p>
            ) : (
              recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-start space-x-3 p-3 hover:bg-slate-50 rounded-lg transition-colors">
                  <div className={`mt-0.5 w-2 h-2 rounded-full ${activity.type === 'permit' ? 'bg-blue-500' : 'bg-amber-500'}`}></div>
                  <div>
                    <p className="text-sm font-medium text-slate-700">{activity.text}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {activity.date ? format(new Date(activity.date), 'MMM dd, yyyy') : 'Recently'}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
            <AlertTriangle className="w-5 h-5 mr-2 text-slate-400" />
            Priority Deadlines
          </h3>
          <p className="text-sm text-slate-500 text-center py-8">
            {stats.upcomingDeadlines > 0 
              ? `You have ${stats.upcomingDeadlines} deadlines approaching within 30 days.` 
              : "No immediate deadlines approaching. You're all caught up!"}
          </p>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
