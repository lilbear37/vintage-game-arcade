// Logout
document.getElementById('logoutBtn').addEventListener('click', async () => {
    try {
        const response = await fetch('/api/logout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        const data = await response.json();
        if (data.success) window.location.href = '/auth';
    } catch (error) {
        console.error('Logout error:', error);
    }
});

// Load admin stats
async function loadStats() {
    try {
        const response = await fetch('/api/admin/stats');
        const data = await response.json();

        document.getElementById('totalUsers').textContent = data.total_users;
        document.getElementById('activeUsers').textContent = data.active_users;
        document.getElementById('newUsers').textContent = data.new_users_week;
        document.getElementById('recentLogins').textContent = data.recent_logins;
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Load charts
async function loadCharts() {
    try {
        const response = await fetch('/api/dashboard/charts');
        const data = await response.json();

        // Registration Trend Chart
        const regCtx = document.getElementById('registrationChart');
        if (regCtx && data.registration_trend) {
            const dates = data.registration_trend.map(d => new Date(d.date).toLocaleDateString('zh-TW', { month: 'short', day: 'numeric' }));
            const counts = data.registration_trend.map(d => d.count);

            new Chart(regCtx, {
                type: 'line',
                data: {
                    labels: dates,
                    datasets: [{
                        label: '新用戶',
                        data: counts,
                        borderColor: 'hsl(260, 100%, 65%)',
                        backgroundColor: 'rgba(138, 43, 226, 0.1)',
                        borderWidth: 3,
                        tension: 0.4,
                        fill: true
                    }]
                },
                options: {
                    responsive: true,
                    plugins: { legend: { labels: { color: '#fff' } } },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: { color: '#aaa', stepSize: 1 },
                            grid: { color: 'rgba(255, 255, 255, 0.1)' }
                        },
                        x: {
                            ticks: { color: '#aaa', maxRotation: 45 },
                            grid: { color: 'rgba(255, 255, 255, 0.1)' }
                        }
                    }
                }
            });
        }

        // Role Distribution Chart
        const roleCtx = document.getElementById('roleChart');
        if (roleCtx && data.role_distribution) {
            new Chart(roleCtx, {
                type: 'doughnut',
                data: {
                    labels: ['管理員', '普通用戶'],
                    datasets: [{
                        data: [data.role_distribution.admins, data.role_distribution.users],
                        backgroundColor: ['hsl(260, 100%, 65%)', 'hsl(200, 100%, 60%)'],
                        borderWidth: 0
                    }]
                },
                options: {
                    responsive: true,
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

// Refresh stats button
document.getElementById('refreshStats')?.addEventListener('click', () => {
    loadStats();
    loadCharts();
});

// Initialize
loadStats();
loadCharts();
