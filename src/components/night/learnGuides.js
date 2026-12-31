import { SLOPE, added, exposure, record, spread, tail, turnover } from "./learnDemo.js";

// The six guides, in reading order. A label is [text, where, side]: where is [x, y] on the picture, or a function of
// the control. `read` turns the control (0 to 1) into the sentence and the bars; the full text is in learnDetail.ts.
const TEAL = "#7fcdb8",
  GOLD = "var(--mari)";
const pct = (v, d = 0) => `${(v * 100).toFixed(d)}%`;

export const GUIDES = [
  {
    slug: "reading-your-scores",
    title: "What your score means",
    line: "One good round can be luck. A long record tells you more.",
    quants: "a score and its standard error",
    seoTitle: "How to read your model's scores: CORR, MMC and luck | IndiQuant",
    seoText:
      "What a quant model's score means, which numbers pay, and how many rounds you need before a result is more than luck. A plain guide with an example you can move.",
    lede: "Find out how much of a good result could be luck, and which numbers count.",
    shape: 1,
    tags: [
      ["Your first rounds", [-0.62, 0.4], "u"],
      ["After many rounds", [0.66, 0.09], "u"],
    ],
    demo: {
      shape: 10,
      wide: true,
      start: 0,
      prm: (p) => 1 / Math.sqrt(1 + 99 * p),
      tags: [
        ["Where luck can put your score", (p) => [-0.7, 0.03 + 0.42 / Math.sqrt(1 + 99 * p)], "u"],
        ["Your real score", [0.7, -0.03], "d2"],
      ],
      h2: "Try it. Add more rounds.",
      label: "Separate rounds",
      ends: ["One round", "100 rounds"],
      note: "Example with a real score of 0.02 and about 500 names. Rounds that overlap count for less.",
      read: (p) => {
        const { rounds, luck, times } = record(p);
        return {
          value: String(rounds),
          say:
            times < 1
              ? "Luck is bigger than the score. You cannot tell them apart yet."
              : times < 2
                ? "The score is starting to show, but luck could still explain it."
                : "Now the score stands clear of luck.",
          bars: [
            ["Luck can move your average by", `±${luck.toFixed(4)}`, luck / 0.045, GOLD],
            ["Your score, compared with luck", `${times.toFixed(1)} times`, times / 4.5, TEAL],
          ],
        };
      },
    },
    rows: [
      {
        shape: 11,
        h2: "Two numbers count.",
        ps: [
          "CORR is how well you ranked the names. MMC is what only your model adds.",
          "MMC counts three times as much. Your points come from these two and nothing else.",
        ],
        tags: [
          ["CORR, counted once", [-0.1, 0.62], "u"],
          ["MMC, counted three times", [0.2, -0.42], "d"],
        ],
      },
      {
        shape: 12,
        solid: true,
        h2: "Your score takes 20 sessions.",
        ps: [
          "A round is scored when its 20 trading sessions are over, not when it closes.",
          "Your model page shows the date each score is due.",
        ],
        tags: [
          ["The round closes", [-0.9, 0.46], "u"],
          ["Your score arrives", [0.86, 0.56], "u"],
        ],
      },
      {
        shape: 22,
        solid: true,
        h2: "Wait for five rounds.",
        ps: [
          "With fewer than five scored rounds, do not read anything firm into the result.",
          "Rounds a day apart share most of the same sessions, so ten in a row tell you much less than ten separate ones.",
        ],
        tags: [
          ["A few rounds: a blur", [-0.72, 0.72], "u"],
          ["Many rounds: clear", [0.66, 0.52], "u"],
        ],
      },
    ],
  },
  {
    slug: "feature-neutralisation",
    title: "What everyone already has",
    line: "Every contributor gets the same data. See how much of your ranking is just that.",
    quants: "feature exposure and neutralisation",
    seoTitle: "Feature exposure and neutralisation, explained simply | IndiQuant",
    seoText:
      "Find how much of your model's ranking comes from shared features, and take some of it out. A plain guide with a slider, the formula and a Python example.",
    lede: "Find the part of your ranking that comes from shared data. Then keep the part that is yours.",
    shape: 2,
    tags: [
      ["What everyone has", [0.3, 0.06], "d2"],
      ["What is yours", [0.02, 0.42], "u"],
    ],
    demo: {
      shape: 2,
      wide: true,
      start: 0,
      tags: [
        ["What everyone has", (p) => [0.92, SLOPE * (1 - p) * 0.92], "d2"],
        ["What is yours", [-0.52, 0.4], "u"],
      ],
      h2: "Try it. Remove the shared part.",
      label: "Removed",
      ends: ["Keep all of it", "Remove all of it"],
      note: "Example with 500 made-up names. 0 means not at all, 1 means completely.",
      read: (p) => {
        const { shared, kept } = exposure(p);
        return {
          value: pct(p),
          say:
            p === 0
              ? "Drag the slider and watch the gold line level out."
              : p === 1
                ? "Nothing shared is left. But you also lost some of your first ranking."
                : kept > 0.9
                  ? "The shared part is shrinking, and your ranking has barely changed."
                  : "The shared part is nearly gone. Your ranking is starting to change too.",
          bars: [
            ["Comes from shared data", shared.toFixed(2), shared, GOLD],
            ["Still matches your first ranking", kept.toFixed(2), kept, TEAL],
          ],
        };
      },
    },
    rows: [
      {
        shape: 7,
        h2: "Same data, same moves.",
        ps: [
          "Everyone gets the same features. If one of them explains most of your ranking, your model moves with the crowd.",
          "When that feature has a bad stretch, so do you.",
        ],
        tags: [
          ["Other models", [-0.3, -0.36], "d"],
          ["Yours, in the middle of them", [0.3, 0.13], "u"],
        ],
      },
      {
        shape: 8,
        h2: "See what is left.",
        ps: [
          "FNC is your score with the shared features taken out.",
          "A high score with a low FNC means most of it came from data everyone has. FNC is there to guide you. It does not change your points.",
        ],
        tags: [["Only the part that is yours", [0, 0.6], "u"]],
      },
      {
        shape: 9,
        h2: "Take out some, not all.",
        ps: [
          "Remove everything and you lose real signal too. Many people start between 30% and 70%.",
          "Then test it on data your model has never seen. If your score barely drops, keep the change.",
        ],
        tags: [
          ["Your ranking, mostly kept", [0.42, 0.56], "u"],
          ["Shared part, falling", [-0.42, 0.05], "d"],
        ],
      },
    ],
  },
  {
    slug: "mmc",
    title: "What only you add",
    line: "Your model counts for more when it sees what the others miss.",
    quants: "meta-model contribution, or MMC",
    seoTitle: "What is MMC (meta-model contribution)? A plain guide | IndiQuant",
    seoText:
      "Why a strong score can still add nothing new, how meta-model contribution is measured, and how to find a signal of your own. With an example and Python code.",
    lede: "A good score that everyone else also has is worth less. See why, and where to look instead.",
    shape: 3,
    tags: [
      ["Everyone else", [-0.42, 0.5], "u"],
      ["Your model", [0.5, 0.6], "u"],
      ["Only you", [0.72, -0.27], "d"],
    ],
    demo: {
      shape: 13,
      start: 0,
      centre: (p) => 0.27 * (1 - p) - 0.16 * p,
      tags: [
        ["Everyone else", [-0.3, -0.7], "d"],
        ["Your model", (p) => [-0.16 + 1.12 * (1 - p), 0.35 + 0.43 * (1 - p)], "u"],
      ],
      h2: "Try it. Copy everyone else.",
      label: "Copied from everyone else",
      ends: ["Your own idea", "A full copy"],
      note: "Example where your own idea and the common signal would each score 0.030 alone.",
      read: (p) => {
        const { corr, mmc, points } = added(p);
        return {
          value: pct(p),
          say:
            p === 1
              ? `A full copy adds nothing. This is worth about ${points.toFixed(0)} points.`
              : p < 0.6
                ? `Most of this is new to everyone else. It is worth about ${points.toFixed(0)} points.`
                : `Your score still looks good, but less of it is new. This is worth about ${points.toFixed(0)} points.`,
          bars: [
            ["Your score (CORR)", corr.toFixed(3), corr / 0.045, TEAL],
            ["What only you add (MMC)", mmc.toFixed(3), mmc / 0.045, GOLD],
          ],
        };
      },
    },
    rows: [
      {
        shape: 7,
        h2: "A strong score can add little.",
        ps: [
          "If your MMC is less than a tenth of your CORR, many other models probably carry the same signal.",
          "That is not a failure. You can still rank well, but you miss the part that counts most.",
        ],
        tags: [
          ["Other models", [-0.3, -0.36], "d"],
          ["Yours, in the middle of them", [0.3, 0.13], "u"],
        ],
      },
      {
        shape: 13,
        prm: 1,
        solid: true,
        h2: "A copy adds exactly nothing.",
        ps: [
          "Copy the common signal and your MMC is zero, however good the signal is.",
          "Stretching or rescaling the copy does not help, because only the order is read.",
        ],
        tags: [
          ["Everyone else", [-0.42, 0.5], "u"],
          ["A copy, hidden inside", [-0.16, -0.72], "d"],
        ],
      },
      {
        shape: 7,
        prm: 1,
        h2: "Look where others do not.",
        ps: [
          "Build a simple model from the shared features. Whatever it cannot explain is most likely yours.",
          "Score that part on data your model has never seen. If it holds up, lean on it.",
        ],
        tags: [
          ["The crowd", [-0.2, -0.36], "d"],
          ["Something new", [0.62, 0.58], "u"],
        ],
      },
    ],
  },
  {
    slug: "turnover",
    title: "Change your mind slowly",
    line: "Every change means a trade, and every trade costs money.",
    quants: "turnover",
    seoTitle: "Turnover and trading costs for a quant signal | IndiQuant",
    seoText:
      "Why a ranking that changes too fast costs more than it earns, how good a score must be to cover trading costs, and how to smooth it. With Python code.",
    lede: "See what a restless ranking costs, and how to calm it without losing your score.",
    shape: 4,
    tags: [
      ["Yesterday’s order", [-0.58, 0.7], "u"],
      ["Today’s order", [0.72, 0.7], "u"],
    ],
    demo: {
      shape: 14,
      wide: true,
      start: 1,
      tags: [
        ["Yesterday’s order", [-1.05, 0.6], "u"],
        ["Today’s order", [1.05, 0.6], "u"],
      ],
      h2: "Try it. Blend with yesterday.",
      label: "Weight on today",
      ends: ["Keep yesterday’s", "Only today’s"],
      note: "Example with 500 made-up names, priced with our published cost table.",
      read: (p) => {
        const { moved, needed } = turnover(p);
        return {
          value: pct(p),
          say:
            p === 0
              ? "Nothing trades, but nothing new gets in either."
              : p <= 0.5
                ? "Today’s view still counts, and far less has to be traded."
                : "Much of the order changes overnight. A score this high is very hard to reach.",
          bars: [
            ["Traded in one day", pct(moved), moved / 0.25, GOLD],
            ["Score needed just to cover the cost", needed.toFixed(3), needed / 0.175, TEAL],
          ],
        };
      },
    },
    rows: [
      {
        shape: 4,
        h2: "Every change has a price.",
        ps: [
          "Trading a tenth of your positions every day means you need a score of 0.070 just to cover the cost. That is a lot.",
          "Our numbers for this do not change your points. They tell you if your signal would survive real trading.",
        ],
        tags: [
          ["Yesterday’s order", [-0.42, 0.7], "u"],
          ["Today’s order", [0.72, 0.7], "u"],
        ],
      },
      {
        shape: 15,
        solid: true,
        h2: "The answer barely moves overnight.",
        ps: [
          "Each round looks 20 sessions ahead. Two rounds in a row share 19 of them.",
          "So a good ranking should change slowly. Most fast changes are noise.",
        ],
        tags: [
          ["Yesterday’s round", [-0.3, 0.38], "u"],
          ["Today’s round", [0.3, -0.38], "d"],
        ],
      },
      {
        shape: 14,
        prm: 0.35,
        h2: "Mix today with yesterday.",
        ps: [
          "Start with 30% to 50% of today’s ranking and keep the rest from yesterday.",
          "Then check your score on data your model has never seen. A small drop for much less trading is usually worth it.",
        ],
        tags: [["A calmer change", [0.4, 0.6], "u"]],
      },
    ],
  },
  {
    slug: "tails-and-ranking",
    title: "Your boldest calls count most",
    line: "The names at the very top and bottom carry most of your score.",
    quants: "tail weighting",
    seoTitle: "Rank scoring and tail weighting, explained simply | IndiQuant",
    seoText:
      "Why only the order of your predictions counts, why the top and bottom names carry most of the score, and how to stop a few of them deciding it.",
    lede: "See how much one name can pull on your score, and how to stop a few of them deciding it.",
    shape: 5,
    tags: [
      ["Your lowest", [-0.8, 0.66], "u"],
      ["The middle", [0, -0.24], "u"],
      ["Your highest", [0.8, 0.66], "u"],
    ],
    demo: {
      shape: 16,
      start: 0,
      prm: (p) => tail(p).reach,
      tags: [
        [
          "This name",
          (p) => {
            const x = Math.floor(17.5 + tail(p).reach * 17) / 17 - 1;
            return [x, -0.26 + 1.02 * Math.abs(x) ** 1.5];
          },
          "u",
        ],
      ],
      h2: "Try it. Move one name to the top.",
      label: "Place in your ranking",
      ends: ["The middle", "The top"],
      note: "Example with 500 names. The bottom of your ranking works the same way.",
      read: (p) => {
        const { place, times } = tail(p);
        return {
          value: `${place} of 500`,
          say:
            times < 0.5
              ? "In the middle, a name hardly matters to your score."
              : times < 2
                ? "Further up, it starts to count."
                : "Near the top, one name counts as much as several others together.",
          bars: [
            [
              "Pull on your score, against an average name",
              `${times.toFixed(1)} times`,
              times / 5.7,
              GOLD,
            ],
          ],
        };
      },
    },
    rows: [
      {
        shape: 17,
        solid: true,
        h2: "Only the order counts.",
        ps: [
          "We read your ranking, not the size of your numbers. Doubling every number changes nothing.",
          "Ties hurt, because tied names lose the order you had.",
        ],
        tags: [
          ["Your lowest", [-0.92, -0.38], "u"],
          ["Your highest", [0.86, 0.56], "u"],
        ],
      },
      {
        shape: 18,
        solid: true,
        h2: "Bold and wrong costs more.",
        ps: [
          "A few strong calls that go wrong cost you more than many weak ones.",
          "Trimming only the most extreme calls lowers that risk and leaves the middle as it was.",
        ],
        tags: [
          ["Bold and right", [-0.62, 0.6], "u"],
          ["Bold and wrong", [0.78, -0.72], "d"],
        ],
      },
      {
        shape: 19,
        solid: true,
        h2: "Spread your strongest calls.",
        ps: [
          "If your boldest calls all sit in one sector, one sector move decides your score.",
          "Rank inside each sector first, then combine. Now every sector has its own top and bottom.",
        ],
        tags: [["Each column is a sector", [0, 0.64], "u"]],
      },
    ],
  },
  {
    slug: "regimes",
    title: "Calm days and wild days",
    line: "Some days stocks move as one. Some days they scatter.",
    quants: "dispersion",
    seoTitle: "Market dispersion: calm and volatile sessions for quants | IndiQuant",
    seoText:
      "What dispersion is, how calm and volatile sessions change a model's score, and what to do when your model is weak in one of them. With Python code.",
    lede: "Learn how the kind of day changes your score, and what to do when your model is weak on one of them.",
    shape: 6,
    tags: [
      ["Calm: they stay close", [-0.1, -0.17], "d3"],
      ["Wild: they scatter", [0.4, 0.62], "u"],
    ],
    demo: {
      shape: 20,
      start: 0,
      tags: [["Each ray is one stock", (p) => [0.02, 0.3 + 0.5 * p], "u"]],
      h2: "Try it. Let the stocks scatter.",
      label: "Apart in one session",
      ends: ["Together", "Far apart"],
      note: "We call a round calm below 1.5% a session and wild from 2.5%.",
      read: (p) => {
        const { day, month, kind } = spread(p);
        return {
          value: `${day.toFixed(1)}%`,
          say:
            kind === "calm"
              ? "A calm round. Stocks move together, so small differences are hard to measure."
              : kind === "normal"
                ? "A normal round."
                : "A wild round. There is more to be right about, and more to be wrong about.",
          bars: [
            ["Typical distance after 20 sessions", `${month.toFixed(1)}%`, month / 15.7, GOLD],
          ],
        };
      },
    },
    rows: [
      {
        shape: 21,
        h2: "You only know afterwards.",
        ps: [
          "Nobody can tell if a live round is calm or wild until it is over.",
          "So do not switch your model off for one kind of day. Make it hold up on both.",
        ],
        tags: [
          ["Today", [-0.62, 0.09], "u"],
          ["Where it could go", [0.6, 0.42], "u"],
        ],
      },
      {
        shape: 22,
        solid: true,
        h2: "Count the rounds first.",
        ps: [
          "A result built on three rounds is mostly noise.",
          "Look at how many rounds sit behind each number before you trust it.",
        ],
        tags: [
          ["A few rounds: a blur", [-0.72, 0.72], "u"],
          ["Many rounds: clear", [0.66, 0.52], "u"],
        ],
      },
      {
        shape: 23,
        h2: "Prefer what stays steady.",
        ps: [
          "Fast price trends often flip when stocks scatter.",
          "Add features that behave the same on both kinds of day, or lean less on the ones that flip.",
        ],
        tags: [
          ["Holds steady", [0.72, 0.24], "u"],
          ["Flips", [0.74, -0.55], "d"],
        ],
      },
    ],
  },
];
