import os
os.environ['OPENBLAS_NUM_THREADS'] = '1'
import datetime
import uuid
from typing import List, Dict, Any
from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File, Request
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import bcrypt
import jwt

# App modules
from app.core.config import settings
from app.core.db import get_db, Base, engine
import app.models as models
import app.schemas as schemas

# Services
from app.services.purification_service import DataPurificationEngine
from app.services.search_service import search_service
from app.services.ai_service import ai_assistant
from app.services.prediction_service import prediction_engine
from app.services.recommendation_service import recommendation_service
from app.services.workflow_service import workflow_engine
from app.services.simulation_service import simulation_engine
from app.services.ocr_service import ocr_service
from app.core.seeder import seed_demo_data, reindex_existing_data

# Initialize Tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="SmartERP X Enterprise Operating System API Layer",
    version="1.0.0"
)

@app.get("/")
def read_root(request: Request, db: Session = Depends(get_db)):
    minor_issues = []
    major_issues = []
    
    # 1. Database Connection Check
    db_status_text = "ACTIVE"
    db_badge_class = "success"
    db_dot_class = "success"
    db_details = "Connected to PostgreSQL production database."
    try:
        from sqlalchemy import text
        db.execute(text("SELECT 1"))
        db_type = getattr(engine, "db_type", "primary")
        if db_type == "sqlite":
            minor_issues.append("Fell back to local SQLite database instead of production PostgreSQL.")
            db_status_text = "FALLBACK"
            db_badge_class = "warning"
            db_dot_class = "warning"
            db_details = "Using fallback local SQLite database."
        elif db_type == "backup":
            minor_issues.append("Fell back to backup PostgreSQL database instead of primary PostgreSQL.")
            db_status_text = "BACKUP"
            db_badge_class = "warning"
            db_dot_class = "warning"
            db_details = "Using backup PostgreSQL database."
    except Exception as e:
        db_status_text = "CRITICAL"
        db_badge_class = "danger"
        db_dot_class = "danger"
        db_details = f"Connection failed: {str(e)}"
        major_issues.append(f"Database connection query failed: {str(e)}")
        
    # 2. Uploads Directory Permissions Check
    uploads_status_text = "ACTIVE"
    uploads_badge_class = "success"
    uploads_dot_class = "success"
    uploads_details = "Directory exists and is writable."
    uploads_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "uploads")
    if not os.path.exists(uploads_dir):
        try:
            os.makedirs(uploads_dir, exist_ok=True)
        except Exception as e:
            uploads_status_text = "ERROR"
            uploads_badge_class = "danger"
            uploads_dot_class = "danger"
            uploads_details = "Failed to create directory."
            major_issues.append(f"Uploads directory does not exist and cannot be created: {str(e)}")
    
    if os.path.exists(uploads_dir) and not os.access(uploads_dir, os.W_OK):
        uploads_status_text = "ERROR"
        uploads_badge_class = "danger"
        uploads_dot_class = "danger"
        uploads_details = "Directory is read-only / not writable."
        major_issues.append("Uploads directory is not writable.")
        
    # 3. OCR Tesseract Availability Check
    ocr_status_text = "ACTIVE"
    ocr_badge_class = "success"
    ocr_dot_class = "success"
    ocr_details = "Tesseract-OCR available and fully active."
    if not getattr(ocr_service, "use_tesseract", False):
        ocr_status_text = "FALLBACK"
        ocr_badge_class = "warning"
        ocr_dot_class = "warning"
        ocr_details = "Tesseract binary missing. Using heuristic fallback parser."
        minor_issues.append("pytesseract library or Tesseract-OCR binary not available. Using heuristic template parser.")
        
    # 4. Search Service Performance / Index Check
    search_status_text = "ACTIVE"
    search_badge_class = "success"
    search_dot_class = "success"
    search_details = "SentenceTransformers & FAISS active."
    if getattr(search_service, "use_fallback", False):
        search_status_text = "FALLBACK"
        search_badge_class = "warning"
        search_dot_class = "warning"
        search_details = "Local TF-IDF vectorizer fallback enabled."
        minor_issues.append("Fast startup enabled: Bypassing local SentenceTransformer and FAISS (using local TF-IDF vectorizer fallback).")

    # 5. Frontend Connection Check
    fe_status_text = "ONLINE"
    fe_badge_class = "success"
    fe_dot_class = "success"
    fe_details = "Connected to frontend web app on port 3000."
    try:
        import requests
        frontend_connected = False
        for url in ["http://127.0.0.1:3000", "http://[::1]:3000"]:
            try:
                r = requests.get(url, timeout=0.2)
                frontend_connected = True
                break
            except Exception:
                continue
        if not frontend_connected:
            fe_status_text = "OFFLINE"
            fe_badge_class = "danger"
            fe_dot_class = "danger"
            fe_details = "Frontend server on port 3000 is not reachable."
            major_issues.append("Frontend server on port 3000 is not reachable (connection failed).")
    except Exception as e:
        fe_status_text = "OFFLINE"
        fe_badge_class = "danger"
        fe_dot_class = "danger"
        fe_details = f"Connection check failed: {str(e)}"
        major_issues.append(f"Frontend connection check error: {str(e)}")

    # Resolve status
    if major_issues:
        message = "Mayday, Mayday, Mayday!"
        status_code_text = "CRITICAL"
        card_class = "critical"
        status_icon = '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--danger-color)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>'
        status_description = "Backend has critical errors or is disconnected from key services."
    elif minor_issues:
        message = "Pan-Pan!"
        status_code_text = "WARNING"
        card_class = "warning"
        status_icon = '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--warning-color)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
        status_description = "Backend is operational, but features are running on fallback systems."
    else:
        message = "Roger, Wilco!"
        status_code_text = "HEALTHY"
        card_class = "healthy"
        status_icon = '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--success-color)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
        status_description = "Backend is fully functional and connected to all components."

    # Return HTML or JSON
    accept_header = request.headers.get("accept", "")
    if "text/html" in accept_header:
        # Build issues panel
        issues_panel_html = ""
        if major_issues:
            issues_list_html = "".join([f"<li>{issue}</li>" for issue in major_issues])
            issues_panel_html = f"""
            <div class="issues-panel danger-panel">
                <div class="issues-title">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                    Critical Issues Detected
                </div>
                <ul class="issues-list">
                    {issues_list_html}
                </ul>
            </div>
            """
        elif minor_issues:
            issues_list_html = "".join([f"<li>{issue}</li>" for issue in minor_issues])
            issues_panel_html = f"""
            <div class="issues-panel warning-panel">
                <div class="issues-title">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                    Minor Issues / Fallbacks
                </div>
                <ul class="issues-list">
                    {issues_list_html}
                </ul>
            </div>
            """
            
        html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SmartERP X Backend Diagnostics</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;800&family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet">
    <style>
        :root {{
            --bg-color: #030712;
            --card-bg: rgba(17, 24, 39, 0.7);
            --border-color: rgba(255, 255, 255, 0.08);
            
            --success-color: #10b981;
            --success-glow: rgba(16, 185, 129, 0.2);
            --success-border: rgba(16, 185, 129, 0.4);
            
            --warning-color: #f59e0b;
            --warning-glow: rgba(245, 158, 11, 0.2);
            --warning-border: rgba(245, 158, 11, 0.4);
            
            --danger-color: #ef4444;
            --danger-glow: rgba(239, 68, 68, 0.25);
            --danger-border: rgba(239, 68, 68, 0.4);
            
            --text-primary: #f3f4f6;
            --text-secondary: #9ca3af;
        }}

        * {{
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }}

        body {{
            font-family: 'Outfit', sans-serif;
            background-color: var(--bg-color);
            background-image: 
                radial-gradient(circle at 10% 20%, rgba(16, 185, 129, 0.03) 0%, transparent 40%),
                radial-gradient(circle at 90% 80%, rgba(239, 68, 68, 0.03) 0%, transparent 40%),
                radial-gradient(circle at 50% 50%, rgba(59, 130, 246, 0.03) 0%, transparent 50%);
            color: var(--text-primary);
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            padding: 2rem;
            overflow-x: hidden;
        }}

        .container {{
            width: 100%;
            max-width: 680px;
            z-index: 10;
        }}

        /* Glassmorphism Card */
        .card {{
            background: var(--card-bg);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            border: 1px solid var(--border-color);
            border-radius: 24px;
            padding: 2.5rem;
            box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
            transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
            position: relative;
            overflow: hidden;
        }}

        .card::before {{
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 4px;
            background: linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent);
            animation: shimmer 3s infinite linear;
        }}

        @keyframes shimmer {{
            0% {{ transform: translateX(-100%); }}
            100% {{ transform: translateX(100%); }}
        }}

        /* Status-specific card glows */
        .card.healthy {{
            border-color: var(--success-border);
            box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5), 0 0 30px var(--success-glow);
        }}

        .card.warning {{
            border-color: var(--warning-border);
            box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5), 0 0 30px var(--warning-glow);
        }}

        .card.critical {{
            border-color: var(--danger-border);
            box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5), 0 0 30px var(--danger-glow);
        }}

        /* Header / Brand */
        .header {{
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 2rem;
            border-bottom: 1px solid rgba(255, 255, 255, 0.05);
            padding-bottom: 1.2rem;
        }}

        .brand {{
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }}

        .brand-logo {{
            width: 24px;
            height: 24px;
            background: linear-gradient(135deg, #3b82f6, #8b5cf6);
            border-radius: 6px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 0.75rem;
            font-weight: 800;
            color: #fff;
        }}

        .brand-name {{
            font-size: 0.95rem;
            font-weight: 600;
            letter-spacing: 0.05em;
            color: var(--text-secondary);
            text-transform: uppercase;
        }}

        .port-badge {{
            background: rgba(255, 255, 255, 0.05);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 99px;
            padding: 0.3rem 0.8rem;
            font-size: 0.8rem;
            font-family: 'JetBrains Mono', monospace;
            color: var(--text-secondary);
        }}

        /* Main Status Indicator */
        .status-hero {{
            display: flex;
            flex-direction: column;
            align-items: center;
            text-align: center;
            margin: 2.5rem 0;
        }}

        .status-ring {{
            width: 100px;
            height: 100px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            position: relative;
            margin-bottom: 1.5rem;
            transition: all 0.5s ease;
        }}

        .healthy .status-ring {{
            background: rgba(16, 185, 129, 0.1);
            border: 2px solid var(--success-color);
            box-shadow: 0 0 20px var(--success-glow);
            animation: pulse-green 2s infinite;
        }}

        .warning .status-ring {{
            background: rgba(245, 158, 11, 0.1);
            border: 2px solid var(--warning-color);
            box-shadow: 0 0 20px var(--warning-glow);
            animation: pulse-orange 2s infinite;
        }}

        .critical .status-ring {{
            background: rgba(239, 68, 68, 0.1);
            border: 2px solid var(--danger-color);
            box-shadow: 0 0 20px var(--danger-glow);
            animation: pulse-red 1.5s infinite;
        }}

        @keyframes pulse-green {{
            0% {{ box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.4); }}
            70% {{ box-shadow: 0 0 0 15px rgba(16, 185, 129, 0); }}
            100% {{ box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }}
        }}

        @keyframes pulse-orange {{
            0% {{ box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.4); }}
            70% {{ box-shadow: 0 0 0 15px rgba(245, 158, 11, 0); }}
            100% {{ box-shadow: 0 0 0 0 rgba(245, 158, 11, 0); }}
        }}

        @keyframes pulse-red {{
            0% {{ box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.5); }}
            70% {{ box-shadow: 0 0 0 15px rgba(239, 68, 68, 0); }}
            100% {{ box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }}
        }}

        .status-icon {{
            font-size: 2.5rem;
            display: flex;
            align-items: center;
            justify-content: center;
        }}

        .status-message {{
            font-size: 2.2rem;
            font-weight: 800;
            letter-spacing: -0.02em;
            margin-bottom: 0.5rem;
            transition: color 0.3s ease;
        }}

        .healthy .status-message {{ color: var(--success-color); }}
        .warning .status-message {{ color: var(--warning-color); }}
        .critical .status-message {{ color: var(--danger-color); }}

        .status-description {{
            font-size: 1.1rem;
            color: var(--text-secondary);
            font-weight: 400;
            max-width: 400px;
        }}

        /* Diagnostic List */
        .diagnostic-section {{
            margin-top: 2rem;
            border-top: 1px solid rgba(255, 255, 255, 0.05);
            padding-top: 1.5rem;
        }}

        .section-title {{
            font-size: 0.9rem;
            font-weight: 600;
            color: var(--text-secondary);
            text-transform: uppercase;
            letter-spacing: 0.08em;
            margin-bottom: 1rem;
        }}

        .diagnostic-grid {{
            display: grid;
            grid-template-columns: 1fr;
            gap: 0.8rem;
        }}

        .diagnostic-item {{
            background: rgba(255, 255, 255, 0.02);
            border: 1px solid rgba(255, 255, 255, 0.04);
            border-radius: 12px;
            padding: 1rem 1.2rem;
            display: flex;
            align-items: center;
            justify-content: space-between;
            transition: all 0.2s ease;
        }}

        .diagnostic-item:hover {{
            background: rgba(255, 255, 255, 0.04);
            border-color: rgba(255, 255, 255, 0.08);
            transform: translateY(-2px);
        }}

        .item-info {{
            display: flex;
            align-items: center;
            gap: 0.8rem;
        }}

        .item-dot {{
            width: 10px;
            height: 10px;
            border-radius: 50%;
        }}

        .item-dot.success {{ background-color: var(--success-color); box-shadow: 0 0 8px var(--success-color); }}
        .item-dot.warning {{ background-color: var(--warning-color); box-shadow: 0 0 8px var(--warning-color); }}
        .item-dot.danger {{ background-color: var(--danger-color); box-shadow: 0 0 8px var(--danger-color); }}

        .item-name {{
            font-weight: 600;
            font-size: 0.95rem;
        }}

        .item-details {{
            font-size: 0.8rem;
            color: var(--text-secondary);
            margin-top: 0.2rem;
        }}

        .item-status-text {{
            font-size: 0.85rem;
            font-family: 'JetBrains Mono', monospace;
            font-weight: 700;
            padding: 0.2rem 0.6rem;
            border-radius: 6px;
        }}

        .item-status-text.success {{ background: rgba(16, 185, 129, 0.1); color: var(--success-color); }}
        .item-status-text.warning {{ background: rgba(245, 158, 11, 0.1); color: var(--warning-color); }}
        .item-status-text.danger {{ background: rgba(239, 68, 68, 0.1); color: var(--danger-color); }}

        /* Issues Panel */
        .issues-panel {{
            margin-top: 1.5rem;
            padding: 1.2rem;
            border-radius: 12px;
            background: rgba(239, 68, 68, 0.03);
            border: 1px solid rgba(239, 68, 68, 0.1);
        }}

        .issues-panel.warning-panel {{
            background: rgba(245, 158, 11, 0.03);
            border: 1px solid rgba(245, 158, 11, 0.1);
        }}

        .issues-title {{
            font-size: 0.9rem;
            font-weight: 700;
            display: flex;
            align-items: center;
            gap: 0.5rem;
            margin-bottom: 0.8rem;
        }}

        .issues-panel.warning-panel .issues-title {{ color: var(--warning-color); }}
        .issues-panel.danger-panel .issues-title {{ color: var(--danger-color); }}

        .issues-list {{
            list-style: none;
            padding-left: 0.5rem;
        }}

        .issues-list li {{
            font-size: 0.85rem;
            color: var(--text-secondary);
            margin-bottom: 0.5rem;
            position: relative;
            padding-left: 1.2rem;
        }}

        .issues-list li::before {{
            content: "•";
            position: absolute;
            left: 0;
            font-weight: bold;
        }}

        .issues-panel.warning-panel li::before {{ color: var(--warning-color); }}
        .issues-panel.danger-panel li::before {{ color: var(--danger-color); }}

        /* Refresh Button */
        .refresh-btn {{
            background: linear-gradient(135deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.03));
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 12px;
            padding: 0.8rem 1.5rem;
            color: var(--text-primary);
            font-family: inherit;
            font-weight: 600;
            font-size: 0.9rem;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.5rem;
            margin: 2rem auto 0;
            transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
            width: fit-content;
        }}

        .refresh-btn:hover {{
            background: linear-gradient(135deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.06));
            border-color: rgba(255, 255, 255, 0.2);
            transform: translateY(-1px);
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        }}

        .refresh-btn:active {{
            transform: translateY(1px);
        }}

        .refresh-btn svg {{
            transition: transform 0.5s ease;
        }}

        .refresh-btn:hover svg {{
            transform: rotate(180deg);
        }}

        /* Footer */
        .footer {{
            margin-top: 2rem;
            text-align: center;
            font-size: 0.75rem;
            color: rgba(255, 255, 255, 0.2);
            font-family: 'JetBrains Mono', monospace;
        }}
    </style>
