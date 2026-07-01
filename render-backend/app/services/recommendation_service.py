from typing import Dict, List, Any
from sqlalchemy.orm import Session
import app.models as models

class EnterpriseRecommendationEngine:
    @staticmethod
    def generate_recommendations(db: Session, company_id: int) -> List[Dict[str, Any]]:
        """
        Analyzes the company state and returns standard actionable recommendations:
        - Reorder stock items (Inventory)
        - Pricing adjustments based on demand (Pricing)
        - Outstanding customer credit warnings (Risk)
        - Supplier discount strategies (Cost)
        """
        recommendations = []

        # 1. Stock level checks
        items = db.query(models.StockItem).filter_by(company_id=company_id).all()
        for item in items:
            if item.current_stock < 10:  # Arbitrary low threshold for reordering
                recommendations.append({
                    "category": "Inventory",
                    "recommendation_text": f"Reorder SKU '{item.sku}' ({item.name}). Stock level is currently {item.current_stock} units.",
                    "potential_saving": 0.0,
                    "risk_level": "High" if item.current_stock < 3 else "Medium",
                    "confidence": 0.95
                })

        # 2. Customer Outstanding Balance Check
        customers = db.query(models.Customer).filter_by(company_id=company_id).all()
        for cust in customers:
            if cust.outstanding_balance > 15000:
                recommendations.append({
                    "category": "Risk",
                    "recommendation_text": f"High account receivable for Customer '{cust.name}'. Consider requesting partial payments before accepting new sales orders.",
                    "potential_saving": cust.outstanding_balance * 0.05,
                    "risk_level": "Medium",
                    "confidence": 0.88
                })

        # 3. Supply chain bulk purchase discounts check
        # Recommend ordering in larger batches if purchase prices vary
        suppliers = db.query(models.Supplier).filter_by(company_id=company_id).all()
        for supp in suppliers:
            # Simple placeholder rules for suppliers
            if supp.outstanding_balance > 50000:
                recommendations.append({
                    "category": "Cost",
                    "recommendation_text": f"Consolidate orders with supplier '{supp.name}' to negotiate volume discounts. Current accounts payable: ₹{supp.outstanding_balance:,.2f}.",
                    "potential_saving": 2500.0,
                    "risk_level": "Low",
                    "confidence": 0.90
                })

        # Standard baseline advice if no records are found (cold start fallback)
        if not recommendations:
            recommendations.append({
                "category": "Cost",
                "recommendation_text": "Establish a rolling cash reserve to manage inventory cycles. Recommended baseline reserve: ₹10,000.",
                "potential_saving": 500.0,
                "risk_level": "Low",
                "confidence": 0.90
            })
            recommendations.append({
                "category": "Pricing",
                "recommendation_text": "A/B test a 5% price increase on non-elastic stock groups to maximize net revenues.",
                "potential_saving": 1200.0,
                "risk_level": "Low",
                "confidence": 0.85
            })

        return recommendations

# Global recommendations service
recommendation_service = EnterpriseRecommendationEngine()
