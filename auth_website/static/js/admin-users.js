let usersTable;

// Initialize DataTable
async function initTable() {
    try {
        const response = await fetch('/api/admin/users');
        const data = await response.json();

        usersTable = $('#usersTable').DataTable({
            data: data.users,
            columns: [
                { data: 'id' },
                { data: 'username' },
                { data: 'email' },
                {
                    data: 'role',
                    render: (data) => `<span class="badge badge-${data}">${data === 'admin' ? '管理員' : '用戶'}</span>`
                },
                {
                    data: 'is_active',
                    render: (data) => `<span class="badge badge-${data ? 'active' : 'inactive'}">${data ? '啟用' : '停用'}</span>`
                },
                { data: 'created_at' },
                { data: 'last_login' },
                {
                    data: null,
                    render: (data) => `
                        <button class="btn-edit" onclick="editUser(${data.id})">編輯</button>
                        <button class="btn-delete" onclick="deleteUser(${data.id}, '${data.username}')">刪除</button>
                    `
                }
            ],
            pageLength: 10,
            order: [[0, 'desc']]
        });
    } catch (error) {
        console.error('Error loading users:', error);
    }
}

// Edit user
async function editUser(userId) {
    try {
        const response = await fetch(`/api/admin/users/${userId}`);
        const user = await response.json();

        document.getElementById('editUserId').value = user.id;
        document.getElementById('editEmail').value = user.email || '';
        document.getElementById('editRole').value = user.role;
        document.getElementById('editActive').checked = user.is_active;

        document.getElementById('editModal').style.display = 'block';
    } catch (error) {
        console.error('Error loading user:', error);
        alert('載入用戶失敗');
    }
}

// Save edited user
document.getElementById('editForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const userId = document.getElementById('editUserId').value;
    const data = {
        email: document.getElementById('editEmail').value,
        role: document.getElementById('editRole').value,
        is_active: document.getElementById('editActive').checked
    };

    try {
        const response = await fetch(`/api/admin/users/${userId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await response.json();
        if (result.success) {
            alert(result.message);
            closeModal();
            usersTable.destroy();
            initTable();
        } else {
            alert(result.message);
        }
    } catch (error) {
        console.error('Error updating user:', error);
        alert('更新用戶失敗');
    }
});

// Delete user
async function deleteUser(userId, username) {
    if (!confirm(`確定要刪除用戶 "${username}" 嗎？此操作無法撤銷。`)) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/users/${userId}`, {
            method: 'DELETE'
        });

        const result = await response.json();
        if (result.success) {
            alert(result.message);
            usersTable.destroy();
            initTable();
        } else {
            alert(result.message);
        }
    } catch (error) {
        console.error('Error deleting user:', error);
        alert('刪除用戶失敗');
    }
}

// Close modal
function closeModal() {
    document.getElementById('editModal').style.display = 'none';
}

// Modal close button
document.querySelector('.close').addEventListener('click', closeModal);

// Close modal on outside click
window.addEventListener('click', (e) => {
    const modal = document.getElementById('editModal');
    if (e.target === modal) {
        closeModal();
    }
});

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

// Initialize
initTable();
