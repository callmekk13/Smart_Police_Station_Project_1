from flask import Blueprint, jsonify, request, current_app
from models import db, ChatHistory, User
from flask_jwt_extended import jwt_required, get_jwt_identity
import requests
import json
from datetime import datetime

chatbot_bp = Blueprint('chatbot', __name__)

def get_rule_based_response(message):
    msg = message.lower()
    if 'fir' in msg or 'first information report' in msg:
        return (
            "📄 **How to file an FIR on Nagpur Smart Police Station:**\n\n"
            "1. Navigate to the **Citizen Dashboard**.\n"
            "2. Open the **File FIR** tab.\n"
            "3. Fill in the required details: incident category, description, and details of the occurrence.\n"
            "4. Upload any supporting evidence (documents/photos/videos).\n"
            "5. Submit the form. A unique FIR Number starting with `NGP/FIR/` will be generated for tracking.\n"
            "6. You can track progress under the **FIR Status History** section on your dashboard."
        )
    elif 'complaint' in msg:
        return (
            "✍️ **How to file a Complaint:**\n\n"
            "1. Navigate to the **Citizen Dashboard** -> **Public Complaint Box**.\n"
            "2. Fill in the category, description, and option to submit **anonymously** if you prefer.\n"
            "3. Submit the complaint. Our administrators will assign an officer to look into the matter.\n"
            "4. You can track the status (Submitted, Assigned, Resolved) under the **Complaint History** section."
        )
    elif 'emergency' in msg or 'sos' in msg or 'save me' in msg or 'help' in msg:
        return (
            "🚨 **EMERGENCY ASSISTANCE:**\n\n"
            "If you are in immediate danger or need help:\n"
            "1. Press the flashing **SOS Emergency Trigger** button on the bottom right of the screen.\n"
            "2. It will broadcast your live location coordinates to all nearby Nagpur police officers and stations immediately.\n"
            "3. Alternatively, please call **112** (All-in-one Emergency Response) or **100** (Police Helpline) right away."
        )
    elif 'women' in msg or 'safety' in msg or 'girl' in msg or 'harass' in msg:
        return (
            "🛡️ **Women's Safety & Emergency Services:**\n\n"
            "Nagpur Police is committed to women's safety. Our platform features:\n"
            "- **Women Safety SOS Mode**: Clicking the SOS button notifies nearby patrols and triggers an audible alarm.\n"
            "- **Bharosa Cell**: A dedicated counseling and support cell for women and children in distress. You can reach out to your nearest police station listed in the **Station Directory**.\n"
            "- **Safety Tips**: Avoid poorly-lit routes at night. Use the **Smart Patrol Route Planner** (available to officers) to see high-visibility patrol zones."
        )
    elif 'cyber' in msg or 'hack' in msg or 'online fraud' in msg or 'otp' in msg or 'scam' in msg:
        return (
            "🔒 **Cyber Security Guidelines:**\n\n"
            "1. **Never share OTPs, passwords, or PINs** with anyone, including individuals claiming to be bank or police officials.\n"
            "2. For online financial fraud, report immediately to the **National Cyber Crime Helpline (1930)** within the golden hour.\n"
            "3. You can file a cyber complaint on our portal (under the **Cyber Crime** category).\n"
            "4. Visit the nearest Cyber Crime Police Station in Nagpur for serious breaches."
        )
    elif 'station' in msg or 'find' in msg or 'location' in msg or 'map' in msg:
        return (
            "📍 **Locating Police Stations in Nagpur:**\n\n"
            "1. Go to the **Citizen Dashboard** -> **Station Directory** tab.\n"
            "2. You will see an interactive map with pins for all active police stations in Nagpur (e.g., Sadar, Sitabuldi, Sonegaon, Dhantoli).\n"
            "3. Search for a station by name or jurisdiction.\n"
            "4. Clicking on a marker shows contact numbers, emails, and exact GPS coordinates."
        )
    else:
        return (
            "🤖 **Nagpur CopAssist AI Assistant:**\n\n"
            "Hello! I am here to assist you with safety guidelines, legal procedures, and platform usage.\n\n"
            "You can ask me questions like:\n"
            "- *How do I file an FIR?*\n"
            "- *How do I lodge an anonymous complaint?*\n"
            "- *What should I do in an emergency?*\n"
            "- *What are the guidelines for cyber safety?*\n"
            "- *How do I find the nearest police station?*"
        )

