from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
from typing import Optional
from sklearn.linear_model import LinearRegression
import numpy as np
import time

START_TIME = time.time()

app = FastAPI()

# Allow CORS for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_filtered_df(year: Optional[int] = None, region: Optional[str] = None, vehicle_type: Optional[str] = 'All'):
    # Read the real-time CSV data directly on every request
    try:
        fdf = pd.read_csv('data.csv')
    except FileNotFoundError:
        fdf = pd.DataFrame()
        
    if fdf.empty:
        return fdf
        
    if year:
        fdf = fdf[fdf['Year'] == year]
    if region and region != 'All India':
        fdf = fdf[fdf['Region'] == region]
    if vehicle_type and vehicle_type != 'All':
        fdf = fdf[fdf['VehicleType'] == vehicle_type]
        
    return fdf

@app.get("/api/kpis")
def get_kpis(year: int = 2026, region: str = 'All India', vehicle: str = 'All'):
    fdf = get_filtered_df(year, region, vehicle)
    
    if fdf.empty:
        return {"ev_sold": 0, "stations": 0, "adoption_rate": 0, "avg_savings": 0}

    total_ev = fdf['EVSold_Millions'].sum()
    total_stations = fdf['ChargingStations'].sum()
    # Adoption rate is an average here for simplicity
    avg_adoption = fdf['AdoptionRate'].mean()
    avg_savings = fdf['AvgCostSavings'].mean()
    
    return {
        "ev_sold": round(total_ev, 2),
        "stations": int(total_stations),
        "adoption_rate": round(avg_adoption, 1),
        "avg_savings": int(avg_savings)
    }

@app.get("/api/charts/growth")
def get_growth_chart(region: str = 'All India', vehicle: str = 'All'):
    # Growth is over years 2020 to 2026
    fdf = get_filtered_df(None, region, vehicle)
    if fdf.empty:
        return {"labels": [], "ev_sales": [], "stations": []}
    
    # Group by year
    yearly = fdf.groupby('Year').sum(numeric_only=True).reset_index()
    yearly = yearly.sort_values('Year')
    
    return {
        "labels": yearly['Year'].astype(str).tolist(),
        "ev_sales": yearly['EVSold_Millions'].tolist(),
        "stations": [s/10000 for s in yearly['ChargingStations'].tolist()] # scaled down to line up nicely
    }

@app.get("/api/charts/regional")
def get_regional_chart(year: int = 2026, vehicle: str = 'All'):
    fdf = get_filtered_df(year, None, vehicle)
    if fdf.empty:
        return {"labels": [], "data": []}
    
    regional = fdf.groupby('Region')['AdoptionRate'].mean().reset_index()
    return {
        "labels": regional['Region'].tolist(),
        "data": regional['AdoptionRate'].tolist()
    }

@app.get("/api/charts/correlation")
def get_correlation_chart(year: int = 2026, vehicle: str = 'All'):
    fdf = get_filtered_df(year, None, vehicle)
    if fdf.empty:
        return {"data": []}
    
    # Returning x: stations per 100k, y: adoption
    # Based on the original script, stations per 100k was randomly 50-500. 
    # Let's derive a mock metric from stations (stations / 100 for scale) and adoption
    records = []
    for _, row in fdf.iterrows():
        # Create a tiny noise for scatter look
        for _ in range(5): 
            records.append({
                "x": int(row['ChargingStations'] / 100) + np.random.randint(-10, 10),
                "y": round(row['AdoptionRate'] + np.random.uniform(-2, 2), 1)
            })
    return {"data": records}

@app.get("/api/charts/costs")
def get_costs_chart(year: int = 2026, vehicle: str = 'All'):
    fdf = get_filtered_df(year, 'All India', vehicle) # Just use all India average
    if fdf.empty:
        return {"ev": [], "ice": []}
    
    avg_ev_init = fdf['CostEVInitial'].mean()
    avg_ev_ener = fdf['CostEVEnergy'].mean()
    avg_ev_maint = fdf['CostEVMaintenance'].mean()
    
    avg_ice_init = fdf['CostICEInitial'].mean()
    avg_ice_ener = fdf['CostICEEnergy'].mean()
    avg_ice_maint = fdf['CostICEMaintenance'].mean()
    
    return {
        "ev": [avg_ev_init, avg_ev_ener, avg_ev_maint],
        "ice": [avg_ice_init, avg_ice_ener, avg_ice_maint]
    }

@app.get("/api/predict")
def predict_target(region: str = 'All India', vehicle: str = 'All'):
    fdf = get_filtered_df(None, region, vehicle)
    if fdf.empty or len(fdf) < 5:
        return {"prediction_2030": 0, "msg": "Not enough data"}
    
    yearly = fdf.groupby('Year')['AdoptionRate'].mean().reset_index()
    X = yearly[['Year']].values
    y = yearly['AdoptionRate'].values
    
    model = LinearRegression()
    model.fit(X, y)
    
    # Predict for 2030
    pred = model.predict([[2030]])[0]
    # Bound it reasonably
    pred = min(max(pred, 0), 100)
    
    return {
        "target_2030": round(pred, 1)
    }

# Mount static files at root
app.mount("/", StaticFiles(directory=".", html=True), name="static")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
