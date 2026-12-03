import streamlit as st
import pandas as pd
import numpy as np
import joblib
from pathlib import Path

st.set_page_config(
    page_title="FoodResQ | Smart Food Waste Assistant",
    page_icon="🍽️",
    layout="wide"
)

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "food_waste_model.pkl"
SAFE_PATH = BASE_DIR / "safe_consumption.csv"
DATA_PATH = BASE_DIR / "food_wastage_data.csv"

CATEGORICAL_FEATURES = [
    "Type of Food", "Event Type", "Storage Conditions",
    "Purchase History", "Seasonality", "Preparation Method",
    "Geographical Location", "Pricing"
]
NUMERICAL_FEATURES = [
    "Number of Guests", "Quantity of Food", "Food per Guest"
]


@st.cache_resource
def load_model():
    return joblib.load(MODEL_PATH)


@st.cache_data
def load_reference_data():
    data = pd.read_csv(DATA_PATH).drop_duplicates().copy()
    data["Consumed Food"] = data["Quantity of Food"] - data["Wastage Food Amount"]
    data["Consumed per Guest"] = data["Consumed Food"] / data["Number of Guests"]
    safe_table = pd.read_csv(SAFE_PATH, index_col=[0, 1])["Safe Consumed per Guest"]
    return data, safe_table


def predict_food_waste(model, event_data):
    input_df = pd.DataFrame([event_data])
    input_df["Food per Guest"] = (
        input_df["Quantity of Food"] / input_df["Number of Guests"]
    )
    model_input = input_df[CATEGORICAL_FEATURES + NUMERICAL_FEATURES]
    prediction = float(model.predict(model_input)[0])
    return float(np.clip(prediction, 0, event_data["Quantity of Food"]))


def risk_level(waste_rate):
    if waste_rate < 10:
        return "Low"
    if waste_rate < 20:
        return "Medium"
    return "High"


def optimize_food_quantity(model, event_data, data, safe_consumption):
    current_quantity = float(event_data["Quantity of Food"])
    guests = int(event_data["Number of Guests"])
    key = (event_data["Type of Food"], event_data["Event Type"])

    if key in safe_consumption.index:
        safe_per_guest = float(safe_consumption.loc[key])
    else:
        safe_per_guest = float(data["Consumed per Guest"].quantile(0.75))

    required_food = guests * safe_per_guest
    start = max(1, int(np.floor(current_quantity * 0.70)))
    candidates = np.arange(start, int(np.floor(current_quantity)) + 1, 1)

    rows = []
    for quantity in candidates:
        candidate_input = {**event_data, "Quantity of Food": float(quantity)}
        waste = predict_food_waste(model, candidate_input)
        consumption = float(quantity) - waste
        rows.append({
            "Quantity": float(quantity),
            "Predicted Waste": waste,
            "Predicted Waste Rate": waste / float(quantity) * 100,
            "Predicted Consumption": consumption,
            "Covers Guests": consumption >= required_food
        })

    results = pd.DataFrame(rows)
    feasible = results[results["Covers Guests"]]

    if feasible.empty:
        best = results.iloc[-1]
        status = (
            "The current quantity may not cover the estimated guest "
            "requirement. No reduction is recommended."
        )
    else:
        best = feasible.iloc[0]
        status = "A lower quantity meets the estimated food requirement."

    return results, best, required_food, safe_per_guest, status


st.title("FoodResQ")
st.subheader("Smart Food Waste Prediction & Quantity Recommendation")
st.write(
    "Plan event food quantities using machine learning. Estimate food waste "
    "and explore a recommendation that considers how much guests are expected to consume."
)

required_files = {
    "food_waste_model.pkl": MODEL_PATH,
    "safe_consumption.csv": SAFE_PATH,
    "food_wastage_data.csv": DATA_PATH
}
missing = [name for name, file_path in required_files.items() if not file_path.exists()]

if missing:
    st.error("Place these required files in the same folder as app.py:")
    for name in missing:
        st.code(name)
    st.stop()

try:
    model = load_model()
    data, safe_consumption = load_reference_data()
except Exception as error:
    st.error(f"Could not load the project files: {error}")
    st.stop()

st.divider()
st.header("Event details")
st.write("Enter the event information to get a food waste estimate.")

