from flask import Blueprint, jsonify, request
from models import db, PublicAlert, User
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime

alerts_bp = Blueprint('alerts', __name__)

# List all alerts (Newest first)
@alerts_bp.route('', methods=['GET'])
def get_alerts():
    alerts = PublicAlert.query.order_by(PublicAlert.created_at.desc()).all()
    return jsonify([a.to_dict() for a in alerts]), 200

# Get active alerts (used on landing page/marquee)
@alerts_bp.route('/active', methods=['GET'])
def get_active_alerts():
    # Return top 5 recent alerts
    alerts = PublicAlert.query.order_by(PublicAlert.created_at.desc()).limit(5).all()
    return jsonify([a.to_dict() for a in alerts]), 200

# Create alert (Admin access only)
@alerts_bp.route('', methods=['POST'])
@jwt_required()
def create_alert():
    identity = get_jwt_identity()
    user = User.query.get(int(identity))
    if not user or user.role != 'admin':
        return jsonify({'error': 'Unauthorized: Admin access required'}), 403

    data = request.get_json() or {}
    title = data.get('title')
    description = data.get('description')
    priority = data.get('priority', 'medium')
    alert_type = data.get('type', 'emergency')

    if not title or not description:
        return jsonify({'error': 'Title and description are required'}), 400

    if priority not in ['low', 'medium', 'high']:
        return jsonify({'error': 'Invalid priority level'}), 400

    if alert_type not in ['emergency', 'traffic', 'weather', 'event', 'missing']:
        return jsonify({'error': 'Invalid alert type'}), 400

    alert = PublicAlert(
        title=title,
        description=description,
        priority=priority,
        type=alert_type,
        created_at=datetime.utcnow()
    )

    db.session.add(alert)
    db.session.commit()

    return jsonify({
        'message': 'Public alert broadcasted successfully',
        'alert': alert.to_dict()
    }), 201

# Delete alert (Admin access only)
@alerts_bp.route('/<int:alert_id>', methods=['DELETE'])
@jwt_required()
def delete_alert(alert_id):
    identity = get_jwt_identity()
    user = User.query.get(int(identity))
    if not user or user.role != 'admin':
        return jsonify({'error': 'Unauthorized: Admin access required'}), 403

    alert = PublicAlert.query.get(alert_id)
    if not alert:
        return jsonify({'error': 'Alert not found'}), 404

    db.session.delete(alert)
    db.session.commit()

    return jsonify({'message': 'Alert deleted successfully'}), 200
