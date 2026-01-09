// Logout functionality
document.getElementById('logoutBtn').addEventListener('click', async () => {
    try {
        const response = await fetch('/api/logout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });

        const data = await response.json();
        if (data.success) {
            window.location.href = '/auth';
        }
    } catch (error) {
        console.error('Logout error:', error);
    }
});

// Load dashboard stats
async function loadStats() {
    try {
        const response = await fetch('/api/dashboard/stats');
        const data = await response.json();

        document.getElementById('daysMember').textContent = data.days_member + ' 天';
        document.getElementById('loginStreak').textContent = data.login_streak + ' 天';
        document.getElementById('totalActivity').textContent = data.total_activity;
        document.getElementById('achievements').textContent = data.achievements;
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Load chart data and create charts
async function loadCharts() {
    try {
        const response = await fetch('/api/dashboard/charts');
        const data = await response.json();

        // Activity  Chart (Line)
        const activityCtx = document.getElementById('activityChart');
        if (activityCtx) {
            new Chart(activityCtx, {
                type: 'line',
                data: {
                    labels: ['週一', '週二', '週三', '週四', '週五', '週六', '週日'],
                    datasets: [{
                        label: '活動次數',
                        data: data.activity_trend || [3, 5, 2, 8, 4, 6, 7],
                        borderColor: 'hsl(260, 100%, 65%)',
                        backgroundColor: 'rgba(138, 43, 226, 0.1)',
                        borderWidth: 3,
                        tension: 0.4,
                        fill: true
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    plugins: {
                        legend: {
                            labels: { color: '#fff' }
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: { color: '#aaa' },
                            grid: { color: 'rgba(255, 255, 255, 0.1)' }
                        },
                        x: {
                            ticks: { color: '#aaa' },
                            grid: { color: 'rgba(255, 255, 255, 0.1)' }
                        }
                    }
                }
            });
        }

        // Task Completion Chart (Doughnut)
        const taskCtx = document.getElementById('taskChart');
        if (taskCtx) {
            const taskData = data.task_completion || { completed: 15, pending: 5, in_progress: 3 };
            new Chart(taskCtx, {
                type: 'doughnut',
                data: {
                    labels: ['已完成', '待處理', '進行中'],
                    datasets: [{
                        data: [taskData.completed, taskData.pending, taskData.in_progress],
                        backgroundColor: [
                            'hsl(140, 70%, 55%)',
                            'hsl(0, 70%, 60%)',
                            'hsl(200, 100%, 60%)'
                        ],
                        borderWidth: 0
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: { color: '#fff', padding: 15 }
                        }
                    }
                }
            });
        }
    } catch (error) {
        console.error('Error loading charts:', error);
    }
}

// Initialize
loadStats();
loadCharts();
