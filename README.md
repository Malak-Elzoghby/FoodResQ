# FoodResQ – Smart Food Waste Intelligence

React + Tailwind + Recharts frontend, FastAPI backend, and the XGBoost pipeline from `food_project.ipynb`.

## Run (development)
```bash
# 1. Backend
cd backend
pip install -r requirements.txt
python train_model.py          # optional: rebuilds models/food_waste_model_xgb.pkl from the CSV
uvicorn main:app --reload --port 8000

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                    # http://localhost:5173 (proxies /api to :8000)
```

## Run (single process)
```bash
cd frontend && npm install && npm run build
cd ../backend && uvicorn main:app --port 8000     # http://localhost:8000 serves API + built site
```

## About the model (important)
`food_waste_model_xgb.pkl` you uploaded actually contains the **RandomForestRegressor** pipeline: the last
notebook cell runs `joblib.dump(model, "food_waste_model_xgb.pkl")`, and `model` is the Random Forest, which
overwrote the earlier XGBoost save. `train_model.py` rebuilds the notebook's **XGBoost** pipeline with identical
steps (drop duplicates, `Food per Guest`, 80/20 split `random_state=42`, OneHotEncoder + passthrough,
`XGBRegressor(n_estimators=400, max_depth=4, learning_rate=0.05, subsample=0.8, colsample_bytree=0.8)`).
Retrained test metrics: MAE 2.011, RMSE 2.837, R² 0.925 (notebook printed 2.015 / 2.825 / 0.926; tiny
differences come from the XGBoost version). The uploaded Random Forest file is kept in `backend/models/`;
to serve it instead: `FOODRESQ_MODEL=models/food_waste_model_rf_uploaded.pkl uvicorn main:app`.
(Fix in your notebook: change the last save cell to `joblib.dump(xgb_model, ...)`.)

## API
`GET /api/meta` · `GET /api/dashboard` · `GET /api/insights` · `POST /api/predict` · `GET /api/health`
Weather is fetched in the browser directly from Open-Meteo.
