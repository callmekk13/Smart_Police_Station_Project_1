from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime

db = SQLAlchemy()

class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), nullable=False)  # citizen, officer, admin
    full_name = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(20), nullable=True)
    address = db.Column(db.String(255), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    officer_profile = db.relationship('Officer', backref='user', uselist=False, cascade="all, delete-orphan")
    firs = db.relationship('FIR', backref='citizen', foreign_keys='FIR.citizen_id')
    complaints = db.relationship('Complaint', backref='citizen', foreign_keys='Complaint.citizen_id')
    feedbacks = db.relationship('CitizenFeedback', backref='citizen')
    sos_alerts = db.relationship('SOSAlert', backref='citizen')
    chats = db.relationship('ChatHistory', backref='user')

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'role': self.role,
            'full_name': self.full_name,
            'phone': self.phone,
            'address': self.address,
            'created_at': self.created_at.isoformat()
        }


class PoliceStation(db.Model):
    __tablename__ = 'police_stations'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), unique=True, nullable=False)
    address = db.Column(db.String(255), nullable=False)
    contact_number = db.Column(db.String(20), nullable=False)
    email = db.Column(db.String(120), nullable=False)
    jurisdiction_area = db.Column(db.String(100), nullable=False)
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)

    # Relationships
    officers = db.relationship('Officer', backref='police_station')
    firs = db.relationship('FIR', backref='police_station')

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'address': self.address,
            'contact_number': self.contact_number,
            'email': self.email,
            'jurisdiction_area': self.jurisdiction_area,
            'latitude': self.latitude,
            'longitude': self.longitude
        }


class Officer(db.Model):
    __tablename__ = 'officers'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), unique=True, nullable=False)
    police_station_id = db.Column(db.Integer, db.ForeignKey('police_stations.id', ondelete='SET NULL'), nullable=True)
    rank = db.Column(db.String(50), nullable=False)
    department = db.Column(db.String(50), nullable=False)
    status = db.Column(db.String(20), default='active')  # active, on_duty, off_duty, suspended

    # Relationships
    duty_schedules = db.relationship('DutySchedule', backref='officer', cascade="all, delete-orphan")
    assigned_complaints = db.relationship('Complaint', backref='assigned_officer')
    patrol_routes = db.relationship('PatrolRoute', backref='officer')

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'police_station_id': self.police_station_id,
            'police_station_name': self.police_station.name if self.police_station else 'Unassigned',
            'rank': self.rank,
            'department': self.department,
            'status': self.status,
            'user': self.user.to_dict() if self.user else None
        }


class DutySchedule(db.Model):
    __tablename__ = 'duty_schedules'
    
    id = db.Column(db.Integer, primary_key=True)
    officer_id = db.Column(db.Integer, db.ForeignKey('officers.id', ondelete='CASCADE'), nullable=False)
    shift_start = db.Column(db.DateTime, nullable=False)
    shift_end = db.Column(db.DateTime, nullable=False)
    status = db.Column(db.String(20), default='assigned')  # assigned, active, completed
    notes = db.Column(db.String(255), nullable=True)

    def to_dict(self):
        return {
            'id': self.id,
            'officer_id': self.officer_id,
            'shift_start': self.shift_start.isoformat(),
            'shift_end': self.shift_end.isoformat(),
            'status': self.status,
            'notes': self.notes
        }


class FIR(db.Model):
    __tablename__ = 'firs'
    
    id = db.Column(db.Integer, primary_key=True)
    fir_number = db.Column(db.String(50), unique=True, nullable=False)
    citizen_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    police_station_id = db.Column(db.Integer, db.ForeignKey('police_stations.id'), nullable=False)
    category = db.Column(db.String(50), nullable=False)
    description = db.Column(db.Text, nullable=False)
    evidence_url = db.Column(db.String(255), nullable=True)
    status = db.Column(db.String(30), default='submitted')  # submitted, under_review, investigation_started, closed
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    updates = db.relationship('FIRUpdate', backref='fir', cascade="all, delete-orphan")

    def to_dict(self):
        return {
            'id': self.id,
            'fir_number': self.fir_number,
            'citizen_id': self.citizen_id,
            'citizen_name': self.citizen.full_name if self.citizen else 'Unknown',
            'police_station_id': self.police_station_id,
            'police_station_name': self.police_station.name if self.police_station else 'Unknown',
            'category': self.category,
            'description': self.description,
            'evidence_url': self.evidence_url,
            'status': self.status,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat(),
            'updates': [u.to_dict() for u in self.updates]
        }


class FIRUpdate(db.Model):
    __tablename__ = 'fir_updates'
    
    id = db.Column(db.Integer, primary_key=True)
    fir_id = db.Column(db.Integer, db.ForeignKey('firs.id', ondelete='CASCADE'), nullable=False)
    officer_id = db.Column(db.Integer, db.ForeignKey('officers.id'), nullable=False)
    update_text = db.Column(db.Text, nullable=False)
    status_at_update = db.Column(db.String(30), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'fir_id': self.fir_id,
            'officer_id': self.officer_id,
            'officer_name': self.fir.police_station.name if self.fir and self.fir.police_station else 'Officer',
            'update_text': self.update_text,
            'status_at_update': self.status_at_update,
            'created_at': self.created_at.isoformat()
        }


