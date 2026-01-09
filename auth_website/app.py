from flask import Flask, render_template, request, jsonify, redirect, url_for, flash
from flask_login import LoginManager, login_user, logout_user, login_required, current_user
from models import db, User
from admin_required import admin_required
from datetime import datetime, timedelta
import os

app = Flask(__name__)
app.config['SECRET_KEY'] = os.urandom(24).hex()
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///users.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Initialize extensions
db.init_app(app)
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'auth_page'

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# Create database tables
with app.app_context():
    db.create_all()
    # Create default admin if not exists
    admin = User.query.filter_by(username='admin').first()
    if not admin:
        admin = User(username='admin', email='admin@example.com', role='admin')
        admin.set_password('admin123')
        db.session.add(admin)
        db.session.commit()
        print("Default admin created: username=admin, password=admin123")

# ==================== PUBLIC ROUTES ====================
@app.route('/')
def index():
    """Public landing page"""
    return render_template('public.html')

@app.route('/auth')
def auth_page():
    """Serve the login/registration page"""
    if current_user.is_authenticated:
        if current_user.is_admin():
            return redirect(url_for('admin_dashboard'))
        return redirect(url_for('dashboard'))
    return render_template('auth.html')

# ==================== USER ROUTES ====================
@app.route('/landing')
@login_required
def landing():
    """Serve the landing page (requires login)"""
    return render_template('landing.html', user=current_user)

@app.route('/dashboard')
@login_required
def dashboard():
    """User dashboard with interactive charts"""
    return render_template('dashboard.html', user=current_user)

@app.route('/games')
@login_required
def games():
    """Vintage games arcade (requires login)"""
    return render_template('games.html', user=current_user)

# ==================== ADMIN ROUTES ====================
@app.route('/admin')
@login_required
@admin_required
def admin_home():
    """Admin panel home - redirect to dashboard"""
    return redirect(url_for('admin_dashboard'))

@app.route('/admin/dashboard')
@login_required
@admin_required
def admin_dashboard():
    """Admin dashboard with statistics"""
    return render_template('admin/dashboard.html', user=current_user)

@app.route('/admin/users')
@login_required
@admin_required
def admin_users():
    """User management page"""
    return render_template('admin/users.html', user=current_user)

# ==================== API ENDPOINTS ====================
@app.route('/api/register', methods=['POST'])
def register():
    """Register a new user"""
    try:
        data = request.get_json()
        username = data.get('username', '').strip()
        password = data.get('password', '')
        email = data.get('email', '').strip()
        
        # Validation
        if not username or not password:
            return jsonify({'success': False, 'message': '用戶名和密碼不能為空'}), 400
        
        if len(username) < 3:
            return jsonify({'success': False, 'message': '用戶名至少需要3個字符'}), 400
        
        if len(password) < 6:
            return jsonify({'success': False, 'message': '密碼至少需要6個字符'}), 400
        
        # Check if user already exists
        if User.query.filter_by(username=username).first():
            return jsonify({'success': False, 'message': '用戶名已存在'}), 400
        
        if email and User.query.filter_by(email=email).first():
            return jsonify({'success': False, 'message': '電子郵件已被使用'}), 400
        
        # Create new user
        user = User(username=username, email=email if email else None)
        user.set_password(password)
        
        db.session.add(user)
        db.session.commit()
        
        # Log the user in
        login_user(user)
        user.update_last_login()
        
        return jsonify({'success': True, 'message': '註冊成功！'}), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'註冊失敗: {str(e)}'}), 500

@app.route('/api/login', methods=['POST'])
def login():
    """Login an existing user"""
    try:
        data = request.get_json()
        username = data.get('username', '').strip()
        password = data.get('password', '')
        
        if not username or not password:
            return jsonify({'success': False, 'message': '請輸入用戶名和密碼'}), 400
        
        # Find user
        user = User.query.filter_by(username=username).first()
        
        if not user or not user.check_password(password):
            return jsonify({'success': False, 'message': '用戶名或密碼錯誤'}), 401
        
        if not user.is_active:
            return jsonify({'success': False, 'message': '帳戶已被停用'}), 403
        
        # Log the user in
        login_user(user)
        user.update_last_login()
        
        # Redirect based on role
        redirect_url = '/admin/dashboard' if user.is_admin() else '/dashboard'
        
        return jsonify({
            'success': True, 
            'message': '登入成功！',
            'redirect': redirect_url,
            'is_admin': user.is_admin()
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'登入失敗: {str(e)}'}), 500

@app.route('/api/logout', methods=['POST'])
@login_required
def logout():
    """Logout the current user"""
    logout_user()
    return jsonify({'success': True, 'message': '已登出'}), 200

@app.route('/api/user', methods=['GET'])
@login_required
def get_user():
    """Get current user information"""
    return jsonify({
        'username': current_user.username,
        'email': current_user.email,
        'role': current_user.role,
        'is_admin': current_user.is_admin(),
        'created_at': current_user.created_at.strftime('%Y-%m-%d')
    })

