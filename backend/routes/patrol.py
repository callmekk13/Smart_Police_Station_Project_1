from flask import Blueprint, jsonify, request
from models import db, PatrolRoute, CrimeReport, Officer, User
from flask_jwt_extended import jwt_required, get_jwt_identity
import json
import heapq
import math

patrol_bp = Blueprint('patrol', __name__)

# Predefined Nagpur major nodes
NODES = {
    'Sadar': {'lat': 21.1610, 'lng': 79.0815},
    'Sitabuldi': {'lat': 21.1458, 'lng': 79.0882},
    'Zero Mile': {'lat': 21.1495, 'lng': 79.0806},
    'Lokmat Square': {'lat': 21.1378, 'lng': 79.0805},
    'Trimurti Nagar': {'lat': 21.1215, 'lng': 79.0485},
    'Manish Nagar': {'lat': 21.0965, 'lng': 79.0855},
    'Sakkardara': {'lat': 21.1245, 'lng': 79.1175},
    'Central Avenue': {'lat': 21.1545, 'lng': 79.1125},
    'Kamptee Road': {'lat': 21.1850, 'lng': 79.0980},
    'Wardha Road': {'lat': 21.0850, 'lng': 79.0680}
}

# Connected Edges Graph (undirected)
EDGES = {
    'Sadar': [('Zero Mile', 1.5), ('Kamptee Road', 3.0)],
    'Zero Mile': [('Sadar', 1.5), ('Sitabuldi', 1.0), ('Lokmat Square', 2.0)],
    'Sitabuldi': [('Zero Mile', 1.0), ('Lokmat Square', 1.2), ('Central Avenue', 2.8)],
    'Lokmat Square': [('Zero Mile', 2.0), ('Sitabuldi', 1.2), ('Trimurti Nagar', 3.5), ('Manish Nagar', 4.5)],
    'Trimurti Nagar': [('Lokmat Square', 3.5), ('Wardha Road', 5.0)],
    'Manish Nagar': [('Lokmat Square', 4.5), ('Wardha Road', 2.2), ('Sakkardara', 4.0)],
    'Wardha Road': [('Trimurti Nagar', 5.0), ('Manish Nagar', 2.2)],
    'Sakkardara': [('Manish Nagar', 4.0), ('Central Avenue', 3.8)],
    'Central Avenue': [('Sitabuldi', 2.8), ('Sakkardara', 3.8), ('Kamptee Road', 4.2)],
    'Kamptee Road': [('Sadar', 3.0), ('Central Avenue', 4.2)]
}

# Calculate distance between coordinates
def haversine_distance(lat1, lon1, lat2, lon2):
    R = 6371  # radius of earth in km
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2) ** 2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

# Calculate active crime risks around node coords
def get_node_crime_risk(lat, lng):
    # Query crime reports within 1.5km
    crimes = CrimeReport.query.all()
    risk = 0.0
    for c in crimes:
        dist = haversine_distance(lat, lng, c.latitude, c.longitude)
        if dist <= 1.5:
            # More recent or high weight crimes add more risk
            weight = 2.0 if c.category in ['Robbery', 'Assault'] else 1.0
            risk += weight * (1.5 - dist) # closer crime = higher risk
    return round(risk, 2)

@patrol_bp.route('/nodes', methods=['GET'])
def get_nodes():
    result = []
    for name, coords in NODES.items():
        risk = get_node_crime_risk(coords['lat'], coords['lng'])
        result.append({
            'name': name,
            'latitude': coords['lat'],
            'longitude': coords['lng'],
            'risk_score': risk
        })
    return jsonify(result), 200

# Optimize Patrol Route using Dijkstra
@patrol_bp.route('/optimize', methods=['POST'])
def optimize_route():
    data = request.get_json() or {}
    start = data.get('start_node')
    end = data.get('end_node')
    prioritize_hotspots = data.get('prioritize_hotspots', True)

    if not start or not end or start not in NODES or end not in NODES:
        return jsonify({'error': 'Invalid start or end node'}), 400

    # Dijkstra Implementation
    # Queue elements: (total_cost, path)
    queue = [(0.0, [start])]
    visited = set()
    best_paths = {}

    while queue:
        (cost, path) = heapq.heappop(queue)
        current = path[-1]

        if current in visited:
            continue
        visited.add(current)

        if current == end:
            best_paths[end] = (cost, path)
            break

        for neighbor, edge_cost in EDGES.get(current, []):
            if neighbor not in visited:
                # Calculate crime risk at neighbor node
                risk = get_node_crime_risk(NODES[neighbor]['lat'], NODES[neighbor]['lng'])
                
                # Smart routing cost adjustments:
                # If we want to prioritize visiting hotspots, we REDUCE edge weight cost for high risk nodes
                # so that the shortest path prefers walking through high crime areas.
                weight_modifier = max(0.1, 1.0 - (risk * 0.15)) if prioritize_hotspots else 1.0
                modified_cost = cost + (edge_cost * weight_modifier)
                
                heapq.heappush(queue, (modified_cost, path + [neighbor]))

    if end not in visited:
        return jsonify({'error': 'Path not found between nodes'}), 400

    _, path_nodes = best_paths.get(end, (0, []))

    # Calculate final physical coordinates and total stats
    points = []
    total_physical_distance = 0.0
    accumulated_risk = 0.0

    for i in range(len(path_nodes)):
        node_name = path_nodes[i]
        coords = NODES[node_name]
        node_risk = get_node_crime_risk(coords['lat'], coords['lng'])
        accumulated_risk += node_risk
        
        points.append({
            'name': node_name,
            'latitude': coords['lat'],
            'longitude': coords['lng'],
            'risk': node_risk
        })

        if i > 0:
            prev_coords = NODES[path_nodes[i - 1]]
            dist = haversine_distance(prev_coords['lat'], prev_coords['lng'], coords['lat'], coords['lng'])
            total_physical_distance += dist

    avg_risk = round(accumulated_risk / len(path_nodes), 2) if path_nodes else 0.0

    return jsonify({
        'path': path_nodes,
        'points': points,
        'distance_km': round(total_physical_distance, 2),
        'average_risk_score': avg_risk
    }), 200

# Get all saved patrol routes
@patrol_bp.route('/routes', methods=['GET'])
def get_routes():
    routes = PatrolRoute.query.order_by(PatrolRoute.created_at.desc()).all()
    return jsonify([r.to_dict() for r in routes]), 200

# Save optimized patrol route
@patrol_bp.route('/routes', methods=['POST'])
@jwt_required()
def save_route():
    identity = get_jwt_identity()
    user = User.query.get(int(identity))
    if not user or user.role not in ['officer', 'admin']:
        return jsonify({'error': 'Unauthorized: Access restricted'}), 403

    data = request.get_json() or {}
    name = data.get('name')
    route_points = data.get('route_points') # List of points JSON
    risk_score = data.get('risk_score', 0.0)
    coverage_area = data.get('coverage_area')
    officer_id = data.get('officer_id')

    if not name or not route_points:
        return jsonify({'error': 'Missing name or route points'}), 400

    new_route = PatrolRoute(
        name=name,
        route_points=json.dumps(route_points),
        risk_score=float(risk_score),
        coverage_area=coverage_area,
        officer_id=officer_id,
        created_at=datetime.utcnow()
    )

    db.session.add(new_route)
    db.session.commit()

    return jsonify({
        'message': 'Patrol route saved successfully',
        'route': new_route.to_dict()
    }), 201
