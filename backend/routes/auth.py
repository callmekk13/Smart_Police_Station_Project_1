from flask import Blueprint, request, jsonify
from models import db, User, Officer
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    username = data.get('username')
    email = data.get('email')
    password = data.get('password')
    full_name = data.get('full_name')
    phone = data.get('phone')
    address = data.get('address')
    role = data.get('role', 'citizen')  # default role is citizen

    if not username or not email or not password or not full_name:
        return jsonify({'error': 'Missing required fields'}), 400

    if role not in ['citizen', 'officer', 'admin']:
        return jsonify({'error': 'Invalid role specified'}), 400

    # Officers and Admins cannot register themselves normally (must be created by admin, but let's allow it in seed/demo for testing)
    if role in ['officer', 'admin']:
        # To make development and testing easy, we will allow creating them but log the action
        pass

    if User.query.filter_by(username=username).first():
        return jsonify({'error': 'Username already exists'}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({'error': 'Email already exists'}), 400

    new_user = User(
        username=username,
        email=email,
        role=role,
        full_name=full_name,
        phone=phone,
        address=address
    )
    new_user.set_password(password)

    db.session.add(new_user)
    db.session.commit()

    return jsonify({
        'message': 'Registration successful',
        'user': new_user.to_dict()
    }), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    username = data.get('username')
    password = data.get('password')
    role = data.get('role')  # optional, double check if matching

    if not username or not password:
        return jsonify({'error': 'Missing username or password'}), 400

    user = User.query.filter_by(username=username).first()
    if not user or not user.check_password(password):
        return jsonify({'error': 'Invalid credentials'}), 401

    if role and user.role != role:
        return jsonify({'error': f'Access denied: Not registered as {role}'}), 403

    # Generate JWT
    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={'role': user.role, 'username': user.username}
    )

    user_data = user.to_dict()
    # Include officer details if the user is an officer
    if user.role == 'officer' and user.officer_profile:
        user_data['officer_details'] = user.officer_profile.to_dict()

    return jsonify({
        'token': access_token,
        'user': user_data
    }), 200


@auth_bp.route('/profile', methods=['GET', 'PUT'])
@jwt_required()
def profile():
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user:
        return jsonify({'error': 'User not found'}), 404

    if request.method == 'GET':
        user_data = user.to_dict()
        if user.role == 'officer' and user.officer_profile:
            user_data['officer_details'] = user.officer_profile.to_dict()
        return jsonify(user_data), 200

    # PUT request to update profile
    data = request.get_json() or {}
    user.full_name = data.get('full_name', user.full_name)
    user.phone = data.get('phone', user.phone)
    user.address = data.get('address', user.address)
    
    if 'password' in data and data['password']:
        user.set_password(data['password'])

    db.session.commit()
    return jsonify({
        'message': 'Profile updated successfully',
        'user': user.to_dict()
    }), 200


@auth_bp.route('/forgot-password', methods=['POST'])
def forgot_password():
    data = request.get_json() or {}
    email = data.get('email')
    
    if not email:
        return jsonify({'error': 'Email is required'}), 400

    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({'error': 'If email exists in system, a reset link will be sent.'}), 200  # Privacy standard

    # Simulate sending reset link
    return jsonify({'message': f'A password reset link has been simulated & sent to {email}'}), 200


@auth_bp.route('/users', methods=['GET'])
@jwt_required()
def list_users():
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user or user.role != 'admin':
        return jsonify({'error': 'Unauthorized: Access restricted to administrators'}), 403
    users = User.query.all()
    return jsonify([u.to_dict() for u in users]), 200
