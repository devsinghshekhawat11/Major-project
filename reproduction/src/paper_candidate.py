"""Build the CANDIDATE final paper (paper/paper_candidate.pdf): the final paper plus the State of Passkeys
linkage (Jannett et al., USENIX Security 2026). The final paper/paper.pdf is not touched.

The candidate is produced from the final paper's HTML by targeted insertions; each anchor is asserted, so a
change to the final text that breaks an insertion fails loudly instead of silently dropping content.
"""
from __future__ import annotations

import re

from baseline import external_values as X
import paper_build as P


def must_replace(h: str, old: str, new: str) -> str:
    assert old in h, f"anchor not found: {old[:70]!r}"
    return h.replace(old, new, 1)


def new_section() -> str:
    n1, n2, n3, sm, pl, j = X.N1, X.N2, X.N3, X.SMALL, X.PLATFORM, X.JOIN
    kap = "".join(f"<tr><td>{f}</td><td class='l'>{c}</td><td>{n}</td><td>{a:.2f}</td><td>{k:.2f}</td></tr>"
                  for f, c, n, a, k in X.KAPPA)
    return f"""
<h2>VIII. Variation the UX Factors Miss</h2>
<p class='noind'>The 28 factors describe what a user sees. Jannett et al. [19] measured what each site sends and accepts at the protocol level: the WebAuthn options, the login modes, and the server's response to manipulated messages. Linking their data to ours (Section III) covers {j['evaluated']} of the {111} sites. Three aspects absent from the factor set vary more than our high-variation threshold (Table VI). As in Section VII, most associations below are descriptive: of {n2['n_tests']} association tests in the linkage, only one survives Holm correction.</p>
<div class='wrap'><div class='tcap'>Table VI<span class='sub'>Protocol-level aspects not covered by the 28 factors ({j['evaluated']} linked sites; data from [19])</span></div>
<table class='t small'><thead><tr><th>Aspect</th><th>Spread across sites</th><th>Agr.</th><th>Closest factor</th></tr></thead><tbody>
<tr><td>Login mode</td><td class='l'>{n1['username_first']} username-first, {n1['usernameless']} usernameless, {n1['second_factor']} second factor only</td><td>{n1['agreement']:.2f}</td><td class='l'>none (F17: V &asymp; 0)</td></tr>
<tr><td>User verification</td><td class='l'>registration: {n2['create']['required']} required, {n2['create']['preferred']} preferred, {n2['create']['discouraged']} discouraged, {n2['create']['unset']} unset</td><td>{n2['agreement']:.2f}</td><td class='l'>F17 (V = {n2['v_f17']:.2f})</td></tr>
<tr><td>Server-side checks</td><td class='l'>{n3['any_gap']} of {n3['tested']} tested sites skip &ge;1 high-impact check</td><td>{n3['agreement']:.2f}</td><td class='l'>none (V &le; {n3['v_max']:.2f})</td></tr>
</tbody></table></div>
<h3>A. Login mode decides whether passkeys reveal accounts</h3>
<p class='noind'>Almost half of the linked sites start passkey login by asking for a username and then request that user's credentials (username-first); almost as many use discoverable credentials without a username (usernameless). Agreement is {n1['agreement']:.2f}. The difference matters for privacy. All {n1['leak_username_first']} sites whose passkey login reveals whether an account exists use the username-first mode ({n1['leak_username_first']} of {n1['username_first']}); none of the other {n1['n_other']} does. The leak is mechanical: for an unknown username the site answers differently, for example with an empty credential list, and an attacker can observe that. On {n1['password_safe_passkey_leaks']} sites the password login hides account existence but the passkey login reveals it, so adding passkeys weakened privacy, consistent with the larger set analysed in [19]. No existing factor captures this.</p>
<h3>B. User verification is set inconsistently</h3>
<p class='noind'>User verification (UV) decides whether a passkey proves only possession of a device or also a PIN or biometric. At registration {n2['create']['required']} sites require it, {n2['create']['preferred']} prefer it, {n2['create']['discouraged']} discourage it and {n2['create']['unset']} leave it unset (agreement {n2['agreement']:.2f}), and {n2['differ_create_get']} sites ask for different levels at registration and at login. {n2['passwordless_no_uv']} of the {n2['passwordless_n']} sites that offer passwordless login do not require UV at login, so there a passkey can act as a single possession factor; {n2['uv_not_enforced']} of {n2['uv_tested']} tested sites that require UV accept responses without it. A profile of platform-only registration with required UV appears in {n2['selective_profile'][0]} of {n2['selective_profile'][1]} Selective sites and {n2['standard_profile'][0]} of {n2['standard_profile'][1]} Standard sites (p = {n2['p_profile']}, not significant after correction). The linked sites require UV more often than the other sites in [19] ({n2['overlap_required_pct']}% vs {n2['other_required_pct']}%), so these rates describe this sample only.</p>
<h3>C. Server-side checks differ in ways a walkthrough cannot see</h3>
<p class='noind'>Jannett et al. tested how servers react to manipulated WebAuthn responses [19]. In their results for {n3['tested']} of our sites, {n3['any_gap']} accept at least one response they should reject: a response without the user-presence flag ({n3['up_off']} sites), a reused or foreign challenge ({n3['challenge']}), a wrong message type ({n3['clientdata_type']}), an already registered credential ID ({n3['cred_overwrite'][0]} of {n3['cred_overwrite'][1]}), a wrong origin ({n3['origin']}), a wrong relying-party hash ({n3['rpid_hash']}), or a bad signature ({n3['bad_sig']}). Gaps do not depend on the cluster (p = {n3['p_cluster']}). This is the other team's security result, not ours; we include it because it shows implementations differing on a dimension that UX coding cannot observe.</p>
<h3>D. What the linkage adds to the existing analysis</h3>
<p class='noind'><i>Mechanism behind D1.</i> Every Selective site in the linkage requests <code>authenticatorAttachment: "platform"</code> ({pl['selective_platform'][0]} of {pl['selective_platform'][1]}), against {pl['standard_platform']} of the {pl['standard_platform'] + pl['standard_not_platform']} linked sites coded as allowing them (Fisher p = {pl['fisher_p']}). The setting is therefore necessary but not sufficient for the behavior we coded. The {pl['standard_platform']} exceptions may have a separate security-key enrollment path, may have changed configuration between the two measurement periods, or may differ in client setup; none of these is verified. <i>Reliability.</i> Four factors have a counterpart in [19], which gives an independent second coding (Table VII). Agreement is high for autofill and moderate for re-authentication before adding a passkey, which fits the session-age dependence noted in Section VII.</p>
<div class='wrap'><div class='tcap'>Table VII<span class='sub'>Agreement between our coding and an independent coding from [19] (different team, time and client)</span></div>
<table class='t small'><thead><tr><th>Factor</th><th>Concept in [19]</th><th>n</th><th>Raw</th><th>&kappa;</th></tr></thead><tbody>{kap}</tbody></table></div>
<p><i>Smaller differences.</i> {sm['attestation']} of {sm['n']} sites request attestation, which consumer passkeys do not need; {sm['exclude_missing']} omit the list of already registered credentials, so a user can register the same authenticator twice; {sm['no_rs256']} offer no RS256 algorithm, which some authenticators require; and only {sm['signals_api']} use the WebAuthn Signal API that would close the F25 cleanup gap. <i>What did not work.</i> First-listed dates exist for only {X.NEG['first_listed_dates']} linked sites, too few to relate adoption timing to implementation. A crowd-sourced second-factor flag from the 2FA Directory (matched for {j['twofa_dir']} sites) does not predict the Selective cluster ({X.NEG['mfa_only_selective'][0]} of {X.NEG['mfa_only_selective'][1]}). Popularity explains no new aspect after correction. A larger census (FidentiKit) could not be obtained.</p>
"""


