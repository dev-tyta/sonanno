"""Made-up years for trying the AI on: each sentence with the place a careful person would give it.
None of these people are real. Places: done best hard loss who learned next none. "a|b" means either is fair; the first is what lines are kept as."""

YEARS = [
    dict(name="Kemi", word="Stubborn", months=[4, 3, 5, 6, 7, 9, 7, 1, 3, 6, 8, 7], sentences=[
        ("This year asked a lot of me.", "none|hard"),
        ("I painted four small canvases, and they are not good, but I loved making them.", "done|best"),
        ("In June I was promoted to team lead and could not stop smiling for a week.", "best"),
        ("August was the month I was tired all the time and doubted every decision.", "hard"),
        ("Mum and I cooked together every Sunday, even when I had nothing to say.", "who"),
        ("I learned that rest is part of the work, not a reward for it.", "learned"),
        ("Next year I want to paint more and call my friends more often.", "next"),
    ]),
    dict(name="Ṣẹ́gun", word="Ẹ̀bùn", months=[6, 6, 7, 2, 3, 5, 6, 7, 8, 8, 9, 9], sentences=[
        ("My grandfather, Bàbá Àjàyí, died in April, two days before his ninetieth birthday.", "loss"),
        ("We buried him in Ògbómọ̀ṣọ́ and the whole street came out to sing.", "loss"),
        ("Ọláṣùbọ̀mí drove six hours to sit with me at the wake.", "who"),
        ("I finally finished my master's thesis on solar microgrids in October.", "done"),
        ("December was the best month: I defended the thesis and my mother cried in the front row.", "best"),
        ("I am going to plant the orange tree he always talked about.", "next"),
    ]),
    dict(name="Dee", word="Loud", months=[8, 9, 7, 8, 6, 9, 10, 9, 5, 6, 7, 8], sentences=[
        ("I started 2026 by failing my driving test for the third time, so obviously I am a legend.", "hard"),
        ("Passed it in March, and the instructor shook my hand like I had won a war.", "done"),
        ("I ran my first half marathon in July in 2 hours 14 minutes.", "best|done"),
        ("My knee hated September, and so did I.", "hard"),
        ("The Thursday run club kept me sane.", "who"),
        ("Anyway, that is the year!", "none"),
        ("Next year: a full marathon, or at least a very determined walk.", "next"),
    ]),
    dict(name="Priya", word="Quiet", months=[3, 3, 2, 3, 4, 4, 3, 3, 4, 5, 5, 5], sentences=[
        ("I was made redundant in February and spent the spring applying for jobs.", "hard"),
        ("Two hundred and twelve applications, eleven interviews, one offer.", "done|hard"),
        ("My partner, Sam, paid the rent for three months without once making me feel small.", "who"),
        ("The new job started in October and I like the people.", "best"),
        ("I learned that my worth is not my job title.", "learned"),
    ]),
    dict(name="Tomás", word="Shipping", months=[6, 7, 7, 8, 8, 6, 5, 7, 8, 9, 9, 8], sentences=[
        ("We shipped version 2 of the app in April after rewriting the sync engine from scratch.", "done"),
        ("I gave my first conference talk, in Lisbon, about offline-first apps.", "best|done"),
        ("On-call in July was rough: three outages in two weeks.", "hard"),
        ("My mentor, Ana, reviewed every one of my design docs.", "who"),
        ("I learned to write the boring test first.", "learned"),
        ("In 2027 I want to open source the sync engine.", "next"),
        ("Coffee consumption: alarming.", "none"),
    ]),
    dict(name="Ama", word="Healing", months=[2, 2, 3, 4, 5, 6, 6, 7, 7, 8, 8, 9], sentences=[
        ("We lost the pregnancy in January.", "loss"),
        ("For months I could not talk about it with anyone.", "hard"),
        ("My sister moved in for March and cooked for us every night.", "who"),
        ("In the summer I started swimming at dawn, and the water helped.", "done"),
        ("By November I could laugh again without feeling guilty.", "best"),
        ("I learned that grief and joy can sit at the same table.", "learned"),
    ]),
    dict(name="Bayo", word="Moved", months=[5, 5, 6, 8, 9, 7, 6, 6, 7, 7, 6, 8], sentences=[
        ("I left Lagos for Toronto in April with two suitcases and a rice cooker.", "done"),
        ("The first snow in November made me laugh out loud on the street.", "best"),
        ("Being far from home on my mother's birthday hurt more than I expected.", "hard"),
        ("My cousin Tobi let me sleep on his couch for two months.", "who"),
        ("Next year I want to bring my parents to visit.", "next"),
    ]),
    dict(name="Lena", word="Steady", months=None, sentences=[
        ("Nothing dramatic happened this year, and honestly that was the gift.", "none|best"),
        ("I read thirty-one books, mostly in the bath.", "done"),
        ("I kept my sourdough starter alive for the whole year.", "done"),
        ("My neighbour Mrs Okafor and I swapped plants every month.", "who"),
        ("I learned to say no without writing a paragraph about it.", "learned"),
    ]),
]
