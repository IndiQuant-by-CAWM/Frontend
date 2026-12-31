// The full text behind each guide in LearnGuide.jsx, folded on the page. The same words are on the platform at
// /learn (src/components/learn/guides.ts there). Every number is the platform's own: change both together.
// `backticks` inside a string become inline code; there is no other markup.

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  formula?: string;
}

export interface GuideDetail {
  slug: string;
  title: string;
  summary: string;
  minutes: number;
  sections: GuideSection[];
  snippet: { label: string; intro: string; code: string };
}

const PREAMBLE = `from indiquant.sdk import IndiQuantClient

client = IndiQuantClient.login()   # asks once, registers this machine, caches the session`;

export const DETAIL: readonly GuideDetail[] = [
  {
    slug: "reading-your-scores",
    title: "Reading your scores",
    summary:
      "What every number in a model's Performance section means, which of them pay, and how many rounds you need before any of them says much.",
    minutes: 5,
    sections: [
      {
        heading: "The headline, and what pays",
        paragraphs: [
          "The first number on a model's page is SN-CORR: sector-neutral CORR. Your ranking has its sector tilts removed first, then it is scored exactly like CORR. The target is already neutral to sector and market beta, so a sector tilt earns nothing; SN-CORR shows how much of your score is stock selection within sectors.",
          "SN-CORR is shown first but it does not pay. Points are `1000 × (0.75 × CORR + 2.25 × MMC)`, and the board ranks on the t-statistic of those points. When SN-CORR sits well below CORR, part of your score came from a sector tilt that happened to line up with the round.",
          "The trend badge compares the mean SN-CORR of your last 5 scored rounds with the mean of the 5 before them. The difference is read against its own standard error: more than half a standard error up is improving, more than half down is declining, and anything in between is steady. With fewer than 10 scored rounds the badge says there is not enough data yet, which is the honest answer for a new model.",
        ],
        formula: `g      = gauss_rank(your scores)          # only the order is read
CORR   = Pearson( sign(g) * |g|^1.5 , target )
SN-CORR = the same, after g is residualised on sector
points = 1000 * (0.75 * CORR + 2.25 * MMC)       # what pays

# the trend badge, over rounds with an SN-CORR, oldest to newest
d  = mean(last 5) - mean(the 5 before them)
se = sqrt(s1^2 / 5 + s2^2 / 5)                   # each window's sample SD
improving if d > 0.5 * se;  declining if d < -0.5 * se;  else steady
fewer than 10 rounds: not enough data`,
      },
      {
        heading: "Why one round says little",
        paragraphs: [
          "A correlation measured on about 500 names has a standard error of roughly `1 / sqrt(n - 3)`, about 0.045. A CORR of 0.02 in one round is indistinguishable from zero. That is why every CORR on your model page carries its SE, and the history chart draws a band of plus and minus one SE around each round.",
          "Rounds also overlap. Consecutive daily rounds share 19 of their 20 target sessions, so ten rounds in a row are far fewer than ten independent measurements. Read nothing firm into fewer than five scored rounds, and expect a real signal to need many more.",
        ],
      },
      {
        heading: "Consistency",
        paragraphs: ["These describe the shape of your record rather than its average."],
        bullets: [
          "Hit rate: the share of scored rounds with a positive SN-CORR. Around 50 % is what noise looks like.",
          "Rolling 10-round mean: the average of the latest ten rounds at each point, which smooths single-round noise without hiding a change.",
          "Cumulative CORR: the running sum. A steady upward slope is a working signal; a flat or saw-tooth line is not.",
          "Max drawdown: the largest fall of cumulative CORR from a previous high. It tells you how bad a losing stretch has been.",
          "Percentile: where your score fell among contributors' scored submissions for that round, from 0 to 100. The platform's own house baselines are left out. When a round has fewer than 30 scored submissions it is rounded to the nearest 10, because a finer figure would claim more than so few can support. It shows the distribution only, never anyone else's identity.",
        ],
      },
      {
        heading: "Pending rounds and uploads",
        paragraphs: [
          "A round is scored when its 20-session target resolves, not when it closes. Each pending submission shows the exact date its score is expected, computed from the session calendar.",
          "You can upload as often as you like while a round is open. The latest accepted upload before the close is the one that counts; the upload history marks it. A byte-identical repeat changes nothing.",
          "If you run several models, two whose predictions have a rank correlation of 0.95 or more are near-duplicates. They share one weight and one leaderboard row, and all your models together never carry more meta-model weight than your best one. Grants are one per contributor per cycle, from the model you name; a change applies from the next cycle, and with none named your oldest active model stands.",
        ],
      },
    ],
    snippet: {
      label: "reading_scores.py",
      intro:
        "Print a model's headline, the dates its pending scores arrive, and which upload counts in each round.",
      code: `${PREAMBLE}

model = client.models()[0]
report = client.report(model.model_id)

h = report["headline"]
print(f"SN-CORR latest {h['latest']}  mean(10) {h['mean_10']}  "
      f"mean(all) {h['mean_all']} ± {h['se_all']}  over {h['rounds_scored']} rounds")
print("trend:", h["trend"], " hit rate:", h["hit_rate"])

for p in report["pending"]:
    print(f"{p['round_id']}: score expected on {p['score_expected_on']}")

for item in client.submissions(model.model_id):   # a list, newest first
    mark = "counts" if item["stored"] else item["outcome"]
    print(item["round_id"], item["attempt_no"], item["submitted_at"], mark)`,
    },
  },

  {
    slug: "feature-neutralisation",
    title: "Feature exposure and neutralisation",
    summary:
      "How much of your ranking is just the published features, why that matters for FNC and MMC, and how to take some of it out.",
    minutes: 4,
    sections: [
      {
        heading: "What exposure measures",
        paragraphs: [
          "Feature exposure is the correlation of your gaussianised ranking with each published feature, one number per feature. Your model page shows the largest in absolute value (max) and the root mean square across all of them (RMS). The upload receipt lists your five most exposed features by name.",
          "A max exposure of 0.3 or more means one feature explains a large part of your ordering. The coach on that page averages it over your last 5 scored rounds; until 5 have scored, it reads the exposure of your latest upload instead, so the advice arrives before the first score does. Everyone has the same features, so that part of your signal is common. It also moves with that feature's own good and bad stretches.",
        ],
        formula: `exposure_j = mean( z(gauss_rank(pred)) * z(feature_j) )   # one per feature
max        = max_j |exposure_j|
rms        = sqrt( mean_j exposure_j^2 )`,
      },
      {
        heading: "FNC: your score with the features taken out",
        paragraphs: [
          "FNC is CORR after your ranking is neutralised against a declared basis of factor columns. Today that basis is `fnc-basis-v1`: the fourteen published price and volume features `mom_1`, `mom_5`, `mom_20`, `mom_60`, `mom_120`, `mom_250`, `vol_20`, `vol_60`, `size`, `amihud_60`, `dist_52w_high`, `dist_52w_low`, `beta_120` and `idio_vol_120`. A model that only rearranges them scores near zero on FNC.",
          "FNC does not pay. It is a diagnostic, shown 20 sessions late with MMC. A high CORR with a low FNC says your score came mostly from features everyone has.",
        ],
      },
      {
        heading: "Neutralising, partly",
        paragraphs: [
          "Neutralising means regressing your scores on some features, within each era, and keeping a share of the residual. Full neutralisation removes the exposure and some real signal with it; a proportion between 0.3 and 0.7 is a common place to start.",
          "Test it on training eras you did not fit on, with an embargo between them, because overlapping rounds leak. Compare mean CORR, its spread across eras and your exposure before and after. If CORR barely falls while exposure drops, you have kept the part of the signal that is yours.",
          "Features arrive as `int8` bins. Rank them within each era before using them as regressors, as the snippet does.",
        ],
      },
    ],
    snippet: {
      label: "neutralise.py",
      intro:
        "Neutralise predictions against your most exposed features, era by era, and compare exposure before and after.",
      code: `${PREAMBLE}
import numpy as np
import pandas as pd
from scipy import stats

train = client.download_training()          # era, id, target, features (a DataFrame)
features = [c for c in train.columns if c not in ("era", "id", "target")]

def gauss(x):
    r = stats.rankdata(x) / (len(x) + 1)
    return stats.norm.ppf(r)

def exposures(pred, block):
    g = gauss(pred)
    return block[features].rank().apply(lambda f: np.corrcoef(g, f)[0, 1])

def neutralise(pred, block, cols, proportion=0.5):
    X = block[cols].rank(pct=True).to_numpy() - 0.5
    X = np.column_stack([np.ones(len(X)), X])
    g = gauss(pred)
    beta, *_ = np.linalg.lstsq(X, g, rcond=None)
    return g - proportion * (X @ beta)

# 'preds' is your model's score per row of train, aligned with its index.
preds = pd.Series(np.random.default_rng(0).normal(size=len(train)), index=train.index)

before, after = [], []
for era, block in train.groupby("era"):
    p = preds.loc[block.index].to_numpy()
    exp = exposures(p, block)
    top = exp.abs().sort_values(ascending=False).index[:5].tolist()
    q = neutralise(p, block, top, proportion=0.5)
    before.append(exp.abs().max())
    after.append(exposures(q, block).abs().max())

print(f"max exposure: {np.mean(before):.3f} -> {np.mean(after):.3f}")`,
    },
  },

  {
    slug: "mmc",
    title: "MMC: what you add beyond the common signal",
    summary:
      "Why a strong CORR can come with an MMC near zero, and how to look for information that is yours rather than everyone's.",
    minutes: 4,
    sections: [
      {
        heading: "What MMC is",
        paragraphs: [
          "MMC is meta-model contribution: your tail-emphasised ranking with the published meta-model's component removed, measured against the target. It is what your model adds to the ensemble, not what it shares with it.",
          "It is exactly zero for a copy of the meta-model, and for any monotone transform of one. Reproducing the consensus earns the CORR term and nothing else. In points MMC carries three times the weight of CORR: `1000 × (0.75 × CORR + 2.25 × MMC)`.",
          "MMC and FNC on your own history are shown 20 sessions late. A fresh MMC would be a measurement of the meta-model itself; shown late, it describes an ensemble that has since been re-weighted. The withheld rows say the date each value appears.",
        ],
      },
      {
        heading: "Strong CORR, MMC near zero",
        paragraphs: [
          "The coach on your model page flags a model whose mean CORR is positive while its mean MMC is at most a tenth of it. That pattern usually means the signal is one many models already carry: momentum, size, low volatility, or a blend of the published features.",
          "It is not a failure. Such a model can still rank well on the board. But the part that is paid most for being different is missing, and the easiest ways to add CORR, leaning harder on the published features, often push MMC further toward zero.",
        ],
      },
      {
        heading: "Looking for different information",
        paragraphs: [
          "You never see the meta-model and nothing here asks you to model it. Instead, measure how much of your ranking a plain, obvious baseline built from the published features already explains. Whatever is left over is the part most likely to be yours.",
        ],
        bullets: [
          "Build a simple baseline: each feature weighted by its mean per-era rank correlation with the target, as the quickstart does.",
          "Measure the rank correlation of your predictions with it, era by era. Above about 0.8 your model is mostly the baseline.",
          "Score the residual on its own. If the residual carries CORR on held-out eras, lean on it; if not, the model needs a new idea rather than tuning.",
          "Ideas that tend to differ: interactions between features, changes in a feature over time, and relative position within a sector rather than across the whole universe.",
        ],
      },
    ],
    snippet: {
      label: "residual_signal.py",
      intro:
        "Compare your predictions with a plain published-feature baseline and score the part the baseline does not explain. No meta-model is involved.",
      code: `${PREAMBLE}
import numpy as np
import pandas as pd
from scipy import stats

train = client.download_training()
features = [c for c in train.columns if c not in ("era", "id", "target")]
eras = sorted(train["era"].unique())
fit, test = eras[: len(eras) * 2 // 3], eras[len(eras) * 2 // 3 + 20 :]   # 20-era embargo

# The obvious baseline: IC-weighted feature ranks, as in the quickstart.
ic = pd.concat(
    [b[features].rank(pct=True).corrwith(b["target"].rank(pct=True))
     for _, b in train[train.era.isin(fit)].groupby("era")], axis=1).mean(axis=1)
w = ic / ic.abs().sum()

def baseline(block):
    return (block[features].rank(pct=True).fillna(0.5) - 0.5) @ w

# 'my_scores(block)' is your model; a placeholder here.
def my_scores(block):
    return baseline(block) + np.random.default_rng(1).normal(scale=0.05, size=len(block))

overlap, resid_corr = [], []
for era, block in train[train.era.isin(test)].groupby("era"):
    b, p = baseline(block).to_numpy(), my_scores(block).to_numpy()
    overlap.append(stats.spearmanr(b, p)[0])
    slope = np.polyfit(stats.rankdata(b), stats.rankdata(p), 1)[0]
    residual = stats.rankdata(p) - slope * stats.rankdata(b)
    resid_corr.append(stats.spearmanr(residual, block["target"])[0])

print(f"rank corr with baseline: {np.mean(overlap):.2f}")
print(f"residual rank corr with target: {np.mean(resid_corr):+.4f}")`,
    },
  },

  {
    slug: "turnover",
    title: "Turnover and trading costs",
    summary:
      "Whether your signal would survive the cost of trading it: turnover, breakeven IC and turnover-penalised CORR.",
    minutes: 4,
    sections: [
      {
        heading: "The book your ranking implies",
        paragraphs: [
          "Your ranking implies a book: `tail_emphasis(gauss_rank(pred))`, demeaned and scaled so the absolute weights sum to one. It is the same vector CORR correlates with the target, held as long and short positions.",
          "One-way turnover is half the sum of absolute changes between today's book and the one your previous session's submission implied. It runs from 0, an unchanged ranking, to 1, a book replaced outright. If the model skipped the previous session, turnover is not measured for that round.",
        ],
        formula: `w_t      = demean( sign(g) * |g|^1.5 ),  sum |w_t| = 1
turnover = 0.5 * sum | w_t - w_(t-1) |          # in [0, 1]
penalised CORR = CORR - breakeven_ic`,
      },
      {
        heading: "Breakeven IC",
        paragraphs: [
          "Breakeven IC is the correlation a 20-session forecast must reach just to pay for re-trading the book every session at your turnover. It is priced with the platform's published cost table: statutory charges and brokerage, a half-spread and a market-impact term, on stock futures, because the book is long and short.",
          "The worked numbers at a 20-session dispersion of 8 %, with a round trip of 22.42 bps: one-way turnover of 0.05, 0.10 and 0.20 costs 1.12, 2.24 and 4.49 bps a session, and needs an IC of 0.035, 0.070 and 0.140 to cover it. Those are large. A 20-session signal re-traded daily has to be stable to be worth trading.",
          "Turnover-penalised CORR is your CORR minus the breakeven IC. The coach on your model page flags a model whose mean turnover is above the median of all models (once there are at least 20 to compare with) and whose mean CORR is below its mean breakeven IC, that is, whose turnover-penalised CORR is negative. The costs are uncalibrated priors, and none of these numbers pays; they say whether the signal would survive being traded.",
        ],
      },
      {
        heading: "Lowering turnover",
        paragraphs: [
          "The target covers 20 sessions and consecutive rounds share 19 of them, so a good forecast should change slowly. Most turnover in a daily model is noise in the inputs rather than new information.",
        ],
        bullets: [
          "Blend today's ranks with yesterday's submitted ranks, as an exponential moving average. A weight of 0.3 to 0.5 on today is a reasonable first test.",
          "Prefer slower features, or smooth fast ones over several sessions before ranking.",
          "Check CORR on held-out eras before and after smoothing. A small loss of CORR for a large fall in turnover is usually worth it.",
        ],
      },
    ],
    snippet: {
      label: "smooth_turnover.py",
      intro:
        "Smooth today's ranking with yesterday's and measure one-way turnover of the implied book, exactly as the platform defines it.",
      code: `${PREAMBLE}
import numpy as np
import pandas as pd
from scipy import stats

def book(scores: pd.Series) -> pd.Series:
    r = stats.rankdata(scores) / (len(scores) + 1)
    g = stats.norm.ppf(r)
    e = np.sign(g) * np.abs(g) ** 1.5
    e = e - e.mean()
    return pd.Series(e / np.abs(e).sum(), index=scores.index)

def turnover(now: pd.Series, before: pd.Series) -> float:
    a, b = book(now), book(before)
    ids = a.index.union(b.index)
    return 0.5 * (a.reindex(ids, fill_value=0) - b.reindex(ids, fill_value=0)).abs().sum()

live = client.download_round()                     # id + features
raw_today = pd.Series(np.random.default_rng(2).normal(size=len(live)), index=live["id"])
yesterday = raw_today + np.random.default_rng(3).normal(scale=1.0, size=len(live))   # your last submission

alpha = 0.4                                         # weight on today
rank = lambda s: s.rank(pct=True) - 0.5
smoothed = alpha * rank(raw_today) + (1 - alpha) * rank(yesterday.reindex(raw_today.index)).fillna(0)

print(f"turnover raw:      {turnover(raw_today, yesterday):.3f}")
print(f"turnover smoothed: {turnover(smoothed, yesterday):.3f}")`,
    },
  },

  {
    slug: "tails-and-ranking",
    title: "Tails and ranking",
    summary:
      "Why CORR leans on your most extreme calls, what it means when SN-CORR falls far below CORR, and how ranking or clipping helps.",
    minutes: 4,
    sections: [
      {
        heading: "Only the order is read, and the ends count most",
        paragraphs: [
          "Your scores are converted to gaussianised ranks before anything is measured, so any increasing transform of the same ordering scores identically. Rescaling cannot help you. Ties can hurt, because tied names get the same rank and lose the ordering you had.",
          "CORR then raises each rank to the power 1.5, keeping its sign. That tail emphasis makes the names you rank highest and lowest carry most of the score, in both directions. A few extreme calls that go wrong cost more than many middling ones.",
        ],
        formula: `g    = gauss_rank(pred)
e    = sign(g) * |g|^p          # p = 1.5 pays
CORR = Pearson(e, target)
grid = 1.0, 1.25, 1.5, 1.75, 2.0   # shown for study, not paid`,
      },
      {
        heading: "What the tail sensitivity panel shows",
        paragraphs: [
          "Every score stores CORR at five exponents from 1.0 to 2.0. The 1.5 entry is the CORR that pays. If CORR rises steeply with the exponent, your score depends on the extremes; if it falls, your middle ranks are doing the work and your extremes are weak.",
          "The panel also shows CORR on the names the exchange did not pin. A name that hit a price band and could not trade freely is flagged circuit-locked. It is never dropped from scoring, but a score that depends on locked names is one that could not have been traded.",
        ],
      },
      {
        heading: "SN-CORR far below CORR",
        paragraphs: [
          "The coach on your model page flags a model whose SN-CORR is below 0.6 of its CORR. Usually the extremes of the ranking are concentrated in one or two sectors, so a sector move carries the score. Removing the sector tilt removes most of it.",
        ],
        bullets: [
          "Rank within sector before combining, so the extremes are spread across sectors.",
          "Clip the gaussianised ranks at about plus or minus 2 before submitting. That shrinks the weight of the few most extreme calls without changing the order in the middle.",
          "Check CORR at each exponent on held-out eras. A model that is stable across 1.0 to 2.0 is less exposed to a few names.",
        ],
      },
    ],
    snippet: {
      label: "tails.py",
      intro:
        "Clip gaussianised extremes and compare CORR across the exponent grid on held-out eras.",
      code: `${PREAMBLE}
import numpy as np
from scipy import stats

train = client.download_training()
eras = sorted(train["era"].unique())
held_out = eras[-60:]                                # validation eras, after an embargo

def gauss(x):
    return stats.norm.ppf(stats.rankdata(x) / (len(x) + 1))

def corr(pred, target, p=1.5):
    g = gauss(pred)
    return np.corrcoef(np.sign(g) * np.abs(g) ** p, target)[0, 1]

# 'my_scores(block)' is your model; a placeholder here.
def my_scores(block):
    return block["mom_20"].rank() + np.random.default_rng(4).normal(size=len(block))

for clip in (None, 2.0):
    row = []
    for p in (1.0, 1.25, 1.5, 1.75, 2.0):
        values = []
        for era, block in train[train.era.isin(held_out)].groupby("era"):
            g = gauss(my_scores(block).to_numpy())
            if clip is not None:
                g = np.clip(g, -clip, clip)
            values.append(corr(g, block["target"].to_numpy(), p))
        row.append(f"{p}: {np.mean(values):+.4f}")
    print("clip", clip, " ".join(row))`,
    },
  },

  {
    slug: "regimes",
    title: "Calm and volatile sessions",
    summary:
      "How your model did when stocks moved apart a lot and when they moved together, and what to do with a weak regime.",
    minutes: 3,
    sections: [
      {
        heading: "What a regime is here",
        paragraphs: [
          "Every scored round records its dispersion: how far apart the scored names' 20-session returns ended up, expressed per session. It is the cross-sectional standard deviation of the returns, divided by the square root of the horizon.",
          "Rounds are labelled low, normal or high by where that number falls, with edges at 1.5 % and 2.5 % a session (`dispersion-regime-v1`). The edges are an engineering choice, not calibrated. Nothing decides anything on a regime; the label only groups your rounds so you can compare them.",
        ],
        formula: `dispersion  = std( 20-session forward returns )   # across names
per_session = dispersion / sqrt(20)
regime      = low  if per_session < 1.5 %
              normal if < 2.5 %
              high otherwise`,
      },
      {
        heading: "Reading the charts",
        paragraphs: [
          "The market context charts on your model page show your mean SN-CORR in each regime and in each dispersion bucket, with the number of rounds behind each bar. Read the count first. A bar built on three rounds is mostly noise.",
          "High-dispersion sessions are when stocks move apart the most, often around stress. There is more to be right about, and more to be wrong about. Low-dispersion sessions move together, and small edges are harder to measure.",
        ],
      },
      {
        heading: "A weak regime",
        paragraphs: [
          "The coach on your model page flags a model whose worst regime has a negative mean SN-CORR while its overall mean is positive. That does not mean you should switch the model off in that regime; you cannot know the regime of a live round until it resolves.",
        ],
        bullets: [
          "Look at which features carry your score in the weak regime. Short-horizon momentum and volatility features often reverse when dispersion jumps.",
          "Add features that are steadier across regimes, or reduce exposure to the ones that flip.",
          "Wait for more rounds. With overlapping rounds, a regime seen on a handful of sessions may be one episode counted many times.",
        ],
      },
    ],
    snippet: {
      label: "regimes.py",
      intro:
        "Group a model's scored rounds by regime and by dispersion, and print mean SN-CORR with the count behind it.",
      code: `${PREAMBLE}
import pandas as pd

model = client.models()[0]
report = client.report(model.model_id)

rounds = pd.DataFrame(report["rounds"]).dropna(subset=["sn_corr"])
print(rounds.groupby("regime")["sn_corr"].agg(["mean", "count"]))

rounds["bucket"] = pd.qcut(rounds["dispersion"], 3, labels=["low", "mid", "high"])
print(rounds.groupby("bucket", observed=True)["sn_corr"].agg(["mean", "count"]))

for row in report["market_context"]["by_regime"]:
    print(row["regime"], row["rounds"], row["mean_sn_corr"])`,
    },
  },
];
