import json
from datetime import datetime, timedelta
import random
from app import create_app
from models import db, User, PoliceStation, Officer, CrimeReport

def seed_database():
    app = create_app()
    with app.app_context():
        # Clear existing tables to prevent duplicate keys during seed
        db.drop_all()
        db.create_all()
        print("Cleared and recreated all tables.")

        # 1. Create Police Stations
        stations_data = [
            {
                "name": "Sadar Police Station",
                "address": "Sadar, Nagpur, Maharashtra 440001",
                "contact_number": "+91-712-2561234",
                "email": "sadar.ps@nagpurpolice.gov.in",
                "jurisdiction_area": "Sadar, Civil Lines, Raj Nagar",
                "latitude": 21.1610,
                "longitude": 79.0805
            },
            {
                "name": "Sitabuldi Police Station",
                "address": "Sitabuldi, Nagpur, Maharashtra 440012",
                "contact_number": "+91-712-2565678",
                "email": "sitabuldi.ps@nagpurpolice.gov.in",
                "jurisdiction_area": "Sitabuldi, Dharampeth, Ramdaspeth",
                "latitude": 21.1415,
                "longitude": 79.0845
            },
            {
                "name": "Sonegaon Police Station",
                "address": "Wardha Rd, Sonegaon, Nagpur, Maharashtra 440025",
                "contact_number": "+91-712-2289101",
                "email": "sonegaon.ps@nagpurpolice.gov.in",
                "jurisdiction_area": "Sonegaon, Manish Nagar, Pratap Nagar",
                "latitude": 21.1008,
                "longitude": 79.0560
            },
            {
                "name": "Nandanvan Police Station",
                "address": "Nandanvan, Nagpur, Maharashtra 440009",
                "contact_number": "+91-712-2712131",
                "email": "nandanvan.ps@nagpurpolice.gov.in",
                "jurisdiction_area": "Nandanvan, Sakardara, Hasanbagh",
                "latitude": 21.1390,
                "longitude": 79.1320
            },
            {
                "name": "Dhantoli Police Station",
                "address": "Dhantoli, Nagpur, Maharashtra 440012",
                "contact_number": "+91-712-2443141",
                "email": "dhantoli.ps@nagpurpolice.gov.in",
                "jurisdiction_area": "Dhantoli, Congress Nagar, Lokmat Square",
                "latitude": 21.1350,
                "longitude": 79.0790
            }
        ]

        stations = []
        for s in stations_data:
            station = PoliceStation(**s)
            db.session.add(station)
            stations.append(station)
        
        db.session.commit()
        print(f"Seeded {len(stations)} police stations.")

        # 2. Create Users
        # Admin User
        admin_user = User(
            username="admin",
            email="admin@nagpurpolice.gov.in",
            role="admin",
            full_name="Nagpur Police Administrator",
            phone="+91-712-1000000",
            address="Nagpur Police HQ, Civil Lines"
        )
        admin_user.set_password("admin123")
        db.session.add(admin_user)

        # Officers
        officer1_user = User(
            username="officer_sharma",
            email="sharma@nagpurpolice.gov.in",
            role="officer",
            full_name="Inspector Rajesh Sharma",
            phone="+91-9876543210",
            address="Police Quarters, Sadar, Nagpur"
        )
        officer1_user.set_password("officer123")
        db.session.add(officer1_user)

        officer2_user = User(
            username="officer_patil",
            email="patil@nagpurpolice.gov.in",
            role="officer",
            full_name="Sub-Inspector Anjali Patil",
            phone="+91-9876543211",
            address="Pratap Nagar, Nagpur"
        )
        officer2_user.set_password("officer123")
        db.session.add(officer2_user)

        officer3_user = User(
            username="officer_deshmukh",
            email="deshmukh@nagpurpolice.gov.in",
            role="officer",
            full_name="Assistant Inspector Amit Deshmukh",
            phone="+91-9876543212",
            address="Sonegaon, Nagpur"
        )
        officer3_user.set_password("officer123")
        db.session.add(officer3_user)

        # Citizens
        citizen1_user = User(
            username="citizen_kartikey",
            email="kartikey@gmail.com",
            role="citizen",
            full_name="Kartikey Sharma",
            phone="+91-8888888888",
            address="Dharampeth, Nagpur"
        )
        citizen1_user.set_password("citizen123")
        db.session.add(citizen1_user)

        db.session.commit()
        print("Seeded basic users.")

        # 3. Create Officer Profiles
        officer1 = Officer(
            user_id=officer1_user.id,
            police_station_id=stations[0].id, # Sadar
            rank="Inspector",
            department="Crime Branch",
            status="active"
        )
        officer2 = Officer(
            user_id=officer2_user.id,
            police_station_id=stations[1].id, # Sitabuldi
            rank="Sub-Inspector",
            department="Traffic & Safety",
            status="active"
        )
        officer3 = Officer(
            user_id=officer3_user.id,
            police_station_id=stations[2].id, # Sonegaon
            rank="Assistant Inspector",
            department="General Investigations",
            status="active"
        )
        db.session.add_all([officer1, officer2, officer3])
        db.session.commit()
        print("Seeded officer profiles linked to users and stations.")

        # 4. Create Historical Crime Reports for Heatmap
        crime_categories = ["Theft", "Robbery", "Assault", "Cyber Crime", "Traffic Violations", "Missing Persons"]
        descriptions = {
            "Theft": "Bicycle stolen from residential driveway overnight.",
            "Robbery": "Mobile phone and wallet snatched at knife-point near railway station square.",
            "Assault": "Physical altercation reported outside a restaurant late evening.",
            "Cyber Crime": "Victim reported credit card cloning and unauthorized transactions.",
            "Traffic Violations": "Reckless driving and driving through red lights near junction.",
            "Missing Persons": "A teenager missing from house since yesterday morning."
        }

        # Seed around Nagpur coordinates
        # Center is roughly 21.14, 79.08. We add slight random shifts
        base_lat = 21.1458
        base_lng = 79.0882

        for i in range(40):
            cat = random.choice(crime_categories)
            # Create random positions within Nagpur area
            lat = base_lat + random.uniform(-0.06, 0.06)
            lng = base_lng + random.uniform(-0.06, 0.06)
            days_ago = random.randint(1, 60)
            date_committed = datetime.utcnow() - timedelta(days=days_ago)

            report = CrimeReport(
                reporter_id=citizen1_user.id if random.random() > 0.5 else None,
                category=cat,
                description=descriptions[cat],
                date_committed=date_committed,
                location_address=f"Location {i+1}, Nagpur District",
                latitude=lat,
                longitude=lng
            )
            db.session.add(report)

        db.session.commit()
        print("Seeded historical crime reports for map analytics.")

if __name__ == '__main__':
    seed_database()