</head>
<body>
    <div class="container">
        <div class="card {card_class}">
            <div class="header">
                <div class="brand">
                    <div class="brand-logo">S</div>
                    <span class="brand-name">SmartERP X</span>
                </div>
                <div class="port-badge">PORT: 8000</div>
            </div>

            <div class="status-hero">
                <div class="status-ring">
                    <div class="status-icon">{status_icon}</div>
                </div>
                <h1 class="status-message">{message}</h1>
                <p class="status-description">{status_description}</p>
            </div>

            {issues_panel_html}

            <div class="diagnostic-section">
                <h2 class="section-title">Subsystem Diagnostic Status</h2>
                <div class="diagnostic-grid">
                    <!-- DB Check -->
                    <div class="diagnostic-item">
                        <div class="item-info">
                            <div class="item-dot {db_dot_class}"></div>
                            <div>
                                <div class="item-name">Primary Database</div>
                                <div class="item-details">{db_details}</div>
                            </div>
                        </div>
                        <span class="item-status-text {db_badge_class}">{db_status_text}</span>
                    </div>

                    <!-- Uploads Check -->
                    <div class="diagnostic-item">
                        <div class="item-info">
                            <div class="item-dot {uploads_dot_class}"></div>
                            <div>
                                <div class="item-name">Storage & Uploads</div>
                                <div class="item-details">{uploads_details}</div>
                            </div>
                        </div>
                        <span class="item-status-text {uploads_badge_class}">{uploads_status_text}</span>
                    </div>

                    <!-- OCR Check -->
                    <div class="diagnostic-item">
                        <div class="item-info">
                            <div class="item-dot {ocr_dot_class}"></div>
                            <div>
                                <div class="item-name">OCR Service (Tesseract)</div>
                                <div class="item-details">{ocr_details}</div>
                            </div>
                        </div>
                        <span class="item-status-text {ocr_badge_class}">{ocr_status_text}</span>
                    </div>

                    <!-- Search Check -->
                    <div class="diagnostic-item">
                        <div class="item-info">
                            <div class="item-dot {search_dot_class}"></div>
                            <div>
                                <div class="item-name">Semantic Search Engine</div>
                                <div class="item-details">{search_details}</div>
                            </div>
                        </div>
                        <span class="item-status-text {search_badge_class}">{search_status_text}</span>
                    </div>

                    <!-- Frontend Check -->
                    <div class="diagnostic-item">
                        <div class="item-info">
                            <div class="item-dot {fe_dot_class}"></div>
                            <div>
                                <div class="item-name">Frontend Server (Port 3000)</div>
                                <div class="item-details">{fe_details}</div>
                            </div>
                        </div>
                        <span class="item-status-text {fe_badge_class}">{fe_status_text}</span>
                    </div>
                </div>
            </div>

            <button class="refresh-btn" onclick="window.location.reload()">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
                Run Diagnostics Check
            </button>
        </div>
        <div class="footer">
            diagnostics_v1.0.0 // antigravity_os
        </div>
    </div>
