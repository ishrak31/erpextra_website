# Copyright (c) 2026, Akash and Contributors
# Integration tests for ERPExtra Admin Panel RBAC, concurrency, routing, uploads, and restore.

import frappe
from frappe.tests import IntegrationTestCase

from erpextra_website.erpextra_website import admin_api
from erpextra_website.erpextra_website.admin import media as admin_media
from erpextra_website.erpextra_website.website_api import get_web_page
from erpextra_website.utils.spa_resolver import clear_spa_routes_cache, resolve_path


def _ensure_test_user(email: str, roles: list[str]):
	if frappe.db.exists("User", email):
		doc = frappe.get_doc("User", email)
		doc.enabled = 1
		doc.set("roles", [{"role": r} for r in roles])
		doc.save(ignore_permissions=True)
		return doc

	doc = frappe.get_doc(
		{
			"doctype": "User",
			"email": email,
			"first_name": email.split("@")[0].title(),
			"enabled": 1,
			"user_type": "System User",
			"send_welcome_email": 0,
			"roles": [{"role": r} for r in roles],
		}
	)
	doc.insert(ignore_permissions=True)
	return doc


class TestAdminPanelAPI(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		frappe.set_user("Administrator")
		cls.sales_user = _ensure_test_user("test_sales_rep@erpextra.local", ["Sales Rep"]).name
		cls.editor_user = _ensure_test_user("test_web_editor@erpextra.local", ["Website Editor"]).name
		cls.manager_user = _ensure_test_user("test_web_manager@erpextra.local", ["Website Manager"]).name
		frappe.db.commit()

	def tearDown(self):
		frappe.set_user("Administrator")

	def test_guest_rejected_on_all_admin_endpoints(self):
		frappe.set_user("Guest")
		sess = admin_api.get_admin_session()
		self.assertTrue(sess["ok"])
		self.assertFalse(sess["data"]["authenticated"])

		for res in (
			admin_api.get_dashboard(),
			admin_api.list_leads(),
			admin_api.list_pages(),
			admin_api.list_industries(),
			admin_api.get_navigation(),
			admin_api.list_media(),
			admin_api.get_seo_overview(),
			admin_api.get_settings(),
			admin_api.list_users(),
			admin_api.list_versions(),
		):
			self.assertFalse(res["ok"])
			self.assertEqual(res["error"]["code"], "unauthenticated")

	def test_sales_rep_scoped_to_leads_only_and_cannot_delete(self):
		frappe.set_user(self.sales_user)
		self.assertTrue(admin_api.get_dashboard()["ok"])
		self.assertTrue(admin_api.list_leads()["ok"])

		# Denied on content, settings, users, audit
		for res in (
			admin_api.list_pages(),
			admin_api.list_industries(),
			admin_api.get_navigation(),
			admin_api.list_media(),
			admin_api.get_seo_overview(),
			admin_api.get_settings(),
			admin_api.list_users(),
			admin_api.list_versions(),
		):
			self.assertFalse(res["ok"])
			self.assertEqual(res["error"]["code"], "permission")

		# Denied on lead deletion
		del_res = admin_api.delete_lead("contact", "non-existent")
		self.assertFalse(del_res["ok"])
		self.assertEqual(del_res["error"]["code"], "permission")

	def test_website_editor_can_edit_content_but_cannot_delete_or_manage_leads_or_settings(self):
		frappe.set_user(self.editor_user)
		self.assertTrue(admin_api.get_dashboard()["ok"])
		self.assertTrue(admin_api.list_pages()["ok"])
		self.assertTrue(admin_api.list_industries()["ok"])
		self.assertTrue(admin_api.list_media()["ok"])

		for res in (
			admin_api.list_leads(),
			admin_api.get_navigation(),
			admin_api.get_seo_overview(),
			admin_api.get_settings(),
			admin_api.list_users(),
			admin_api.list_versions(),
			admin_api.delete_page("platform"),
			admin_api.delete_industry("rmg-apparel"),
		):
			self.assertFalse(res["ok"])
			self.assertEqual(res["error"]["code"], "permission")

	def test_website_manager_denied_on_users_only(self):
		frappe.set_user(self.manager_user)
		self.assertTrue(admin_api.list_leads()["ok"])
		self.assertTrue(admin_api.list_pages()["ok"])
		self.assertTrue(admin_api.get_navigation()["ok"])
		self.assertTrue(admin_api.get_seo_overview()["ok"])
		self.assertTrue(admin_api.get_settings()["ok"])
		self.assertTrue(admin_api.list_versions()["ok"])

		users_res = admin_api.list_users()
		self.assertFalse(users_res["ok"])
		self.assertEqual(users_res["error"]["code"], "permission")

	def test_page_crud_reserved_routes_dynamic_spa_resolver_preview_and_concurrency(self):
		frappe.set_user("Administrator")

		# Reserved route rejected
		for bad_route in ("admin", "api/test", "login", "files/x", "BAD ROUTE!!"):
			res = admin_api.create_page({"title": "Bad", "route": bad_route})
			self.assertFalse(res["ok"], f"Expected failure for {bad_route}")
			self.assertEqual(res["error"]["code"], "validation")

		# Create unpublished draft page
		created = admin_api.create_page(
			{
				"title": "Admin Test Draft",
				"route": "admin-test-dynamic-page",
				"published": False,
				"blocks": [{"web_template": "Stats", "values": {"clients": "50+"}}],
			}
		)
		self.assertTrue(created["ok"], created)
		page_name = created["data"]["name"]
		orig_modified = created["data"]["modified"]

		try:
			# Unpublished page is hidden from public get_web_page
			with self.assertRaises(frappe.DoesNotExistError):
				get_web_page("admin-test-dynamic-page")

			# Signed preview token unlocks unpublished page; tampered token fails
			tok_res = admin_api.create_preview_token(page_name)
			self.assertTrue(tok_res["ok"])
			token = tok_res["data"]["token"]
			preview = get_web_page("admin-test-dynamic-page", preview_token=token)
			self.assertTrue(preview["is_preview"])
			self.assertEqual(preview["title"], "Admin Test Draft")

			with self.assertRaises(frappe.DoesNotExistError):
				get_web_page("admin-test-dynamic-page", preview_token=f"{token}tampered")

			# Publish -> dynamic spa_resolver immediately routes it to 'spa'
			saved = admin_api.save_page(
				page_name,
				{"title": "Admin Test Published", "published": True},
				modified=orig_modified,
			)
			self.assertTrue(saved["ok"], saved)
			self.assertEqual(resolve_path("admin-test-dynamic-page"), "spa")
			self.assertEqual(resolve_path("admin"), "spa")
			self.assertEqual(resolve_path("admin/pages/test"), "spa")

			# Stale modified timestamp triggers 409 conflict
			stale = admin_api.save_page(
				page_name,
				{"title": "Stale Overwrite"},
				modified=orig_modified,
			)
			self.assertFalse(stale["ok"])
			self.assertEqual(stale["error"]["code"], "conflict")

			# Version restore reverts title back to "Admin Test Draft"
			versions = admin_api.list_versions(doctype="Web Page", docname=page_name)
			self.assertTrue(versions["ok"])
			self.assertGreaterEqual(len(versions["data"]["rows"]), 1)
			latest_ver = versions["data"]["rows"][0]["name"]
			restored = admin_api.restore_version(latest_ver)
			self.assertTrue(restored["ok"], restored)
			reloaded = admin_api.get_page(page_name)
			self.assertEqual(reloaded["data"]["title"], "Admin Test Draft")
		finally:
			if frappe.db.exists("Web Page", page_name):
				admin_api.delete_page(page_name)
			clear_spa_routes_cache()

	def test_media_magic_bytes_and_delete_protection(self):
		frappe.set_user("Administrator")

		# Reject spoofed PNG (wrong magic bytes)
		with self.assertRaises(admin_media.AdminAPIError) as ctx:
			admin_media.upload_media(filename="fake.png", content_bytes=b"not a png at all")
		self.assertEqual(ctx.exception.code, "validation")

		# Reject unsafe SVG with <script>
		with self.assertRaises(admin_media.AdminAPIError) as ctx2:
			admin_media.upload_media(
				filename="evil.svg",
				content_bytes=b"<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>",
			)
		self.assertEqual(ctx2.exception.code, "validation")

		# Upload valid minimal PNG
		valid_png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\x00IEND\xaeB`\x82"
		up = admin_media.upload_media(filename="test-admin-pixel.png", content_bytes=valid_png)
		self.assertTrue(up["ok"])
		file_name = up["data"]["name"]
		file_url = up["data"]["file_url"]
		page_name = None

		try:
			# Reference file in a Web Page -> delete must be blocked with conflict
			pg = admin_api.create_page(
				{"title": "Media Ref Page", "route": "admin-test-media-ref", "meta_image": file_url}
			)
			page_name = pg["data"]["name"]

			blocked = admin_api.delete_media(file_name)
			self.assertFalse(blocked["ok"])
			self.assertEqual(blocked["error"]["code"], "conflict")

			# Unlink image from the page -> delete now succeeds
			unlinked = admin_api.save_page(page_name, {"meta_image": ""})
			self.assertTrue(unlinked["ok"], unlinked)
			frappe.db.set_value("File", file_name, {"attached_to_doctype": None, "attached_to_name": None})

			deleted = admin_api.delete_media(file_name)
			self.assertTrue(deleted["ok"], deleted)
		finally:
			if page_name and frappe.db.exists("Web Page", page_name):
				admin_api.delete_page(page_name)
			if frappe.db.exists("File", file_name):
				frappe.delete_doc("File", file_name, ignore_permissions=True)
				frappe.db.commit()

	def test_leads_workflow_and_csv_formula_neutralization(self):
		frappe.set_user("Administrator")
		lead = frappe.get_doc(
			{
				"doctype": "Contact Us",
				"first_name": "Dana",
				"last_name": "Smith",
				"work_email": "dana@example.com",
				"company": "=HYPERLINK(\"http://evil.test\")",
				"subject": "Pricing question",
				"message": "Need quote",
				"status": "New",
			}
		).insert(ignore_permissions=True)
		frappe.db.commit()

		try:
			frappe.set_user(self.sales_user)
			upd = admin_api.update_lead(
				"contact",
				lead.name,
				{"status": "Qualified", "internal_notes": "<p>Called prospect</p><script>alert(1)</script>"},
				modified=str(lead.modified),
			)
			self.assertTrue(upd["ok"], upd)
			self.assertEqual(upd["data"]["status"], "Qualified")
			self.assertNotIn("<script>", upd["data"]["internal_notes"])

			csv_res = admin_api.export_leads_csv({"lead_type": "contact"}, "dana@example.com")
			self.assertTrue(csv_res["ok"])
			# Formula neutralized with leading single quote
			self.assertIn("'=HYPERLINK", csv_res["data"]["content"])
		finally:
			frappe.set_user("Administrator")
			if frappe.db.exists("Contact Us", lead.name):
				frappe.delete_doc("Contact Us", lead.name, ignore_permissions=True)
				frappe.db.commit()
