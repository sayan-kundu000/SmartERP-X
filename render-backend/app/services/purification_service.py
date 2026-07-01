import pandas as pd
import numpy as np
from typing import Dict, List, Any

class DataPurificationEngine:
    @staticmethod
    def purify_ledger_data(records: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Takes a list of record dicts (e.g. transactions, ledger entries)
        and runs standard data purification pipelines:
        - Detect missing values
        - Detect duplicates
        - Detect outliers on numeric fields (e.g., amount, debit, credit)
        - Highlight impossible dates/transactions
        - Provide confidence/trust scoring and repair suggestions
        """
        if not records:
            return {
                "quality_score": 100.0,
                "trust_score": 100.0,
                "anomalies": [],
                "purified_records": []
            }

        df = pd.DataFrame(records)
        anomalies = []
        repairs = []
        
        # 1. Missing Values Detection & Cleaning
        null_counts = df.isnull().sum().to_dict()
        for col, count in null_counts.items():
            if count > 0:
                anomalies.append({
                    "type": "MISSING_VALUES",
                    "field": col,
                    "count": int(count),
                    "severity": "MEDIUM",
                    "message": f"Found {count} missing values in field '{col}'."
                })
                # Auto-repair suggestion
                fill_val = 0.0 if df[col].dtype in [np.float64, np.int64] else "UNKNOWN"
                repairs.append({
                    "field": col,
                    "action": f"Filled missing values with default: {fill_val}"
                })
                df[col] = df[col].fillna(fill_val)

        # 2. Duplicate Check
        duplicate_mask = df.duplicated()
        num_duplicates = int(duplicate_mask.sum())
        if num_duplicates > 0:
            anomalies.append({
                "type": "DUPLICATES",
                "field": "all",
                "count": num_duplicates,
                "severity": "HIGH",
                "message": f"Identified {num_duplicates} duplicate records."
            })
            repairs.append({
                "field": "all",
                "action": "Removed duplicate rows from database view"
            })
            df = df.drop_duplicates()

        # 3. Outliers detection (IQR on numeric columns)
        numeric_cols = df.select_dtypes(include=[np.number]).columns
        for col in numeric_cols:
            # Skip ID columns
            if col.endswith('_id') or col == 'id':
                continue
            q25 = df[col].quantile(0.25)
            q75 = df[col].quantile(0.75)
            iqr = q75 - q25
            if iqr > 0:
                lower_bound = q25 - 2.5 * iqr
                upper_bound = q75 + 2.5 * iqr
                outliers = df[(df[col] < lower_bound) | (df[col] > upper_bound)]
                num_outliers = len(outliers)
                if num_outliers > 0:
                    anomalies.append({
                        "type": "OUTLIERS",
                        "field": col,
                        "count": num_outliers,
                        "severity": "MEDIUM",
                        "message": f"Detected {num_outliers} statistical outliers in field '{col}'."
                    })

        # 4. Inconsistent Transactions / Impossible values
        # e.g., negative ledger balance where not allowed, or dates in future
        if 'date' in df.columns:
            try:
                dates = pd.to_datetime(df['date'])
                future_dates = df[dates > pd.Timestamp.now()]
                if len(future_dates) > 0:
                    anomalies.append({
                        "type": "IMPOSSIBLE_DATES",
                        "field": "date",
                        "count": len(future_dates),
                        "severity": "HIGH",
                        "message": f"Found {len(future_dates)} transactions with dates in the future."
                    })
            except Exception:
                pass

        # Calculate scores
        # Deduct score based on anomalies
        base_score = 100.0
        deductions = 0.0
        for anomaly in anomalies:
            if anomaly["severity"] == "HIGH":
                deductions += 15.0
            elif anomaly["severity"] == "MEDIUM":
                deductions += 5.0
            else:
                deductions += 2.0
        
        quality_score = max(0.0, base_score - deductions)
        # Trust score factors in duplicate ratio and data completion
        trust_score = max(0.0, quality_score - (num_duplicates / len(records) * 30 if len(records) > 0 else 0))

        return {
            "quality_score": round(quality_score, 2),
            "trust_score": round(trust_score, 2),
            "anomalies": anomalies,
            "repairs": repairs,
            "purified_records": df.to_dict(orient="records")
        }
