"""Owner: Marko. Separate process for generating the admin PDF report.

To do: generate the PDF via services/report_service.py and update Redis `report:<id>:status`
(pending -> done/failed).
"""
