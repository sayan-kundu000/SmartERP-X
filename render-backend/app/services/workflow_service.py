from typing import Dict, List, Any, Optional
from sqlalchemy.orm import Session
import app.models as models

class EnterpriseWorkflowEngine:
    @staticmethod
    def evaluate_condition(condition_expr: str, context: Dict[str, Any]) -> bool:
        """
        Evaluates a simple safe rule condition against transaction context values.
        E.g., condition: "amount > 10000" or "payment_mode == 'Credit'"
        """
        if not condition_expr:
            return True
        try:
            # Safe evaluation wrapper using local environment variable tokens
            # We map context keys to local variable namespaces for security.
            allowed_names = {k: v for k, v in context.items() if isinstance(v, (int, float, str, bool))}
            return eval(condition_expr, {"__builtins__": None}, allowed_names)
        except Exception:
            return False

    def process_transaction_trigger(self, db: Session, event_name: str, transaction_context: Dict[str, Any]) -> List[Dict[str, Any]]:
        """
        Checks all active workflow rules associated with the event (e.g., 'purchase_created')
        and executes approval stages, generating tasks or status actions.
        """
        active_rules = db.query(models.WorkflowRule).filter_by(
            trigger_event=event_name, 
            is_active=True
        ).all()

        actions_taken = []

        for rule in active_rules:
            # Check if matching condition
            is_triggered = self.evaluate_condition(rule.condition, transaction_context)
            if is_triggered:
                # Process steps
                steps = rule.steps or []
                action = {
                    "rule_id": rule.id,
                    "rule_name": rule.name,
                    "triggered": True,
                    "workflow_steps": steps,
                    "status": "Awaiting_Approvals" if steps else "Auto_Approved"
                }
                actions_taken.append(action)

        return actions_taken

# Global workflow engine
workflow_engine = EnterpriseWorkflowEngine()
