from functools import wraps
from flask import redirect, url_for, flash
from flask_login import current_user

def admin_required(f):
    """
    Decorator to require admin role for access to a route.
    Usage: @admin_required
    """
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if not current_user.is_authenticated:
            return redirect(url_for('auth_page'))
        if not current_user.is_admin():
            flash('您沒有權限訪問此頁面', 'error')
            return redirect(url_for('landing'))
        return f(*args, **kwargs)
    return decorated_function
