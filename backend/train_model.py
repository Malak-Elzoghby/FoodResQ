"""Reproduce the notebook's XGBoost pipeline exactly and save it.

Mirrors food_project.ipynb: drop duplicates -> add 'Food per Guest' ->
80/20 split (random_state=42) -> OneHotEncoder + passthrough -> XGBRegressor.
"""
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from xgboost import XGBRegressor

BASE = Path(__file__).parent
CAT = ["Type of Food", "Event Type", "Storage Conditions", "Purchase History",
       "Seasonality", "Preparation Method", "Geographical Location", "Pricing"]
NUM = ["Number of Guests", "Quantity of Food", "Food per Guest"]
TARGET = "Wastage Food Amount"

df = pd.read_csv(BASE / "data" / "food_wastage_data.csv", encoding="utf-8-sig")
df = df.drop_duplicates().reset_index(drop=True)
df["Food per Guest"] = df["Quantity of Food"] / df["Number of Guests"]

X = df[["Type of Food", "Number of Guests", "Event Type", "Quantity of Food",
        "Storage Conditions", "Purchase History", "Seasonality",
        "Preparation Method", "Geographical Location", "Pricing", "Food per Guest"]]
y = df[TARGET]
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.20, random_state=42)

pre = ColumnTransformer([("cat", OneHotEncoder(handle_unknown="ignore"), CAT),
                         ("num", "passthrough", NUM)])
model = Pipeline([("preprocessor", pre),
                  ("regressor", XGBRegressor(n_estimators=400, max_depth=4,
                                             learning_rate=0.05, subsample=0.8,
                                             colsample_bytree=0.8, random_state=42))])
model.fit(X_tr, y_tr)
pred = model.predict(X_te)
metrics = {"mae": float(mean_absolute_error(y_te, pred)),
           "rmse": float(np.sqrt(mean_squared_error(y_te, pred))),
           "r2": float(r2_score(y_te, pred)),
           "train_rows": int(len(X_tr)), "test_rows": int(len(X_te))}
print(metrics)
joblib.dump(model, BASE / "models" / "food_waste_model_xgb.pkl")
(BASE / "models" / "metrics.json").write_text(json.dumps(metrics, indent=2))