class Complaint(db.Model):
    __tablename__ = 'complaints'
    
    id = db.Column(db.Integer, primary_key=True)
    complaint_number = db.Column(db.String(50), unique=True, nullable=False)
    citizen_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)  # Null if anonymous
    category = db.Column(db.String(50), nullable=False)  # Traffic, Noise, Public Nuisance, Illegal Activities, Cyber, Civic Safety
    description = db.Column(db.Text, nullable=False)
    is_anonymous = db.Column(db.Boolean, default=False)
    evidence_url = db.Column(db.String(255), nullable=True)
    status = db.Column(db.String(20), default='submitted')  # submitted, assigned, resolved
    assigned_officer_id = db.Column(db.Integer, db.ForeignKey('officers.id'), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'complaint_number': self.complaint_number,
            'citizen_id': self.citizen_id,
            'citizen_name': 'Anonymous' if self.is_anonymous or not self.citizen else self.citizen.full_name,
            'category': self.category,
            'description': self.description,
            'is_anonymous': self.is_anonymous,
            'evidence_url': self.evidence_url,
            'status': self.status,
            'assigned_officer_id': self.assigned_officer_id,
            'assigned_officer_name': self.assigned_officer.user.full_name if self.assigned_officer and self.assigned_officer.user else 'Unassigned',
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }


class CrimeReport(db.Model):
    __tablename__ = 'crime_reports'
    
    id = db.Column(db.Integer, primary_key=True)
    reporter_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    category = db.Column(db.String(50), nullable=False)  # Theft, Robbery, Assault, Cyber Crime, Traffic Violations, Missing Persons
    description = db.Column(db.Text, nullable=False)
    date_committed = db.Column(db.DateTime, nullable=False)
    location_address = db.Column(db.String(255), nullable=False)
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'reporter_id': self.reporter_id,
            'category': self.category,
            'description': self.description,
            'date_committed': self.date_committed.isoformat(),
            'location_address': self.location_address,
            'latitude': self.latitude,
            'longitude': self.longitude,
            'created_at': self.created_at.isoformat()
        }


class SOSAlert(db.Model):
    __tablename__ = 'sos_alerts'
    
    id = db.Column(db.Integer, primary_key=True)
    citizen_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), default='active')  # active, dispatched, resolved
    type = db.Column(db.String(20), default='general')  # general, women_safety
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    resolved_at = db.Column(db.DateTime, nullable=True)

    def to_dict(self):
        return {
            'id': self.id,
            'citizen_id': self.citizen_id,
            'citizen_name': self.citizen.full_name if self.citizen else 'Unknown / Guest',
            'citizen_phone': self.citizen.phone if self.citizen else 'N/A',
            'latitude': self.latitude,
            'longitude': self.longitude,
            'status': self.status,
            'type': self.type,
            'created_at': self.created_at.isoformat(),
            'resolved_at': self.resolved_at.isoformat() if self.resolved_at else None
        }


class PublicAlert(db.Model):
    __tablename__ = 'public_alerts'
    
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text, nullable=False)
    priority = db.Column(db.String(20), default='medium')  # low, medium, high
    type = db.Column(db.String(20), default='emergency')  # emergency, traffic, weather, event, missing
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'description': self.description,
            'priority': self.priority,
            'type': self.type,
            'created_at': self.created_at.isoformat()
        }


class CitizenFeedback(db.Model):
    __tablename__ = 'citizen_feedback'
    
    id = db.Column(db.Integer, primary_key=True)
    citizen_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    feedback_type = db.Column(db.String(20), nullable=False)  # general, fir, complaint
    reference_id = db.Column(db.Integer, nullable=True)  # fir_id or complaint_id
    rating = db.Column(db.String(20), nullable=False)  # Excellent, Good, Average, Poor
    review_text = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'citizen_id': self.citizen_id,
            'citizen_name': self.citizen.full_name if self.citizen else 'Citizen',
            'feedback_type': self.feedback_type,
            'reference_id': self.reference_id,
            'rating': self.rating,
            'review_text': self.review_text,
            'created_at': self.created_at.isoformat()
        }


class PatrolRoute(db.Model):
    __tablename__ = 'patrol_routes'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    route_points = db.Column(db.Text, nullable=False)  # JSON text format
    risk_score = db.Column(db.Float, default=0.0)
    coverage_area = db.Column(db.String(100), nullable=True)
    officer_id = db.Column(db.Integer, db.ForeignKey('officers.id', ondelete='SET NULL'), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        import json
        try:
            points = json.loads(self.route_points)
        except Exception:
            points = []
        return {
            'id': self.id,
            'name': self.name,
            'route_points': points,
            'risk_score': self.risk_score,
            'coverage_area': self.coverage_area,
            'officer_id': self.officer_id,
            'officer_name': self.officer.user.full_name if self.officer and self.officer.user else 'Unassigned',
            'created_at': self.created_at.isoformat()
        }


class ChatHistory(db.Model):
    __tablename__ = 'chat_history'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    message = db.Column(db.Text, nullable=False)
    response = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'message': self.message,
            'response': self.response,
            'created_at': self.created_at.isoformat()
        }