# Query Gemini API via REST
def query_gemini_api(message, user_id=None):
    api_key = current_app.config.get('GEMINI_API_KEY')
    if not api_key:
        return get_rule_based_response(message)
    
    system_instruction = (
        "You are 'Nagpur CopAssist', a helpful, polite, and intelligent AI Police Assistant for the Smart Police Station & Public Safety Platform of Nagpur City, Maharashtra, India.\n"
        "Your guidelines:\n"
        "1. Assist citizens with law, safety rules, and public guidelines (women's safety, cyber security, traffic rules, emergency contacts).\n"
        "2. Explain how to file an FIR or a complaint (including anonymous options) on our platform.\n"
        "3. Provide safety tips. Be polite, professional, and citizen-friendly.\n"
        "4. VERY IMPORTANT: In case of immediate emergency, advise them to click the 'SOS' button on the dashboard or call 112/100 instead of chatting.\n"
        "5. Keep responses structured, professional, and concise. Use bullet points where appropriate.\n"
    )

    prompt_parts = [system_instruction]
    
    # Try fetching chat history if authenticated
    if user_id:
        try:
            history = ChatHistory.query.filter_by(user_id=user_id).order_by(ChatHistory.created_at.desc()).limit(3).all()
            history.reverse()
            for h in history:
                prompt_parts.append(f"User: {h.message}\nAssistant: {h.response}")
        except Exception:
            pass

    prompt_parts.append(f"User: {message}\nAssistant:")
    full_prompt = "\n\n".join(prompt_parts)

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={api_key}"
    headers = {"Content-Type": "application/json"}
    payload = {
        "contents": [
            {
                "parts": [{"text": full_prompt}]
            }
        ]
    }

    try:
        response = requests.post(url, headers=headers, json=payload, timeout=8)
        if response.status_code == 200:
            res_data = response.json()
            # Extract candidate text
            candidate_text = res_data['contents'][0]['parts'][0]['text']
            return candidate_text.strip()
        else:
            print(f"Gemini API returned error code {response.status_code}: {response.text}")
            return get_rule_based_response(message)
    except Exception as e:
        print(f"Error querying Gemini API: {str(e)}")
        return get_rule_based_response(message)

# Submit Chat Query (Optional JWT)
@chatbot_bp.route('', methods=['POST'])
@jwt_required(optional=True)
def chat():
    data = request.get_json() or {}
    message = data.get('message', '').strip()
    if not message:
        return jsonify({'error': 'Message is required'}), 400

    user_id = None
    identity = get_jwt_identity()
    if identity:
        try:
            user_id = int(identity)
        except ValueError:
            pass

    # Call AI (or fallback)
    response_text = query_gemini_api(message, user_id=user_id)

    # Save to history if user is logged in
    if user_id:
        try:
            chat_log = ChatHistory(
                user_id=user_id,
                message=message,
                response=response_text,
                created_at=datetime.utcnow()
            )
            db.session.add(chat_log)
            db.session.commit()
        except Exception as e:
            db.session.rollback()
            print(f"Error saving ChatHistory: {str(e)}")

    return jsonify({
        'response': response_text,
        'timestamp': datetime.utcnow().isoformat()
    }), 200

# Get Chat History (Requires JWT)
@chatbot_bp.route('/history', methods=['GET'])
@jwt_required()
def get_chat_history():
    identity = get_jwt_identity()
    user = User.query.get(int(identity))
    if not user:
        return jsonify({'error': 'User not found'}), 404

    history = ChatHistory.query.filter_by(user_id=user.id).order_by(ChatHistory.created_at.asc()).all()
    return jsonify([h.to_dict() for h in history]), 200
