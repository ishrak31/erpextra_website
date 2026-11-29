# Copyright (c) 2026, Akash and contributors
# For license information, please see license.txt

import frappe
from frappe import _
from frappe.model.document import Document

from erpextra_website.erpextra_website.industry_api import (
	clear_industry_cache,
	normalize_slug,
	normalize_synonyms,
)

# Minimum content a page needs before it may be published at a given coverage level,
# so the website never renders a thin "Flagship" page.
COVERAGE_REQUIREMENTS = {
	"Flagship": ("tagline", "summary", "modules", "flow_steps", "challenges"),
	"Configured": ("tagline", "summary", "modules"),
	"Directory": (),
}


class ERPEXTRAIndustry(Document):
	def validate(self):
		self.slug = normalize_slug(self.slug, label=_("Industry slug"))
		self.synonyms = normalize_synonyms(self.synonyms)
		self._validate_unique_modules()
		self._validate_coverage_content()

	def _validate_unique_modules(self):
		seen = set()
		for row in self.modules or []:
			if row.module in seen:
				frappe.throw(
					_("Row {0}: module {1} is listed more than once.").format(row.idx, frappe.bold(row.module))
				)
			seen.add(row.module)

	def _validate_coverage_content(self):
		if not self.published:
			return
		missing = [
			self.meta.get_label(fieldname)
			for fieldname in COVERAGE_REQUIREMENTS.get(self.coverage, ())
			if not self.get(fieldname)
		]
		if missing:
			frappe.throw(
				_("A published {0} industry needs: {1}. Add the content or lower the coverage level.").format(
					frappe.bold(self.coverage), ", ".join(missing)
				)
			)

	def on_update(self):
		clear_industry_cache()

	def on_trash(self):
		clear_industry_cache()
