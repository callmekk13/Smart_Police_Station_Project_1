from flask import Blueprint, jsonify, request
from models import db, PoliceStation, Officer, DutySchedule, User
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime

stations_bp = Blueprint('stations', __name__)

@stations_bp.route('', methods=['GET'])
def get_stations():
    stations = PoliceStation.query.all()
    return jsonify([s.to_dict() for s in stations]), 200

@stations_bp.route('/officers', methods=['GET'])
def get_officers():
    officers = Officer.query.all()
    return jsonify([o.to_dict() for o in officers]), 200

# Get all schedules (admin view)
@stations_bp.route('/schedules', methods=['GET'])
@jwt_required()
def get_all_schedules():
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user or user.role not in ['admin', 'officer']:
        return jsonify({'error': 'Unauthorized'}), 403

    schedules = DutySchedule.query.order_by(DutySchedule.shift_start.desc()).all()
    
    result = []
    for s in schedules:
        d = s.to_dict()
        # Attach officer details
        officer = Officer.query.get(s.officer_id)
        if officer:
            d['officer_name'] = officer.user.full_name if officer.user else 'Unknown'
            d['officer_rank'] = officer.rank
            d['police_station_name'] = officer.police_station.name if officer.police_station else 'Unassigned'
        else:
            d['officer_name'] = 'Unknown'
            d['officer_rank'] = 'N/A'
            d['police_station_name'] = 'N/A'
        result.append(d)

    return jsonify(result), 200

# Get schedules for specific officer
@stations_bp.route('/schedules/officer/<int:officer_id>', methods=['GET'])
@jwt_required()
def get_officer_schedules(officer_id):
    schedules = DutySchedule.query.filter_by(officer_id=officer_id).order_by(DutySchedule.shift_start.desc()).all()
    return jsonify([s.to_dict() for s in schedules]), 200

# Create shift schedule (admin action)
@stations_bp.route('/schedules', methods=['POST'])
@jwt_required()
def create_schedule():
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user or user.role != 'admin':
        return jsonify({'error': 'Unauthorized: Admin access required'}), 403

    data = request.get_json() or {}
    officer_id = data.get('officer_id')
    shift_start_str = data.get('shift_start')
    shift_end_str = data.get('shift_end')
    notes = data.get('notes', '')

    if not officer_id or not shift_start_str or not shift_end_str:
        return jsonify({'error': 'Missing required fields (officer_id, shift_start, shift_end)'}), 400

    officer = Officer.query.get(int(officer_id))
    if not officer:
        return jsonify({'error': 'Invalid officer ID'}), 400

    try:
        # Standard formats e.g. "2026-06-20T08:00"
        shift_start = datetime.fromisoformat(shift_start_str.replace('Z', ''))
        shift_end = datetime.fromisoformat(shift_end_str.replace('Z', ''))
    except Exception:
        return jsonify({'error': 'Invalid date format. Use ISO format (e.g. YYYY-MM-DDTHH:MM)'}), 400

    new_schedule = DutySchedule(
        officer_id=officer.id,
        shift_start=shift_start,
        shift_end=shift_end,
        status='assigned',
        notes=notes
    )

    db.session.add(new_schedule)
    db.session.commit()

    return jsonify({
        'message': 'Shift schedule created successfully',
        'schedule': new_schedule.to_dict()
    }), 201

# Update shift schedule status (officer or admin action)
@stations_bp.route('/schedules/<int:schedule_id>', methods=['PUT'])
@jwt_required()
def update_schedule(schedule_id):
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user or user.role not in ['admin', 'officer']:
        return jsonify({'error': 'Unauthorized'}), 403

    schedule = DutySchedule.query.get(schedule_id)
    if not schedule:
        return jsonify({'error': 'Schedule not found'}), 404

    # If officer is updating, verify they own the schedule
    if user.role == 'officer':
        officer = user.officer_profile
        if not officer or schedule.officer_id != officer.id:
            return jsonify({'error': 'Unauthorized: Shift not assigned to you'}), 403

    data = request.get_json() or {}
    status = data.get('status')
    notes = data.get('notes')

    if status:
        if status not in ['assigned', 'active', 'completed']:
            return jsonify({'error': 'Invalid status option'}), 400
        schedule.status = status
    
    if notes is not None:
        schedule.notes = notes

    db.session.commit()

    return jsonify({
        'message': 'Shift schedule updated successfully',
        'schedule': schedule.to_dict()
      }), 200