def candidate_html(h: str) -> str:
    j, n1 = X.JOIN, X.N1
    # abstract
    h = must_replace(h, "We propose eight changes to the FIDO guidelines, chief among them testable acceptance criteria, and four changes to the factor framework.",
                     f"Linking {j['evaluated']} of the sites to the protocol-level measurements of Jannett et al., we find variation that the factors cannot see: username-first passkey login reveals which accounts exist on {n1['leak_username_first']} of {n1['username_first']} such sites and on none of the others, and user-verification policy is inconsistent. We propose eight changes to the FIDO guidelines, chief among them testable acceptance criteria, three protocol-level recommendations for sites, and four changes to the factor framework.")
    # contributions
    h = must_replace(h, "<li>Eight recommendations for the FIDO design guidelines and four for factor-based passkey audits (Section VIII).</li>",
                     f"<li>A linkage to an independent protocol-level dataset [19] covering {j['evaluated']} sites. It partly verifies the mechanism behind the duplicated factors, gives a second coding of four factors, and shows three dimensions of variation the factors miss (Section VIII).</li>\n<li>Eight recommendations for the FIDO design guidelines, three for sites, and four for factor-based passkey audits (Section IX).</li>")
    # data: second dataset
    a = X.ARTIFACT
    h = must_replace(h, "<h2>IV. A Minimal-Deviation Baseline</h2>",
                     f"<p><i>Second dataset.</i> Jannett et al. [19] measured the WebAuthn options, login modes and server-side checks of passkey-enabled websites and released their data [20] ({a['licence']}; commit {a['commit']}, {a['date']}). Matching registrable domains finds {j['listed']} of our {111} sites in their directory and {j['evaluated']} fully evaluated ({j['standard'][0]} of {j['standard'][1]} Standard, {j['selective'][0]} of {j['selective'][1]} Selective, {j['experimental'][0]} of {j['experimental'][1]} Experimental). We use it in Section VIII.</p>\n<h2>IV. A Minimal-Deviation Baseline</h2>")
    # D1 mechanism
    pl = X.PLATFORM
    h = must_replace(h, "The pattern is consistent with one WebAuthn configuration choice (unverified): restricting registration to platform authenticators excludes both security keys and phone-based registration [7].</p>",
                     f"The pattern is consistent with one WebAuthn configuration choice: restricting registration to platform authenticators excludes both security keys and phone-based registration [7]. The data of [19] partly verify this: every linked site we code as blocking roaming authenticators requests <code>authenticatorAttachment: \"platform\"</code> ({pl['selective_platform'][0]} of {pl['selective_platform'][1]}), but so do {pl['standard_platform']} sites coded as allowing them, so the setting is necessary but not sufficient (Section VIII).</p>")
    # new section + renumber
    h = must_replace(h, "<h2>VIII. Recommendations</h2>", new_section() + "\n<h2>IX. Recommendations</h2>")
    h = must_replace(h, "<h2>IX. Limitations</h2>", "<h2>X. Limitations</h2>")
    h = must_replace(h, "<h2>X. Conclusion</h2>", "<h2>XI. Conclusion</h2>")
    # recommendations
    h = must_replace(h, "with the WebAuthn Signal API where supported [9].</li>",
                     f"with the WebAuthn Signal API where supported [9]; only {X.SMALL['signals_api']} of {X.SMALL['n']} linked sites use it [19].</li>")
    h = must_replace(h, "<li>Report re-authentication at setup and at deletion as one policy, or together.</li>\n</ul>",
                     "<li>Report re-authentication at setup and at deletion as one policy, or together.</li>\n"
                     "<li>Add login mode and user-verification policy as factors, and pair interface coding with protocol checks.</li>\n</ul>\n"
                     "<h3>C. For sites (protocol level)</h3>\n<ol>\n"
                     "<li><b>Do not reveal accounts.</b> Prefer usernameless or autofill login. Where username-first login is kept, answer unknown usernames exactly like known ones (same response shape, error and timing), as the WebAuthn privacy considerations advise [7].</li>\n"
                     "<li><b>Consistent user verification.</b> Require UV whenever a passkey replaces the password, use the same policy at registration and login, and check the UV flag on the server.</li>\n"
                     "<li><b>Tested server verification.</b> Use a maintained, conformance-tested WebAuthn library and add negative tests (user presence, challenge reuse, origin, relying-party hash, credential-ID uniqueness) to the build, for example with the attack tool released with [19]. Request attestation only where device policy needs it.</li>\n</ol>")
    # limitations
    h = must_replace(h, "include no inter-rater statistics,",
                     "include no inter-rater statistics from the original coders (an independent coding by another team agrees moderately to strongly, Table VII),")
    h = re.sub(r"(Permutation tests at 500 permutations cannot pass a family-wise correction across \d+ tests\.)</p>",
               r"\1 The protocol-level data come from another team, a later measurement period and a different client setup, so disagreements may reflect real changes; their server tests cover 64 of the 87 linked sites, and untested sites are excluded rather than counted as safe. Only one of the 65 linkage association tests survives Holm correction; the account-enumeration result rests on its mechanism, not on a test.</p>",
               h, count=1)
    assert "Only one of the 65 linkage association tests" in h
    # conclusion
    h = must_replace(h, "and to make them measurable over time.</p>",
                     "and to make them measurable over time. The protocol-level linkage adds a second lesson: some of the most consequential differences, such as login modes that reveal which accounts exist, are invisible to a UX walkthrough, so future audits should pair interface coding with protocol checks.</p>")
    # data availability
    h = must_replace(h, "A single entry point regenerates every number in this paper.</p>",
                     "A single entry point regenerates every number in this paper. The protocol-level data are available from [20]; the linkage analysis and its report are in <code>experiments/new-datasets</code>.</p>")
    # references
    h = must_replace(h, "<p>[1] Ramat, Kartchner, Clark, and Seamons, &ldquo;Passkeys in the wild: A systematic study of FIDO2 user experience consistency across websites,&rdquo; in <i>Proc. Twenty-Second Symp. Usable Privacy and Security (SOUPS)</i>, USENIX, 2026.</p>",
                     "<p>[1] B. Ramat, D. Kartchner, M. Clark, and K. Seamons, &ldquo;Passkeys in the wild: A systematic study of FIDO2 user experience consistency across websites,&rdquo; in <i>Proc. Twenty-Second Symp. Usable Privacy and Security (SOUPS)</i>, USENIX, 2026, pp. 21&ndash;39.</p>")
    refs_extra = (f"<p>[19] L. Jannett, A. Mayer, M. Westers, V. Mladenov, C. Mainka, and J. Schwenk, &ldquo;The state of passkeys: Studying the adoption and security of passkeys on the web,&rdquo; in <i>Proc. 35th USENIX Security Symp.</i>, 2026, pp. 5039&ndash;5058.</p>"
                  f"<p>[20] RUB-NDS, &ldquo;State of Passkeys artifacts,&rdquo; https://github.com/RUB-NDS/state-of-passkeys-artifacts, commit {a['commit']}, {a['licence']}.</p>")
    h = must_replace(h, "<i>Finding Groups in Data: An Introduction to Cluster Analysis</i>. New York: Wiley, 1990.</p>",
                     "<i>Finding Groups in Data: An Introduction to Cluster Analysis</i>. New York: Wiley, 1990.</p>" + refs_extra)
    return h


def main():
    P.OUT.mkdir(exist_ok=True)
    V = P.gather()
    h = candidate_html(P.build_html(V))
    path = P.OUT / "paper_candidate.html"
    path.write_text(h, encoding="utf-8")
    ok = P.to_pdf(path, P.OUT / "paper_candidate.pdf")
    print(f"paper_candidate done (pdf={'yes' if ok else 'no'})")


if __name__ == "__main__":
    main()
