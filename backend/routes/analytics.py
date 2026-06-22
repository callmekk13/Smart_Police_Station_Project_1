from flask import Blueprint, jsonify, request
from models import db, CrimeReport, FIR, Complaint, CitizenFeedback, User
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime
from sqlalchemy import func

analytics_bp = Blueprint('analytics', __name__)

# Get all crime reports (Heatmap coordinates feed)
@analytics_bp.route('/crimes', methods=['GET'])
def get_crimes():
    category = request.args.get('category')
    query = CrimeReport.query
    if category:
        query = query.filter(CrimeReport.category == category)
    
    crimes = query.order_by(CrimeReport.date_committed.desc()).all()
    return jsonify([c.to_dict() for c in crimes]), 200

# Report a new crime (to dynamically add to heatmap)
@analytics_bp.route('/crimes', methods=['POST'])
@jwt_required(optional=True)
def report_crime():
    identity = get_jwt_identity()
    data = request.get_json() or {}
    category = data.get('category')
    description = data.get('description')
    date_str = data.get('date_committed')
    address = data.get('location_address')
    latitude = data.get('latitude')
    longitude = data.get('longitude')

    if not category or not description or not address or latitude is None or longitude is None:
        return jsonify({'error': 'Missing required fields'}), 400

    try:
        lat = float(latitude)
        lng = float(longitude)
    except ValueError:
        return jsonify({'error': 'Invalid latitude/longitude format'}), 400

    try:
        # e.g. "2026-06-20T10:00"
        date_committed = datetime.fromisoformat(date_str.replace('Z', '')) if date_str else datetime.utcnow()
    except Exception:
        date_committed = datetime.utcnow()

    reporter_id = None
    if identity:
        reporter_id = int(identity)

    new_report = CrimeReport(
        reporter_id=reporter_id,
        category=category,
        description=description,
        date_committed=date_committed,
        location_address=address,
        latitude=lat,
        longitude=lng,
        created_at=datetime.utcnow()
    )

    db.session.add(new_report)
    db.session.commit()

    return jsonify({
        'message': 'Crime report filed successfully',
        'report': new_report.to_dict()
    }), 201

# Get aggregated statistics for charts
@analytics_bp.route('/stats', methods=['GET'])
def get_stats():
    # 1. Crimes by category count
    crime_counts = db.session.query(
        CrimeReport.category, func.count(CrimeReport.id)
    ).group_by(CrimeReport.category).all()
    crimes_data = {cat: count for cat, count in crime_counts}

    # 2. FIRs by status count
    fir_counts = db.session.query(
        FIR.status, func.count(FIR.id)
    ).group_by(FIR.status).all()
    firs_data = {status: count for status, count in fir_counts}

    # 3. Complaints by status count
    complaint_counts = db.session.query(
        Complaint.status, func.count(Complaint.id)
    ).group_by(Complaint.status).all()
    complaints_data = {status: count for status, count in complaint_counts}

    # 4. Feedbacks satisfaction ratings
    feedback_counts = db.session.query(
        CitizenFeedback.rating, func.count(CitizenFeedback.id)
    ).group_by(CitizenFeedback.rating).all()
    feedbacks_data = {rating: count for rating, count in feedback_counts}

    # Fallback default values if database is fresh / empty
    defaults = {
        'crimes': {
            'Theft': crimes_data.get('Theft', 0),
            'Robbery': crimes_data.get('Robbery', 0),
            'Assault': crimes_data.get('Assault', 0),
            'Cyber Crime': crimes_data.get('Cyber Crime', 0),
            'Traffic Violations': crimes_data.get('Traffic Violations', 0),
            'Missing Persons': crimes_data.get('Missing Persons', 0)
        },
        'firs': {
            'submitted': firs_data.get('submitted', 0),
            'under_review': firs_data.get('under_review', 0),
            'investigation_started': firs_data.get('investigation_started', 0),
            'closed': firs_data.get('closed', 0)
        },
        'complaints': {
            'submitted': complaints_data.get('submitted', 0),
            'assigned': complaints_data.get('assigned', 0),
            'resolved': complaints_data.get('resolved', 0)
        },
        'feedback': {
            'Excellent': feedbacks_data.get('Excellent', 0),
            'Good': feedbacks_data.get('Good', 0),
            'Average': feedbacks_data.get('Average', 0),
            'Poor': feedbacks_data.get('Poor', 0)
        }
    }

    return jsonify(defaults), 200
