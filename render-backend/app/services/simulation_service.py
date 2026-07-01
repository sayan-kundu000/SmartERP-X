import numpy as np
from typing import Dict, List, Any

class BusinessSimulationEngine:
    @staticmethod
    def run_monte_carlo(
        days: int = 90, 
        simulations: int = 500,
        price_change_percent: float = 0.0,
        marketing_change_percent: float = 0.0,
        cost_change_percent: float = 0.0
    ) -> Dict[str, Any]:
        """
        Runs a Monte Carlo business simulation comparing a baseline scenario to a adjusted scenario.
        Modulates demand, revenue, and margins based on user inputs.
        """
        # Baseline model parameters
        base_demand_mean = 100.0  # units sold per day
        base_demand_std = 15.0
        base_unit_price = 50.0
        base_unit_cost = 30.0
        base_daily_fixed_cost = 1000.0

        # Adjust parameters based on what-if factors
        # Price elasticity: positive price change usually lowers demand slightly (e.g., elasticity = -1.5)
        price_elasticity = -1.5
        demand_change_from_price = price_change_percent * price_elasticity
        
        # Marketing spend influence: positive marketing spend boosts demand (e.g., coefficient = 0.3)
        demand_change_from_marketing = marketing_change_percent * 0.3
        
        adj_demand_mean = base_demand_mean * (1.0 + demand_change_from_price + demand_change_from_marketing)
        adj_unit_price = base_unit_price * (1.0 + price_change_percent)
        adj_unit_cost = base_unit_cost * (1.0 + cost_change_percent)
        adj_daily_fixed_cost = base_daily_fixed_cost * (1.0 + marketing_change_percent * 0.1) # marketing increases fixed expense

        # Simulation trials
        base_profits = []
        adj_profits = []
        base_revenues = []
        adj_revenues = []

        np.random.seed(42)

        for _ in range(simulations):
            # Baseline simulation run
            base_demand = np.random.normal(base_demand_mean, base_demand_std, days)
            base_qty = np.clip(base_demand, a_min=0, a_max=None)
            base_rev = base_qty * base_unit_price
            base_total_cost = (base_qty * base_unit_cost) + (base_daily_fixed_cost * days)
            base_profit = base_rev.sum() - base_total_cost.sum()

            base_profits.append(float(base_profit))
            base_revenues.append(float(base_rev.sum()))

            # Adjusted simulation run
            adj_demand = np.random.normal(adj_demand_mean, base_demand_std, days)
            adj_qty = np.clip(adj_demand, a_min=0, a_max=None)
            adj_rev = adj_qty * adj_unit_price
            adj_total_cost = (adj_qty * adj_unit_cost) + (adj_daily_fixed_cost * days)
            adj_profit = adj_rev.sum() - adj_total_cost.sum()

            adj_profits.append(float(adj_profit))
            adj_revenues.append(float(adj_rev.sum()))

        # Calculate statistics
        return {
            "baseline": {
                "mean_revenue": round(np.mean(base_revenues), 2),
                "mean_profit": round(np.mean(base_profits), 2),
                "std_profit": round(np.std(base_profits), 2),
                "risk_of_loss_percent": round(float((np.array(base_profits) < 0).mean() * 100), 2),
                "p10_profit": round(float(np.percentile(base_profits, 10)), 2),
                "p50_profit": round(float(np.percentile(base_profits, 50)), 2),
                "p90_profit": round(float(np.percentile(base_profits, 90)), 2)
            },
            "adjusted": {
                "mean_revenue": round(np.mean(adj_revenues), 2),
                "mean_profit": round(np.mean(adj_profits), 2),
                "std_profit": round(np.std(adj_profits), 2),
                "risk_of_loss_percent": round(float((np.array(adj_profits) < 0).mean() * 100), 2),
                "p10_profit": round(float(np.percentile(adj_profits, 10)), 2),
                "p50_profit": round(float(np.percentile(adj_profits, 50)), 2),
                "p90_profit": round(float(np.percentile(adj_profits, 90)), 2)
            },
            "parameters": {
                "price_change": price_change_percent,
                "marketing_change": marketing_change_percent,
                "cost_change": cost_change_percent,
                "days_simulated": days,
                "simulations_run": simulations
            }
        }

# Global simulation instance
simulation_engine = BusinessSimulationEngine()
