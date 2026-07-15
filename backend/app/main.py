from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database.db import engine, Base, SessionLocal
from app.models.models import HCP, User
from app.api.endpoints import router
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI App
app = FastAPI(
    title="AI-First CRM HCP Module",
    description="Backend API for Healthcare Professional Interaction logging with LangGraph Agent",
    version="1.0.0"
)

# Set up CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this to your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Router
app.include_router(router)

def seed_database():
    """Seeds default representative and doctor profiles if table is empty."""
    db = SessionLocal()
    try:
        # 1. Seed default representative user
        if db.query(User).count() == 0:
            rep = User(
                username="rep_shivam",
                name="Shivam Sharma",
                email="shivam.sharma@pharma.com"
            )
            db.add(rep)
            db.flush()
            logger.info("Database seeded: Representative User created.")

        # 2. Seed initial doctors (HCPs)
        if db.query(HCP).count() == 0:
            doctors = [
                HCP(name="Dr. Amit Sharma", hospital="Apollo Hospital", specialty="Cardiology", email="amit.sharma@apollo.com"),
                HCP(name="Dr. Priya Verma", hospital="Max Healthcare", specialty="Oncology", email="priya.verma@max.com"),
                HCP(name="Dr. Rajesh Gupta", hospital="Fortis Hospital", specialty="Pediatrics", email="rajesh.gupta@fortis.com"),
                HCP(name="Dr. Sneha Patel", hospital="Medanta Medicity", specialty="Neurology", email="sneha.patel@medanta.com")
            ]
            db.add_all(doctors)
            db.flush()
            logger.info("Database seeded: Initial HCPs added.")
            
        db.commit()
    except Exception as e:
        db.rollback()
        logger.error(f"Error seeding database: {e}")
    finally:
        db.close()

@app.on_event("startup")
def on_startup():
    logger.info("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    logger.info("Tables created. Seeding initial data...")
    seed_database()
    logger.info("Startup sequence completed successfully.")

@app.get("/")
def read_root():
    return {"message": "AI-First CRM HCP Module API is running. Access docs at /docs."}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
