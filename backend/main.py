"""FoodResQ API – serves the notebook's XGBoost pipeline and dataset analytics."""
import json
import os
from pathlib import Path
from typing import Literal

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

BASE = Path(__file__).parent
MODEL_PATH = Path(os.getenv("FOODRESQ_MODEL", BASE / "models" / "food_waste_model_xgb.pkl"))
CSV_PATH = BASE / "data" / "food_wastage_data.csv"
TARGET = "Wastage Food Amount"
CATS = ["Type of Food", "Event Type", "Storage Conditions", "Purchase History",
        "Seasonality", "Preparation Method", "Geographical Location", "Pricing"]

model = joblib.load(MODEL_PATH)
raw = pd.read_csv(CSV_PATH, encoding="utf-8-sig")
data = raw.copy()
data["Wastage Rate"] = data[TARGET] / data["Quantity of Food"] * 100
data["Food per Guest"] = data["Quantity of Food"] / data["Number of Guests"]
metrics = json.loads((BASE / "models" / "metrics.json").read_text())
REG_NAME = type(model.named_steps["regressor"]).__name__

OPTIONS = {c: sorted(raw[c].unique().tolist()) for c in CATS}
RANGES = {c: [int(raw[c].min()), int(raw[c].max())]
          for c in ["Number of Guests", "Quantity of Food"]}

