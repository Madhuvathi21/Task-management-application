import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
} from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';
import {
  CheckSquare,
  Clock,
  AlertTriangle,
  PlayCircle,
  Users,
  CheckCircle2,
  TrendingUp,
  BarChart3,
  PieChart,
} from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

export default function Dashboard({ tasks = [], users = [] }) {
  const totalTasks = tasks.length;

  const statusCounts = tasks.reduce(
    (acc, task) => {
      const status = task.status || 'TODO';
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    },
    { TODO: 0, IN_PROGRESS: 0, IN_REVIEW: 0, DONE: 0 }
  );

  const priorityCounts = tasks.reduce(
    (acc, task) => {
      const p = task.priority || 'MEDIUM';
      acc[p] = (acc[p] || 0) + 1;
      return acc;
    },
    { LOW: 0, MEDIUM: 0, HIGH: 0, URGENT: 0 }
  );

  const overdueCount = tasks.filter((task) => {
    if (task.status === 'DONE' || !task.dueDate) return false;
    const dueDate = new Date(task.dueDate);
    dueDate.setHours(23, 59, 59, 999);
    return dueDate < new Date();
  }).length;

  const completionRate = totalTasks > 0 ? Math.round((statusCounts.DONE / totalTasks) * 100) : 0;

  // Status Doughnut Chart
  const statusData = {
    labels: ['To Do', 'In Progress', 'In Review', 'Done'],
    datasets: [
      {
        data: [
          statusCounts.TODO,
          statusCounts.IN_PROGRESS,
          statusCounts.IN_REVIEW,
          statusCounts.DONE,
        ],
        backgroundColor: [
          '#94a3b8',
          '#38bdf8',
          '#fb923c',
          '#34d399',
        ],
        borderColor: '#0f172a',
        borderWidth: 2,
      },
    ],
  };

  const statusOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#94a3b8',
          font: {
            family: "'Plus Jakarta Sans', sans-serif",
            size: 11,
          },
          padding: 14,
        },
      },
    },
    cutout: '70%',
  };

  // Priority Bar Chart
  const priorityData = {
    labels: ['Low', 'Medium', 'High', 'Urgent'],
    datasets: [
      {
        label: 'Tasks',
        data: [
          priorityCounts.LOW,
          priorityCounts.MEDIUM,
          priorityCounts.HIGH,
          priorityCounts.URGENT,
        ],
        backgroundColor: [
          'rgba(56, 189, 248, 0.7)',
          'rgba(251, 191, 36, 0.7)',
          'rgba(249, 115, 22, 0.7)',
          'rgba(239, 68, 68, 0.7)',
        ],
        borderColor: [
          '#38bdf8',
          '#fbbf24',
          '#f97316',
          '#ef4444',
        ],
        borderWidth: 1.5,
        borderRadius: 8,
      },
    ],
  };

  const priorityOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: {
          color: '#94a3b8',
          font: { family: "'Plus Jakarta Sans', sans-serif" },
        },
      },
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(255, 255, 255, 0.05)' },
        ticks: {
          color: '#94a3b8',
          stepSize: 1,
          font: { family: "'Plus Jakarta Sans', sans-serif" },
        },
      },
    },
  };

  const getInitials = (name) => {
    if (!name) return '?';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Metrics Row */}
      <div className="dashboard-grid">
        <div className="metric-card glass-panel">
          <div className="metric-icon-box" style={{ background: 'rgba(56, 189, 248, 0.12)', color: '#38bdf8' }}>
            <CheckSquare size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-value">{totalTasks}</span>
            <span className="metric-label">Total Tasks</span>
          </div>
        </div>

        <div className="metric-card glass-panel">
          <div className="metric-icon-box" style={{ background: 'rgba(99, 102, 241, 0.12)', color: '#818cf8' }}>
            <PlayCircle size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-value">{statusCounts.IN_PROGRESS}</span>
            <span className="metric-label">In Progress</span>
          </div>
        </div>

        <div className="metric-card glass-panel">
          <div className="metric-icon-box" style={{ background: 'rgba(52, 211, 153, 0.12)', color: '#34d399' }}>
            <CheckCircle2 size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-value">{statusCounts.DONE}</span>
            <span className="metric-label">Completed</span>
          </div>
        </div>

        <div className="metric-card glass-panel">
          <div className="metric-icon-box" style={{ background: 'rgba(239, 68, 68, 0.12)', color: '#ef4444' }}>
            <AlertTriangle size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-value">{overdueCount}</span>
            <span className="metric-label">Overdue Tasks</span>
          </div>
        </div>
      </div>

      {/* Completion Rate Progress Banner */}
      <div className="progress-banner-card glass-panel">
        <div className="progress-banner-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TrendingUp size={18} color="var(--accent-primary)" />
            <span style={{ fontWeight: 700, fontSize: '14px' }}>Project Completion Rate</span>
          </div>
          <span style={{ fontWeight: 800, fontSize: '16px', color: 'var(--accent-primary)' }}>
            {completionRate}%
          </span>
        </div>
        <div className="progress-bar-track">
          <div className="progress-bar-fill" style={{ width: `${completionRate}%` }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-muted)' }}>
          <span>{statusCounts.DONE} of {totalTasks} tasks resolved</span>
          <span>{totalTasks - statusCounts.DONE} tasks remaining</span>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="dashboard-charts-grid">
        {/* Priority Bar Chart */}
        <div className="chart-panel glass-panel">
          <h2 className="chart-title">
            <BarChart3 size={16} color="var(--accent-primary)" /> Tasks by Priority
          </h2>
          <div className="chart-container">
            <Bar data={priorityData} options={priorityOptions} />
          </div>
        </div>

        {/* Status Doughnut Chart */}
        <div className="chart-panel glass-panel">
          <h2 className="chart-title">
            <PieChart size={16} color="var(--accent-primary)" /> Task Status Distribution
          </h2>
          <div className="chart-container">
            <Doughnut data={statusData} options={statusOptions} />
          </div>
        </div>
      </div>

      {/* Team Member Workload Breakdown */}
      <div className="glass-panel" style={{ padding: '20px' }}>
        <h2 className="chart-title" style={{ marginBottom: '16px' }}>
          <Users size={16} color="var(--accent-primary)" /> Active Team Member Workloads
        </h2>

        {users.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
            No registered team members yet.
          </div>
        ) : (
          <div className="team-workload-grid">
            {users.map((u) => {
              const userTasks = tasks.filter((t) => t.assigneeId === u.id);
              const doneTasks = userTasks.filter((t) => t.status === 'DONE').length;
              const inProgressTasks = userTasks.filter((t) => t.status === 'IN_PROGRESS').length;

              return (
                <div key={u.id} className="team-member-chip">
                  <div
                    className="avatar-bubble"
                    style={{ backgroundColor: u.avatarColor || '#38bdf8' }}
                  >
                    {getInitials(u.name)}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, minWidth: 0 }}>
                    <span style={{ fontWeight: 600, fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {u.name}
                    </span>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {u.role || 'Member'} • {userTasks.length} task{userTasks.length === 1 ? '' : 's'} ({doneTasks} done)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
