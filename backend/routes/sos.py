from flask import Blueprint, jsonify, request
from models import db, SOSAlert, User
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime

sos_bp = Blueprint('sos', __name__)

# Trigger SOS Alert (Citizen or Guest)
@sos_bp.route('', methods=['POST'])
@jwt_required(optional=True)
def trigger_sos():
    identity = get_jwt_identity()
    data = request.get_json() or {}
    latitude = data.get('latitude')
    longitude = data.get('longitude')
    alert_type = data.get('type', 'general')

    if latitude is None or longitude is None:
        return jsonify({'error': 'Missing coordinates'}), 400

    try:
        lat = float(latitude)
        lng = float(longitude)
    except ValueError:
        return jsonify({'error': 'Invalid coordinates format'}), 400

    citizen_id = None
    if identity:
        # Verified citizen user
        user = User.query.get(int(identity))
        if user:
            citizen_id = user.id

    alert = SOSAlert(
        citizen_id=citizen_id,
        latitude=lat,
        longitude=lng,
        status='active',
        type=alert_type,
        created_at=datetime.utcnow()
    )

    db.session.add(alert)
    db.session.commit()

    return jsonify({
        'message': 'SOS alert received. Dispatching immediate response.',
        'alert': alert.to_dict()
    }), 201

# Get all active and dispatched SOS alerts (Officer/Admin access)
@sos_bp.route('', methods=['GET'])
@jwt_required()
def get_sos_alerts():
    identity = get_jwt_identity()
    user = User.query.get(int(identity))
    if not user or user.role not in ['officer', 'admin']:
        return jsonify({'error': 'Unauthorized'}), 403

    # Fetch alerts that are active or dispatched
    alerts = SOSAlert.query.order_by(SOSAlert.created_at.desc()).all()
    return jsonify([a.to_dict() for a in alerts]), 200

# Update SOS Alert status (dispatch, resolve)
@sos_bp.route('/<int:alert_id>', methods=['PUT'])
@jwt_required()
def update_sos_status(alert_id):
    identity = get_jwt_identity()
    user = User.query.get(int(identity))
    if not user or user.role not in ['officer', 'admin']:
        return jsonify({'error': 'Unauthorized'}), 403

    alert = SOSAlert.query.get(alert_id)
    if not alert:
        return jsonify({'error': 'Alert not found'}), 404

    data = request.get_json() or {}
    status = data.get('status')

    if status not in ['active', 'dispatched', 'resolved']:
        return jsonify({'error': 'Invalid status option'}), 400

    alert.status = status
    if status == 'resolved':
        alert.resolved_at = datetime.utcnow()

    db.session.commit()

    return jsonify({
        'message': 'SOS Alert updated successfully',
        'alert': alert.to_dict()
    }), 200
