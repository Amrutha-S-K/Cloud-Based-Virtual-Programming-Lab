from flask_sqlalchemy import SQLAlchemy
from flask_wtf.csrf import CSRFProtect

# Database extension
db = SQLAlchemy()

# CSRF protection
csrf = CSRFProtect()