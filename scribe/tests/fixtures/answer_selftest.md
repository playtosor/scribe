# Self-test fixture for verify_citations.js
# Expected: 4 OK, 1 MISPLACED, 2 NOT_FOUND (invented fact, unknown ref), 1 TOO_SHORT (exit code 1)

- Exact: [M4] « Le fichier handover a été lu avec succès »
- Homoglyph-watermarked quote must still match: [M4] « Le fiсhier handover a été lu аvec succès »
- Elision: [M124] « Integrity fixes: […] unversion audit logs »
- Tool result: [M4.T1] « 361 tests / 46 suites »
- Wrong message: [M5] « Le fichier handover a été lu avec succès »
- Invented fact: [M4] « 361 tests / 99 suites »
- Unknown ref: [M999] « Le fichier handover a été lu avec succès »
- Too short to prove anything: [M4] « succès »