with st.form("foodresq_form"):
    left, right = st.columns(2)

    with left:
        food_type = st.selectbox(
            "Type of Food", sorted(data["Type of Food"].dropna().unique())
        )
        event_type = st.selectbox(
            "Event Type", sorted(data["Event Type"].dropna().unique())
        )
        guests = st.number_input("Number of Guests", min_value=1, value=200, step=1)
        quantity = st.number_input(
            "Quantity of Food", min_value=1.0, value=300.0, step=1.0
        )
        storage = st.selectbox(
            "Storage Conditions",
            sorted(data["Storage Conditions"].dropna().unique())
        )
    with right:
        purchase_history = st.selectbox(
            "Purchase History", sorted(data["Purchase History"].dropna().unique())
        )
        seasonality = st.selectbox(
            "Seasonality", sorted(data["Seasonality"].dropna().unique())
        )
        preparation = st.selectbox(
            "Preparation Method",
            sorted(data["Preparation Method"].dropna().unique())
        )
        location = st.selectbox(
            "Geographical Location",
            sorted(data["Geographical Location"].dropna().unique())
        )
        pricing = st.selectbox(
            "Pricing", sorted(data["Pricing"].dropna().unique())
        )

    submitted = st.form_submit_button(
        "Analyze Event", type="primary", use_container_width=True
    )

if submitted:
    event_data = {
        "Type of Food": food_type,
        "Number of Guests": int(guests),
        "Event Type": event_type,
        "Quantity of Food": float(quantity),
        "Storage Conditions": storage,
        "Purchase History": purchase_history,
        "Seasonality": seasonality,
        "Preparation Method": preparation,
        "Geographical Location": location,
        "Pricing": pricing
    }

    try:
        current_waste = predict_food_waste(model, event_data)
        current_rate = current_waste / float(quantity) * 100

        results, best, required_food, safe_per_guest, status = optimize_food_quantity(
            model, event_data, data, safe_consumption
        )

        recommended_quantity = float(best["Quantity"])
        recommended_waste = float(best["Predicted Waste"])
        quantity_reduction = float(quantity) - recommended_quantity
        waste_reduction = current_waste - recommended_waste

        st.divider()
        st.header("FoodResQ analysis")

        c1, c2, c3 = st.columns(3)
        c1.metric("Predicted Food Waste", f"{current_waste:.2f}")
        c2.metric("Predicted Waste Rate", f"{current_rate:.1f}%")
        c3.metric("Waste Risk Level", risk_level(current_rate))

        st.subheader("Recommended food quantity")
        r1, r2, r3 = st.columns(3)
        r1.metric("Current Quantity", f"{float(quantity):.2f}")
        r2.metric(
            "Recommended Quantity",
            f"{recommended_quantity:.2f}",
            delta=f"{-quantity_reduction:.2f}",
            delta_color="inverse"
        )
        r3.metric("Potential Waste Reduction", f"{waste_reduction:.2f}")

        st.info(status)

        with st.expander("How was this recommendation calculated?"):
            st.write(f"Estimated safe consumption per guest: {safe_per_guest:.2f}")
            st.write(f"Estimated food requirement: {required_food:.2f}")
            st.write(f"Predicted waste at recommended quantity: {recommended_waste:.2f}")
            st.write(
                "The app tests quantities from 70% of the current quantity "
                "up to the current quantity. It selects the smallest tested "
                "quantity whose predicted consumption meets the estimated requirement."
            )

        st.subheader("Quantity optimization")
        st.line_chart(results.set_index("Quantity")[["Predicted Consumption"]])

        with st.expander("View tested quantities"):
            st.dataframe(
                results.style.format({
                    "Quantity": "{:.2f}",
                    "Predicted Waste": "{:.2f}",
                    "Predicted Waste Rate": "{:.1f}%",
                    "Predicted Consumption": "{:.2f}"
                }),
                use_container_width=True
            )

        st.warning(
            "FoodResQ provides estimates based on historical data and machine "
            "learning predictions. Actual consumption may vary."
        )

    except Exception as error:
        st.error(f"An error occurred while generating the recommendation: {error}")

st.divider()
st.caption("FoodResQ | Make Every Meal Count.")
