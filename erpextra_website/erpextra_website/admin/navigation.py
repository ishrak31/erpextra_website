"""Navigation & Footer editor backed by Website Settings."""

import json

import frappe
from frappe import _

from erpextra_website.erpextra_website.website_api import (
	DEFAULT_FOOTER,
	DEFAULT_NAVBAR,
	clear_website_shell_cache,
)

from .common import (
	AdminAPIError,
	check_optimistic_concurrency,
	parse_json_arg,
	require_admin_access,
	require_doc_permission,
	sanitize_rich_text,
	validate_safe_url,
)


def _parse_dict(raw) -> dict:
	if not raw:
		return {}
	if isinstance(raw, dict):
		return raw
	try:
		val = frappe.parse_json(raw)
		return val if isinstance(val, dict) else {}
	except Exception:
		return {}


def get_navigation():
	require_admin_access("navigation", "read")
	doc = frappe.get_doc("Website Settings")
	require_doc_permission(doc, "read")

	navbar = {**DEFAULT_NAVBAR, **_parse_dict(doc.navbar_template_values)}
	footer = {**DEFAULT_FOOTER, **_parse_dict(doc.footer_template_values)}

	top_bar = [
		{
			"label": row.label or "",
			"url": row.url or "",
			"parent_label": row.parent_label or "",
			"open_in_new_tab": bool(getattr(row, "open_in_new_tab", 0)),
			"right": bool(getattr(row, "right", 0)),
		}
		for row in doc.top_bar_items or []
	]

	footer_items = [
		{
			"label": row.label or "",
			"url": row.url or "",
			"parent_label": row.parent_label or "",
			"open_in_new_tab": bool(getattr(row, "open_in_new_tab", 0)),
		}
		for row in doc.footer_items or []
	]

	return {
		"ok": True,
		"data": {
			"top_bar_items": top_bar,
			"footer_items": footer_items,
			"navbar": navbar,
			"footer": footer,
			"brand_html": doc.brand_html or "",
			"copyright": doc.copyright or "",
			"modified": str(doc.modified),
			"modified_by": doc.modified_by or "",
		},
	}


def save_navigation(data=None, modified: str | None = None):
	require_admin_access("navigation", "write")
	payload = parse_json_arg(data, {})
	doc = frappe.get_doc("Website Settings")
	require_doc_permission(doc, "write")
	check_optimistic_concurrency(doc, modified)

	if isinstance(payload.get("top_bar_items"), list):
		doc.set("top_bar_items", [])
		for idx, item in enumerate(payload["top_bar_items"], start=1):
			label = str(item.get("label") or "").strip()
			url = validate_safe_url(item.get("url") or "", field=f"top_bar_items[{idx}].url", allow_empty=False)
			if not label:
				raise AdminAPIError("validation", _("Top bar item #{0} requires a label.").format(idx), status_code=422)
			doc.append(
				"top_bar_items",
				{
					"label": label[:140],
					"url": url[:240],
					"parent_label": str(item.get("parent_label") or "").strip()[:140],
					"open_in_new_tab": int(bool(item.get("open_in_new_tab", False))),
					"right": int(bool(item.get("right", False))),
				},
			)

	if isinstance(payload.get("footer_items"), list):
		doc.set("footer_items", [])
		for idx, item in enumerate(payload["footer_items"], start=1):
			label = str(item.get("label") or "").strip()
			url = validate_safe_url(item.get("url") or "", field=f"footer_items[{idx}].url", allow_empty=False)
			if not label:
				raise AdminAPIError("validation", _("Footer item #{0} requires a label.").format(idx), status_code=422)
			doc.append(
				"footer_items",
				{
					"label": label[:140],
					"url": url[:240],
					"parent_label": str(item.get("parent_label") or "").strip()[:140],
					"open_in_new_tab": int(bool(item.get("open_in_new_tab", False))),
				},
			)

	if isinstance(payload.get("navbar"), dict):
		nav = dict(payload["navbar"])
		for url_key in ("contact_url", "demo_url"):
			if url_key in nav:
				nav[url_key] = validate_safe_url(nav.get(url_key) or "", field=f"navbar.{url_key}")
		doc.navbar_template_values = json.dumps(nav, ensure_ascii=False)

	if isinstance(payload.get("footer"), dict):
		ftr = dict(payload["footer"])
		for url_key in ("privacy_policy_url", "terms_of_service_url"):
			if url_key in ftr:
				ftr[url_key] = validate_safe_url(ftr.get(url_key) or "", field=f"footer.{url_key}")
		doc.footer_template_values = json.dumps(ftr, ensure_ascii=False)

	if "brand_html" in payload:
		doc.brand_html = sanitize_rich_text(payload["brand_html"])
	if "copyright" in payload:
		doc.copyright = str(payload["copyright"] or "").strip()[:240]

	doc.save()
	frappe.clear_document_cache("Website Settings", "Website Settings")
	clear_website_shell_cache()
	frappe.db.commit()
	return get_navigation()
