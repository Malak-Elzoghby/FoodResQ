# FoodResQ
### Smart Food Waste Prediction & Quantity Recommendation

FoodResQ is a data-driven machine learning project that aims to reduce food waste at events by predicting the amount of food likely to be wasted and recommending a more suitable food quantity while ensuring that guests still have enough to eat.

Rather than simply minimizing leftovers, FoodResQ balances waste reduction with guest food requirements.

## Problem Statement

Food is often over-prepared for events because organizers have to estimate how much food guests will consume. Preparing too much leads to avoidable waste, while preparing too little can leave guests without enough food.

FoodResQ explores how historical event data and machine learning can support better food quantity planning.

## Project Objectives

- Analyze patterns and factors associated with food waste at events.
- Explore relationships between event characteristics, guest counts, food quantities, and wastage.
- Predict the expected amount of food waste for an event.
- Identify influential features behind model predictions.
- Recommend a lower food quantity when the predicted consumption can still meet the estimated requirements per guest.

## Dataset

The project uses `food_wastage_data.csv`, containing 1,782 records and 11 columns before duplicate removal.

The dataset includes:

| Feature | Description |
|---|---|
| Type of Food | Category of food served |
| Number of Guests | Number of people attending the event |
| Event Type | Type of event |
| Quantity of Food | Total food quantity prepared |
| Storage Conditions | How the food is stored |
| Purchase History | Purchase pattern |
| Seasonality | Season associated with the event |
| Preparation Method | Food preparation or serving method |
| Geographical Location | Location category |
| Pricing | Pricing category |
| Wastage Food Amount | Amount of food wasted; prediction target |

The notebook checks for missing values and duplicate records, then removes duplicate rows before the analysis and modeling stages.

## Technologies & Libraries

- Python
- Jupyter Notebook
- Pandas and NumPy for data manipulation and numerical operations
- Matplotlib and Seaborn for data visualization
- Scikit-learn for preprocessing, model training, cross-validation, and evaluation
- SHAP for model interpretation
- Joblib for saving the trained model

## Project Workflow

1. Data Loading and Inspection: Load the dataset and inspect its structure, descriptive statistics, missing values, and duplicates.

2. Data Cleaning: Remove duplicate records and perform basic data sanity checks.

3. Feature Engineering: Create additional features:
   - Wastage Rate
   - Food per Guest
   - Waste per Guest
   - Consumed Food
   - Consumed per Guest

4. Exploratory Data Analysis (EDA): Investigate distributions, relationships, wastage across food and event categories, and feature correlations.

5. Model Training: Build preprocessing and regression pipelines, then compare three candidate models using 5-fold cross-validation.

6. Model Evaluation: Select the model with the highest mean cross-validation R² and evaluate it on a held-out test set.

7. Model Interpretation: Inspect feature importance when supported by the selected model and optionally use SHAP.

8. Smart Quantity Recommendation: Estimate a safe consumption level per guest and search for a smaller quantity that is still predicted to cover that requirement.

9. Model Saving: Save the trained pipeline and the safe-consumption reference values.

## Machine Learning Approach

The target variable is:

- `Wastage Food Amount`

The model uses categorical event and food characteristics, together with numerical features such as:

- `Number of Guests`
- `Quantity of Food`
- `Food per Guest`

Categorical features are encoded using `OneHotEncoder`, while numerical features are passed through the preprocessing pipeline.

The notebook compares the following regression models:

| Model | Role |
|---|---|
| Ridge Regression | Baseline model |
| Random Forest Regressor | Ensemble regression model |
| Gradient Boosting Regressor | Boosting-based regression model |

The models are compared using 5-fold cross-validation on the training set, with R² and Mean Absolute Error (MAE) as evaluation metrics.

The selected model is then evaluated on the held-out test set using MAE, RMSE, and R².

## Smart Food Quantity Optimization

A key part of FoodResQ is its quantity recommendation logic.

Minimizing predicted waste alone would favor preparing less food, even when that amount might not be enough for the guests. FoodResQ addresses this by introducing a minimum estimated consumption requirement.

The notebook follows this approach:

1. Calculate `Consumed per Guest` from historical records.
2. Estimate a safe consumption level for each Type of Food and Event Type combination using the 75th percentile.
3. Calculate the required food amount:

`Required Food = Number of Guests × Safe Consumption per Guest`

4. Test candidate quantities from 70% of the current quantity up to the current quantity.
5. Predict waste for each candidate quantity.
6. Estimate predicted consumption:

`Predicted Consumption = Candidate Quantity − Predicted Waste`

7. Select the smallest candidate quantity whose predicted consumption meets the required amount.

If none of the tested quantities meets the requirement, the system keeps the current quantity and flags that no reduction is recommended.

The notebook also assigns a waste risk level based on the predicted wastage rate:

- Low: Below 10%
- Medium: From 10% to below 20%
- High: 20% or above

The recommendation is a decision-support estimate based on historical data and model predictions. It is not a guarantee of actual consumption or food availability.

## Project Structure

```text
FoodResQ/
│
├── food_project_.ipynb
├── food_wastage_data.csv
├── README.md
│
├── food_waste_model.pkl
└── safe_consumption.csv
```

The model and `safe_consumption.csv` files are generated after running the notebook's final section.

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/<your-username>/<repository-name>.git
cd <repository-name>
```

### 2. Install the Required Libraries

```bash
pip install pandas numpy matplotlib seaborn scikit-learn joblib jupyter
```

To enable the optional SHAP interpretation section:

```bash
pip install shap
```

### 3. Run the Notebook

Start Jupyter Notebook:

```bash
jupyter notebook
```

Open `food_project_.ipynb` and run the cells in order.

Make sure `food_wastage_data.csv` is in the same directory as the notebook.

## Future Improvements

- Build an interactive web application using Streamlit.
- Allow event organizers to enter event details and receive recommendations through a simple interface.
- Add more diverse and real-world event data to improve model generalization.
- Explore additional features that may influence food consumption and waste.
- Evaluate the recommendation system on real event outcomes.
- Add clearer model performance reporting and monitoring.

## Disclaimer

FoodResQ is an educational machine learning project. Its predictions and recommendations depend on the available dataset and model performance. They should be treated as decision-support estimates rather than guaranteed quantities.

---

FoodResQ — Make Every Meal Count.
