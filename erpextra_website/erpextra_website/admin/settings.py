"""Site Settings API combining Website Settings, ERPEXTRA Site Setting, Currencies, and Cache control."""

import frappe
from frappe import _

from erpextra_website.erpextra_website.industry_api import clear_industry_cache
from erpextra_website.erpextra_website.website_api import clear_website_shell_cache
from erpextra_website.utils.spa_resolver import clear_spa_routes_cache

from .common import (
	check_optimistic_concurrency,
	compute_permissions,
	parse_json_arg,
	require_admin_access,
	require_doc_permission,
	validate_safe_url,
)


def _get_site_setting_doc():
	return frappe.get_doc("ERPEXTRA Site Setting")


def get_settings():
	require_admin_access("settings", "read")
	ws = frappe.get_doc("Website Settings")
	require_doc_permission(ws, "read")

	ss = _get_site_setting_doc()
	require_doc_permission(ss, "read")

	currencies = frappe.get_all(
		"Currency",
		fields=["name", "symbol", "enabled"],
		order_by="enabled desc, name asc",
		limit_page_length=200,
	)

	youtube_configured = bool(
		getattr(frappe.conf, "youtube_data_api_key", None)
		or getattr(frappe.conf, "youtube_api_key", None)
	)

	return {
		"ok": True,
		"data": {
			"website": {
				"title_prefix": ws.title_prefix or "",
				"favicon": ws.favicon or "",
				"disable_signup": bool(ws.disable_signup),
				"home_page": ws.home_page or "spa",
				"modified": str(ws.modified),
			},
			"site": {
				"enable_chatbot": bool(ss.enable_chatbot if ss.enable_chatbot is not None else 1),
				"default_meta_image": ss.default_meta_image or "",
				"social_linkedin": ss.social_linkedin or "",
				"social_twitter": ss.social_twitter or "",
				"social_youtube": ss.social_youtube or "",
				"social_facebook": ss.social_facebook or "",
				"social_github": ss.social_github or "",
				"modified": str(ss.modified),
			},
			"integrations": {
				"youtube_api_configured": youtube_configured,
			},
			"currencies": [
				{"name": c.name, "symbol": c.symbol or c.name, "enabled": bool(c.enabled)}
				for c in currencies
			],
		},
	}


def save_settings(data=None):
	require_admin_access("settings", "write")
	payload = parse_json_arg(data, {})

	ws_payload = payload.get("website") or {}
	if ws_payload:
		ws = frappe.get_doc("Website Settings")
		require_doc_permission(ws, "write")
		check_optimistic_concurrency(ws, ws_payload.get("modified"))
		if "title_prefix" in ws_payload:
			ws.title_prefix = str(ws_payload["title_prefix"] or "").strip()[:140]
		if "favicon" in ws_payload:
			ws.favicon = validate_safe_url(ws_payload["favicon"] or "", field="favicon")
		if "disable_signup" in ws_payload:
			ws.disable_signup = int(bool(ws_payload["disable_signup"]))
		ws.save()
		frappe.clear_document_cache("Website Settings", "Website Settings")

	ss_payload = payload.get("site") or {}
	if ss_payload:
		ss = _get_site_setting_doc()
		require_doc_permission(ss, "write")
		check_optimistic_concurrency(ss, ss_payload.get("modified"))
		if "enable_chatbot" in ss_payload:
			ss.enable_chatbot = int(bool(ss_payload["enable_chatbot"]))
		if "default_meta_image" in ss_payload:
			ss.default_meta_image = validate_safe_url(ss_payload["default_meta_image"] or "", field="default_meta_image")
		for social_field in ("social_linkedin", "social_twitter", "social_youtube", "social_facebook", "social_github"):
			if social_field in ss_payload:
				ss.set(social_field, validate_safe_url(ss_payload[social_field] or "", field=social_field))
		ss.save()

	# Optional currency toggling (System Manager only)
	currency_updates = payload.get("currency_updates")
	if isinstance(currency_updates, list) and currency_updates:
		perms = compute_permissions()
		if not perms["settings"]["manage_currencies"]:
			require_admin_access("settings", "manage_currencies")
		for item in currency_updates:
			cur_name = str(item.get("name") or "").strip().upper()
			if not cur_name or not frappe.db.exists("Currency", cur_name):
				continue
			cur_doc = frappe.get_doc("Currency", cur_name)
			require_doc_permission(cur_doc, "write")
			cur_doc.enabled = int(bool(item.get("enabled")))
			cur_doc.save()

	clear_website_shell_cache()
	frappe.db.commit()
	return get_settings()


def clear_site_cache():
	require_admin_access("settings", "write")
	clear_industry_cache()
	clear_spa_routes_cache()
	clear_website_shell_cache()
	frappe.clear_cache()
	return {"ok": True, "data": {"cleared": True, "message": _("Site caches cleared successfully.")}}
