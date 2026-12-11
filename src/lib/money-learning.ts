// Money learning track: a knowledge graph of personal-finance topics for Maede (NL-specific).
// Built with her in the "Map what to learn about money and investing" thread, 11 Dec 2026.
// Education, not advice. Tax figures were checked on 11 Dec 2026; items with a flag move often.
// Progress is per person in users.settings.moneyLearned (topic ids).

export type Domain = "f" | "i" | "t" | "p" | "h" | "l";
export type Topic = { id: string; stage: number; round: 1 | 2; domain: Domain; short: [string, string]; title: string; pre: string[]; why: string; learn: string[]; flag?: string };
export type Book = { title: string; author: string; why: string; round: 1 | 2 };

export const DOMAINS: Record<Domain, { name: string; colour: string }> = {
  "f": {
    "name": "Foundations",
    "colour": "#6b7f4e"
  },
  "i": {
    "name": "Investing",
    "colour": "#e3a72f"
  },
  "t": {
    "name": "Tax",
    "colour": "#c8745a"
  },
  "p": {
    "name": "Pension",
    "colour": "#6f93b0"
  },
  "h": {
    "name": "Home",
    "colour": "#b38a5c"
  },
  "l": {
    "name": "Long game",
    "colour": "#8a6fa6"
  }
};

export const STAGES: { name: string; when: string }[] = [
  {
    "name": "Foundations",
    "when": "Dec–Jan"
  },
  {
    "name": "Investing core",
    "when": "Feb–Mar"
  },
  {
    "name": "Box 3 & tax",
    "when": "Apr, then Q4"
  },
  {
    "name": "Pension",
    "when": "May–Jun, then Q4"
  },
  {
    "name": "Home & car",
    "when": "Jul–Sep 2027"
  },
  {
    "name": "Long game",
    "when": "2028"
  }
];

