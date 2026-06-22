import os
from datetime import datetime
from flask import Blueprint, request, jsonify, current_app
from werkzeug.utils import secure_filename
from models import db, Complaint, Officer, User
from flask_jwt_extended import jwt_required, get_jwt_identity

complaints_bp = Blueprint('complaints', __name__)

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'pdf', 'doc', 'docx'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@complaints_bp.route('', methods=['POST'])
@jwt_required(optional=True)
def submit_complaint():
    # If logged in, we get identity, but it can be None for guest anonymous submissions
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id)) if user_id else None

    # Support both JSON and multipart form data
    if request.is_json:
        data = request.get_json()
    else:
        data = request.form

    category = data.get('category')
    description = data.get('description')
    is_anonymous_val = data.get('is_anonymous')
    
    # Handle boolean conversion from form data if string
    is_anonymous = True if is_anonymous_val in [True, 'true', '1'] else False

    if not category or not description:
        return jsonify({'error': 'Missing required fields (category, description)'}), 400

    categories = [
        'Traffic Issues', 'Noise Pollution', 'Public Nuisance', 
        'Illegal Activities', 'Cyber Complaints', 'Civic Safety Concerns'
    ]
    if category not in categories:
        # Default or custom is allowed, but log standard ones
        pass

    # Handle file upload if present
    evidence_url = None
    if 'evidence' in request.files:
        file = request.files['evidence']
        if file and file.filename != '' and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            timestamp = datetime.utcnow().strftime('%Y%m%d%H%M%S')
            filename = f"cmp_{timestamp}_{filename}"
            file_path = os.path.join(current_app.config['UPLOAD_FOLDER'], filename)
            file.save(file_path)
            # URL to retrieve the file
            evidence_url = f"/api/firs/evidence/{filename}"  # reuse uploads folder

    # Generate sequential Complaint number: NGP/CMP/YYYY/XXXX
    current_year = datetime.utcnow().year
    cmp_count = Complaint.query.filter(Complaint.complaint_number.like(f"NGP/CMP/{current_year}/%")).count()
    next_id = cmp_count + 1
    complaint_number = f"NGP/CMP/{current_year}/{next_id:04d}"

    new_cmp = Complaint(
        complaint_number=complaint_number,
        citizen_id=None if is_anonymous or not user else user.id,
        category=category,
        description=description,
        is_anonymous=is_anonymous,
        evidence_url=evidence_url,
        status='submitted'
    )

    db.session.add(new_cmp)
    db.session.commit()

    return jsonify({
        'message': 'Complaint registered successfully',
        'complaint': new_cmp.to_dict()
    }), 201


@complaints_bp.route('/my', methods=['GET'])
@jwt_required()
def get_my_complaints():
    user_id = get_jwt_identity()
    # Logged in citizen gets their own non-anonymous complaints
    complaints = Complaint.query.filter_by(citizen_id=int(user_id), is_anonymous=False).order_by(Complaint.created_at.desc()).all()
    return jsonify([c.to_dict() for c in complaints]), 200


@complaints_bp.route('/track/<string:cmp_num>', methods=['GET'])
def track_complaint(cmp_num):
    # Retrieve complaint by number (anyone can track by writing the number)
    complaint = Complaint.query.filter_by(complaint_number=cmp_num).first()
    if not complaint:
        return jsonify({'error': 'Complaint not found'}), 404

    return jsonify(complaint.to_dict()), 200


@complaints_bp.route('/all', methods=['GET'])
@jwt_required()
def get_all_complaints():
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user or user.role != 'admin':
        return jsonify({'error': 'Unauthorized: Access restricted to administrators'}), 403

    complaints = Complaint.query.order_by(Complaint.created_at.desc()).all()
    return jsonify([c.to_dict() for c in complaints]), 200


@complaints_bp.route('/assigned', methods=['GET'])
@jwt_required()
def get_assigned_complaints():
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user or user.role != 'officer':
        return jsonify({'error': 'Unauthorized: Access restricted to officers'}), 403

    officer = user.officer_profile
    if not officer:
        return jsonify({'error': 'Officer profile not found'}), 404

    complaints = Complaint.query.filter_by(assigned_officer_id=officer.id).order_by(Complaint.created_at.desc()).all()
    return jsonify([c.to_dict() for c in complaints]), 200


@complaints_bp.route('/<int:cmp_id>/assign', methods=['POST'])
@jwt_required()
def assign_complaint(cmp_id):
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user or user.role != 'admin':
        return jsonify({'error': 'Unauthorized: Only admins can assign complaints'}), 403

    complaint = Complaint.query.get(cmp_id)
    if not complaint:
        return jsonify({'error': 'Complaint not found'}), 404

    data = request.get_json() or {}
    officer_id = data.get('officer_id')

    if not officer_id:
        return jsonify({'error': 'Officer ID is required'}), 400

    officer = Officer.query.get(int(officer_id))
    if not officer:
        return jsonify({'error': 'Invalid Officer ID'}), 400

    complaint.assigned_officer_id = officer.id
    complaint.status = 'assigned'
    complaint.updated_at = datetime.utcnow()
    
    db.session.commit()

    return jsonify({
        'message': 'Complaint successfully assigned to officer',
        'complaint': complaint.to_dict()
    }), 200


@complaints_bp.route('/<int:cmp_id>/resolve', methods=['POST'])
@jwt_required()
def resolve_complaint(cmp_id):
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user or user.role not in ['officer', 'admin']:
        return jsonify({'error': 'Unauthorized: Access restricted'}), 403

    complaint = Complaint.query.get(cmp_id)
    if not complaint:
        return jsonify({'error': 'Complaint not found'}), 404

    # If officer is resolving, verify they are the assigned officer
    if user.role == 'officer':
        officer = user.officer_profile
        if not officer or complaint.assigned_officer_id != officer.id:
            return jsonify({'error': 'Unauthorized: Case not assigned to you'}), 403

    complaint.status = 'resolved'
    complaint.updated_at = datetime.utcnow()
    db.session.commit()

    return jsonify({
        'message': 'Complaint successfully resolved',
        'complaint': complaint.to_dict()
    }), 200
