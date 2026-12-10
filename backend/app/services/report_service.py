"""Owner: Marko. Admin PDF report (reportlab).

To do (spec): build the PDF report with platform statistics (users by role, trails, most visited
mountain range, ...). Generation runs in a separate process (workers/report_worker.py); status in
Redis `report:<id>:status` (pending/done/failed, TTL 1 h).
"""