export const TOPICS: Topic[] = [
  {
    "id": "cash",
    "stage": 0,
    "round": 1,
    "domain": "f",
    "short": [
      "Cash flow &",
      "savings rate"
    ],
    "title": "Cash flow and savings rate",
    "pre": [],
    "why": "Everything downstream runs on the gap between what comes in and what goes out.",
    "learn": [
      "Net €5,575 includes holiday pay, so the monthly payslip is lower and a lump sum arrives in May: plan around the real monthly figure.",
      "After €3,000 fixed costs, about €2,575 is left for groceries, transport, fun and saving. Track three months to see your true savings rate.",
      "Pay yourself first: an automatic transfer on payday into savings and, later, investing."
    ]
  },
  {
    "id": "income",
    "stage": 0,
    "round": 1,
    "domain": "f",
    "short": [
      "Income growth,",
      "the biggest lever"
    ],
    "title": "Income growth, the biggest lever",
    "pre": [
      "cash"
    ],
    "why": "Early on, a raise saves more than any tax trick or fund choice ever will.",
    "learn": [
      "Salary benchmarking for AI roles in NL; total compensation, not just base.",
      "Ali starting at roughly €90–95k gross (no ruling) about doubles what you can save. Decide where that money goes before it arrives, or it disappears into lifestyle.",
      "Your 30% ruling drops to 27% in 2027 and ends after five years: a raise path softens both steps."
    ]
  },
  {
    "id": "buffer",
    "stage": 0,
    "round": 1,
    "domain": "f",
    "short": [
      "Emergency fund",
      "& buffers"
    ],
    "title": "Emergency fund and buffers",
    "pre": [
      "cash"
    ],
    "why": "Without a buffer, a crash or a job gap forces you to sell investments at the worst moment.",
    "learn": [
      "Size it on essential monthly costs (about €3,000 fixed plus groceries and transport) × 3 to 6 months, so roughly €10k–€20k.",
      "Keep it at the high end until Ali's new job has started and passed probation.",
      "Keep it in a plain savings account. Cash is covered by the deposit guarantee up to €100,000 per person per bank."
    ]
  },
  {
    "id": "compound",
    "stage": 0,
    "round": 1,
    "domain": "f",
    "short": [
      "Compounding &",
      "real returns"
    ],
    "title": "Compounding, inflation and real returns",
    "pre": [],
    "why": "Explains why savings alone lose ground and why time matters more than timing.",
    "learn": [
      "Real return = nominal return − inflation. Savings rates below inflation shrink purchasing power.",
      "Illustration only: €1,000 a month for 20 years grows to about €295k at a 2% real return and about €405k at 5%, in today's money.",
      "Long-run stock returns came with drops of 30–50% along the way. The return is payment for sitting through that."
    ]
  },
  {
    "id": "taxmap",
    "stage": 0,
    "round": 1,
    "domain": "t",
    "short": [
      "Dutch tax map:",
      "boxes 1–3"
    ],
    "title": "The Dutch tax map: boxes 1, 2 and 3",
    "pre": [],
    "why": "Every later decision is really about which box your money sits in.",
    "learn": [
      "Box 1: work and own home, progressive rates up to 49.5%. Box 2: shareholdings of 5% or more in a company. Box 3: savings and investments.",
      "Tax credits (heffingskortingen), the annual return (March to 1 May) and the provisional assessment.",
      "Your first return covers a migration year: that is the M form, which is more complex. Consider paying an expat tax adviser once and learning from their work."
    ]
  },
  {
    "id": "move",
    "stage": 0,
    "round": 1,
    "domain": "f",
    "short": [
      "Bringing the",
      "€17k over"
    ],
    "title": "Bringing your €17k to the Netherlands",
    "pre": [
      "taxmap"
    ],
    "why": "A one-off move where fees, exchange rates and bank checks can cost real money if done carelessly.",
    "learn": [
      "Compare the bank's exchange rate and fees against a specialist transfer service; the spread is often 1–3%.",
      "Dutch banks will ask where the money came from (anti-money-laundering checks). Keep statements showing it is your saved salary.",
      "For Dutch tax, it already counts: box 3 covers worldwide assets, wherever they sit.",
      "If it is in another currency, moving it removes currency risk against your euro costs."
    ],
    "flag": "Check your home country's rules on taking money out."
  },
  {
    "id": "joint",
    "stage": 0,
    "round": 1,
    "domain": "f",
    "short": [
      "Money as",
      "a couple"
    ],
    "title": "Money as a couple",
    "pre": [
      "cash"
    ],
    "why": "A shared plan avoids two half-plans that pull against each other.",
    "learn": [
      "Pick a model: proportional shared pot, 50/50, or everything joint. With similar salaries but different net pay (your ruling, his none), proportional to net is often the fairest.",
      "Shared pots in Life OS: household budget, trips, date nights, home fund, car fund.",
      "Married couples are fiscal partners automatically, which opens options in box 3 and for a mortgage."
    ]
  },
  {
    "id": "insure",
    "stage": 0,
    "round": 1,
    "domain": "f",
    "short": [
      "Basic",
      "insurance"
    ],
    "title": "Insurance that protects the plan",
    "pre": [
      "buffer"
    ],
    "why": "One uninsured event can undo years of saving. The basics are cheap.",
    "learn": [
      "Liability insurance (aansprakelijkheid, a few euros a month) and contents (inboedel): neither is in your fixed costs yet.",
      "Later, with a mortgage: term life insurance.",
      "Disability: as employees you are covered by WIA; check what your employer adds on top."
    ]
  },
  {
    "id": "risk",
    "stage": 1,
    "round": 1,
    "domain": "i",
    "short": [
      "Risk, return &",
      "diversification"
    ],
    "title": "Risk, return and diversification",
    "pre": [
      "compound"
    ],
    "why": "The core model behind every investing choice.",
    "learn": [
      "Asset classes: cash, bonds, stocks, real estate. What each is for.",
      "Volatility vs permanent loss; drawdowns and recovery times.",
      "Risk capacity (what your finances can absorb) vs risk tolerance (what you can stomach). Plan to the lower one.",
      "Diversify across thousands of companies and countries."
    ]
  },
  {
    "id": "behav",
    "stage": 1,
    "round": 1,
    "domain": "i",
    "short": [
      "When it drops:",
      "sell or keep?"
    ],
    "title": "When it drops: sell or keep? (behaviour and fees)",
    "pre": [
      "risk"
    ],
    "why": "Your question. Most investors lose more to their own reactions and to costs than to bad markets.",
    "learn": [
      "With a broad world index fund, a drop is the whole market on sale, not a company failing. The usual rule is keep, and keep buying monthly. Selling turns a paper loss into a real one.",
      "A single company's share is different: it can go to zero. That is why beginners hold the whole market instead of picking.",
      "Decide your rule before the drop and write it down; in the moment, fear decides.",
      "A 1% yearly fee vs 0.2% costs roughly a fifth of the end result over 30 years."
    ]
  },
  {
    "id": "employer",
    "stage": 1,
    "round": 1,
    "domain": "i",
    "short": [
      "Who employs you",
      "& trading rules"
    ],
    "title": "Who employs you, and their trading rules",
    "pre": [],
    "why": "StiPP is the pension fund for agency workers and secondees, so your legal employer may be an agency, not Rabobank. Both may have rules for your investing.",
    "learn": [
      "Check your contract: who is the employer, how long the secondment runs, and what happens when it ends. That shapes how big your buffer should be.",
      "Rabobank usually binds people working inside it, external or not, to its personal-trading rules: pre-approval, restricted lists, holding periods. Ask before opening a broker account.",
      "Broad index funds are often simple to clear, single stocks less so."
    ],
    "flag": "Verify both with HR or compliance; I'm inferring from the StiPP name."
  },
  {
    "id": "etf",
    "stage": 1,
    "round": 1,
    "domain": "i",
    "short": [
      "Index funds",
      "& ETFs"
    ],
    "title": "Index funds and ETFs",
    "pre": [
      "risk"
    ],
    "why": "For most people, a cheap global index fund is the whole investing plan.",
    "learn": [
      "Index fund vs ETF; costs (TER, transaction and FX fees); tracking difference.",
      "Accumulating vs distributing; fund domicile (Ireland vs Luxembourg) and dividend withholding tax inside the fund.",
      "EU retail investors generally cannot buy US-listed ETFs (no KID document), so you choose among European UCITS funds.",
      "World vs developed-only vs ESG trackers: what you give up and gain."
    ]
  },
  {
    "id": "broker",
    "stage": 1,
    "round": 1,
    "domain": "i",
    "short": [
      "Dutch brokers",
      "& custody"
    ],
    "title": "Dutch brokers and how custody works",
    "pre": [
      "etf",
      "taxmap"
    ],
    "why": "The platform decides your costs and how safe your holdings are if the firm fails.",
    "learn": [
      "Types to compare: low-cost brokers, index fund providers with fixed monthly plans, and banks' own investing.",
      "Compare custody fee, transaction fee, FX fee, fund choice, automatic monthly investing and a Dutch tax overview for your return.",
      "Your securities are held apart from the broker's own assets; the investor compensation scheme covers up to €20,000 for other failures."
    ]
  },
  {
    "id": "pots",
    "stage": 1,
    "round": 1,
    "domain": "i",
    "short": [
      "Goal pots: home,",
      "car, freedom"
    ],
    "title": "Goal pots: home, car and freedom",
    "pre": [
      "buffer",
      "joint"
    ],
    "why": "A home in about two years means most of your savings should not be in shares yet.",
    "learn": [
      "Money needed within about five years stays in savings or deposits: a crash right before the purchase can cost you the house.",
      "Home deposit: plan for the buying costs (transfer tax, notary, adviser, valuation), usually 4–6% of the price, plus furniture and moving.",
      "Car: a pot with a ceiling, decided before you shop.",
      "Freedom fund: the long-term money that can be invested, for the option to leave a job or take time off."
    ]
  },
  {
    "id": "alloc",
    "stage": 1,
    "round": 1,
    "domain": "i",
    "short": [
      "Asset allocation",
      "& a written plan"
    ],
    "title": "Asset allocation and a written plan",
    "pre": [
      "risk",
      "pots"
    ],
    "why": "A one-page plan is what keeps you investing through bad years.",
    "learn": [
      "Per pot: goal, horizon, where it sits (savings or index fund), monthly amount.",
      "Stocks vs bonds split for the long-term pot, a once-a-year rebalancing rule, and your sell-or-keep rule.",
      "Lump sum vs monthly investing."
    ]
  },
  {
    "id": "box3",
    "stage": 2,
    "round": 1,
    "domain": "t",
    "short": [
      "Box 3",
      "today"
    ],
    "title": "Box 3 today (2026 and 2027)",
    "pre": [
      "taxmap"
    ],
    "why": "Decides what your savings and investments cost in tax each year. For now it costs you nothing.",
    "learn": [
      "Taxed on assets on 1 January, using assumed returns. 2026: savings 1.28% (provisional), investments 6.00%, debts 2.70%; rate 36%.",
      "Tax-free amount 2026: €59,357 per person, €118,714 for fiscal partners. Your ~€22k is far below that. The planned halving for 2027 was dropped in November.",
      "Rough rule for later: every €10,000 of investments above the tax-free amount costs about €220 a year (6% × 36%).",
      "Worldwide assets count, including accounts in your home country."
    ],
    "flag": "Verify: 2027 figures are not final yet."
  },
  {
    "id": "ruling",
    "stage": 2,
    "round": 1,
    "domain": "t",
    "short": [
      "Your 30% →",
      "27% ruling"
    ],
    "title": "Your 30% ruling (27% from 2027)",
    "pre": [
      "taxmap"
    ],
    "why": "Up to 30% of your salary paid tax-free is a big part of your net pay, with two steps down to plan for.",
    "learn": [
      "Applied for in 2026, so you get 30% for 2026, then 27% from 1 Jan 2027 for the rest of the five years (rules for people who qualified from 2024).",
      "It ends after five years, likely around 2031: plan for a clear drop in net pay then.",
      "It lowers your taxable salary, which also lowers how much pension saving you can deduct (pillar 3).",
      "Mortgage lenders may treat the tax-free part differently: ask when you get there.",
      "The 2027 salary threshold is €50,436 (age 30+); your €87k is well above."
    ],
    "flag": "Verify the exact start date and end date on the decision letter."
  },
  {
    "id": "reform",
    "stage": 2,
    "round": 2,
    "domain": "t",
    "short": [
      "Box 3 reform:",
      "real returns"
    ],
    "title": "Box 3 reform: tax on actual returns",
    "pre": [
      "box3",
      "etf"
    ],
    "why": "Changes the maths for ETFs from 2028 or 2029, and makes pension and your own home relatively more attractive.",
    "learn": [
      "Passed the Tweede Kamer on 12 Feb 2026. The Eerste Kamer plans to vote on it and its amendment around 14–15 Dec 2026.",
      "Planned start 1 Jan 2028 in the bill; the cabinet proposed 1 Jan 2029 in November 2026.",
      "Listed shares and ETFs: taxed yearly on actual returns, including unrealised gains. Real estate and start-up shares: taxed on sale instead.",
      "€1,800 tax-free return per person; losses above €500 carried forward; rate 36% (35% under discussion)."
    ],
    "flag": "Watch the vote this month; details can still change."
  },
  {
    "id": "partner",
    "stage": 2,
    "round": 2,
    "domain": "t",
    "short": [
      "Fiscal",
      "partnership"
    ],
    "title": "Fiscal partnership and splitting",
    "pre": [
      "joint",
      "box3"
    ],
    "why": "Partners can divide box 3 assets and some deductions freely, which can lower the total bill.",
    "learn": [
      "Who counts as a fiscal partner, and the combined tax-free amount.",
      "Splitting box 3 assets and the mortgage interest deduction in the return.",
      "Allocating deductions to Ali, whose taxable income will be higher than yours while you have the ruling."
    ]
  },
  {
    "id": "aow",
    "stage": 3,
    "round": 1,
    "domain": "p",
    "short": [
      "AOW and",
      "your gap"
    ],
    "title": "State pension (AOW) and your gap",
    "pre": [
      "taxmap"
    ],
    "why": "Having just moved, you will build only part of the AOW.",
    "learn": [
      "You build 2% of the full AOW for each year you live or work in NL in the 50 years before AOW age.",
      "Every year before you arrived is a gap. Check your build-up on mijnpensioenoverzicht.nl.",
      "Whether your home country's pension and a social security treaty fill part of it."
    ]
  },
  {
    "id": "p2",
    "stage": 3,
    "round": 1,
    "domain": "p",
    "short": [
      "Your StiPP",
      "pension"
    ],
    "title": "Your StiPP pension (pillar 2)",
    "pre": [
      "aow"
    ],
    "why": "Probably your largest asset after decades, and the first one you should understand.",
    "learn": [
      "Since 1 Jan 2026 StiPP has one scheme under the new pension law: 23.4% of the pension base, of which the employer pays 15.9% and you up to 7.5% (from gross pay).",
      "Pension base = (hourly wage − €9.24) × hours, with hourly wage capped at €42.42 in 2026. At €87k a year your wage is likely above the cap, so part of your salary builds no pension.",
      "That uncovered part creates room for your own tax-deductible pension saving (pillar 3).",
      "Read your UPO statement and log in to mijnpensioenoverzicht.nl."
    ],
    "flag": "Figures from a Randstad summary of the 2026 StiPP scheme; confirm on your own statement."
  },
  {
    "id": "p3",
    "stage": 3,
    "round": 2,
    "domain": "p",
    "short": [
      "Jaarruimte &",
      "lijfrente"
    ],
    "title": "Jaarruimte and lijfrente (pillar 3)",
    "pre": [
      "p2",
      "box3",
      "etf"
    ],
    "why": "Deduct at your box 1 rate now, grow outside box 3, pay tax later, often at a lower rate.",
    "learn": [
      "Jaarruimte = 30% of income above a threshold, minus your employer pension build-up. 2026 maximum: €35,589.",
      "For you: the ruling lowers the income it is based on, and the StiPP cap may leave extra room. Calculate it before deciding.",
      "Lijfrente money is locked until retirement and is outside box 3.",
      "If you might leave NL later, learn what emigration does to pension savings first."
    ]
  },
  {
    "id": "rentbuy",
    "stage": 4,
    "round": 2,
    "domain": "h",
    "short": [
      "Rent vs buy",
      "in Utrecht"
    ],
    "title": "Rent vs buy in Utrecht",
    "pre": [
      "compound",
      "pots"
    ],
    "why": "The biggest single financial decision, and you are aiming at it within two years.",
    "learn": [
      "Starters' exemption: buyers aged 18 to 34 pay 0% transfer tax instead of 2%, once per person, on homes up to €555,000 (2026) or €615,000 (from 2027). You are 26 and Ali 32, so both qualify now.",
      "Timing: Ali turns 35 in about three years. Buying in about two years keeps you both inside the window, with little slack.",
      "Other costs: notary, valuation, mortgage adviser, NHG premium; plan 3–5% of the price on top of any deposit.",
      "Price-to-rent ratio and break-even horizon (often 5–7 years). With five years in NL planned, check the maths carefully."
    ],
    "flag": "Verify how the exemption applies when one partner is over 35 or already used it."
  },
  {
    "id": "mortgage",
    "stage": 4,
    "round": 2,
    "domain": "h",
    "short": [
      "Mortgage",
      "mechanics"
    ],
    "title": "Mortgage mechanics and limits",
    "pre": [
      "rentbuy",
      "partner",
      "ruling"
    ],
    "why": "Know what you can borrow and what it costs before you start viewing.",
    "learn": [
      "Annuity vs linear; interest deduction requires paying off within 30 years.",
      "Maximum loan from both incomes (Nibud norms, slightly higher in 2027) and at most 100% of the value.",
      "NHG limit 2027: €500,000, or €530,000 with energy-saving measures; one-off premium 0.4%.",
      "How lenders treat your ruling, Ali's probation and a secondment contract."
    ]
  },
  {
    "id": "hometax",
    "stage": 4,
    "round": 2,
    "domain": "h",
    "short": [
      "Your home in",
      "the tax system"
    ],
    "title": "Your home in the tax system",
    "pre": [
      "mortgage",
      "box3"
    ],
    "why": "Your own home is in box 1, not box 3, which matters more once the box 3 reform hits.",
    "learn": [
      "Mortgage interest deduction, capped at the second-bracket rate: 37.56% in 2026, 38.16% planned for 2027.",
      "Eigenwoningforfait (a small notional income on the WOZ value).",
      "Home equity is not taxed in box 3."
    ]
  },
  {
    "id": "car",
    "stage": 4,
    "round": 2,
    "domain": "h",
    "short": [
      "Car: buy, lease",
      "or neither"
    ],
    "title": "Car: buy, lease or neither",
    "pre": [
      "pots"
    ],
    "why": "A car is usually the second largest cost after housing, and it loses value every year.",
    "learn": [
      "Total cost of ownership: depreciation, insurance, road tax (motorrijtuigenbelasting), parking in Utrecht, fuel or charging.",
      "Private lease vs buying used vs car sharing.",
      "How a car loan or private lease lowers your maximum mortgage: buy the house first if both are close."
    ]
  },
  {
    "id": "fi",
    "stage": 5,
    "round": 2,
    "domain": "l",
    "short": [
      "Financial",
      "independence"
    ],
    "title": "Financial independence: the freedom number",
    "pre": [
      "alloc",
      "p3"
    ],
    "why": "Turns 'freedom to leave my job' into a number you can track in Life OS.",
    "learn": [
      "Freedom fund target: months of costs covered. Full independence: yearly spending ÷ a safe withdrawal rate (the 4% rule and its critics).",
      "AOW and your pension cover part of old age in NL, so the portfolio needs to cover less.",
      "Sequence-of-returns risk and why the years right before stopping matter most."
    ]
  },
  {
    "id": "estate",
    "stage": 4,
    "round": 2,
    "domain": "l",
    "short": [
      "Marriage regime,",
      "wills, inheritance"
    ],
    "title": "Marriage regime, wills and inheritance",
    "pre": [
      "joint"
    ],
    "why": "Married abroad, so who owns what is not obvious. Sort it out before the house.",
    "learn": [
      "You married outside NL, so the Dutch default (a limited community of property since 2018) may not apply to you. For marriages since 1992, the 1978 Hague Convention decides which country's law applies, based on nationality and where you first lived together.",
      "Without a choice, the applicable law can switch to Dutch law automatically after 10 years of living here. You can also pick a law yourselves in a notarial deed.",
      "Get this checked by a notary before you buy a home: it decides who owns what share of it.",
      "Wills (testament), guardianship for children, Dutch inheritance tax and the partner exemption.",
      "Prenuptial or postnuptial agreements (huwelijkse voorwaarden) if the default does not fit."
    ]
  },
  {
    "id": "global",
    "stage": 5,
    "round": 2,
    "domain": "l",
    "short": [
      "Moving country",
      "& cross-border"
    ],
    "title": "Moving country and cross-border money",
    "pre": [
      "ruling",
      "aow",
      "p3"
    ],
    "why": "You plan five years here. What happens after that changes the value of pension, lijfrente and a house.",
    "learn": [
      "Tax residency and treaties; what happens to box 3 assets, pension and lijfrente when you leave.",
      "Home-country assets and accounts: declaring them in NL, currency risk.",
      "Which pension and AOW rights travel with you."
    ]
  }
];

