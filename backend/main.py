from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import materiales, proveedores, ordenes_compra, mantenimientos

app = FastAPI(
    title="Administración API",
    description="Backend API for the Administration system",
    version="1.0.0"
)

origins = [
    "http://localhost:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(materiales.router)
app.include_router(proveedores.router)
app.include_router(ordenes_compra.router)
app.include_router(mantenimientos.router)

@app.get("/")
def root():
    return {"message": "Welcome to the Administración API"}