app = FastAPI(title="FoodResQ API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


class PredictIn(BaseModel):
    type_of_food: Literal[tuple(OPTIONS["Type of Food"])] = Field(alias="Type of Food")
    number_of_guests: int = Field(alias="Number of Guests", ge=1, le=100000)
    event_type: Literal[tuple(OPTIONS["Event Type"])] = Field(alias="Event Type")
    quantity_of_food: int = Field(alias="Quantity of Food", ge=1, le=1000000)
    storage: Literal[tuple(OPTIONS["Storage Conditions"])] = Field(alias="Storage Conditions")
    purchase: Literal[tuple(OPTIONS["Purchase History"])] = Field(alias="Purchase History")
    season: Literal[tuple(OPTIONS["Seasonality"])] = Field(alias="Seasonality")
    preparation: Literal[tuple(OPTIONS["Preparation Method"])] = Field(alias="Preparation Method")
    location: Literal[tuple(OPTIONS["Geographical Location"])] = Field(alias="Geographical Location")
    pricing: Literal[tuple(OPTIONS["Pricing"])] = Field(alias="Pricing")
    model_config = {"populate_by_name": True}


def frame(row: dict, quantities=None) -> pd.DataFrame:
    """Same inference step as the notebook: add 'Food per Guest', then pipeline.predict."""
    quantities = [row["Quantity of Food"]] if quantities is None else quantities
    df = pd.DataFrame([{**row, "Quantity of Food": q} for q in quantities])
    df["Food per Guest"] = df["Quantity of Food"] / df["Number of Guests"]
    return df


def risk_level(rate: float) -> str:  # thresholds from the notebook
    return "Low" if rate < 10 else "Medium" if rate < 20 else "High"


@app.get("/api/health")
def health():
    return {"status": "ok", "model": REG_NAME, "model_file": MODEL_PATH.name}


@app.get("/api/meta")
def meta():
    return {"options": OPTIONS, "ranges": RANGES, "model": REG_NAME, "metrics": metrics,
            "notebook_reported": {"mae": 2.015, "rmse": 2.825, "r2": 0.926}}


@app.post("/api/predict")
def predict(body: PredictIn):
    row = {"Type of Food": body.type_of_food, "Number of Guests": body.number_of_guests,
           "Event Type": body.event_type, "Quantity of Food": body.quantity_of_food,
           "Storage Conditions": body.storage, "Purchase History": body.purchase,
           "Seasonality": body.season, "Preparation Method": body.preparation,
           "Geographical Location": body.location, "Pricing": body.pricing}
    q = body.quantity_of_food
    try:
        current = float(model.predict(frame(row))[0])
        # notebook's optimize_food_quantity: 85%..100% of quantity, step 5
        cands = np.arange(q * 0.85, q + 1, 5)
        preds = model.predict(frame(row, cands.tolist()))
    except Exception as e:  # pragma: no cover
        raise HTTPException(500, f"Prediction failed: {e}")
    best = int(np.argmin(preds))
    rec_q, rec_w = float(cands[best]), float(preds[best])
    cur_rate = current / q * 100
    warnings = []
    for k, (lo, hi) in RANGES.items():
        v = row[k]
        if v < lo or v > hi:
            warnings.append(f"{k} ({v}) is outside the training range {lo}–{hi}; "
                            "predictions outside this range are less reliable.")
    fpg = q / body.number_of_guests
    if not (data["Food per Guest"].min() <= fpg <= data["Food per Guest"].max()):
        warnings.append(f"Food per guest ({fpg:.2f}) is outside the range seen in the data "
                        f"({data['Food per Guest'].min():.2f}–{data['Food per Guest'].max():.2f}).")
    return {
        "predicted_waste": current, "waste_rate": cur_rate, "risk": risk_level(cur_rate),
        "current_quantity": q, "recommended_quantity": rec_q,
        "recommended_waste": rec_w, "recommended_waste_rate": rec_w / rec_q * 100,
        "quantity_reduction": q - rec_q, "waste_reduction": current - rec_w,
        "food_per_guest": fpg,
        "curve": [{"quantity": float(a), "waste": float(b), "rate": float(b / a * 100)}
                  for a, b in zip(cands, preds)],
        "warnings": warnings, "model": REG_NAME,
    }


def grp(col):
    g = data.groupby(col).agg(avg_waste=(TARGET, "mean"), avg_rate=("Wastage Rate", "mean"),
                              avg_guests=("Number of Guests", "mean"),
                              avg_quantity=("Quantity of Food", "mean"), records=(TARGET, "size"))
    return [{"name": k, **{a: round(float(b), 3) for a, b in v.items()}}
            for k, v in g.sort_values("avg_waste", ascending=False).iterrows()]


@app.get("/api/dashboard")
def dashboard():
    X = frame_all = data.drop(columns=[TARGET, "Wastage Rate"])
    preds = model.predict(X[["Type of Food", "Number of Guests", "Event Type", "Quantity of Food",
                             "Storage Conditions", "Purchase History", "Seasonality",
                             "Preparation Method", "Geographical Location", "Pricing",
                             "Food per Guest"]])
    d = data.assign(pred=preds)
    scatter = d.sample(min(600, len(d)), random_state=1)
    bins = np.histogram(d[TARGET], bins=12)
    corr = data[["Number of Guests", "Quantity of Food", TARGET, "Wastage Rate"]].corr()
    return {
        "kpis": {
            "records": int(len(raw)), "duplicates": int(raw.duplicated().sum()),
            "avg_waste_actual": float(d[TARGET].mean()),
            "avg_waste_predicted": float(d["pred"].mean()),
            "avg_guests": float(d["Number of Guests"].mean()),
            "avg_quantity": float(d["Quantity of Food"].mean()),
            "avg_rate": float(d["Wastage Rate"].mean()),
            "median_waste": float(d[TARGET].median()),
            "max_waste": float(d[TARGET].max()), "min_waste": float(d[TARGET].min()),
            "total_waste": float(d[TARGET].sum()), "total_quantity": float(d["Quantity of Food"].sum()),
        },
        "by_food": grp("Type of Food"), "by_event": grp("Event Type"),
        "by_prep": grp("Preparation Method"), "by_storage": grp("Storage Conditions"),
        "by_location": grp("Geographical Location"), "by_pricing": grp("Pricing"),
        "by_season": grp("Seasonality"), "by_purchase": grp("Purchase History"),
        "scatter": [{"guests": int(r["Number of Guests"]), "quantity": int(r["Quantity of Food"]),
                     "waste": int(r[TARGET]), "event": r["Event Type"]} for _, r in scatter.iterrows()],
        "histogram": [{"range": f"{bins[1][i]:.0f}–{bins[1][i+1]:.0f}", "count": int(c)}
                      for i, c in enumerate(bins[0])],
        "correlation": {k: round(float(v), 3) for k, v in corr[TARGET].items() if k != TARGET},
        "model": {"name": REG_NAME, **metrics,
                  "notebook_reported": {"mae": 2.015, "rmse": 2.825, "r2": 0.926}},
    }


@app.get("/api/insights")
def insights():
    d = dashboard()
    prep = d["by_prep"]
    hi, lo = prep[0], prep[-1]
    food, loc = d["by_food"], d["by_location"]
    stor = {s["name"]: s for s in d["by_storage"]}
    ev = d["by_event"]
    corr = d["correlation"]
    top_rate = sorted(d["by_prep"], key=lambda x: -x["avg_rate"])[0]
    pri = d["by_pricing"]
    cards = [
        {"category": "Waste analysis", "title": f"{hi['name']} produces the most waste",
         "body": f"{hi['name']} events average {hi['avg_waste']:.1f} units of waste versus {lo['avg_waste']:.1f} "
                 f"for {lo['name']} ({(hi['avg_waste']/lo['avg_waste']-1)*100:.0f}% higher)."},
        {"category": "Waste analysis", "title": "Waste scales with event size",
         "body": f"Wastage correlates {corr['Number of Guests']:.2f} with guest count and "
                 f"{corr['Quantity of Food']:.2f} with food quantity, but the waste rate averages only "
                 f"{d['kpis']['avg_rate']:.1f}% of the food prepared."},
        {"category": "Waste analysis", "title": f"{ev[0]['name']} events lead on waste",
         "body": f"{ev[0]['name']} averages {ev[0]['avg_waste']:.1f} units against {ev[-1]['avg_waste']:.1f} for "
                 f"{ev[-1]['name']}; event type is a smaller driver than preparation method."},
        {"category": "Preparation quantities", "title": "Plan food per guest, not just totals",
         "body": f"The dataset's average is {data['Food per Guest'].mean():.2f} units per guest "
                 f"(range {data['Food per Guest'].min():.2f}–{data['Food per Guest'].max():.2f}). Use the Predict page "
                 "to test 85–100% of your planned quantity; it picks the level with the lowest predicted waste."},
        {"category": "Preparation quantities", "title": f"Highest waste rate: {top_rate['name']}",
         "body": f"{top_rate['name']} wastes {top_rate['avg_rate']:.1f}% of food on average. "
                 "Prepare in batches or release food in waves for these events."},
        {"category": "Storage", "title": "Storage alone does not explain waste",
         "body": f"Refrigerated events average {stor['Refrigerated']['avg_waste']:.1f} units vs "
                 f"{stor['Room Temperature']['avg_waste']:.1f} for room temperature. The gap is small in this data, "
                 "so treat storage as a spoilage-safety measure and check Weather Intelligence for heat/humidity."},
        {"category": "Reduction tips", "title": f"{food[0]['name']} has the highest average waste",
         "body": f"{food[0]['name']} averages {food[0]['avg_waste']:.1f} units ({food[0]['avg_rate']:.1f}% rate); "
                 f"{food[-1]['name']} is lowest at {food[-1]['avg_waste']:.1f}. Prioritise portion control on the former."},
        {"category": "Reduction tips", "title": f"{loc[0]['name']} locations waste most",
         "body": f"{loc[0]['name']} averages {loc[0]['avg_waste']:.1f} units; {loc[-1]['name']} {loc[-1]['avg_waste']:.1f}. "
                 "Region-specific headcount confirmation (RSVPs) can narrow the gap."},
        {"category": "Patterns", "title": "Pricing tiers",
         "body": " · ".join(f"{p['name']}: {p['avg_waste']:.1f}" for p in pri) + " average units wasted."},
    ]
    return {"cards": cards}


# Serve the built React app when present (single-process deployment)
DIST = BASE.parent / "frontend" / "dist"
if DIST.exists():
    app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")

    @app.get("/{path:path}")
    def spa(path: str):
        f = DIST / path
        return FileResponse(f if f.is_file() else DIST / "index.html")