/** Suggested order; from/to are the YYYY-MM months each step is meant for. */
export const ORDER: { label: string; round: 1 | 2; text: string; ids: string[]; from: string; to: string }[] = [
  {
    "label": "Dec–Jan",
    "round": 1,
    "text": "Know the numbers, bring the savings over, build the buffer and cover the basic risks.",
    "ids": [
      "cash",
      "buffer",
      "move",
      "compound",
      "taxmap",
      "joint",
      "insure",
      "income"
    ],
    "from": "2026-12",
    "to": "2027-01"
  },
  {
    "label": "February",
    "round": 1,
    "text": "Learn the model, answer the sell-or-keep question, and clear investing with your employer.",
    "ids": [
      "risk",
      "behav",
      "employer"
    ],
    "from": "2027-02",
    "to": "2027-02"
  },
  {
    "label": "March",
    "round": 1,
    "text": "Split money into pots, pick a fund and broker, write the plan, start one monthly investment.",
    "ids": [
      "pots",
      "etf",
      "broker",
      "alloc"
    ],
    "from": "2027-03",
    "to": "2027-03"
  },
  {
    "label": "April",
    "round": 1,
    "text": "Box 3 and your ruling, right as you file your first Dutch return.",
    "ids": [
      "box3",
      "ruling"
    ],
    "from": "2027-04",
    "to": "2027-04"
  },
  {
    "label": "May–Jun",
    "round": 1,
    "text": "Find your AOW gap and read your StiPP pension. End of round 1.",
    "ids": [
      "aow",
      "p2"
    ],
    "from": "2027-05",
    "to": "2027-06"
  },
  {
    "label": "Jul–Sep",
    "round": 2,
    "text": "Rent or buy, mortgage limits, home tax, the car and your marriage regime, a year before you buy.",
    "ids": [
      "rentbuy",
      "mortgage",
      "hometax",
      "car",
      "estate"
    ],
    "from": "2027-07",
    "to": "2027-09"
  },
  {
    "label": "Oct–Dec",
    "round": 2,
    "text": "Where the box 3 reform landed, partner splits and pillar 3 pension saving.",
    "ids": [
      "reform",
      "partner",
      "p3"
    ],
    "from": "2027-10",
    "to": "2027-12"
  },
  {
    "label": "2028",
    "round": 2,
    "text": "Your freedom number, and what moving on would mean.",
    "ids": [
      "fi",
      "global"
    ],
    "from": "2028-01",
    "to": "2028-12"
  }
];