</body>
</html>"""
        return HTMLResponse(content=html_content, status_code=200)

    if major_issues:
        return {
            "message": "Mayday, Mayday, Mayday!",
            "status": "CRITICAL",
            "major_issues": major_issues,
            "minor_issues": minor_issues
        }
    elif minor_issues:
        return {
            "message": "Pan-Pan!",
            "status": "WARNING",
            "minor_issues": minor_issues
        }
    else:
        return {
            "message": "Roger, Wilco!",
            "status": "HEALTHY"
        }

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Security Helper ---
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))
    except Exception:
        return False

# --- Security Helper ---
def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.datetime.utcnow() + datetime.timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm="HS256")
    return encoded_jwt

def get_current_user_role(token: str) -> dict:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
        return payload
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

# --- DB Seed Helper on Startup ---
@app.on_event("startup")
def startup_db_seed():
    from sqlalchemy import text
    db = next(get_db())
    # 0. Migrate Company Table Columns
    try:
        db.execute(text("ALTER TABLE companies ADD COLUMN state VARCHAR(100)"))
        db.commit()
    except Exception:
        db.rollback()
    try:
        db.execute(text("ALTER TABLE companies ADD COLUMN email VARCHAR(255)"))
        db.commit()
    except Exception:
        db.rollback()

    # 1. Seed Roles & Permissions
    admin_role = db.query(models.Role).filter_by(name="Administrator").first()
    if not admin_role:
        admin_role = models.Role(name="Administrator", description="Full Access Admin")
        manager_role = models.Role(name="Manager", description="Operational Access Manager")
        db.add_all([admin_role, manager_role])
        db.commit()

        # Seed Permissions
        p1 = models.Permission(name="view_reports", resource="reports", action="read")
        p2 = models.Permission(name="create_voucher", resource="vouchers", action="write")
        db.add_all([p1, p2])
        db.commit()
        admin_role.permissions.append(p1)
        admin_role.permissions.append(p2)
        db.commit()

    # 2. Seed Default User
    admin_user = db.query(models.User).filter_by(username="admin").first()
    hashed_password = hash_password("admin235711")
    if not admin_user:
        admin_user = models.User(
            username="admin",
            email="admin@smarterp.com",
            password_hash=hashed_password,
            role_id=admin_role.id
        )
        db.add(admin_user)
        db.commit()
    else:
        admin_user.email = "admin@smarterp.com"
        admin_user.password_hash = hashed_password
        db.commit()

    # 3. Seed Default Company and Financial Year
    default_company = db.query(models.Company).first()
    if not default_company:
        logger.info("No companies found in database. Triggering full demo data seed on startup...")
        from app.core.seeder import seed_demo_data
        seed_demo_data(db)
    else:
        # Re-index all existing database documents into semantic memory
        reindex_existing_data(db)
    db.close()


# --- DEMO SEED ENDPOINT ---
@app.post("/api/seed/demo")
def trigger_demo_seeding(db: Session = Depends(get_db)):
    try:
        seed_demo_data(db)
        return {"status": "Success", "message": "Demo database successfully reset and populated with rich ERP records."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database seeding failed: {str(e)}")


# --- AUTH ENDPOINTS ---

@app.post("/api/auth/login", response_model=schemas.Token)
def login(form_data: schemas.UserLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(
        models.User.email == form_data.email
    ).first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )
    access_token = create_access_token(data={"sub": user.username, "role": user.role.name})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "username": user.username,
        "role": user.role.name
    }


# --- MASTERS ENDPOINTS ---

@app.get("/api/companies", response_model=List[Dict[str, Any]])
def get_companies(db: Session = Depends(get_db)):
    comps = db.query(models.Company).all()
    return [
        {
            "id": c.id, 
            "name": c.name, 
            "gst": c.gst, 
            "pan": c.pan, 
            "address": c.address,
            "city": c.city, 
            "phone": c.phone,
            "state": c.state,
            "email": c.email
        } for c in comps
    ]

@app.get("/api/ledgers", response_model=List[Dict[str, Any]])
def get_ledgers(db: Session = Depends(get_db)):
    ledgers = db.query(models.Ledger).all()
    return [{"id": l.id, "name": l.name, "code": l.code, "balance": l.current_balance, "opening_balance": l.opening_balance, "group_id": l.group_id} for l in ledgers]

@app.post("/api/ledgers")
def create_ledger(data: schemas.LedgerCreate, db: Session = Depends(get_db)):
    ledger = models.Ledger(**data.dict())
    ledger.current_balance = data.opening_balance
    db.add(ledger)
    db.commit()
    db.refresh(ledger)
    search_service.index_document(ledger.id + 100, "ledger", ledger.name, f"New general ledger account code {ledger.code}", ledger.id)
    return ledger

@app.get("/api/ledgers/{ledger_id}")
def get_ledger(ledger_id: int, db: Session = Depends(get_db)):
    ledger = db.query(models.Ledger).get(ledger_id)
    if not ledger:
        raise HTTPException(status_code=404, detail="Ledger not found")
    return {"id": ledger.id, "name": ledger.name, "code": ledger.code, "balance": ledger.current_balance, "opening_balance": ledger.opening_balance, "group_id": ledger.group_id}

@app.put("/api/ledgers/{ledger_id}")
def update_ledger(ledger_id: int, data: schemas.LedgerUpdate, db: Session = Depends(get_db)):
    ledger = db.query(models.Ledger).get(ledger_id)
    if not ledger:
        raise HTTPException(status_code=404, detail="Ledger not found")
    
    old_name = ledger.name
    old_code = ledger.code
    
    if data.name is not None:
        ledger.name = data.name
    if data.code is not None:
        if data.code != ledger.code:
            existing = db.query(models.Ledger).filter_by(code=data.code).first()
            if existing:
                raise HTTPException(status_code=400, detail="Ledger code already exists")
            ledger.code = data.code
    if data.group_id is not None:
        ledger.group_id = data.group_id
    if data.opening_balance is not None:
        diff = data.opening_balance - ledger.opening_balance
        ledger.opening_balance = data.opening_balance
        ledger.current_balance += diff
        
    db.commit()
    db.refresh(ledger)
    
    search_service.index_document(ledger.id + 100, "ledger", ledger.name, f"General ledger account code {ledger.code}", ledger.id)
    
    audit = models.AuditLog(
        user_id=1,
        action="UPDATE_LEDGER",
        table_name="ledgers",
        record_id=ledger.id,
        before_state={"name": old_name, "code": old_code},
        after_state={"name": ledger.name, "code": ledger.code}
    )
    db.add(audit)
    db.commit()
    
    return ledger

@app.delete("/api/ledgers/{ledger_id}")
def delete_ledger(ledger_id: int, db: Session = Depends(get_db)):
    ledger = db.query(models.Ledger).get(ledger_id)
    if not ledger:
        raise HTTPException(status_code=404, detail="Ledger not found")
    
    vouchers_count = db.query(models.VoucherItem).filter_by(ledger_id=ledger_id).count()
    if vouchers_count > 0:
        raise HTTPException(
            status_code=400, 
            detail=f"Cannot delete ledger '{ledger.name}' because it has {vouchers_count} transaction postings. Void/delete those transactions first."
        )
        
    audit = models.AuditLog(
        user_id=1,
        action="DELETE_LEDGER",
        table_name="ledgers",
        record_id=ledger_id,
        before_state={"name": ledger.name, "code": ledger.code},
        after_state=None
    )
    db.add(audit)
    
    db.delete(ledger)
    db.commit()
    return {"status": "Success", "message": f"Ledger '{ledger.name}' deleted successfully."}

@app.get("/api/customers", response_model=List[Dict[str, Any]])
def get_customers(db: Session = Depends(get_db)):
    custs = db.query(models.Customer).all()
    return [{"id": c.id, "name": c.name, "email": c.email, "balance": c.outstanding_balance} for c in custs]

@app.post("/api/customers")
def create_customer(data: schemas.CustomerCreate, db: Session = Depends(get_db)):
    c = models.Customer(**data.dict())
    db.add(c)
    db.commit()
    db.refresh(c)
    search_service.index_document(c.id + 200, "customer", c.name, f"Customer ledger record email: {c.email}", c.id)
    return c

@app.get("/api/suppliers", response_model=List[Dict[str, Any]])
def get_suppliers(db: Session = Depends(get_db)):
    supps = db.query(models.Supplier).all()
    return [{"id": s.id, "name": s.name, "email": s.email, "balance": s.outstanding_balance} for s in supps]

@app.post("/api/suppliers")
def create_supplier(data: schemas.SupplierCreate, db: Session = Depends(get_db)):
    s = models.Supplier(**data.dict())
    db.add(s)
    db.commit()
    db.refresh(s)
    search_service.index_document(s.id + 400, "supplier", s.name, f"Supplier ledger record email: {s.email}", s.id)
    return s

@app.get("/api/stock-items", response_model=List[Dict[str, Any]])
def get_stock_items(db: Session = Depends(get_db)):
    items = db.query(models.StockItem).all()
    return [{"id": i.id, "name": i.name, "sku": i.sku, "stock": i.current_stock, "price": i.standard_price} for i in items]

@app.post("/api/stock-items")
def create_stock_item(data: schemas.StockItemCreate, db: Session = Depends(get_db)):
    item = models.StockItem(**data.dict())
    item.current_stock = data.opening_stock
    db.add(item)
    db.commit()
    db.refresh(item)
    search_service.index_document(item.id + 300, "stock_item", item.name, f"Inventory stock item SKU {item.sku}", item.id)
    return item

@app.get("/api/stock-items/{item_id}", response_model=Dict[str, Any])
def get_stock_item(item_id: int, db: Session = Depends(get_db)):
    item = db.query(models.StockItem).get(item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Stock item not found")
    return {
        "id": item.id,
        "company_id": item.company_id,
        "stock_group_id": item.stock_group_id,
        "stock_category_id": item.stock_category_id,
        "name": item.name,
        "sku": item.sku,
        "unit_id": item.unit_id,
        "opening_stock": item.opening_stock,
        "current_stock": item.current_stock,
        "standard_cost": item.standard_cost,
        "standard_price": item.standard_price
    }

@app.put("/api/stock-items/{item_id}")
def update_stock_item(item_id: int, data: schemas.StockItemUpdate, db: Session = Depends(get_db)):
    item = db.query(models.StockItem).get(item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Stock item not found")
    
    old_name = item.name
    old_sku = item.sku

    if data.name is not None:
        item.name = data.name
    if data.sku is not None:
        if data.sku != item.sku:
            existing = db.query(models.StockItem).filter_by(sku=data.sku).first()
            if existing:
                raise HTTPException(status_code=400, detail="SKU code already exists")
            item.sku = data.sku
    if data.unit_id is not None:
        item.unit_id = data.unit_id
    if data.opening_stock is not None:
        diff = data.opening_stock - item.opening_stock
        item.opening_stock = data.opening_stock
        item.current_stock += diff
    if data.standard_cost is not None:
        item.standard_cost = data.standard_cost
    if data.standard_price is not None:
        item.standard_price = data.standard_price

    db.commit()
    db.refresh(item)

    search_service.index_document(item.id + 300, "stock_item", item.name, f"Inventory stock item SKU {item.sku}", item.id)

    # Audit Log
    audit = models.AuditLog(
        user_id=1,
        action="UPDATE_STOCK_ITEM",
        table_name="stock_items",
        record_id=item.id,
        before_state={"name": old_name, "sku": old_sku},
        after_state={"name": item.name, "sku": item.sku}
    )
    db.add(audit)
    db.commit()

    return item

@app.delete("/api/stock-items/{item_id}")
def delete_stock_item(item_id: int, db: Session = Depends(get_db)):
    item = db.query(models.StockItem).get(item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Stock item not found")

    # Check for existing transactions
    tx_count = db.query(models.InventoryTransaction).filter_by(stock_item_id=item_id).count()
    if tx_count > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete stock item '{item.name}' because it has {tx_count} inventory transactions associated with it."
        )

    # Audit Log
    audit = models.AuditLog(
        user_id=1,
        action="DELETE_STOCK_ITEM",
        table_name="stock_items",
        record_id=item_id,
        before_state={"name": item.name, "sku": item.sku},
        after_state=None
    )
    db.add(audit)

    db.delete(item)
    db.commit()

    return {"status": "Success", "message": f"Stock item '{item.name}' deleted successfully."}



# --- GROUP ENDPOINTS ---
@app.get("/api/groups")
def get_groups(db: Session = Depends(get_db)):
    groups = db.query(models.Group).all()
    return [{"id": g.id, "company_id": g.company_id, "name": g.name, "parent_id": g.parent_id, "is_primary": g.is_primary} for g in groups]

@app.post("/api/groups")
def create_group(data: Dict[str, Any], db: Session = Depends(get_db)):
    g = models.Group(
        company_id=data.get("company_id", 1),
        name=data["name"],
        parent_id=data.get("parent_id"),
        is_primary=data.get("is_primary", False)
    )
    db.add(g)
    db.commit()
    db.refresh(g)
    return g

# --- UNIT ENDPOINTS ---
@app.get("/api/units")
def get_units(db: Session = Depends(get_db)):
    units = db.query(models.Unit).all()
    return [{"id": u.id, "company_id": u.company_id, "name": u.name, "symbol": u.symbol} for u in units]

@app.post("/api/units")
def create_unit(data: Dict[str, Any], db: Session = Depends(get_db)):
    u = models.Unit(
        company_id=data.get("company_id", 1),
        name=data["name"],
        symbol=data["symbol"]
    )
    db.add(u)
    db.commit()
    db.refresh(u)
    return u

# --- WAREHOUSE ENDPOINTS ---
@app.get("/api/warehouses")
def get_warehouses(db: Session = Depends(get_db)):
    warehouses = db.query(models.Warehouse).all()
    return [{"id": w.id, "company_id": w.company_id, "name": w.name, "location": w.location} for w in warehouses]

@app.post("/api/warehouses")
def create_warehouse(data: Dict[str, Any], db: Session = Depends(get_db)):
    w = models.Warehouse(
        company_id=data.get("company_id", 1),
        name=data["name"],
        location=data.get("location")
    )
    db.add(w)
    db.commit()
    db.refresh(w)
    return w

# --- INVENTORY TRANSACTION ENDPOINTS (STOCK TRANSFERS) ---
@app.get("/api/inventory-transactions")
def get_inventory_transactions(db: Session = Depends(get_db)):
    txs = db.query(models.InventoryTransaction).all()
    return [{
        "id": t.id,
        "company_id": t.company_id,
        "stock_item_id": t.stock_item_id,
        "warehouse_id": t.warehouse_id,
        "quantity": t.quantity,
        "transaction_type": t.transaction_type,
        "rate": t.rate,
        "value": t.value,
        "date": t.date.strftime("%Y-%m-%d") if t.date else None
    } for t in txs]

@app.post("/api/inventory-transactions")
def create_inventory_transaction(data: Dict[str, Any], db: Session = Depends(get_db)):
    company_id = data.get("company_id", 1)
    stock_item_id = int(data["stock_item_id"])
    qty = float(data["quantity"])
    tx_type = data["transaction_type"]
    rate = float(data.get("rate", 0.0))
    val = float(data.get("value", qty * rate))
    date_str = data.get("date", datetime.date.today().strftime("%Y-%m-%d"))
    val_date = datetime.datetime.strptime(date_str, "%Y-%m-%d").date()

    stock_item = db.query(models.StockItem).get(stock_item_id)
    if not stock_item:
        raise HTTPException(status_code=404, detail="Stock item not found.")

    if tx_type == "TRANSFER":
        from_wh_id = int(data["from_warehouse_id"])
        to_wh_id = int(data["to_warehouse_id"])
        
        # 1. OUT from source warehouse
        tx_out = models.InventoryTransaction(
            company_id=company_id,
            stock_item_id=stock_item_id,
            warehouse_id=from_wh_id,
            quantity=-qty,
            transaction_type="OUT",
            rate=rate,
            value=-val,
            date=val_date
        )
        # 2. IN to target warehouse
        tx_in = models.InventoryTransaction(
            company_id=company_id,
            stock_item_id=stock_item_id,
            warehouse_id=to_wh_id,
            quantity=qty,
            transaction_type="IN",
            rate=rate,
            value=val,
            date=val_date
        )
        db.add_all([tx_out, tx_in])
    else:
        real_qty = -qty if tx_type == "OUT" else qty
        real_val = -val if tx_type == "OUT" else val
        tx = models.InventoryTransaction(
            company_id=company_id,
            stock_item_id=stock_item_id,
            warehouse_id=int(data["warehouse_id"]),
            quantity=real_qty,
            transaction_type=tx_type,
            rate=rate,
            value=real_val,
            date=val_date
        )
        db.add(tx)
        
        stock_item.current_stock += real_qty

    db.commit()
    return {"status": "Success"}

# --- FINANCIAL YEAR ENDPOINTS ---
@app.get("/api/financial-years")
def get_financial_years(db: Session = Depends(get_db)):
    fys = db.query(models.FinancialYear).all()
    return [{
        "id": f.id,
        "company_id": f.company_id,
        "start_date": f.start_date.strftime("%Y-%m-%d"),
        "end_date": f.end_date.strftime("%Y-%m-%d"),
        "is_active": f.is_active
    } for f in fys]

@app.post("/api/financial-years")
def create_financial_year(data: Dict[str, Any], db: Session = Depends(get_db)):
    company_id = data.get("company_id", 1)
    start_date = datetime.datetime.strptime(data["start_date"], "%Y-%m-%d").date()
    end_date = datetime.datetime.strptime(data["end_date"], "%Y-%m-%d").date()
    is_active = data.get("is_active", True)

    if is_active:
        db.query(models.FinancialYear).filter_by(company_id=company_id).update({"is_active": False})

    fy = models.FinancialYear(
        company_id=company_id,
        start_date=start_date,
        end_date=end_date,
        is_active=is_active
    )
    db.add(fy)
    db.commit()
    db.refresh(fy)
    return fy

@app.post("/api/companies")
def create_company(data: Dict[str, Any], db: Session = Depends(get_db)):
    # Limit check: maximum 5 companies
    count = db.query(models.Company).count()
    if count >= 5:
        raise HTTPException(status_code=400, detail="Cannot manage more than 5 companies. Delete an existing company first.")
        
    company = models.Company(
        name=data["name"],
        pan=data.get("pan"),
        gst=data.get("gst"),
        address=data.get("address"),
        city=data.get("city"),
        phone=data.get("phone"),
        state=data.get("state"),
        email=data.get("email")
    )
    db.add(company)
    db.commit()
    db.refresh(company)

    # Automatically create the financial year
    fy_start = data.get("fy_start_date", "2026-04-01")
    fy_end = data.get("fy_end_date", "2027-03-31")
    start_date = datetime.datetime.strptime(fy_start, "%Y-%m-%d").date()
    end_date = datetime.datetime.strptime(fy_end, "%Y-%m-%d").date()
    
    fy = models.FinancialYear(
        company_id=company.id,
        start_date=start_date,
        end_date=end_date,
        is_active=True
    )
    db.add(fy)

    # Seed core groups
    g_assets = models.Group(company_id=company.id, name="Primary Assets", is_primary=True)
    g_liabilities = models.Group(company_id=company.id, name="Primary Liabilities", is_primary=True)
    g_income = models.Group(company_id=company.id, name="Sales Income", is_primary=True)
    g_expense = models.Group(company_id=company.id, name="Purchase Expenses", is_primary=True)
    db.add_all([g_assets, g_liabilities, g_income, g_expense])
    db.commit()

    # Seed core ledgers
    l_cash = models.Ledger(company_id=company.id, group_id=g_assets.id, name="Cash-in-Hand", code=f"L_CASH_{company.id}", opening_balance=50000.0, current_balance=50000.0)
    l_bank = models.Ledger(company_id=company.id, group_id=g_assets.id, name="State Bank Corporate", code=f"L_BANK_{company.id}", opening_balance=250000.0, current_balance=250000.0, is_bank=True)
    l_sales = models.Ledger(company_id=company.id, group_id=g_income.id, name="General Sales Accounts", code=f"L_SALES_{company.id}", opening_balance=0.0)
    l_purchases = models.Ledger(company_id=company.id, group_id=g_expense.id, name="Material Purchases", code=f"L_PURCH_{company.id}", opening_balance=0.0)
    db.add_all([l_cash, l_bank, l_sales, l_purchases])
    db.commit()

    # Register search documents
    search_service.index_document(company.id * 1000 + 1, "ledger", l_cash.name, f"Cash account for {company.name}. Code: {l_cash.code}", l_cash.id)
    search_service.index_document(company.id * 1000 + 2, "ledger", l_bank.name, f"Bank account for {company.name}. Code: {l_bank.code}", l_bank.id)

    return company

@app.put("/api/companies/{company_id}")
def update_company(company_id: int, data: Dict[str, Any], db: Session = Depends(get_db)):
    company = db.query(models.Company).get(company_id)
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
        
    if "name" in data:
        company.name = data["name"]
    if "pan" in data:
        company.pan = data["pan"]
    if "gst" in data:
        company.gst = data["gst"]
    if "address" in data:
        company.address = data["address"]
    if "city" in data:
        company.city = data["city"]
    if "phone" in data:
        company.phone = data["phone"]
    if "state" in data:
        company.state = data["state"]
    if "email" in data:
        company.email = data["email"]
        
    db.commit()
    db.refresh(company)
    return company

@app.delete("/api/companies/{company_id}")
def delete_company(company_id: int, db: Session = Depends(get_db)):
    company = db.query(models.Company).get(company_id)
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
        
    try:
        # Delete related tables in order of dependency in transactional block
        db.query(models.VoucherItem).filter(models.VoucherItem.voucher_id.in_(
            db.query(models.VoucherEntry.id).filter_by(company_id=company_id)
        )).delete(synchronize_session=False)
        
        db.query(models.VoucherEntry).filter_by(company_id=company_id).delete(synchronize_session=False)
        db.query(models.InventoryTransaction).filter_by(company_id=company_id).delete(synchronize_session=False)
        db.query(models.Invoice).filter_by(company_id=company_id).delete(synchronize_session=False)
        db.query(models.Sale).filter_by(company_id=company_id).delete(synchronize_session=False)
        db.query(models.Purchase).filter_by(company_id=company_id).delete(synchronize_session=False)
        db.query(models.Payment).filter_by(company_id=company_id).delete(synchronize_session=False)
        db.query(models.BankAccount).filter_by(company_id=company_id).delete(synchronize_session=False)
        
        db.query(models.Customer).filter_by(company_id=company_id).delete(synchronize_session=False)
        db.query(models.Supplier).filter_by(company_id=company_id).delete(synchronize_session=False)
        db.query(models.StockItem).filter_by(company_id=company_id).delete(synchronize_session=False)
        db.query(models.Unit).filter_by(company_id=company_id).delete(synchronize_session=False)
        db.query(models.Warehouse).filter_by(company_id=company_id).delete(synchronize_session=False)
        db.query(models.Ledger).filter_by(company_id=company_id).delete(synchronize_session=False)
        db.query(models.Group).filter_by(company_id=company_id).delete(synchronize_session=False)
        db.query(models.FinancialYear).filter_by(company_id=company_id).delete(synchronize_session=False)
        
        db.delete(company)
        db.commit()
        return {"status": "Success", "message": f"Company '{company.name}' and all associated records deleted."}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete company: {str(e)}")


# --- VOUCHER TRANSACTIONS ENDPOINT ---

@app.post("/api/vouchers")
def post_voucher(entry: schemas.VoucherEntryCreate, db: Session = Depends(get_db)):
    """
    Creates double entry ledger postings:
    1. Validates math integrity (Debits sum MUST equal Credits sum!)
    2. Runs Workflow check rules
    3. Performs transaction ledger updates
    4. Registers Audit log traces
    """
    # 1. Integrity Check
    total_debit = sum(item.debit_amount for item in entry.items)
    total_credit = sum(item.credit_amount for item in entry.items)
    
    if abs(total_debit - total_credit) > 0.01:
        raise HTTPException(
            status_code=400,
            detail=f"Double Entry balance mismatch: Debits (₹{total_debit}) must equal Credits (₹{total_credit})."
        )

    # Convert date string
    val_date = datetime.datetime.strptime(entry.date, "%Y-%m-%d").date()

    # 2. Workflow / Governance check
    context = {"amount": total_debit, "voucher_type": entry.voucher_type}
    workflow_actions = workflow_engine.process_transaction_trigger(db, "voucher_posting", context)

    # 3. Write Voucher Entry
    voucher = models.VoucherEntry(
        company_id=entry.company_id,
        voucher_type=entry.voucher_type,
        voucher_no=entry.voucher_no,
        date=val_date,
        narration=entry.narration,
        is_approved=True if not workflow_actions else False
    )
    db.add(voucher)
    db.commit()
    db.refresh(voucher)

    # Write items & update ledger account balances
    for v_item in entry.items:
        ledger = db.query(models.Ledger).get(v_item.ledger_id)
        if not ledger:
            raise HTTPException(status_code=404, detail=f"Ledger account ID {v_item.ledger_id} not found.")

        # Update balance (debit increases asset / expense, credit increases liability / revenue)
        # For simplicity, Debit adds to current balance, Credit subtracts
        ledger.current_balance += (v_item.debit_amount - v_item.credit_amount)
        
        db_item = models.VoucherItem(
            voucher_id=voucher.id,
            ledger_id=v_item.ledger_id,
            debit_amount=v_item.debit_amount,
            credit_amount=v_item.credit_amount
        )
        db.add(db_item)

    # 4. Audit Log
    audit = models.AuditLog(
        user_id=1,  # Default seed admin
        action="POST_VOUCHER",
        table_name="voucher_entries",
        record_id=voucher.id,
        after_state={"voucher_no": entry.voucher_no, "total_value": total_debit}
    )
    db.add(audit)
    db.commit()

    return {
        "status": "Success",
        "voucher_id": voucher.id,
        "voucher_no": voucher.voucher_no,
        "workflow_triggered": workflow_actions
    }

@app.get("/api/vouchers", response_model=List[Dict[str, Any]])
def get_vouchers(db: Session = Depends(get_db)):
    vouchers = db.query(models.VoucherEntry).all()
    result = []
    for v in vouchers:
        items = db.query(models.VoucherItem).filter_by(voucher_id=v.id).all()
        result.append({
            "id": v.id,
            "voucher_no": v.voucher_no,
            "voucher_type": v.voucher_type,
            "date": v.date.strftime("%Y-%m-%d"),
            "narration": v.narration,
            "is_approved": v.is_approved,
            "items_count": len(items)
        })
    return result

@app.get("/api/vouchers/{voucher_id}", response_model=Dict[str, Any])
def get_voucher(voucher_id: int, db: Session = Depends(get_db)):
    voucher = db.query(models.VoucherEntry).get(voucher_id)
    if not voucher:
        raise HTTPException(status_code=404, detail="Voucher not found")
    items = db.query(models.VoucherItem).filter_by(voucher_id=voucher.id).all()
    return {
        "id": voucher.id,
        "company_id": voucher.company_id,
        "voucher_no": voucher.voucher_no,
        "voucher_type": voucher.voucher_type,
        "date": voucher.date.strftime("%Y-%m-%d"),
        "narration": voucher.narration,
        "is_approved": voucher.is_approved,
        "items": [
            {
                "id": item.id,
                "ledger_id": item.ledger_id,
                "debit_amount": item.debit_amount,
                "credit_amount": item.credit_amount,
                "ledger_name": item.ledger.name if item.ledger else "Unknown"
            } for item in items
        ]
    }

@app.put("/api/vouchers/{voucher_id}")
def update_voucher(voucher_id: int, data: schemas.VoucherEntryUpdate, db: Session = Depends(get_db)):
    voucher = db.query(models.VoucherEntry).get(voucher_id)
    if not voucher:
        raise HTTPException(status_code=404, detail="Voucher not found")

    old_items = db.query(models.VoucherItem).filter_by(voucher_id=voucher_id).all()

    # If items are being updated, we must validate double entry integrity first
    if data.items is not None:
        total_debit = sum(item.debit_amount for item in data.items)
        total_credit = sum(item.credit_amount for item in data.items)
        if abs(total_debit - total_credit) > 0.01:
            raise HTTPException(
                status_code=400,
                detail=f"Double Entry balance mismatch: Debits (₹{total_debit}) must equal Credits (₹{total_credit})."
            )

        # 1. Reverse old ledger balance changes
        for old_item in old_items:
            ledger = db.query(models.Ledger).get(old_item.ledger_id)
            if ledger:
                ledger.current_balance -= (old_item.debit_amount - old_item.credit_amount)
        
        # Delete old items
        for old_item in old_items:
            db.delete(old_item)
        db.commit()

    # Update voucher fields
    if data.voucher_type is not None:
        voucher.voucher_type = data.voucher_type
    if data.voucher_no is not None:
        voucher.voucher_no = data.voucher_no
    if data.date is not None:
        voucher.date = datetime.datetime.strptime(data.date, "%Y-%m-%d").date()
    if data.narration is not None:
        voucher.narration = data.narration

    # Apply new items and calculate balances
    if data.items is not None:
        for new_item in data.items:
            ledger = db.query(models.Ledger).get(new_item.ledger_id)
            if not ledger:
                raise HTTPException(status_code=404, detail=f"Ledger account ID {new_item.ledger_id} not found.")
            
            ledger.current_balance += (new_item.debit_amount - new_item.credit_amount)
            
            db_item = models.VoucherItem(
                voucher_id=voucher.id,
                ledger_id=new_item.ledger_id,
                debit_amount=new_item.debit_amount,
                credit_amount=new_item.credit_amount
            )
            db.add(db_item)

    # Audit Log
    audit = models.AuditLog(
        user_id=1,
        action="UPDATE_VOUCHER",
        table_name="voucher_entries",
        record_id=voucher.id,
        after_state={"voucher_no": voucher.voucher_no, "narration": voucher.narration}
    )
    db.add(audit)
    db.commit()
    db.refresh(voucher)
    return {"status": "Success", "voucher_id": voucher.id}

@app.delete("/api/vouchers/{voucher_id}")
def delete_voucher(voucher_id: int, db: Session = Depends(get_db)):
    voucher = db.query(models.VoucherEntry).get(voucher_id)
    if not voucher:
        raise HTTPException(status_code=404, detail="Voucher not found")

    items = db.query(models.VoucherItem).filter_by(voucher_id=voucher_id).all()

    # Reverse balances
    for item in items:
        ledger = db.query(models.Ledger).get(item.ledger_id)
        if ledger:
            ledger.current_balance -= (item.debit_amount - item.credit_amount)

    audit = models.AuditLog(
        user_id=1,
        action="DELETE_VOUCHER",
        table_name="voucher_entries",
        record_id=voucher_id,
        before_state={"voucher_no": voucher.voucher_no, "narration": voucher.narration},
        after_state=None
    )
    db.add(audit)

    db.delete(voucher)
    db.commit()
    return {"status": "Success", "message": f"Voucher '{voucher.voucher_no}' deleted successfully."}

# --- BILLING & INVOICES ENDPOINTS ---

@app.get("/api/invoices", response_model=List[Dict[str, Any]])
def get_invoices(db: Session = Depends(get_db)):
    invoices = db.query(models.Invoice).all()
    result = []
    for inv in invoices:
        result.append({
            "id": inv.id,
            "company_id": inv.company_id,
            "type": inv.type,
            "reference_id": inv.reference_id,
            "invoice_number": inv.invoice_number,
            "date": inv.date.strftime("%Y-%m-%d"),
            "total_amount": inv.total_amount,
            "balance_due": inv.balance_due,
            "status": inv.status,
            "metadata_json": inv.metadata_json
        })
    return result

@app.get("/api/invoices/{invoice_id}", response_model=Dict[str, Any])
def get_invoice(invoice_id: int, db: Session = Depends(get_db)):
    inv = db.query(models.Invoice).get(invoice_id)
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    # Load items from InventoryTransaction
    txs = db.query(models.InventoryTransaction).filter_by(voucher_id=invoice_id).all()
    items = []
    for tx in txs:
        item = db.query(models.StockItem).get(tx.stock_item_id)
        items.append({
            "stock_item_id": tx.stock_item_id,
            "stock_item_name": item.name if item else "Unknown Item",
            "sku": item.sku if item else "N/A",
            "quantity": abs(tx.quantity),
            "price": tx.rate,
            "total": abs(tx.value)
        })
    
    return {
        "id": inv.id,
        "company_id": inv.company_id,
        "type": inv.type,
        "reference_id": inv.reference_id,
        "invoice_number": inv.invoice_number,
        "date": inv.date.strftime("%Y-%m-%d"),
        "total_amount": inv.total_amount,
        "balance_due": inv.balance_due,
        "status": inv.status,
        "items": items,
        "metadata_json": inv.metadata_json
    }

@app.post("/api/invoices")
def create_invoice(data: schemas.InvoiceCreate, db: Session = Depends(get_db)):
    val_date = datetime.datetime.strptime(data.date, "%Y-%m-%d").date()
    
    # 1. Create Invoice
    inv = models.Invoice(
        company_id=data.company_id,
        type=data.type,
        reference_id=0,
        invoice_number=data.invoice_number,
        date=val_date,
        total_amount=data.total_amount,
        balance_due=data.balance_due,
        status=data.status,
        metadata_json=data.metadata_json
    )
    db.add(inv)
    db.commit()
    db.refresh(inv)

    # Get default warehouse
    warehouse = db.query(models.Warehouse).first()
    wh_id = warehouse.id if warehouse else 1

    # 2. Save items as Inventory Transactions and adjust stock (Skip for Estimates and Quotations)
    meta = data.metadata_json or {}
    invoice_type = meta.get("invoice_type", "GST Invoice")
    
    if invoice_type not in ["Estimate", "Quotation"]:
        for item in data.items:
            stock_item = db.query(models.StockItem).get(item.stock_item_id)
            if not stock_item:
                raise HTTPException(status_code=404, detail=f"Stock item ID {item.stock_item_id} not found")
            
            tx_type = "OUT" if data.type == "sale" else "IN"
            qty = -item.quantity if tx_type == "OUT" else item.quantity
            val = - (item.quantity * item.price) if tx_type == "OUT" else (item.quantity * item.price)

            tx = models.InventoryTransaction(
                company_id=data.company_id,
                stock_item_id=item.stock_item_id,
                warehouse_id=wh_id,
                quantity=qty,
                transaction_type=tx_type,
                rate=item.price,
                value=val,
                date=val_date,
                voucher_id=inv.id
            )
            db.add(tx)
            
            stock_item.current_stock += qty

    # Audit Log
    audit = models.AuditLog(
        user_id=1,
        action="CREATE_INVOICE",
        table_name="invoices",
        record_id=inv.id,
        after_state={"invoice_number": inv.invoice_number, "total_amount": inv.total_amount}
    )
    db.add(audit)
    db.commit()

    return {"status": "Success", "invoice_id": inv.id}

@app.put("/api/invoices/{invoice_id}")
def update_invoice(invoice_id: int, data: schemas.InvoiceUpdate, db: Session = Depends(get_db)):
    inv = db.query(models.Invoice).get(invoice_id)
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    if data.status is not None:
        inv.status = data.status
    if data.total_amount is not None:
        inv.total_amount = data.total_amount
    if data.balance_due is not None:
        inv.balance_due = data.balance_due
    if data.metadata_json is not None:
        inv.metadata_json = data.metadata_json
        
    db.commit()

    # Audit Log
    audit = models.AuditLog(
        user_id=1,
        action="UPDATE_INVOICE",
        table_name="invoices",
        record_id=inv.id,
        after_state={"invoice_number": inv.invoice_number, "status": inv.status}
    )
    db.add(audit)
    db.commit()

    return {"status": "Success", "invoice_id": inv.id}

@app.delete("/api/invoices/{invoice_id}")
def delete_invoice(invoice_id: int, db: Session = Depends(get_db)):
    inv = db.query(models.Invoice).get(invoice_id)
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")

    # 1. Reverse stock changes from InventoryTransactions
    txs = db.query(models.InventoryTransaction).filter_by(voucher_id=invoice_id).all()
    for tx in txs:
        stock_item = db.query(models.StockItem).get(tx.stock_item_id)
        if stock_item:
            stock_item.current_stock -= tx.quantity
        db.delete(tx)

    # Audit Log
    audit = models.AuditLog(
        user_id=1,
        action="DELETE_INVOICE",
        table_name="invoices",
        record_id=invoice_id,
        before_state={"invoice_number": inv.invoice_number, "total_amount": inv.total_amount},
        after_state=None
    )
    db.add(audit)

    # 2. Delete Invoice
    db.delete(inv)
    db.commit()

    return {"status": "Success", "message": f"Invoice '{inv.invoice_number}' deleted successfully."}



# --- DATA SCIENCE & AI ENDPOINTS ---

@app.post("/api/purification/clean")
def run_purification_cleaning(db: Session = Depends(get_db)):
    """
    Pulls voucher items, runs duplicates, missing value standardizations,
    and outliers calculations, returning data Trust metrics.
    """
    transactions = db.query(models.VoucherItem).all()
    records = []
    for item in transactions:
        records.append({
            "id": item.id,
            "ledger_id": item.ledger_id,
            "debit_amount": item.debit_amount,
            "credit_amount": item.credit_amount
        })
    
    purified_data = DataPurificationEngine.purify_ledger_data(records)
    return purified_data

@app.get("/api/search")
def search_global_semantic(q: str):
    results = search_service.search(q, limit=5)
    return results

@app.post("/api/ai/chat", response_model=schemas.AIChatResponse)
def ask_local_ai_assistant(query_data: schemas.AIQuery, db: Session = Depends(get_db)):
    response = ai_assistant.process_query(db, query_data.query)
    return response

post_ocr_file = "/api/ocr/upload"
@app.post(post_ocr_file)
async def upload_ocr_invoice(file: UploadFile = File(...)):
    """
    Accepts invoice uploads and uses OCR regex-heuristics to parse details.
    """
    filename = f"{uuid.uuid4()}_{file.filename}"
    upload_dir = "uploads"
    os.makedirs(upload_dir, exist_ok=True)
    file_path = os.path.join(upload_dir, filename)

    with open(file_path, "wb") as buffer:
        buffer.write(await file.read())

    # Process invoice
    extracted_text = ocr_service.extract_invoice_text(file_path)
    parsed = ocr_service.parse_invoice_text(extracted_text)

    return {
        "status": "Success",
        "file_path": file_path,
        "extracted_data": parsed
    }

@app.post("/api/predictions/forecast")
def run_metric_forecast(req: schemas.PredictionRequest):
    return prediction_engine.forecast_metric(req.metric, req.future_days)

def get_or_create_today_trial(db: Session) -> models.DailyTrial:
    from sqlalchemy.exc import IntegrityError
    today = datetime.date.today()
    
    # 1. Try to fetch today's entry
    today_entry = db.query(models.DailyTrial).filter(models.DailyTrial.date == today).first()
    if today_entry:
        return today_entry
        
    # 2. Find the most recent entry before today
    last_entry = db.query(models.DailyTrial).filter(models.DailyTrial.date < today).order_by(models.DailyTrial.date.desc()).first()
    
    if not last_entry:
        # Initialize today's entry if database has no trials logged yet
        try:
            today_entry = models.DailyTrial(
                date=today,
                redeemed=1500,
                allowed=1500,
                used=0
            )
            db.add(today_entry)
            db.commit()
            db.refresh(today_entry)
            return today_entry
        except IntegrityError:
            db.rollback()
            return db.query(models.DailyTrial).filter(models.DailyTrial.date == today).first()
            
    # 3. Rollover unused trials day-by-day from last_entry.date to today
    current_date = last_entry.date
    current_allowed = last_entry.allowed
    current_used = last_entry.used
    
    try:
        while current_date < today:
            current_date += datetime.timedelta(days=1)
            remaining = max(0, current_allowed - current_used)
            current_allowed = 1500 + remaining
            current_used = 0
            
            entry = models.DailyTrial(
                date=current_date,
                redeemed=1500,
                allowed=current_allowed,
                used=0
            )
            db.add(entry)
        db.commit()
    except IntegrityError:
        db.rollback()
        
    return db.query(models.DailyTrial).filter(models.DailyTrial.date == today).first()

@app.get("/api/simulation/trial-status")
def get_trial_status(db: Session = Depends(get_db)):
    today_trial = get_or_create_today_trial(db)
    return {
        "date": today_trial.date.strftime("%Y-%m-%d"),
        "redeemed": today_trial.redeemed,
        "allowed": today_trial.allowed,
        "used": today_trial.used
    }

@app.post("/api/simulation/monte-carlo")
def run_what_if_simulation(req: schemas.SimulationRequest, db: Session = Depends(get_db)):
    today_trial = get_or_create_today_trial(db)
    remaining = today_trial.allowed - today_trial.used
    requested = req.simulations or 1500
    
    if remaining < requested:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Insufficient simulation trials remaining. You have {remaining} trials remaining."
        )
        
    results = simulation_engine.run_monte_carlo(
        days=req.days,
        simulations=requested,
        price_change_percent=req.price_change_percent,
        marketing_change_percent=req.marketing_change_percent,
        cost_change_percent=req.cost_change_percent
    )
    
    today_trial.used += requested
    db.commit()
    db.refresh(today_trial)
    
    return {
        "results": results,
        "trial_status": {
            "date": today_trial.date.strftime("%Y-%m-%d"),
            "redeemed": today_trial.redeemed,
            "allowed": today_trial.allowed,
            "used": today_trial.used
        }
    }

@app.get("/api/recommendations")
def get_recommendations(company_id: int = 1, db: Session = Depends(get_db)):
    return recommendation_service.generate_recommendations(db, company_id)

@app.get("/api/governance/audit")
def get_audit_trail(db: Session = Depends(get_db)):
    logs = db.query(models.AuditLog).order_by(models.AuditLog.timestamp.desc()).all()
    return [{
        "id": log.id,
        "action": log.action,
        "table": log.table_name,
        "record_id": log.record_id,
        "timestamp": log.timestamp.strftime("%Y-%m-%d %H:%M:%S"),
        "state": log.after_state
    } for log in logs]

# --- GST REPORTING ENDPOINT ---
@app.get("/api/reports/gst")
def get_gst_report(company_id: int = None, db: Session = Depends(get_db)):
    if company_id is not None:
        company = db.query(models.Company).filter_by(id=company_id).first()
    else:
        company = db.query(models.Company).first()
        
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
        
    company_state = (company.gst[:2] if company.gst and len(company.gst) >= 2 else "27")
    
    invoices = db.query(models.Invoice).filter_by(company_id=company.id).all()
    
    gstr1 = []
    gstr2 = []
    
    out_taxable = 0.0
    out_cgst = 0.0
    out_sgst = 0.0
    out_igst = 0.0
    out_tax = 0.0
    
    in_taxable = 0.0
    in_cgst = 0.0
    in_sgst = 0.0
    in_igst = 0.0
    in_tax = 0.0
    
    for inv in invoices:
        meta = inv.metadata_json or {}
        
        taxable_value = meta.get("taxable_value")
        gst_amount = meta.get("gst_amount")
        cgst = meta.get("cgst_amount", 0.0)
        sgst = meta.get("sgst_amount", 0.0)
        igst = meta.get("igst_amount", 0.0)
        
        if inv.type == "sale":
            customer_name = "Walk-in Customer"
            customer_gstin = "N/A"
            
            if inv.reference_id > 0 and (taxable_value is None or gst_amount is None):
                sale = db.query(models.Sale).filter_by(id=inv.reference_id).first()
                if sale:
                    taxable_value = sale.gross_amount
                    gst_amount = sale.tax_amount
                    customer = db.query(models.Customer).filter_by(id=sale.customer_id).first()
                    if customer:
                        customer_name = customer.name
                        customer_gstin = customer.gstin or "N/A"
            else:
                buyer = meta.get("buyer_details", {})
                customer_name = buyer.get("name", "Walk-in Customer")
                customer_gstin = buyer.get("gstin", "N/A")
                
            if taxable_value is None:
                taxable_value = round((inv.total_amount or 0.0) / 1.18, 2)
                gst_amount = round((inv.total_amount or 0.0) - taxable_value, 2)
            elif gst_amount is None:
                gst_amount = round((inv.total_amount or 0.0) - taxable_value, 2)
                
            if cgst == 0.0 and sgst == 0.0 and igst == 0.0:
                is_local = True
                if customer_gstin and customer_gstin != "N/A" and len(customer_gstin) >= 2:
                    is_local = (customer_gstin[:2] == company_state)
                if is_local:
                    cgst = round((gst_amount or 0.0) / 2, 2)
                    sgst = round((gst_amount or 0.0) / 2, 2)
                    igst = 0.0
                else:
                    igst = gst_amount or 0.0
                    cgst = 0.0
                    sgst = 0.0
                    
            gstr1.append({
                "invoice_number": inv.invoice_number,
                "date": inv.date.strftime("%Y-%m-%d") if inv.date else "",
                "customer_name": customer_name,
                "customer_gstin": customer_gstin,
                "taxable_value": taxable_value,
                "cgst": cgst,
                "sgst": sgst,
                "igst": igst,
                "gst_amount": gst_amount,
                "total_amount": inv.total_amount or 0.0
            })
            
            out_taxable += taxable_value
            out_cgst += cgst
            out_sgst += sgst
            out_igst += igst
            out_tax += gst_amount
            
        elif inv.type == "purchase":
            supplier_name = "General Supplier"
            supplier_gstin = "N/A"
            
            if inv.reference_id > 0 and (taxable_value is None or gst_amount is None):
                purchase = db.query(models.Purchase).filter_by(id=inv.reference_id).first()
                if purchase:
                    taxable_value = purchase.gross_amount
                    gst_amount = purchase.tax_amount
                    supplier = db.query(models.Supplier).filter_by(id=purchase.supplier_id).first()
                    if supplier:
                        supplier_name = supplier.name
                        supplier_gstin = supplier.gstin or "N/A"
            else:
                seller = meta.get("seller_details", {})
                supplier_name = seller.get("name", "General Supplier")
                supplier_gstin = seller.get("gstin", "N/A")
                
            if taxable_value is None:
                taxable_value = round((inv.total_amount or 0.0) / 1.18, 2)
                gst_amount = round((inv.total_amount or 0.0) - taxable_value, 2)
            elif gst_amount is None:
                gst_amount = round((inv.total_amount or 0.0) - taxable_value, 2)
                
            if cgst == 0.0 and sgst == 0.0 and igst == 0.0:
                is_local = True
                if supplier_gstin and supplier_gstin != "N/A" and len(supplier_gstin) >= 2:
                    is_local = (supplier_gstin[:2] == company_state)
                if is_local:
                    cgst = round((gst_amount or 0.0) / 2, 2)
                    sgst = round((gst_amount or 0.0) / 2, 2)
                    igst = 0.0
                else:
                    igst = gst_amount or 0.0
                    cgst = 0.0
                    sgst = 0.0
                    
            gstr2.append({
                "invoice_number": inv.invoice_number,
                "date": inv.date.strftime("%Y-%m-%d") if inv.date else "",
                "supplier_name": supplier_name,
                "supplier_gstin": supplier_gstin,
                "taxable_value": taxable_value,
                "cgst": cgst,
                "sgst": sgst,
                "igst": igst,
                "gst_amount": gst_amount,
                "total_amount": inv.total_amount or 0.0
            })
            
            in_taxable += taxable_value
            in_cgst += cgst
            in_sgst += sgst
            in_igst += igst
            in_tax += gst_amount
            
    gstr3b = {
        "outward_supplies": {
            "taxable_value": round(out_taxable, 2),
            "cgst": round(out_cgst, 2),
            "sgst": round(out_sgst, 2),
            "igst": round(out_igst, 2),
            "total_tax": round(out_tax, 2)
        },
        "inward_supplies": {
            "taxable_value": round(in_taxable, 2),
            "cgst": round(in_cgst, 2),
            "sgst": round(in_sgst, 2),
            "igst": round(in_igst, 2),
            "total_tax": round(in_tax, 2)
        },
        "net_payable": {
            "cgst": round(out_cgst - in_cgst, 2),
            "sgst": round(out_sgst - in_sgst, 2),
            "igst": round(out_igst - in_igst, 2),
            "total_tax": round(out_tax - in_tax, 2)
        }
    }
    
    return {
        "company_name": company.name,
        "company_gst": company.gst,
        "gstr1": gstr1,
        "gstr2": gstr2,
        "gstr3b": gstr3b
    }

@app.post("/api/invoices/{invoice_id}/email")
def email_invoice(invoice_id: int, data: Dict[str, Any], db: Session = Depends(get_db)):
    inv = db.query(models.Invoice).get(invoice_id)
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    email = data.get("email")
    if not email:
        raise HTTPException(status_code=400, detail="Email is required")
        
    # Mock emailing the invoice
    print(f"Mocking email invoice {inv.invoice_number} to {email}")
    return {"status": "Success", "message": f"Invoice '{inv.invoice_number}' has been emailed to '{email}' successfully."}


