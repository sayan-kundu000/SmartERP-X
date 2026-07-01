import sys
import os
import unittest

# Ensure virtual environment packages are discoverable
backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
venv_site = os.path.join(backend_dir, "venv", "Lib", "site-packages")
if os.path.exists(venv_site):
    sys.path.insert(0, venv_site)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

import pandas as pd
from app.services.purification_service import DataPurificationEngine
from app.services.simulation_service import simulation_engine

class TestSmartERPXBackend(unittest.TestCase):
    def test_data_purification_score_clean(self):
        """
        Verify that clean ledger records with no duplicate values or outliers
        yield 100% quality and trust scores.
        """
        clean_records = [
            {"id": 1, "ledger_id": 10, "debit_amount": 500.0, "credit_amount": 0.0},
            {"id": 2, "ledger_id": 12, "debit_amount": 0.0, "credit_amount": 500.0},
            {"id": 3, "ledger_id": 10, "debit_amount": 1200.0, "credit_amount": 0.0},
            {"id": 4, "ledger_id": 15, "debit_amount": 0.0, "credit_amount": 1200.0}
        ]
        res = DataPurificationEngine.purify_ledger_data(clean_records)
        self.assertEqual(res["quality_score"], 100.0)
        self.assertEqual(res["trust_score"], 100.0)
        self.assertEqual(len(res["anomalies"]), 0)

    def test_data_purification_anomalies(self):
        """
        Test that duplicate values, missing keys, and outliers
        reduce quality/trust indicators.
        """
        dirty_records = [
            {"id": 1, "ledger_id": 10, "debit_amount": 500.0, "credit_amount": None},  # Missing value
            {"id": 1, "ledger_id": 10, "debit_amount": 500.0, "credit_amount": None},  # Duplicate
            {"id": 3, "ledger_id": 12, "debit_amount": 100000.0, "credit_amount": 0.0} # Statistical outlier
        ]
        res = DataPurificationEngine.purify_ledger_data(dirty_records)
        self.assertLess(res["quality_score"], 100.0)
        self.assertLess(res["trust_score"], 100.0)
        self.assertTrue(any(a["type"] == "DUPLICATES" for a in res["anomalies"]))

    def test_monte_carlo_projections(self):
        """
        Check that running the Monte Carlo simulation returns valid adjusted
        means and bounds.
        """
        res = simulation_engine.run_monte_carlo(
            days=30,
            simulations=100,
            price_change_percent=0.10,
            marketing_change_percent=0.20,
            cost_change_percent=-0.05
        )
        self.assertIn("baseline", res)
        self.assertIn("adjusted", res)
        self.assertGreater(res["adjusted"]["mean_revenue"], 0)
        self.assertGreater(res["baseline"]["mean_revenue"], 0)

    def test_simulation_trials_carryover(self):
        """
        Verify simulation trials carryover calculation and budget enforcement.
        """
        from app.core.db import SessionLocal
        import app.models as models
        from main import get_or_create_today_trial
        import datetime

        db = SessionLocal()
        try:
            # Clean up recent trial entries to make test repeatable
            today = datetime.date.today()
            db.query(models.DailyTrial).filter(models.DailyTrial.date >= (today - datetime.timedelta(days=5))).delete()
            db.commit()
            
            # 1. Seed a historical trial entry for "yesterday"
            yesterday = today - datetime.timedelta(days=1)
            # Yesterday: 1500 allowed, 500 used (remaining 1000)
            yesterday_trial = models.DailyTrial(
                date=yesterday,
                redeemed=1500,
                allowed=1500,
                used=500
            )
            db.add(yesterday_trial)
            db.commit()

            # Now get or create today's trial status.
            # It should calculate allowed as 1500 + 1000 = 2500.
            today_trial = get_or_create_today_trial(db)
            self.assertEqual(today_trial.allowed, 2500)
            self.assertEqual(today_trial.used, 0)

            # Check that database has today's entry
            db_entry = db.query(models.DailyTrial).filter(models.DailyTrial.date == today).first()
            self.assertIsNotNone(db_entry)
            self.assertEqual(db_entry.allowed, 2500)

            # 2. Test catch up over multiple days.
            # Clean trial entries first
            db.query(models.DailyTrial).filter(models.DailyTrial.date >= (today - datetime.timedelta(days=5))).delete()
            db.commit()
            
            # Seed an entry for 3 days ago: allowed=1500, used=1500 (remaining 0)
            three_days_ago = today - datetime.timedelta(days=3)
            old_trial = models.DailyTrial(
                date=three_days_ago,
                redeemed=1500,
                allowed=1500,
                used=1500
            )
            db.add(old_trial)
            db.commit()

            # Retrieve today's trial. Let's trace rollover:
            # - Day -2: remaining Day -3 (0) + 1500 = 1500 allowed, 0 used. (remaining 1500)
            # - Day -1: remaining Day -2 (1500) + 1500 = 3000 allowed, 0 used. (remaining 3000)
            # - Today (Day 0): remaining Day -1 (3000) + 1500 = 4500 allowed.
            today_trial_multi = get_or_create_today_trial(db)
            self.assertEqual(today_trial_multi.allowed, 4500)
            
        finally:
            # Clean up database modifications to preserve state
            db.query(models.DailyTrial).filter(models.DailyTrial.date >= (datetime.date.today() - datetime.timedelta(days=5))).delete()
            db.commit()
            db.close()

    def test_database_backup_fallback(self):
        """
        Verify that database connection fallback attempts backup database,
        and finally falls back to SQLite.
        """
        from app.core.config import Settings
        from app.core.db import get_engine
        import unittest.mock as mock
        from sqlalchemy.exc import OperationalError

        # Create settings mock to isolate connection URL logic
        mock_settings = Settings()
        mock_settings.DATABASE_URL = "postgresql://invalid_host:5432/primary_db"
        mock_settings.BACKUP_DATABASE_URL = "postgresql://localhost:5432/smarterp_x"
        mock_settings.SQLITE_FALLBACK_URL = "sqlite:///:memory:"

        # Test case 1: Primary fails, Backup succeeds
        with mock.patch("app.core.db.create_engine") as mock_create, \
             mock.patch("app.core.db.settings", mock_settings):
            
            # Setup first create_engine call (primary) to return an engine whose connect() raises OperationalError
            mock_primary_engine = mock.MagicMock()
            mock_primary_engine.connect.side_effect = OperationalError("failed to connect", params=None, orig=None)
            
            # Setup second create_engine call (backup) to return a successful engine
            mock_backup_engine = mock.MagicMock()
            
            # Setup third create_engine call (sqlite) to return a sqlite engine
            mock_sqlite_engine = mock.MagicMock()
            
            mock_create.side_effect = [mock_primary_engine, mock_backup_engine, mock_sqlite_engine]
            
            engine = get_engine()
            
            # Should have called create_engine twice (primary then backup)
            self.assertEqual(mock_create.call_count, 2)
            self.assertEqual(engine, mock_backup_engine)
            self.assertEqual(engine.db_type, "backup")

        # Test case 2: Both Primary and Backup fail, fallback to SQLite
        with mock.patch("app.core.db.create_engine") as mock_create, \
             mock.patch("app.core.db.settings", mock_settings):
            
            mock_primary_engine = mock.MagicMock()
            mock_primary_engine.connect.side_effect = OperationalError("failed", params=None, orig=None)
            
            mock_backup_engine = mock.MagicMock()
            mock_backup_engine.connect.side_effect = OperationalError("failed", params=None, orig=None)
            
            mock_sqlite_engine = mock.MagicMock()
            
            mock_create.side_effect = [mock_primary_engine, mock_backup_engine, mock_sqlite_engine]
            
            engine = get_engine()
            
            # Should have called create_engine three times (primary, backup, then sqlite)
            self.assertEqual(mock_create.call_count, 3)
            self.assertEqual(engine, mock_sqlite_engine)
            self.assertEqual(engine.db_type, "sqlite")

if __name__ == '__main__':
    unittest.main()
