# OpenFlower licensing guide

[简体中文](licensing.md) | **English**

OpenFlower material that its rightsholders are authorized to license uses the **OpenFlower Non-Commercial Share-Alike License 1.0 (OF-NC-SA-1.0)**. This is a short name for a custom license, not a registered SPDX license identifier. The root [LICENSE](../LICENSE) contains the binding Chinese text; [LICENSE.en](../LICENSE.en) is an English translation for reference. The Chinese text prevails if they differ. This guide is explanatory only.

## Rules

1. **Internal changes may remain private.** Individuals and organizations, including for-profit organizations, may use and modify the Software internally without publishing internal changes. Contractors working solely on an organization's internal development or operations are subject to the Internal Use boundaries in the license.
2. **External use requires public Corresponding Source.** Free distribution of modified versions, packages, or images, and websites, APIs, or hosted services for external users, require publication of complete source for the actual version, including changes and the files needed to build and run it, under the same license. Login restrictions or access limited to selected customers do not turn an external service into Internal Use.
3. **Commercialization is prohibited.** The license does not authorize software sales, paid SaaS / APIs, membership or usage fees, white-label services, resale, paid bundles, or advertising monetization. Cost recovery alone or publishing source does not automatically grant commercial rights. Uses beyond the license require separate written permission from authorized rightsholders.
4. **Secrets and business data need not be published.** Public source should include necessary configuration templates and operating instructions, not passwords, user information, business databases, or provider keys. Independent third-party services and independent programs communicating only through general-purpose protocols are not thereby required to adopt this license.

Ordinary generated output does not become subject to the Software's source license merely because the Software generated it. Rights in the content, models, and assets must be assessed separately. This does not allow paid generation platforms or other commercial services to operate on the premise that output is unrestricted.

## Why this is not AGPL or a standard non-commercial license

The OSI Open Source Definition does not allow restrictions based on commercial use. The project is therefore described as **source-available** and does not claim the commercial freedoms of a standard open-source license. [OSI Definition, section 6](https://opensource.org/osd)

AGPL/GPL allow commercial use. Adding a blanket prohibition on commercialization would no longer be the unmodified AGPL/GPL. [GNU FAQ](https://www.gnu.org/licenses/gpl-faq.html.en#NoMilitary)

PolyForm Noncommercial and Internal Use address non-commercial and internal use respectively. Neither directly expresses this project's combination of an Internal Use exception, a source disclosure requirement for external network services, and a requirement to retain the same license. This project uses a separately named custom text rather than modifying those standard licenses under their existing names. [PolyForm license comparison](https://polyformproject.org/licenses)

## Earlier versions, upstream material, and contributions

The new license does not revoke rights lawfully granted previously under MIT or other licenses. People who obtained earlier licenses may continue to use the corresponding material within those terms. Nor does the new license automatically give OpenFlower copyright ownership of historical contributions or third-party material; it cannot be used to restrict independent use of third-party code.

- Previous root MIT text: [historical archive](../licenses/legacy/OpenFlower-MIT.txt). It does not add an MIT grant for new changes.
- Original fantastic-template MIT notice for Admin: [THIRD-PARTY-LICENSE](../apps/admin/THIRD-PARTY-LICENSE).
- Original Snine MIT notice for Web: [THIRD-PARTY-LICENSE](../apps/web/THIRD-PARTY-LICENSE).
- Both third-party notices are also preserved in full in [NOTICE](../NOTICE) and retained in distributions.

Dependencies and assets remain under their own licenses. Verify authorization for material with relicensing restrictions or unclear contributor permissions; changing these files is not a repository-wide ownership audit. Legal review is recommended before formally publishing the custom license.

## Maintenance and distribution

Root `LICENSE`, `LICENSE.en`, and `NOTICE` are the maintained originals. Keep the English translation aligned with the Chinese text. `pnpm license:sync` synchronizes package copies, and `pnpm license:check` checks consistency. Packages use npm's `SEE LICENSE IN <filename>` metadata and include the referenced file. [npm package configuration](https://docs.npmjs.com/cli/v11/configuring-npm/package-json#license)

Web / Admin build output and the Landing static directory include Chinese `LICENSE.txt`, English `LICENSE.en.txt`, and `NOTICE.txt`. The API package includes `OpenFlower-LICENSE.txt`, `OpenFlower-LICENSE.en.txt`, and `NOTICE`. The combined deployment package also retains the root license in both languages, notices, and the historical MIT archive. Including license text does not replace the requirement to publish actual Corresponding Source: external deployments must still provide the public source address for the corresponding version in their interface or service documentation.
