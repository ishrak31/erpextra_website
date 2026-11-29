"""SEO audit/lint, Website Route Redirects, robots.txt, and sitemap summary."""

import frappe
from frappe import _

from .common import (
	AdminAPIError,
	check_optimistic_concurrency,
	parse_json_arg,
	require_admin_access,
	require_doc_permission,
	validate_safe_url,
)

VALID_REDIRECT_STATUSES = ("301", "302", "307", "308")


def get_seo_overview():
	require_admin_access("seo", "read")
	ws = frappe.get_doc("Website Settings")
	require_doc_permission(ws, "read")

	pages = frappe.get_all(
		"Web Page",
		fields=["name", "title", "route", "published", "meta_title", "meta_description", "meta_image"],
		order_by="route asc",
		limit_page_length=500,
	)

	industries = frappe.get_all(
		"ERPEXTRA Industry",
		filters={"published": 1},
		fields=["name", "title", "slug", "coverage", "meta_title", "meta_description", "tagline"],
		order_by="title asc",
		limit_page_length=500,
	)

	issues = []
	seen_titles: dict[str, list[str]] = {}
	seen_descs: dict[str, list[str]] = {}

	page_rows = []
	for p in pages:
		eff_title = (p.meta_title or p.title or "").strip()
		eff_desc = (p.meta_description or "").strip()
		row_issues = []

		if not p.meta_title:
			row_issues.append({"severity": "warning", "message": "Missing dedicated meta title (falling back to page title)"})
		elif len(eff_title) > 60:
			row_issues.append({"severity": "warning", "message": f"Meta title is {len(eff_title)} chars (recommended ≤ 60)"})

		if not eff_desc:
			row_issues.append({"severity": "error", "message": "Missing meta description"})
		elif len(eff_desc) > 160:
			row_issues.append({"severity": "warning", "message": f"Meta description is {len(eff_desc)} chars (recommended ≤ 160)"})

		if p.published and eff_title:
			seen_titles.setdefault(eff_title.lower(), []).append(f"/{p.route or ''}")
		if p.published and eff_desc:
			seen_descs.setdefault(eff_desc.lower(), []).append(f"/{p.route or ''}")

		page_rows.append(
			{
				"doctype": "Web Page",
				"name": p.name,
				"title": p.title or p.name,
				"route": f"/{p.route or ''}",
				"published": bool(p.published),
				"meta_title": p.meta_title or "",
				"meta_description": p.meta_description or "",
				"meta_image": p.meta_image or "",
				"issues": row_issues,
				"to": f"/admin/pages/{p.name}",
			}
		)

		for iss in row_issues:
			if p.published:
				issues.append(
					{
						"doctype": "Web Page",
						"name": p.name,
						"route": f"/{p.route or ''}",
						"to": f"/admin/pages/{p.name}",
						**iss,
					}
				)

	for ind in industries:
		eff_title = (ind.meta_title or f"{ind.title} ERP | ERPExtra").strip()
		eff_desc = (ind.meta_description or ind.tagline or "").strip()
		if len(eff_title) > 65:
			issues.append(
				{
					"doctype": "ERPEXTRA Industry",
					"name": ind.name,
					"route": f"/industries/{ind.slug}",
					"to": f"/admin/catalog/industries/{ind.name}",
					"severity": "warning",
					"message": f"Industry meta title is {len(eff_title)} chars",
				}
			)
		if not eff_desc:
			issues.append(
				{
					"doctype": "ERPEXTRA Industry",
					"name": ind.name,
					"route": f"/industries/{ind.slug}",
					"to": f"/admin/catalog/industries/{ind.name}",
					"severity": "error",
					"message": "Industry missing meta description and tagline",
				}
			)

	for title_key, routes in seen_titles.items():
		if len(routes) > 1:
			issues.append(
				{
					"doctype": "Web Page",
					"name": routes[0],
					"route": ", ".join(routes),
					"to": "/admin/pages",
					"severity": "error",
					"message": f"Duplicate meta title shared across {len(routes)} published pages",
				}
			)

	for desc_key, routes in seen_descs.items():
		if len(routes) > 1:
			issues.append(
				{
					"doctype": "Web Page",
					"name": routes[0],
					"route": ", ".join(routes),
					"to": "/admin/pages",
					"severity": "warning",
					"message": f"Duplicate meta description shared across {len(routes)} published pages",
				}
			)

	redirects = [
		{
			"source": r.source or "",
			"target": r.target or "",
			"redirect_http_status": str(r.redirect_http_status or "301"),
			"forward_query_parameters": bool(getattr(r, "forward_query_parameters", 0)),
		}
		for r in getattr(ws, "route_redirects", None) or []
	]

	return {
		"ok": True,
		"data": {
			"pages": page_rows,
			"issues": issues,
			"redirects": redirects,
			"robots_txt": ws.robots_txt or "",
			"sitemap_url": "/sitemap.xml",
			"published_pages_count": sum(1 for p in pages if p.published),
			"published_industries_count": len(industries),
			"modified": str(ws.modified),
		},
	}


def save_redirects(redirects=None, modified: str | None = None):
	require_admin_access("seo", "write")
	parsed = parse_json_arg(redirects, [])
	if not isinstance(parsed, list):
		raise AdminAPIError("validation", _("Redirects must be a list."), status_code=422)

	ws = frappe.get_doc("Website Settings")
	require_doc_permission(ws, "write")
	check_optimistic_concurrency(ws, modified)

	ws.set("route_redirects", [])
	seen_sources = set()
	for idx, row in enumerate(parsed, start=1):
		source = str(row.get("source") or "").strip()
		target = validate_safe_url(row.get("target") or "", field=f"redirects[{idx}].target", allow_empty=False)
		status = str(row.get("redirect_http_status") or "301").strip()
		if not source:
			raise AdminAPIError("validation", _("Redirect #{0} requires a source path.").format(idx), status_code=422)
		if source == target:
			raise AdminAPIError("validation", _("Redirect #{0} points to itself.").format(idx), status_code=422)
		if source in seen_sources:
			raise AdminAPIError("validation", _("Duplicate redirect source: '{0}'.").format(source), status_code=422)
		if status not in VALID_REDIRECT_STATUSES:
			status = "301"
		seen_sources.add(source)
		ws.append(
			"route_redirects",
			{
				"source": source,
				"target": target,
				"redirect_http_status": status,
				"forward_query_parameters": int(bool(row.get("forward_query_parameters", False))),
			},
		)

	ws.save()
	frappe.clear_document_cache("Website Settings", "Website Settings")
	frappe.db.commit()
	return get_seo_overview()


def save_robots_txt(robots_txt: str = "", modified: str | None = None):
	require_admin_access("seo", "write")
	ws = frappe.get_doc("Website Settings")
	require_doc_permission(ws, "write")
	check_optimistic_concurrency(ws, modified)
	ws.robots_txt = str(robots_txt or "")
	ws.save()
	frappe.clear_document_cache("Website Settings", "Website Settings")
	frappe.db.commit()
	return {"ok": True, "data": {"robots_txt": ws.robots_txt, "modified": str(ws.modified)}}