# ==================== ADMIN API ENDPOINTS ====================
@app.route('/api/admin/stats', methods=['GET'])
@login_required
@admin_required
def admin_stats():
    """Get admin statistics"""
    total_users = User.query.count()
    active_users = User.query.filter_by(is_active=True).count()
    admin_users = User.query.filter_by(role='admin').count()
    
    # Users registered in last 7 days
    week_ago = datetime.utcnow() - timedelta(days=7)
    new_users = User.query.filter(User.created_at >= week_ago).count()
    
    # Users logged in recently (last 24 hours)
    day_ago = datetime.utcnow() - timedelta(days=1)
    recent_logins = User.query.filter(User.last_login >= day_ago).count()
    
    return jsonify({
        'total_users': total_users,
        'active_users': active_users,
        'inactive_users': total_users - active_users,
        'admin_users': admin_users,
        'new_users_week': new_users,
        'recent_logins': recent_logins
    })

@app.route('/api/admin/users', methods=['GET'])
@login_required
@admin_required
def get_all_users():
    """Get all users (admin only)"""
    users = User.query.all()
    return jsonify({
        'users': [{
            'id': u.id,
            'username': u.username,
            'email': u.email,
            'role': u.role,
            'is_active': u.is_active,
            'created_at': u.created_at.strftime('%Y-%m-%d %H:%M'),
            'last_login': u.last_login.strftime('%Y-%m-%d %H:%M') if u.last_login else '從未登入'
        } for u in users]
    })

@app.route('/api/admin/users/<int:user_id>', methods=['GET'])
@login_required
@admin_required
def get_user_by_id(user_id):
    """Get specific user details"""
    user = User.query.get_or_404(user_id)
    return jsonify({
        'id': user.id,
        'username': user.username,
        'email': user.email,
        'role': user.role,
        'is_active': user.is_active,
        'created_at': user.created_at.strftime('%Y-%m-%d %H:%M'),
        'last_login': user.last_login.strftime('%Y-%m-%d %H:%M') if user.last_login else None
    })

@app.route('/api/admin/users/<int:user_id>', methods=['PUT'])
@login_required
@admin_required
def update_user(user_id):
    """Update user information"""
    try:
        user = User.query.get_or_404(user_id)
        data = request.get_json()
        
        # Don't allow changing your own admin status
        if user.id == current_user.id and 'role' in data:
            return jsonify({'success': False, 'message': '不能修改自己的角色'}), 400
        
        if 'email' in data:
            user.email = data['email']
        if 'role' in data and data['role'] in ['user', 'admin']:
            user.role = data['role']
        if 'is_active' in data:
            user.is_active = data['is_active']
        
        db.session.commit()
        return jsonify({'success': True, 'message': '用戶更新成功'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/admin/users/<int:user_id>', methods=['DELETE'])
@login_required
@admin_required
def delete_user(user_id):
    """Delete a user"""
    try:
        user = User.query.get_or_404(user_id)
        
        # Don't allow deleting yourself
        if user.id == current_user.id:
            return jsonify({'success': False, 'message': '不能刪除自己的帳戶'}), 400
        
        db.session.delete(user)
        db.session.commit()
        return jsonify({'success': True, 'message': '用戶已刪除'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

# ==================== DASHBOARD API ENDPOINTS ====================
@app.route('/api/dashboard/stats', methods=['GET'])
@login_required
def dashboard_stats():
    """Get dashboard statistics for current user"""
    # Calculate days since joining
    days_member = (datetime.utcnow() - current_user.created_at).days
    
    # Calculate login streak (simplified - just check if logged in recently)
    login_streak = 1 if current_user.last_login else 0
    
    return jsonify({
        'username': current_user.username,
        'email': current_user.email,
        'days_member': days_member,
        'login_streak': login_streak,
        'total_activity': 42,  # Placeholder
        'achievements': 5  # Placeholder
    })

@app.route('/api/dashboard/charts', methods=['GET'])
@login_required
def dashboard_charts():
    """Get chart data for dashboard"""
    # For admin, show all users data
    if current_user.is_admin():
        # User registration trend (last 30 days)
        registration_data = []
        for i in range(30, 0, -1):
            date = datetime.utcnow() - timedelta(days=i)
            count = User.query.filter(
                db.func.date(User.created_at) == date.date()
            ).count()
            registration_data.append({
                'date': date.strftime('%Y-%m-%d'),
                'count': count
            })
        
        # User role distribution
        admin_count = User.query.filter_by(role='admin').count()
        user_count = User.query.filter_by(role='user').count()
        
        return jsonify({
            'registration_trend': registration_data,
            'role_distribution': {
                'admins': admin_count,
                'users': user_count
            },
            'activity_data': [12, 19, 15, 25, 22, 30, 28]  # Placeholder weekly data
        })
    else:
        # Regular user gets personal activity data
        return jsonify({
            'activity_trend': [3, 5, 2, 8, 4, 6, 7],  # Placeholder
            'task_completion': {
                'completed': 15,
                'pending': 5,
                'in_progress': 3
            }
        })

if __name__ == '__main__':
    app.run(debug=True, port=5000)
