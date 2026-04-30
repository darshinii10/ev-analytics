import csv
import random
import time

regions = ['Rajasthan', 'Mumbai', 'Gujarat', 'West Bengal', 'Uttar Pradesh', 'Karnataka', 'Tamil Nadu', 'Delhi']
years = [2020, 2021, 2022, 2023, 2024, 2025, 2026]

def generate_base_data():
    data = []
    for year in years:
        for region in regions:
            for v_type in ['2 Wheeler', '4 Wheeler']:
                # Base growth logic
                growth_factor = (year - 2019) ** 2
                
                # Region multipliers
                if region == 'Mumbai': rm = 1.2
                elif region == 'Gujarat': rm = 1.1
                elif region == 'Rajasthan': rm = 0.9
                elif region == 'Karnataka': rm = 1.3
                elif region == 'Tamil Nadu': rm = 1.15
                elif region == 'Delhi': rm = 1.25
                elif region == 'Uttar Pradesh': rm = 0.85
                else: rm = 0.8
                
                base_ev = 0.05 * growth_factor * rm
                ev_sold = base_ev * random.uniform(0.9, 1.1)
                
                if v_type == '2 Wheeler':
                    ev_sold = ev_sold * 0.85 # 85% of EV sales are 2W
                    stations = ev_sold * 3000 * random.uniform(0.9, 1.1)
                    adoption = (ev_sold / (ev_sold + 2.0)) * 100 * rm
                    
                    savings = 15000 + (year - 2019) * 2000
                    
                    ev_init = 120000 - (year - 2019) * 3000
                    ev_ener = 8000 + (year - 2019) * 500
                    ev_maint = 3000 + (year - 2019) * 200
                    
                    ice_init = 90000 + (year - 2019) * 2000
                    ice_ener = 25000 + (year - 2019) * 1500
                    ice_maint = 6000 + (year - 2019) * 500
                else:
                    ev_sold = ev_sold * 0.15 # 15% are 4W
                    stations = ev_sold * 15000 * random.uniform(0.9, 1.1)
                    adoption = (ev_sold / (ev_sold + 0.5)) * 100 * rm
                    
                    savings = 50000 + (year - 2019) * 5000
                    
                    ev_init = 1500000 - (year - 2019) * 20000
                    ev_ener = 150000 + (year - 2019) * 1000
                    ev_maint = 50000 + (year - 2019) * 500
                    
                    ice_init = 1000000 + (year - 2019) * 10000
                    ice_ener = 500000 + (year - 2019) * 15000
                    ice_maint = 150000 + (year - 2019) * 5000
                
                data.append([
                    year, region, v_type,
                    ev_sold, stations, adoption, savings,
                    ev_init, ev_ener, ev_maint,
                    ice_init, ice_ener, ice_maint
                ])
    return data

def main():
    print("Generating base data...")
    base_data = generate_base_data()
    
    print("Starting real-time CSV data stream. Press Ctrl+C to stop.")
    elapsed = 0
    
    while True:
        # Calculate real-time continuous growth
        base_growth = 1.0 + (elapsed * 0.0005)
        
        with open('data.csv', 'w', newline='') as f:
            writer = csv.writer(f)
            writer.writerow(['Year', 'Region', 'VehicleType', 'EVSold_Millions', 'ChargingStations', 'AdoptionRate', 'AvgCostSavings', 'CostEVInitial', 'CostEVEnergy', 'CostEVMaintenance', 'CostICEInitial', 'CostICEEnergy', 'CostICEMaintenance'])
            
            for row in base_data:
                year, region, v_type, ev_sold, stations, adoption, savings, ev_init, ev_ener, ev_maint, ice_init, ice_ener, ice_maint = row
                
                # Apply real-time jitter and growth to base data
                jitter_ev = random.uniform(-0.015, 0.025)
                jitter_stations = random.uniform(-0.01, 0.03)
                jitter_adoption = random.uniform(-0.01, 0.015)
                
                rt_ev_sold = max(0.001, ev_sold * (base_growth + jitter_ev))
                rt_stations = max(5, int(stations * (base_growth + jitter_stations)))
                rt_adoption = min(100.0, max(0.1, adoption * (base_growth + jitter_adoption)))
                
                writer.writerow([
                    year, region, v_type,
                    round(rt_ev_sold, 3), int(rt_stations), round(rt_adoption, 1), int(savings),
                    int(ev_init), int(ev_ener), int(ev_maint),
                    int(ice_init), int(ice_ener), int(ice_maint)
                ])
                
        elapsed += 2.5
        time.sleep(2.5)

if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        print("\nReal-time data generation stopped gracefully.")
