# 📸 Nagpur Smart Police Station - Visual Walkthrough

This document presents a step-by-step walkthrough of the Smart Police Station platform, showing the interface and workflows through screenshots captured from the working application.

All screenshot image assets are located in the [snapshots](./snapshots) folder.

---

## Step 1: Public Landing Page
**File:** `snapshots/landing.png`  
**Path:** [snapshots/landing.png](file:///Users/callmekk14/Desktop/SPS_Kartikey/snapshots/landing.png)

### Description
The Landing Page serves as the public facade for Nagpur citizens. It features:
* **Interactive Station Directory:** Map displaying police stations in the city with contact details.
* **Emergency Hotlines Quick Access:** Visual cards displaying emergency numbers (112, 1091, etc.).
* **Nagpur CopAssist AI Chatbot:** A floating chat drawer widget at the bottom right that answers queries using AI or a local backup guidelines rules-engine.

![Landing Page](./snapshots/landing.png)

---

## Step 2: Integrated Login Portal
**File:** `snapshots/login.png`  
**Path:** [snapshots/login.png](file:///Users/callmekk14/Desktop/SPS_Kartikey/snapshots/login.png)

### Description
A single unified login interface configured with three role-based tabs:
1. **Citizen Portal** (Default tab)
2. **Police Officer Portal**
3. **Administrator Portal**

For development convenience, quick-fill links are provided to test the platform using seeded profiles instantly.

![Login Page](./snapshots/login.png)

---

## Step 3: Citizen Dashboard
**File:** `snapshots/citizen_dashboard.png`  
**Path:** [snapshots/citizen_dashboard.png](file:///Users/callmekk14/Desktop/SPS_Kartikey/snapshots/citizen_dashboard.png)

### Description
Once a citizen signs in, they are redirected to their personalized dashboard:
* **SOS Panic Countdown:** A countdown button which, when pressed, triggers a live geolocation fetch and logs a critical emergency alert in the backend.
* **FIR Filing & Tracking Form:** Citizens can submit formal reports with descriptions, crime categories, locations, and attach photographs of the incident.
* **Anonymous Tips Submission:** Submit feedback or tips without revealing identity details.
* **Service Rating Log:** Review local police stations and rate their services.

![Citizen Dashboard](./snapshots/citizen_dashboard.png)

---

## Step 4: Police Officer Dashboard
**File:** `snapshots/officer_dashboard.png`  
**Path:** [snapshots/officer_dashboard.png](file:///Users/callmekk14/Desktop/SPS_Kartikey/snapshots/officer_dashboard.png)

### Description
The police officer console focuses on operational responsiveness and analytical features:
* **Live Emergency Dispatch Panel:** Displays active SOS notifications, flashing red with audio alerts when a citizen initiates an SOS alarm.
* **Assigned Cases Manager:** Update FIR tracking status (e.g., Pending, Under Investigation, Resolved).
* **Crime Hotspot Heatmap:** Interactive Leaflet map plotting historical crime coordinates to guide law enforcement focus.
* **Dijkstra Patrol Optimizer:** Input start and destination stations to generate paths dynamically adjusted to pass near crime hotspots.

![Officer Dashboard](./snapshots/officer_dashboard.png)

---

## Step 5: Administrator Portal
**File:** `snapshots/admin_dashboard.png`  
**Path:** [snapshots/admin_dashboard.png](file:///Users/callmekk14/Desktop/SPS_Kartikey/snapshots/admin_dashboard.png)

### Description
The management center of the platform:
* **Priority Broadcast Alerts:** Send urgent alerts (e.g., weather warnings, traffic diversions, public safety warnings) that display immediately on citizen dashboards.
* **Duty Shift Scheduler:** Plan and schedule shift rosters for police officers.
* **Satisfaction Metrics & Analytics:** Bar/Line charts illustrating public rating records and feedback sentiment distributions.

![Admin Dashboard](./snapshots/admin_dashboard.png)
