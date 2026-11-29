# Copyright (c) 2026, Akash and Contributors
# See license.txt

import frappe
from frappe.tests import IntegrationTestCase

from erpextra_website.erpextra_website.doctype.tailored_demo.tailored_demo import (
	create_tailored_demo,
	review_tailored_demo,
)
from erpextra_website.erpextra_website.industry_api import (
	clear_industry_cache,
	get_demo_modules,
	get_industry,
	get_industry_catalog,
	get_industry_matrix,
)
from erpextra_website.erpextra_website.website_api import get_industry_details

IGNORE_TEST_RECORD_DEPENDENCIES = ["EPPEXTRA Modules for Demo", "ERPEXTRA Industry Group"]

FLAGSHIP_SLUGS = (
	"rmg-apparel",
	"fmcg-distribution",
	"pharmaceuticals",
	"supermarket-grocery",
	"real-estate-developer",
	"construction-contractor",
	"hospital",
	"restaurant-chain",
)


class TestERPEXTRAIndustry(IntegrationTestCase):
	def setUp(self):
		clear_industry_cache()

	def test_catalog_contains_seeded_taxonomy(self):
		catalog = get_industry_catalog()
		self.assertEqual(len(catalog["groups"]), 8)
		self.assertEqual(catalog["total"], 48)

		flagships = [
			i["slug"]
			for g in catalog["groups"]
			for i in g["industries"]
			if i["coverage"] == "Flagship"
		]
		self.assertEqual(set(flagships), set(FLAGSHIP_SLUGS))

		rmg = next(
			i
			for g in catalog["groups"]
			for i in g["industries"]
			if i["slug"] == "rmg-apparel"
		)
		self.assertTrue(rmg["has_page"])
		self.assertIn("garments", rmg["synonyms"])

	def test_all_forty_eight_industries_have_complete_detail_pages(self):
		catalog = get_industry_catalog()
		all_items = [i for g in catalog["groups"] for i in g["industries"]]
		self.assertEqual(len(all_items), 48)

		for item in all_items:
			slug = item["slug"]
			self.assertTrue(item["has_page"], f"{slug} should have a detail page")
			data = get_industry(slug)
			self.assertEqual(data["industry"]["slug"], slug)
			self.assertTrue(data["industry"]["has_page"])
			self.assertTrue(len(data["industry"]["summary"]) > 40, f"{slug} missing summary")
			self.assertGreaterEqual(len(data["challenges"]), 3, f"{slug} missing challenges")
			self.assertGreaterEqual(len(data["flow_steps"]), 4, f"{slug} missing flow_steps")
			self.assertGreaterEqual(len(data["faqs"]), 3, f"{slug} missing faqs")
			self.assertGreater(len(data["modules"]), 0, f"{slug} missing modules")
			self.assertGreater(len(data["related"]), 0, f"{slug} missing related")

			if slug in FLAGSHIP_SLUGS:
				self.assertEqual(data["industry"]["coverage"], "Flagship")
				self.assertGreaterEqual(len(data["kpis"]), 4)
			else:
				self.assertEqual(data["industry"]["coverage"], "Configured")

			ranks = {"Core": 0, "Recommended": 1, "Optional": 2}
			observed = [ranks[m["relevance"]] for m in data["modules"]]
			self.assertEqual(observed, sorted(observed))
			self.assertTrue(all(m["module_price"] > 0 and m["why"] for m in data["modules"]))

		alias = get_industry_details("pharmacy-chain")
		self.assertEqual(alias["industry"]["slug"], "pharmacy-chain")

	def test_invalid_or_missing_slug_raises_not_found(self):
		for bad in ("", "../etc/passwd", "UPPERCASE_BAD", "non-existent-industry-xyz"):
			with self.assertRaises(frappe.DoesNotExistError):
				get_industry(bad)

	def test_validation_guards_slugs_duplicates_and_coverage(self):
		with self.assertRaises(frappe.ValidationError):
			frappe.get_doc(
				{
					"doctype": "ERPEXTRA Industry",
					"title": "Bad Slug Test",
					"slug": "bad slug!!",
					"industry_group": "manufacturing",
					"coverage": "Directory",
					"published": 0,
				}
			).insert()

		with self.assertRaises(frappe.ValidationError):
			frappe.get_doc(
				{
					"doctype": "ERPEXTRA Industry",
					"title": "Thin Flagship Test",
					"slug": "thin-flagship-test",
					"industry_group": "manufacturing",
					"coverage": "Flagship",
					"published": 1,
					"tagline": "Only tagline, missing summary/modules/flow/challenges",
				}
			).insert()

		with self.assertRaises(frappe.ValidationError):
			frappe.get_doc(
				{
					"doctype": "ERPEXTRA Industry",
					"title": "Duplicate Module Test",
					"slug": "duplicate-module-test",
					"industry_group": "manufacturing",
					"coverage": "Directory",
					"published": 0,
					"modules": [
						{"module": "Finance & Accounting", "relevance": "Core"},
						{"module": "Finance & Accounting", "relevance": "Optional"},
					],
				}
			).insert()

	def test_matrix_and_demo_modules_endpoints(self):
		matrix = get_industry_matrix()
		self.assertEqual(len(matrix["modules"]), 12)
		self.assertEqual(len(matrix["rows"]), 48)

		rmg_row = next(r for r in matrix["rows"] if r["slug"] == "rmg-apparel")
		self.assertEqual(rmg_row["cells"]["Manufacturing"], "Core")

		mods = get_demo_modules()
		self.assertEqual(len(mods), 12)
		self.assertTrue(all(m["module_price"] > 0 for m in mods))

	def test_create_tailored_demo_recomputes_totals_server_side(self):
		with self.assertRaises(frappe.ValidationError):
			create_tailored_demo(email="not-an-email", items="Finance & Accounting")

		with self.assertRaises(frappe.ValidationError):
			create_tailored_demo(email="buyer@example.com", items="NonExistent Module")

		receipt = create_tailored_demo(
			email="cfo@garments-example.com",
			items=["Finance & Accounting", "Manufacturing"],
			total="$1",
			estimated_module_price="$0",
			estimated_week="1 day",
			industry="rmg-apparel",
			company_size="101-500",
			focus_areas="Production & Margin Costing",
			full_name="Rahim Khan",
			company_name="Apex Knitwear Ltd.",
			country_code="+880",
			whatsapp_number="01712-345678",
		)
		try:
			self.assertEqual(receipt["industry"], "rmg-apparel")
			self.assertEqual(receipt["industry_label"], "RMG & Apparel")
			self.assertEqual(receipt["full_name"], "Rahim Khan")
			self.assertEqual(receipt["company_name"], "Apex Knitwear Ltd.")
			self.assertEqual(receipt["whatsapp_number"], "+880 1712345678")
			self.assertEqual(receipt["total_items"], 2)
			self.assertEqual(receipt["estimated_week"], "7 weeks")
			# Finance (4800+1600) + Manufacturing (5600+...) -> server total must NEVER be forged "$1"
			self.assertNotEqual(receipt["total"], "$1")
			self.assertIn("$", receipt["total"])
			saved = frappe.get_doc("Tailored Demo", receipt["name"])
			self.assertEqual(saved.industry, "rmg-apparel")
			self.assertEqual(saved.company_size, "101-500")
			self.assertEqual(saved.full_name, "Rahim Khan")
			self.assertEqual(saved.company_name, "Apex Knitwear Ltd.")
			self.assertEqual(saved.whatsapp_number, "+880 1712345678")
		finally:
			if receipt.get("name") and frappe.db.exists("Tailored Demo", receipt["name"]):
				frappe.db.delete("Notification Log", {"document_type": "Tailored Demo", "document_name": receipt["name"]})
				frappe.delete_doc("Tailored Demo", receipt["name"], ignore_permissions=True)
				frappe.db.commit()

	def test_admin_notification_and_accept_reject_workflow(self):
		from erpextra_website.erpextra_website.api import get_currency_rates

		fx = get_currency_rates()
		codes = [c["name"] for c in fx["currencies"]]
		self.assertIn("USD", codes)
		self.assertIn("BDT", codes)
		self.assertIn("EUR", codes)

		frappe.set_user("Guest")
		receipt = create_tailored_demo(
			email="ops@retail-example.com",
			items=["Finance & Accounting", "POS & Retail"],
			currency="BDT",
			industry="supermarket-grocery",
			company_size="26-100",
			full_name="Nadia Islam",
			company_name="FreshMart <script>alert(1)</script>",
			country_code="+880",
			whatsapp_number="01819-223344",
		)
		doc_name = receipt["name"]
		try:
			self.assertEqual(receipt["status"], "Pending Review")
			self.assertEqual(receipt["currency"], "BDT")
			self.assertIn("৳", receipt["total"])

			# Guest must NOT be allowed to accept/reject
			with self.assertRaises(frappe.PermissionError):
				review_tailored_demo(name=doc_name, decision="Accepted")

			# Admin receives a Notification Log entry with HTML-escaped content
			frappe.set_user("Administrator")
			logs = frappe.get_all(
				"Notification Log",
				filters={"document_type": "Tailored Demo", "document_name": doc_name, "for_user": "Administrator"},
				fields=["name", "subject", "description", "read"],
			)
			self.assertEqual(len(logs), 1)
			self.assertEqual(logs[0]["read"], 0)
			self.assertNotIn("<script>", logs[0]["subject"])
			self.assertNotIn("<script>", logs[0]["description"])

			# Rejecting without a reason must be refused
			with self.assertRaises(frappe.ValidationError):
				review_tailored_demo(name=doc_name, decision="Rejected", review_notes="")

			# Accepting succeeds, stamps audit metadata, and marks notification as read
			accepted = review_tailored_demo(
				name=doc_name,
				decision="Accepted",
				review_notes="Assigned to retail solution architect.",
			)
			self.assertEqual(accepted["status"], "Accepted")
			self.assertEqual(accepted["reviewed_by"], "Administrator")
			self.assertTrue(bool(accepted["reviewed_on"]))
			self.assertEqual(
				frappe.db.get_value("Notification Log", logs[0]["name"], "read"),
				1,
			)

			# Reopen and reject with reason
			reopened = review_tailored_demo(name=doc_name, decision="Pending Review")
			self.assertEqual(reopened["status"], "Pending Review")
			rejected = review_tailored_demo(
				name=doc_name,
				decision="Rejected",
				review_notes="Duplicate inquiry from same team.",
			)
			self.assertEqual(rejected["status"], "Rejected")
			self.assertEqual(rejected["review_notes"], "Duplicate inquiry from same team.")
		finally:
			frappe.set_user("Administrator")
			frappe.db.delete("Notification Log", {"document_type": "Tailored Demo", "document_name": doc_name})
			if frappe.db.exists("Tailored Demo", doc_name):
				frappe.delete_doc("Tailored Demo", doc_name, ignore_permissions=True)
			frappe.db.commit()