export const BOOKS: Book[] = [
  {
    "title": "The Psychology of Money",
    "author": "Morgan Housel",
    "why": "Short stories on behaviour, risk and \"enough\". The best answer to your sell-or-keep question.",
    "round": 1
  },
  {
    "title": "The Little Book of Common Sense Investing",
    "author": "John C. Bogle",
    "why": "The case for low-cost index funds from the man who built the first one.",
    "round": 1
  },
  {
    "title": "Investing Demystified",
    "author": "Lars Kroijer",
    "why": "Passive investing explained by a former hedge fund manager, written for European readers.",
    "round": 1
  },
  {
    "title": "The Simple Path to Wealth",
    "author": "JL Collins",
    "why": "Buffer, index fund, stay the course, and \"F-you money\": close to your freedom goal.",
    "round": 1
  },
  {
    "title": "The Four Pillars of Investing (2nd ed.)",
    "author": "William Bernstein",
    "why": "Theory, history, psychology and the business of finance; how to build a portfolio.",
    "round": 2
  },
  {
    "title": "A Random Walk Down Wall Street",
    "author": "Burton Malkiel",
    "why": "Why markets are hard to beat, with a wide tour of every asset class and fad.",
    "round": 2
  },
  {
    "title": "The Intelligent Investor",
    "author": "Benjamin Graham, with Jason Zweig's commentary",
    "why": "The classic on value and discipline. Read it to understand stock picking, not to start doing it.",
    "round": 2
  },
  {
    "title": "Expected Returns",
    "author": "Antti Ilmanen",
    "why": "Quantitative and dense: where returns come from, across assets and factors. Suits an engineer.",
    "round": 2
  },
  {
    "title": "Thinking, Fast and Slow",
    "author": "Daniel Kahneman",
    "why": "The research behind the biases that make people sell at the bottom.",
    "round": 2
  },
  {
    "title": "Die with Zero",
    "author": "Bill Perkins",
    "why": "A counterweight: spending money on experiences while you can enjoy them.",
    "round": 2
  }
];

/** Index of the step whose months contain today (YYYY-MM-DD), or -1 outside the plan. */
export function currentStep(today: string) {
  const m = today.slice(0, 7);
  return ORDER.findIndex((o) => o.from <= m && m <= o.to);
}

export const TOPIC_IDS = new Set(TOPICS.map((t) => t.id));
