import os
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from config import Config
from models import db

# Import blueprints (we will import others as they are built)
from routes.auth import auth_bp
from routes.fir import fir_bp
from routes.stations import stations_bp
from routes.complaints import complaints_bp
from routes.sos import sos_bp
from routes.alerts import alerts_bp
from routes.analytics import analytics_bp
from routes.patrol import patrol_bp
from routes.feedback import feedback_bp
from routes.chatbot import chatbot_bp

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)
    
    # Enable CORS
    CORS(app)
    
    # Initialize DB
    db.init_app(app)
    
    # Initialize JWT
    jwt = JWTManager(app)
    
    # Create Upload folder if not exists
    if not os.path.exists(app.config['UPLOAD_FOLDER']):
        os.makedirs(app.config['UPLOAD_FOLDER'])
        
    # Register blueprints
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(fir_bp, url_prefix='/api/firs')
    app.register_blueprint(stations_bp, url_prefix='/api/stations')
    app.register_blueprint(complaints_bp, url_prefix='/api/complaints')
    app.register_blueprint(sos_bp, url_prefix='/api/sos')
    app.register_blueprint(alerts_bp, url_prefix='/api/alerts')
    app.register_blueprint(analytics_bp, url_prefix='/api/analytics')
    app.register_blueprint(patrol_bp, url_prefix='/api/patrol')
    app.register_blueprint(feedback_bp, url_prefix='/api/feedback')
    app.register_blueprint(chatbot_bp, url_prefix='/api/chatbot')
    
    @app.route('/health', methods=['GET'])
    def health():
        return jsonify({'status': 'healthy', 'message': 'Nagpur Smart Police API is running'}), 200
        
    # Setup database tables
    with app.app_context():
        db.create_all()
        print(f"Successfully initialized database: {app.config['SQLALCHEMY_DATABASE_URI']}")

    return app

if __name__ == '__main__':
    app = create_app()
    port = int(os.environ.get('PORT', 5001))
    app.run(host='0.0.0.0', port=port, debug=True)
