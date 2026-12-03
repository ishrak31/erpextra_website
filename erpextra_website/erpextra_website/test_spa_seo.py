# Copyright (c) 2026, Akash and Contributors
# Tests for SPA SSR SEO metadata, boot hydration, cache invalidation, and dynamic sitemap.

import json
from types import SimpleNamespace

import frappe
from frappe.tests import IntegrationTestCase

from erpextra_website.erpextra_website import website_api
from erpextra_website.www import sitemap as spa_sitemap
from erpextra_website.www import spa as spa_www


class TestSpaSeoAndBoot(IntegrationTestCase):
	def test_spa_context_hydrates_home_route_and_seo(self):
		original_request = getattr(frappe.local, "request", None)
		original_headers = getattr(frappe.local, "response_headers", None)
		try:
			frappe.local.request = SimpleNamespace(
				path="/", host="erpextra_website.local", scheme="http", headers={}
			)
			frappe.local.response_headers = {}
			ctx = frappe._dict()
			spa_www.get_context(ctx)

			self.assertFalse(ctx.is_admin_route)
			self.assertTrue(ctx.asset_version)
			self.assertIn("ERPExtra", ctx.seo["title"])
			self.assertTrue(ctx.seo["canonical_url"].endswith("/"))

			boot = json.loads(ctx.boot_json)
			self.assertIn("website_shell", boot)
			self.assertIn("erpextra", boot.get("web_page", {}))

			ld = json.loads(ctx.json_ld)
			self.assertEqual(ld["@context"], "https://schema.org")
			self.assertGreaterEqual(len(ld["@graph"]), 2)
		finally:
			frappe.local.request = original_request
			frappe.local.response_headers = original_headers

	def test_spa_context_hydrates_industry_route_and_noindex_on_admin(self):
		original_request = getattr(frappe.local, "request", None)
		original_headers = getattr(frappe.local, "response_headers", None)
		try:
			slug = frappe.db.get_value(
				"ERPEXTRA Industry",
				{"published": 1, "coverage": ["in", ["Flagship", "Configured"]]},
				"slug",
			)
			if slug:
				frappe.local.request = SimpleNamespace(
					path=f"/industries/{slug}", host="erpextra_website.local", scheme="http", headers={}
				)
				frappe.local.response_headers = {}
				ctx = frappe._dict()
				spa_www.get_context(ctx)
				self.assertEqual(ctx.seo["og_type"], "article")
				boot = json.loads(ctx.boot_json)
				self.assertIn(slug, boot.get("industry", {}))

			frappe.local.request = SimpleNamespace(
				path="/admin/leads", host="erpextra_website.local", scheme="http", headers={}
			)
			frappe.local.response_headers = {}
			admin_ctx = frappe._dict()
			spa_www.get_context(admin_ctx)
			self.assertTrue(admin_ctx.is_admin_route)
			self.assertEqual(admin_ctx.boot_json, "{}")
			self.assertEqual(frappe.local.response_headers.get("X-Robots-Tag"), "noindex, nofollow")
		finally:
			frappe.local.request = original_request
			frappe.local.response_headers = original_headers

	def test_sitemap_includes_root_and_published_industries(self):
		ctx = spa_sitemap.get_context(frappe._dict())
		locs = [item.get("loc", "") for item in ctx.get("links") or []]
		self.assertTrue(any(loc.endswith("/") for loc in locs))

		slug = frappe.db.get_value(
			"ERPEXTRA Industry",
			{"published": 1, "coverage": ["in", ["Flagship", "Configured"]]},
			"slug",
		)
		if slug:
			self.assertTrue(any(loc.endswith(f"/industries/{slug}") for loc in locs))

	def test_website_shell_cache_returns_consistent_payload(self):
		website_api.clear_website_shell_cache()
		first = website_api.get_website_shell()
		second = website_api.get_website_shell()
		self.assertEqual(first.get("site_settings"), second.get("site_settings"))
		self.assertEqual(len(first.get("navbar_menus") or []), len(second.get("navbar_menus") or []))
