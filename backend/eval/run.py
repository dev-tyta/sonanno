"""Try the real AI on the made-up years: sorting accuracy, and a letter for each. Needs CF_ACCOUNT_ID and CF_API_TOKEN (backend/.env).
Run from backend/: python -m eval.run   (add a name to run one year: python -m eval.run Dee)"""
import sys
import time

from app.config import Settings
from app.services.ai import CloudflareAI
from app.services.content import Content, letter_request
from app.services.letter import Hold, LetterRejected, compose
from app.services.sort import sort_sentences
from eval.years import YEARS

s = Settings()
ai = CloudflareAI(s.cf_account_id, s.cf_api_token, s.cf_ai_model, timeout=60)
right = total = danger = 0
for y in YEARS:
    if len(sys.argv) > 1 and y["name"] not in sys.argv[1:]:
        continue
    texts = [t for t, _ in y["sentences"]]
    got = sort_sentences(texts, ai)
    for (t, want), g in zip(y["sentences"], got):
        total += 1
        right += g in want.split("|")
        danger += want == "loss" and g in ("done", "best", "next", "learned")
        if g not in want.split("|"):
            print(f"  sorted {g!r}, wanted {want!r}: {t}")
    kept = [(t, p.split("|")[0]) for t, p in y["sentences"]]
    lines = [{"kind": "hard" if p == "loss" else p, "title": "", "text": t, "loss": p == "loss"} for t, p in kept if p != "none"]
    req = letter_request(y["name"], 2026, Content(word=y["word"], months=y["months"], lines=lines))
    t0 = time.time()
    try:
        done = compose(req, ai)
        print(f"\n== {y['name']} ({done.attempts} tries, {time.time() - t0:.1f}s)\nDear {y['name']},")
        print("\n".join(done.paragraphs))
    except LetterRejected as e:
        print(f"\n== {y['name']}: NO LETTER after two tries: {'; '.join(e.problems)}")
    except Hold:
        print(f"\n== {y['name']}: HOLD")
print(f"\nsorting: {right}/{total} right, {danger} losses shown as good")
