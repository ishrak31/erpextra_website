# Copyright (c) 2026, Akash and contributors
# For license information, please see license.txt

from frappe import _
from frappe.model.document import Document

from erpextra_website.erpextra_website.industry_api import clear_industry_cache, normalize_slug


class ERPEXTRAIndustryGroup(Document):
	def validate(self):
		self.slug = normalize_slug(self.slug, label=_("Group slug"))

	def on_update(self):
		clear_industry_cache()

	def on_trash(self):
		clear_industry_cache()
