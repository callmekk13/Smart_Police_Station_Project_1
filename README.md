f# Smart Police Station & Public Safety Platform for Nagpur

Nagpur Smart Police Station is a web application designed to digitize public safety operations, improve citizen-officer communication, automate shift scheduling, broadcast emergency alerts, and leverage AI safety assistance.

---

## 🏗️ System Architecture

The application is structured as a decoupled fullstack platform:

```
SPS_Kartikey/
├── backend/                # Flask REST API
│   ├── routes/             # Blueprints (Auth, FIR, SOS, Patrol, Chatbot, etc.)
│   ├── app.py              # Application initialization
│   ├── config.py           # Database & JWT configurations
│   ├── models.py           # SQLAlchemy Database schemas
│   └── seed.py             # Seeding scripts for Nagpur stations/crime logs
└── frontend/               # Vite + React.js Client
    ├── src/
    │   ├── components/     # Leaflet Map wrappers, AI Chat drawers
    │   ├── pages/          # Citizens, Officer, and Admin Dashboards
    │   └── api.js          # Centralized Axios interceptor for JWT
```

- **Frontend**: Built with React.js (Vite) and styled with Tailwind CSS. Incorporates Leaflet for maps (heatmaps and polylines) and Chart.js for analytical distributions.
- **Backend**: Built with Python Flask, using Flask-SQLAlchemy for SQLite/PostgreSQL interaction, Flask-JWT-Extended for role-based session tokens, and the Gemini API for conversational public guidelines.

---

## 👥 Role-Based Portals

```mermaid
graph TD
    A[User Login / Registration] --> B{Verify JWT & Role}
    B -->|Citizen| C[Citizen Dashboard]
    B -->|Police Officer| D[Officer Dashboard]
    B -->|Administrator| E[Admin Dashboard]

    C --> C1[File & Track FIRs]
    C --> C2[Lodge Anonymous Complaints]
    C --> C3[Station Directory Search]
    C --> C4[Women Safety SOS]
    C --> C5[CopAssist AI Chatbot]

    D --> D1[Manage Assigned Cases]
    D --> D2[Respond to Active SOS Alarms]
    D --> D3[Hotspots Crime Map]
    D --> D4[Dijkstra Patrol Optimizer]

    E --> E1[User & Officer Accounts]
    E --> E2[Duty Schedule Scheduler]
    E --> E3[Broadcast Public Alerts]
    E --> E4[Citizen Feedback logs]
```

1. **Citizen Portal**: File and track FIRs, submit registered or anonymous complaints, query stations, toggle emergency safety count-downs, rate services, and converse with the safety guide.
2. **Police Officer Portal**: Manage assigned cases, view active SOS coordinates with beep-sound triggers, examine crime category hotspots, and generate optimized patrol routes.
3. **Admin Portal**: Manage officers, schedule shift rosters, broadcast priority emergency alerts, and view citizen satisfaction metrics.

---

## ⚙️ Core Modules & Logic

### 1. User Management & Authentication
Uses secure password hashing via `werkzeug.security` and signs identity payloads as JWT tokens. Custom route checking grants access exclusively to designated roles:
- File Reference: [models.py](file:///Users/callmekk14/Desktop/SPS_Kartikey/backend/models.py) and [routes/auth.py](file:///Users/callmekk14/Desktop/SPS_Kartikey/backend/routes/auth.py).

### 2. Live SOS Dispatching
Uses HTML5 Geo-location to capture coordinates and transmits a high-priority dispatch signal.
```mermaid
sequenceDiagram
    autonumber
    Citizen->>Browser: Triggers Emergency SOS countdown (5s)
    Browser->>Backend: POST /api/sos (latitude, longitude, type)
    Backend-->>Database: Saves SOSAlert model as 'active'
    Backend->>Officer Dashboard: Delivers SOS via active state polling
    Officer Dashboard->>Officer Dashboard: Flashes screen RED & sounds audible sirens
    Officer->>Backend: PUT /api/sos/<id> (resolve alert)
    Backend-->>Database: Updates status to 'resolved'
```
- File Reference: [routes/sos.py](file:///Users/callmekk14/Desktop/SPS_Kartikey/backend/routes/sos.py).

### 3. Smart Patrol Route Planner (Dijkstra Pathfinder)
Determines routes between Nagpur stations using a Dijkstra algorithm modeled on crime risk indices. Rather than calculating only the absolute shortest paths, it dynamically weights edges so that police patrol routes prioritize streets near historical crime coordinates.
- **Distance Formula**: Uses the Haversine formula to compute coordinates offsets.
- **Cost Balancing**: Junction nodes within `300m` of historical crime reports have their route cost discounted, encouraging patrol presence in those locations.
```mermaid
graph TD
    A[Select Start & Destination Stations] --> B[Load Nagpur Station & Crime Nodes]
    B --> C[Compute Haversine Distances for all Edges]
    C --> D[Identify Crimes near intersections]
    D --> E{Historical Crime nearby?}
    E -->|Yes| F[Reduce Edge Cost: Lower weight encourages Dijkstra selection]
    E -->|No| G[Keep Standard Weight based on Distance]
    F --> H[Execute Dijkstra Shortest Path Search]
    G --> H
    H --> I[Generate Optimized Path coordinates & Metrics HUD]
```
- File Reference: [routes/patrol.py](file:///Users/callmekk14/Desktop/SPS_Kartikey/backend/routes/patrol.py).

### 4. Nagpur CopAssist AI Chatbot
A safety drawer widget floating on the Landing Page and Citizen Dashboard.
```mermaid
graph TD
    A[Citizen input query] --> B{Is GEMINI_API_KEY available?}
    B -->|Yes| C[Send context-prompt with last 3 messages to Gemini API]
    B -->|No/Network Error| D[Execute Local Keyword Rules Engine]
    C --> E[Return Response text & commit log to ChatHistory]
    D --> E
    E --> F[Render formatted HTML bubbles and preset buttons]
```
- **Gemini REST Call**: Sends system instructions advising CopAssist to direct emergency cases to 112, accompanied by the user's short-term chat context.
- **Rule-Based Fallback**: Matches expressions like "fir", "complaint", "cyber", "women", or "station" to yield local Nagpur Police guidelines in standard markdown style.
- File Reference: [routes/chatbot.py](file:///Users/callmekk14/Desktop/SPS_Kartikey/backend/routes/chatbot.py) and [components/AIAssistant.jsx](file:///Users/callmekk14/Desktop/SPS_Kartikey/frontend/src/components/AIAssistant.jsx).

---

## 🛠️ Quick Installation & Setup

### 1. Run the Backend REST API
1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Install Python packages:
   ```bash
   pip3 install -r requirements.txt
   ```
   *(Ensure `Flask`, `Flask-SQLAlchemy`, `Flask-JWT-Extended`, `Flask-Cors`, and `requests` are installed)*
3. Seed the sample dataset:
   ```bash
   python3 seed.py
   ```
4. Start the server (defaults to port `5001`):
   ```bash
   python3 app.py
   ```

### 2. Run the React Frontend
1. Navigate to the frontend folder:
   ```bash
   cd ../frontend
   ```
2. Install node packages:
   ```bash
   npm install
   ```
3. Run the development server (runs on port `5173`):
   ```bash
   npm run dev
   ```
4. Open **`http://localhost:5173`** in your browser.
