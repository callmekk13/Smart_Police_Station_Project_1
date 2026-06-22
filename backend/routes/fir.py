import os
from datetime import datetime
from flask import Blueprint, request, jsonify, current_app, send_from_directory
from werkzeug.utils import secure_filename
from models import db, FIR, FIRUpdate, PoliceStation, Officer, User
from flask_jwt_extended import jwt_required, get_jwt_identity

fir_bp = Blueprint('fir', __name__)

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'pdf', 'doc', 'docx'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

# Serve uploaded evidence files
@fir_bp.route('/evidence/<filename>', methods=['GET'])
def serve_evidence(filename):
    return send_from_directory(current_app.config['UPLOAD_FOLDER'], filename)

@fir_bp.route('', methods=['POST'])
@jwt_required()
def file_fir():
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user:
        return jsonify({'error': 'User not found'}), 404

    # Get form data (since we might send files, it could be form-data, not json)
    # Support both JSON and multipart form data
    if request.is_json:
        data = request.get_json()
    else:
        data = request.form

    police_station_id = data.get('police_station_id')
    category = data.get('category')
    description = data.get('description')

    if not police_station_id or not category or not description:
        return jsonify({'error': 'Missing required fields'}), 400

    station = PoliceStation.query.get(int(police_station_id))
    if not station:
        return jsonify({'error': 'Invalid police station ID'}), 400

    # Handle file upload if present
    evidence_url = None
    if 'evidence' in request.files:
        file = request.files['evidence']
        if file and file.filename != '' and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            # Add timestamp to filename to prevent collisions
            timestamp = datetime.utcnow().strftime('%Y%m%d%H%M%S')
            filename = f"{timestamp}_{filename}"
            file_path = os.path.join(current_app.config['UPLOAD_FOLDER'], filename)
            file.save(file_path)
            # URL to retrieve the file
            evidence_url = f"/api/firs/evidence/{filename}"

    # Generate sequential FIR number: NGP/FIR/YYYY/XXXX
    current_year = datetime.utcnow().year
    fir_count = FIR.query.filter(FIR.fir_number.like(f"NGP/FIR/{current_year}/%")).count()
    next_id = fir_count + 1
    fir_number = f"NGP/FIR/{current_year}/{next_id:04d}"

    new_fir = FIR(
        fir_number=fir_number,
        citizen_id=user.id,
        police_station_id=station.id,
        category=category,
        description=description,
        evidence_url=evidence_url,
        status='submitted'
    )

    db.session.add(new_fir)
    db.session.commit()

    # Create initial automatic update
    initial_update = FIRUpdate(
        fir_id=new_fir.id,
        officer_id=1,  # Default system officer
        update_text="FIR successfully filed online and registered in system queue.",
        status_at_update="submitted"
    )
    db.session.add(initial_update)
    db.session.commit()

    return jsonify({
        'message': 'FIR filed successfully',
        'fir': new_fir.to_dict()
    }), 201


@fir_bp.route('/my', methods=['GET'])
@jwt_required()
def get_my_firs():
    user_id = get_jwt_identity()
    firs = FIR.query.filter_by(citizen_id=int(user_id)).order_by(FIR.created_at.desc()).all()
    return jsonify([f.to_dict() for f in firs]), 200


@fir_bp.route('/assigned', methods=['GET'])
@jwt_required()
def get_assigned_firs():
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user or user.role != 'officer':
        return jsonify({'error': 'Unauthorized: Access restricted to officers'}), 403

    officer = user.officer_profile
    if not officer:
        return jsonify({'error': 'Officer profile not found'}), 404

    # Officers see all FIRs belonging to their assigned police station
    if officer.police_station_id:
        firs = FIR.query.filter_by(police_station_id=officer.police_station_id).order_by(FIR.created_at.desc()).all()
    else:
        firs = []
        
    return jsonify([f.to_dict() for f in firs]), 200


@fir_bp.route('/<int:fir_id>', methods=['GET'])
@jwt_required()
def get_fir_details(fir_id):
    fir = FIR.query.get(fir_id)
    if not fir:
        return jsonify({'error': 'FIR not found'}), 404

    # Validate access: admins can see all, officers see all, citizens see only their own
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if user.role == 'citizen' and fir.citizen_id != user.id:
        return jsonify({'error': 'Unauthorized access to this FIR record'}), 403

    return jsonify(fir.to_dict()), 200


@fir_bp.route('/<int:fir_id>/updates', methods=['POST'])
@jwt_required()
def add_fir_update(fir_id):
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user or user.role not in ['officer', 'admin']:
        return jsonify({'error': 'Unauthorized: Only officers and admins can update cases'}), 403

    fir = FIR.query.get(fir_id)
    if not fir:
        return jsonify({'error': 'FIR not found'}), 404

    data = request.get_json() or {}
    update_text = data.get('update_text')
    status = data.get('status')  # submitted, under_review, investigation_started, closed

    if not update_text or not status:
        return jsonify({'error': 'Missing update_text or status'}), 400

    if status not in ['submitted', 'under_review', 'investigation_started', 'closed']:
        return jsonify({'error': 'Invalid status update option'}), 400

    # Find the officer record
    officer_id = 1  # default if admin
    if user.role == 'officer' and user.officer_profile:
        officer_id = user.officer_profile.id

    new_update = FIRUpdate(
        fir_id=fir.id,
        officer_id=officer_id,
        update_text=update_text,
        status_at_update=status
    )
    db.session.add(new_update)
    
    # Update main status
    fir.status = status
    fir.updated_at = datetime.utcnow()
    
    db.session.commit()

    return jsonify({
        'message': 'FIR investigation progress updated',
        'fir': fir.to_dict()
    }), 200
