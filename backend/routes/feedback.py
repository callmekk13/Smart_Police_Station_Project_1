from flask import Blueprint, jsonify, request
from models import db, CitizenFeedback, User
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime

feedback_bp = Blueprint('feedback', __name__)

# Submit Citizen Feedback (Citizen access only)
@feedback_bp.route('', methods=['POST'])
@jwt_required()
def submit_feedback():
    identity = get_jwt_identity()
    user = User.query.get(int(identity))
    if not user or user.role != 'citizen':
        return jsonify({'error': 'Unauthorized: Citizen access required'}), 403

    data = request.get_json() or {}
    feedback_type = data.get('feedback_type', 'general') # general, fir, complaint
    reference_id = data.get('reference_id')
    rating = data.get('rating')
    review_text = data.get('review_text', '')

    if not rating or not review_text:
        return jsonify({'error': 'Rating and review remarks are required'}), 400

    if rating not in ['Excellent', 'Good', 'Average', 'Poor']:
        return jsonify({'error': 'Invalid rating selection'}), 400

    feedback = CitizenFeedback(
        citizen_id=user.id,
        feedback_type=feedback_type,
        reference_id=int(reference_id) if reference_id else None,
        rating=rating,
        review_text=review_text,
        created_at=datetime.utcnow()
    )

    db.session.add(feedback)
    db.session.commit()

    return jsonify({
        'message': 'Thank you for your valuable feedback!',
        'feedback': feedback.to_dict()
    }), 201

# List all feedbacks (Admin restricted)
@feedback_bp.route('', methods=['GET'])
@jwt_required()
def get_all_feedbacks():
    identity = get_jwt_identity()
    user = User.query.get(int(identity))
    if not user or user.role != 'admin':
        return jsonify({'error': 'Unauthorized: Admin access required'}), 403

    feedbacks = CitizenFeedback.query.order_by(CitizenFeedback.created_at.desc()).all()
    return jsonify([f.to_dict() for f in feedbacks]), 200
